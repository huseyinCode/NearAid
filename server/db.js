import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { hashPassword } from './auth.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(here, 'data')
mkdirSync(dataDir, { recursive: true })

export const db = new DatabaseSync(path.join(dataDir, 'nearaid.db'))
// Single-file rollback journal (instead of WAL) so the data lives directly in
// nearaid.db and external SQLite viewers never show empty tables.
db.exec('PRAGMA journal_mode = DELETE;')
db.exec('PRAGMA foreign_keys = ON;')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    organization  TEXT NOT NULL DEFAULT '',
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'organization', 'recipient', 'admin')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS campaigns (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    category     TEXT NOT NULL CHECK (category IN ('Campaign', 'Urgent Need', 'Volunteering')),
    title        TEXT NOT NULL,
    summary      TEXT NOT NULL,
    details      TEXT NOT NULL DEFAULT '',
    location     TEXT NOT NULL,
    organization TEXT NOT NULL,
    deadline     TEXT,
    action_label TEXT NOT NULL,
    created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    review_note  TEXT NOT NULL DEFAULT '',
    reviewed_at  TEXT,
    reviewed_by  INTEGER REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS pledges (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id  INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind         TEXT NOT NULL CHECK (kind IN ('donation', 'volunteer')),
    amount       REAL,
    message      TEXT NOT NULL DEFAULT '',
    status       TEXT NOT NULL DEFAULT 'pledged' CHECK (status IN ('pledged', 'delivered')),
    recipient_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    delivered_at TEXT,
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );
`)

/* ---------------------------------------------------------------- migrations */
/* Existing databases were created before roles, review status and pledges. */

function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((col) => col.name === column)
}

if (!hasColumn('users', 'role')) {
  db.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'`)
}
if (!hasColumn('campaigns', 'status')) {
  db.exec(`ALTER TABLE campaigns ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'`)
  // Calls that were already on the board before review existed stay published.
  db.exec(`UPDATE campaigns SET status = 'approved'`)
}
if (!hasColumn('campaigns', 'review_note')) {
  db.exec(`ALTER TABLE campaigns ADD COLUMN review_note TEXT NOT NULL DEFAULT ''`)
}
if (!hasColumn('campaigns', 'reviewed_at')) {
  db.exec(`ALTER TABLE campaigns ADD COLUMN reviewed_at TEXT`)
}
if (!hasColumn('campaigns', 'reviewed_by')) {
  db.exec(`ALTER TABLE campaigns ADD COLUMN reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL`)
}

export const CATEGORIES = ['Campaign', 'Urgent Need', 'Volunteering']
export const ROLES = ['user', 'organization', 'recipient', 'admin']
/** Roles that can be chosen when registering; admin accounts are seeded only. */
export const SIGNUP_ROLES = ['user', 'organization', 'recipient']
export const CAMPAIGN_STATUSES = ['pending', 'approved', 'rejected']

const TONES = {
  Campaign: 'pine',
  'Urgent Need': 'brick',
  Volunteering: 'indigo',
}

const ACTION_LABELS = {
  Campaign: 'Donate',
  'Urgent Need': 'Donate',
  Volunteering: 'Volunteer',
}

export const actionLabelFor = (category) => ACTION_LABELS[category]
export const toneFor = (category) => TONES[category] ?? 'pine'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** Formats a date as `YYYY-MM-DD` in local time. */
export function toIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayIso() {
  const now = new Date()
  return toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12))
}

/** ISO date `offset` days from today (used for seed data). */
function isoFromToday(offset) {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12)
  return toIsoDate(d)
}

/**
 * Turns a deadline into the label shown on the card.
 * Deadlines 7 days away or closer are flagged `urgent` and rendered as a stamp.
 */
export function deadlineInfo(iso) {
  if (!iso) return { label: 'Ongoing', urgent: false, iso: null }
  const [y, m, d] = iso.split('-').map(Number)
  const target = new Date(y, m - 1, d, 12)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const diff = Math.round((target - today) / 86_400_000)

  if (diff < 0) return { label: 'Expired', urgent: true, iso }
  if (diff === 0) return { label: 'Last day', urgent: true, iso }
  if (diff <= 7) return { label: diff === 1 ? '1 day left' : `${diff} days left`, urgent: true, iso }
  return { label: `Until ${d} ${MONTHS[m - 1]}`, urgent: false, iso }
}

