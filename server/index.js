import express from 'express'
import { existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CAMPAIGN_STATUSES,
  CATEGORIES,
  SIGNUP_ROLES,
  actionLabelFor,
  db,
  seedIfEmpty,
  toCampaign,
  toPledge,
  toUser,
  todayIso,
} from './db.js'
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  clearedSessionCookie,
  hashPassword,
  parseCookies,
  sessionCookie,
  verifyPassword,
} from './auth.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const PORT = Number(process.env.PORT || 3001)
const API_DELAY_MS = Number(process.env.API_DELAY_MS || 0)

seedIfEmpty()

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '32kb' }))

/* ---------------------------------------------------------------- session */

function currentUser(req) {
  const token = parseCookies(req.headers.cookie ?? '')[SESSION_COOKIE]
  if (!token) return null
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`,
    )
    .get(token)
  if (!row) return null
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return null
  }
  return row
}

function startSession(res, userId) {
  const token = randomBytes(32).toString('hex')
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    Date.now() + SESSION_TTL_MS,
  )
  res.setHeader('Set-Cookie', sessionCookie(token))
}

function requireUser(req, res, next) {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: 'You need to log in to do this.' })
  req.user = user
  next()
}

/** Optional artificial delay: run with `API_DELAY_MS=1200` to inspect the loading skeletons. */
if (API_DELAY_MS > 0) {
  app.use('/api', (req, _res, next) => {
    setTimeout(next, API_DELAY_MS)
  })
}

/* ------------------------------------------------------------------ auth */

app.get('/api/auth/me', (req, res) => {
  const user = currentUser(req)
  res.json({ user: user ? toUser(user) : null })
})

app.post('/api/auth/register', (req, res) => {
  const { name = '', email = '', password = '', organization = '', role = 'user' } = req.body ?? {}
  const cleanName = String(name).trim()
  const cleanEmail = String(email).trim().toLowerCase()
  const cleanOrg = String(organization).trim()
  const cleanRole = String(role)

  if (!SIGNUP_ROLES.includes(cleanRole)) {
    return res.status(400).json({ error: 'Choose an account type: User, Organization or Recipient.' })
  }
  if (cleanName.length < 2 || cleanName.length > 60) {
    return res.status(400).json({ error: 'Full name must be between 2 and 60 characters.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address.' })
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  }
  if (cleanRole === 'organization' && cleanOrg.length < 2) {
    return res.status(400).json({ error: 'Organization name must be between 2 and 80 characters.' })
  }
  if (cleanOrg.length > 80) {
    return res.status(400).json({ error: 'Organization name can be at most 80 characters.' })
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail)
  if (existing) {
    return res.status(409).json({ error: 'An account with this email address already exists.' })
  }

  const result = db
    .prepare(
      'INSERT INTO users (name, email, password_hash, organization, role) VALUES (?, ?, ?, ?, ?)',
    )
    .run(cleanName, cleanEmail, hashPassword(String(password)), cleanOrg, cleanRole)

  const userId = Number(result.lastInsertRowid)
  startSession(res, userId)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
  res.status(201).json({ user: toUser(user) })
})

app.post('/api/auth/login', (req, res) => {
  const { email = '', password = '' } = req.body ?? {}
  const cleanEmail = String(email).trim().toLowerCase()
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail)

  if (!row || !verifyPassword(String(password), row.password_hash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }

  startSession(res, row.id)
  res.json({ user: toUser(row) })
})

app.post('/api/auth/logout', (req, res) => {
  const token = parseCookies(req.headers.cookie ?? '')[SESSION_COOKIE]
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
  res.setHeader('Set-Cookie', clearedSessionCookie())
  res.json({ ok: true })
})

/* ------------------------------------------------------------- campaigns */

const CAMPAIGN_WITH_OWNER = `
  SELECT c.*, u.name AS owner_name, u.email AS owner_email, u.organization AS owner_organization
  FROM campaigns c
  LEFT JOIN users u ON u.id = c.created_by
`

const PLEDGE_SELECT = `
  SELECT p.*, c.title AS campaign_title, c.organization AS organization, c.status AS campaign_status,
         d.name AS donor_name, d.email AS donor_email,
         r.name AS recipient_name, r.email AS recipient_email
  FROM pledges p
  JOIN campaigns c ON c.id = p.campaign_id
  JOIN users d ON d.id = p.user_id
  LEFT JOIN users r ON r.id = p.recipient_id
`

function loadCampaign(id) {
  return db.prepare(`${CAMPAIGN_WITH_OWNER} WHERE c.id = ?`).get(id)
}

function loadPledge(id) {
  return db.prepare(`${PLEDGE_SELECT} WHERE p.id = ?`).get(id)
}

/** Public board: approved calls only. */
app.get('/api/campaigns', (req, res) => {
  const { category } = req.query
  let rows
  if (category && CATEGORIES.includes(String(category))) {
    rows = db
      .prepare("SELECT * FROM campaigns WHERE status = 'approved' AND category = ? ORDER BY id")
      .all(String(category))
  } else {
    rows = db
      .prepare("SELECT * FROM campaigns WHERE status = 'approved' ORDER BY id")
      .all()
  }
  res.json({ campaigns: rows.map(toCampaign) })
})

/** Calls owned by the logged-in organization, in every review state. */
app.get('/api/campaigns/mine', requireUser, (req, res) => {
  if (req.user.role !== 'organization') {
    return res.status(403).json({ error: 'Only organization accounts have calls.' })
  }
  const rows = db
    .prepare(`${CAMPAIGN_WITH_OWNER} WHERE c.created_by = ? ORDER BY c.id DESC`)
    .all(req.user.id)
  res.json({ campaigns: rows.map(toCampaign) })
})

app.get('/api/campaigns/:id', (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).json({ error: 'Call not found.' })
  }
  const row = loadCampaign(id)
  if (!row) return res.status(404).json({ error: 'Call not found.' })

  if (row.status !== 'approved') {
    const user = currentUser(req)
    const canView = user && (user.role === 'admin' || row.created_by === user.id)
    if (!canView) return res.status(404).json({ error: 'Call not found.' })
  }

  res.json({ campaign: toCampaign(row) })
})

app.post('/api/campaigns', requireUser, (req, res) => {
  if (req.user.role !== 'organization') {
    return res.status(403).json({ error: 'Only organization accounts can open a call.' })
  }

  const body = req.body ?? {}
  const category = String(body.category ?? '')
  const title = String(body.title ?? '').trim()
  const summary = String(body.summary ?? '').trim()
  const details = String(body.details ?? '').trim()
  const location = String(body.location ?? '').trim()
  const organization = String(body.organization ?? '').trim() || req.user.organization || req.user.name
  const deadline = body.deadline ? String(body.deadline).trim() : null

  const errors = []
  if (!CATEGORIES.includes(category)) errors.push('Choose a call type.')
  if (title.length < 6 || title.length > 90) errors.push('Title must be between 6 and 90 characters.')
  if (summary.length < 20 || summary.length > 400) errors.push('Short summary must be between 20 and 400 characters.')
  if (details.length > 1200) errors.push('Details can be at most 1200 characters.')
  if (location.length < 2 || location.length > 60) errors.push('Location must be between 2 and 60 characters.')
  if (organization.length > 80) errors.push('Organization name can be at most 80 characters.')

  if (deadline !== null && deadline !== '') {
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(deadline) && !Number.isNaN(Date.parse(`${deadline}T12:00:00`))
    if (!valid) errors.push('Deadline must be a valid date (YYYY-MM-DD).')
    else if (deadline < todayIso()) errors.push('Deadline cannot be earlier than today.')
  }

  if (errors.length > 0) return res.status(400).json({ error: errors[0], errors })

  const result = db
    .prepare(
      `INSERT INTO campaigns (category, title, summary, details, location, organization, deadline, action_label, created_by, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    )
    .run(
      category,
      title,
      summary,
      details,
      location,
      organization,
      deadline || null,
      actionLabelFor(category),
      req.user.id,
    )

  const row = loadCampaign(Number(result.lastInsertRowid))
  res.status(201).json({ campaign: toCampaign(row) })
})

