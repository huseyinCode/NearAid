import express from 'express'
import { existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CATEGORIES,
  actionLabelFor,
  db,
  seedIfEmpty,
  toCampaign,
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
  const { name = '', email = '', password = '', organization = '' } = req.body ?? {}
  const cleanName = String(name).trim()
  const cleanEmail = String(email).trim().toLowerCase()
  const cleanOrg = String(organization).trim()

  if (cleanName.length < 2 || cleanName.length > 60) {
    return res.status(400).json({ error: 'Full name must be between 2 and 60 characters.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Enter a valid email address.' })
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  }
  if (cleanOrg.length > 80) {
    return res.status(400).json({ error: 'Organization name can be at most 80 characters.' })
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail)
  if (existing) {
    return res.status(409).json({ error: 'An account with this email address already exists.' })
  }

  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, organization) VALUES (?, ?, ?, ?)')
    .run(cleanName, cleanEmail, hashPassword(String(password)), cleanOrg)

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

app.get('/api/campaigns', (req, res) => {
  const { category } = req.query
  let rows
  if (category && CATEGORIES.includes(String(category))) {
    rows = db.prepare('SELECT * FROM campaigns WHERE category = ? ORDER BY id').all(String(category))
  } else {
    rows = db.prepare('SELECT * FROM campaigns ORDER BY id').all()
  }
  res.json({ campaigns: rows.map(toCampaign) })
})

app.get('/api/campaigns/:id', (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).json({ error: 'Call not found.' })
  }
  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ error: 'Call not found.' })
  res.json({ campaign: toCampaign(row) })
})

app.post('/api/campaigns', requireUser, (req, res) => {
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
      `INSERT INTO campaigns (category, title, summary, details, location, organization, deadline, action_label, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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

  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(Number(result.lastInsertRowid))
  res.status(201).json({ campaign: toCampaign(row) })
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