/** Maps a database row to the campaign shape the client expects. */
export function toCampaign(row) {
  return {
    id: row.id,
    badge: { label: row.category, tone: toneFor(row.category) },
    date: deadlineInfo(row.deadline),
    title: row.title,
    description: row.summary,
    details: row.details,
    location: row.location,
    organization: row.organization,
    action: { label: row.action_label, href: `/open-call/${row.id}` },
    createdAt: row.created_at,
    status: row.status ?? 'approved',
    reviewNote: row.review_note ?? '',
    createdBy: row.created_by ?? null,
    ...(row.owner_name !== undefined
      ? {
          ownerName: row.owner_name,
          ownerEmail: row.owner_email,
          ownerOrganization: row.owner_organization ?? '',
        }
      : {}),
  }
}

export function toUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    organization: row.organization,
    role: row.role ?? 'user',
  }
}

/** Maps a joined pledge row to the shape the client expects. */
export function toPledge(row) {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    campaignTitle: row.campaign_title ?? '',
    organization: row.organization ?? '',
    campaignStatus: row.campaign_status ?? 'approved',
    donorName: row.donor_name ?? '',
    donorEmail: row.donor_email ?? '',
    kind: row.kind,
    amount: row.amount === null || row.amount === undefined ? null : Number(row.amount),
    message: row.message ?? '',
    status: row.status,
    recipientId: row.recipient_id ?? null,
    recipientName: row.recipient_name ?? null,
    recipientEmail: row.recipient_email ?? null,
    createdAt: row.created_at,
    deliveredAt: row.delivered_at ?? null,
  }
}