/* --------------------------------------------------------------- pledges */

/** A User pledges a donation (Campaign / Urgent Need) or signs up to volunteer (Volunteering). */
app.post('/api/campaigns/:id/pledges', requireUser, (req, res) => {
  if (req.user.role !== 'user') {
    return res.status(403).json({ error: 'Only user accounts can donate or volunteer.' })
  }

  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).json({ error: 'Call not found.' })
  }
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id)
  if (!campaign || campaign.status !== 'approved') {
    return res.status(404).json({ error: 'Call not found.' })
  }

  const body = req.body ?? {}
  const kind = campaign.category === 'Volunteering' ? 'volunteer' : 'donation'
  const message = String(body.message ?? '').trim()
  let amount = null

  if (message.length > 500) {
    return res.status(400).json({ error: 'Message can be at most 500 characters.' })
  }

  if (kind === 'donation') {
    const parsed = Number(body.amount)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return res.status(400).json({ error: 'Enter a donation amount greater than zero.' })
    }
    if (parsed > 1_000_000) {
      return res.status(400).json({ error: 'Donation amount can be at most 1,000,000.' })
    }
    amount = Math.round(parsed * 100) / 100
  }

  const result = db
    .prepare(
      'INSERT INTO pledges (campaign_id, user_id, kind, amount, message) VALUES (?, ?, ?, ?, ?)',
    )
    .run(id, req.user.id, kind, amount, message)

  const row = loadPledge(Number(result.lastInsertRowid))
  res.status(201).json({ pledge: toPledge(row) })
})