const SEED_CAMPAIGNS = [
  {
    category: 'Campaign',
    title: 'Winter Coat and Boot Drive',
    summary:
      'We are collecting new, clean winter coats, boots and scarves, especially for children aged 6–14. Your donations reach families in need within the same week.',
    details:
      'At our collection centre in Kadıköy we sort donations by size every Saturday. We accept new or gently used, washed items, and we pay particular attention to boots with intact soles.\n\nEvery box goes to families on the lists provided by neighbourhood councils. Delivery records are shared on this call’s page at the end of the season.',
    location: 'Istanbul, Kadıköy',
    organization: 'Goodwill Association',
    offset: 16,
    createdByDemo: true,
  },
  {
    category: 'Urgent Need',
    title: 'Heating Support in the Earthquake Region',
    summary:
      '120 families living in container cities need electric heaters, blankets and fuel support. Logistics are coordinated by our volunteer team in the region.',
    details:
      'We aim to reach 120 households with one electric heater and two blankets each before the winter gets harsher. The local power grid safely runs low-wattage devices, so we collect your donations in cash and buy the heaters from local businesses.\n\nShipments leave our warehouse in Antakya every Tuesday. The distribution list is agreed with the container-city management.',
    location: 'Hatay, Antakya',
    organization: 'Regional Solidarity Cooperative',
    offset: 3,
  },
  {
    category: 'Volunteering',
    title: 'Weekend Food Distribution Volunteers',
    summary:
      'We are looking for volunteers who can drive and help organise the warehouse for the Saturday morning food-box distribution.',
    details:
      'We meet at the warehouse in Çankaya every Saturday at 08:30. We load the boxes into vehicles and deliver them together to the listed addresses. A shift takes about three hours.\n\nWe also need volunteers who can join with their own car; licence and vehicle registration details are collected during the application. No experience needed — a team lead stays with you on your first day.',
    location: 'Ankara, Çankaya',
    organization: 'Bread on the Tab',
    offset: 9,
  },
  {
    category: 'Campaign',
    title: 'A Book Library for Village Schools',
    summary:
      'We are aiming for 2,000 books to set up a library in three village schools. You can ship gently used children’s and young adult books to our collection centre.',
    details:
      'In three village schools in Odunpazarı we are turning classroom shelves into a real library. We need novels, short stories, science and nature books suitable for ages 7–15. Textbooks and worn-out books are not accepted.\n\nAfter the books are on the shelves we assign a reading-hour volunteer to each school. The donation list and shipping address are shared by email after you apply.',
    location: 'Eskişehir, Odunpazarı',
    organization: 'Villages with Books Initiative',
    offset: 24,
  },
  {
    category: 'Urgent Need',
    title: 'Transport Support for Dialysis Patients',
    summary:
      'We provide transport and escort support for patients who have to travel to the dialysis centre three days a week.',
    details:
      'We are seeking shuttle support for the morning sessions of 14 patients living in Buca who cannot get to the centre on their own. Patients must be at the centre at the same hours three days a week.\n\nDonations go directly to the contracted transport cooperative, and the monthly trip log is published on the call’s page. Volunteers who would like to join as escorts are welcome on the team too.',
    location: 'Izmir, Buca',
    organization: 'Life Bridge Foundation',
    offset: 7,
  },
  {
    category: 'Volunteering',
    title: 'Food and Care for Street Animals',
    summary:
      'We are looking for teammates to help with the regular upkeep of feeding points in our neighbourhood and the weekly food supply. No experience needed; equipment and guidance are provided by us.',
    details:
      'We follow 11 feeding points in Nilüfer on a weekly rota. Volunteers take turns visiting the points, refill food and water bowls, and notify the team when a spay/neuter case needs attention.\n\nGloves, food and transport support are provided by us. One hour a week is enough; during exam periods we update the rota together.',
    location: 'Bursa, Nilüfer',
    organization: 'Pawed Friends Collective',
    offset: null,
  },
  {
    category: 'Campaign',
    title: 'Scholarship Fund for University Students',
    summary:
      'We will provide monthly transport and housing support to 25 university students facing financial hardship. The entire fund is overseen by an independent audit board.',
    details:
      'This term we aim to provide a monthly transport card and housing contribution to 25 students. Students are identified through referrals from their universities’ social support offices; we do not collect applications directly.\n\nEvery contribution to the fund is tracked in a separate account. At the end of the term the independent audit report and a student-by-student spending breakdown are shared on the call’s page.',
    location: 'Nationwide, Türkiye',
    organization: 'Future Scholarship Network',
    offset: 20,
  },
  {
    category: 'Volunteering',
    title: 'Digital Literacy Mentoring',
    summary:
      'We are looking for mentors who can spare two hours a week to teach basic computer and internet skills to participants over 40.',
    details:
      'In workshops held at neighbourhood culture centres we teach over-40 participants email, safe internet use and basic office applications. Sessions can be in person or online.\n\nWe ask mentors to spare two hours a week and to commit for at least one term (8 weeks). The syllabus and materials are prepared by us.',
    location: 'Online / Istanbul',
    organization: 'Digital Generations',
    offset: 14,
  },
  {
    category: 'Urgent Need',
    title: 'Baby Nappies and Formula Support',
    summary:
      'A two-week stock of nappies and formula for 18 babies staying at the temporary shelter must be completed urgently.',
    details:
      'The temporary shelter in Şahinbey is home to 18 babies aged 0–12 months. Our stock of nappies, formula and bottles will run out within two days.\n\nWe only accept sealed products with a long shelf life. Every package that reaches the shelter is logged the same day and the stock level is updated on the call’s page.',
    location: 'Gaziantep, Şahinbey',
    organization: 'New Life Solidarity',
    offset: 0,
  },
]

const DEMO_EMAIL = 'demo@nearaid.org'
const DEMO_PASSWORD = 'demo1234'
const ADMIN_EMAIL = 'admin@nearaid.org'
const ADMIN_PASSWORD = 'admin1234'
const DONOR_EMAIL = 'donor@nearaid.org'
const DONOR_PASSWORD = 'donor1234'
const RECIPIENT_EMAIL = 'recipient@nearaid.org'
const RECIPIENT_PASSWORD = 'recipient1234'