/** Pledges made by the logged-in User (donations and volunteer sign-ups). */
app.get('/api/pledges/mine', requireUser, (req, res) => {
  const rows = db
    .prepare(`${PLEDGE_SELECT} WHERE p.user_id = ? ORDER BY p.id DESC`)
    .all(req.user.id)
  res.json({ pledges: rows.map(toPledge) })
})

/** Pledges on the calls owned by the logged-in Organization, or all pledges for an Admin. */
app.get('/api/pledges/manage', requireUser, (req, res) => {
  let rows
  if (req.user.role === 'admin') {
    rows = db.prepare(`${PLEDGE_SELECT} ORDER BY p.id DESC`).all()
  } else if (req.user.role === 'organization') {
    rows = db
      .prepare(`${PLEDGE_SELECT} WHERE c.created_by = ? ORDER BY p.id DESC`)
      .all(req.user.id)
  } else {
    return res.status(403).json({ error: 'Only organizations and admins can manage pledges.' })
  }
  res.json({ pledges: rows.map(toPledge) })
})

/** Aid delivered to the logged-in Recipient. */
app.get('/api/pledges/received', requireUser, (req, res) => {
  if (req.user.role !== 'recipient') {
    return res.status(403).json({ error: 'Only recipient accounts have received aid.' })
  }
  const rows = db
    .prepare(`${PLEDGE_SELECT} WHERE p.recipient_id = ? AND p.status = 'delivered' ORDER BY p.id DESC`)
    .all(req.user.id)
  res.json({ pledges: rows.map(toPledge) })
})