/** One demo account per role, created on first start (missing ones are added). */
export const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    name: 'NearAid Admin',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    organization: '',
    role: 'admin',
  },
  {
    label: 'Organization',
    name: 'Deniz Yilmaz',
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    organization: 'Goodwill Association',
    role: 'organization',
  },
  {
    label: 'User',
    name: 'Elif Kaya',
    email: DONOR_EMAIL,
    password: DONOR_PASSWORD,
    organization: '',
    role: 'user',
  },
  {
    label: 'Recipient',
    name: 'Mehmet Demir',
    email: RECIPIENT_EMAIL,
    password: RECIPIENT_PASSWORD,
    organization: '',
    role: 'recipient',
  },
]

function seedAccounts() {
  let demoId = db.prepare('SELECT id FROM users WHERE email = ?').get(DEMO_EMAIL)?.id

  for (const account of DEMO_ACCOUNTS) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(account.email)
    if (existing) {
      if (account.email === DEMO_EMAIL) demoId = existing.id
      continue
    }
    const result = db
      .prepare(
        'INSERT INTO users (name, email, password_hash, organization, role) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        account.name,
        account.email,
        hashPassword(account.password),
        account.organization,
        account.role,
      )
    if (account.email === DEMO_EMAIL) demoId = Number(result.lastInsertRowid)
    console.log(
      `[db] demo account created: ${account.email} / ${account.password} (${account.role})`,
    )
  }

  // The demo account owns the Winter Coat seed call, so it is an organization.
  if (demoId) {
    db.prepare(
      `UPDATE users
       SET role = 'organization',
           organization = CASE WHEN organization = '' THEN 'Goodwill Association' ELSE organization END
       WHERE id = ?`,
    ).run(demoId)
  }

  return demoId
}

function seedPledges() {
  const pledgeCount = db.prepare('SELECT COUNT(*) AS n FROM pledges').get().n
  if (pledgeCount > 0) return

  const campaign = db
    .prepare("SELECT id, category FROM campaigns WHERE status = 'approved' ORDER BY id LIMIT 1")
    .get()
  if (!campaign) return

  const donor = db.prepare('SELECT id FROM users WHERE email = ?').get(DONOR_EMAIL)
  const recipient = db.prepare('SELECT id FROM users WHERE email = ?').get(RECIPIENT_EMAIL)
  if (!donor || !recipient) return

  const kind = campaign.category === 'Volunteering' ? 'volunteer' : 'donation'
  const insert = db.prepare(`
    INSERT INTO pledges (campaign_id, user_id, kind, amount, message, status, recipient_id, delivered_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  insert.run(
    campaign.id,
    donor.id,
    kind,
    kind === 'donation' ? 500 : null,
    'Happy to support this call. Please let me know if you need anything else.',
    'pledged',
    null,
    null,
    new Date(Date.now() - 86_400_000).toISOString().slice(0, 19).replace('T', ' '),
  )
  insert.run(
    campaign.id,
    donor.id,
    kind,
    kind === 'donation' ? 300 : null,
    'Thank you for organising this.',
    'delivered',
    recipient.id,
    new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 19).replace('T', ' '),
    new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 19).replace('T', ' '),
  )
  console.log('[db] sample pledges added')
}

/** Seeds the demo accounts and sample calls when the database is empty. */
export function seedIfEmpty() {
  const demoId = seedAccounts()

  const campaignCount = db.prepare('SELECT COUNT(*) AS n FROM campaigns').get().n
  if (campaignCount === 0) {
    const insert = db.prepare(`
      INSERT INTO campaigns (category, title, summary, details, location, organization, deadline, action_label, created_by, status, reviewed_at, reviewed_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', datetime('now'), ?)
    `)
    const admin = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL)

    for (const c of SEED_CAMPAIGNS) {
      insert.run(
        c.category,
        c.title,
        c.summary,
        c.details,
        c.location,
        c.organization,
        c.offset === null ? null : isoFromToday(c.offset),
        actionLabelFor(c.category),
        c.createdByDemo ? demoId : null,
        admin?.id ?? null,
      )
    }
    console.log(`[db] ${SEED_CAMPAIGNS.length} sample calls added`)
  }

  seedPledges()
}

export const DEMO_ACCOUNT = { email: DEMO_EMAIL, password: DEMO_PASSWORD }