/** Organization (owner of the call) or Admin marks a pledge as delivered to a Recipient. */
app.patch('/api/pledges/:id/deliver', requireUser, (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).json({ error: 'Pledge not found.' })
  }
  const pledge = db
    .prepare(
      `SELECT p.*, c.created_by AS campaign_owner FROM pledges p
       JOIN campaigns c ON c.id = p.campaign_id WHERE p.id = ?`,
    )
    .get(id)
  if (!pledge) return res.status(404).json({ error: 'Pledge not found.' })

  const allowed =
    req.user.role === 'admin' ||
    (req.user.role === 'organization' && pledge.campaign_owner === req.user.id)
  if (!allowed) {
    return res.status(403).json({ error: 'Only the organization running this call or an admin can deliver it.' })
  }
  if (pledge.status === 'delivered') {
    return res.status(409).json({ error: 'This pledge has already been delivered.' })
  }

  const recipientId = Number((req.body ?? {}).recipientId)
  if (!Number.isInteger(recipientId) || recipientId < 1) {
    return res.status(400).json({ error: 'Choose a recipient account.' })
  }
  const recipient = db.prepare('SELECT id, role FROM users WHERE id = ?').get(recipientId)
  if (!recipient || recipient.role !== 'recipient') {
    return res.status(400).json({ error: 'Choose a recipient account.' })
  }

  db.prepare(
    "UPDATE pledges SET status = 'delivered', recipient_id = ?, delivered_at = datetime('now') WHERE id = ?",
  ).run(recipientId, id)

  const row = loadPledge(id)
  res.json({ pledge: toPledge(row) })
})

/** Recipient accounts that an Organization or Admin can choose when delivering a pledge. */
app.get('/api/users/recipients', requireUser, (req, res) => {
  if (req.user.role !== 'organization' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only organizations and admins can list recipients.' })
  }
  const rows = db
    .prepare("SELECT id, name, email FROM users WHERE role = 'recipient' ORDER BY name")
    .all()
  res.json({ recipients: rows })
})

/* ----------------------------------------------------------------- admin */

app.get('/api/admin/campaigns', requireUser, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can review calls.' })
  }
  const { status } = req.query
  const rows =
    status && CAMPAIGN_STATUSES.includes(String(status))
      ? db
          .prepare(
            `${CAMPAIGN_WITH_OWNER} WHERE c.status = ?
             ORDER BY CASE c.status WHEN 'pending' THEN 0 ELSE 1 END, c.id DESC`,
          )
          .all(String(status))
      : db
          .prepare(
            `${CAMPAIGN_WITH_OWNER}
             ORDER BY CASE c.status WHEN 'pending' THEN 0 ELSE 1 END, c.id DESC`,
          )
          .all()
  res.json({ campaigns: rows.map(toCampaign) })
})

app.patch('/api/admin/campaigns/:id', requireUser, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can review calls.' })
  }
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).json({ error: 'Call not found.' })
  }
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id)
  if (!campaign) return res.status(404).json({ error: 'Call not found.' })

  const body = req.body ?? {}
  const action = String(body.action ?? '')
  const status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : null
  if (!status) {
    return res.status(400).json({ error: 'Choose approve or reject.' })
  }
  const note = String(body.note ?? '').trim()
  if (note.length > 500) {
    return res.status(400).json({ error: 'Review note can be at most 500 characters.' })
  }

  db.prepare(
    "UPDATE campaigns SET status = ?, review_note = ?, reviewed_at = datetime('now'), reviewed_by = ? WHERE id = ?",
  ).run(status, note, req.user.id, id)

  const row = loadCampaign(id)
  res.json({ campaign: toCampaign(row) })
})

app.get('/api/admin/users', requireUser, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can see all accounts.' })
  }
  const rows = db
    .prepare(
      'SELECT id, name, email, organization, role, created_at FROM users ORDER BY role, name',
    )
    .all()
  res.json({
    users: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      organization: row.organization,
      role: row.role,
      createdAt: row.created_at,
    })),
  })
})

/* ---------------------------------------------------------------- static */

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' })
})

// Error handler for malformed JSON bodies and similar request errors
app.use((err, _req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' })
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' })
  }
  next(err)
})

const dist = path.join(root, 'dist')
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next()
    res.sendFile(path.join(dist, 'index.html'))
  })
}

app.use((err, _req, res, _next) => {
  console.error('[server] unexpected error:', err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

app.listen(PORT, () => {
  console.log(`[server] running at http://localhost:${PORT}`)
})
