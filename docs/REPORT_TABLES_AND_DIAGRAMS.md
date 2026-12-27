# NearAid — Report Tables and Diagrams

Everything in this file is written to be copied straight into a project report.
Diagrams are [Mermaid](https://mermaid.js.org/): they render on GitHub, in VS
Code with a Mermaid extension, in Obsidian/Notion, and on
<https://mermaid.live> (paste the code block there and export as PNG/SVG for
Word or PDF). Every table is in Markdown; paste into Word and convert to a
table.

All content reflects the **current code** (`server/db.js`, `server/index.js`,
`src/App.tsx` and the page components).

## Contents

| # | Item | Suggested report section |
| --- | --- | --- |
| 1 | Technology stack | Materials & Methods / Implementation |
| 2 | System architecture diagram | System Design |
| 3 | Use case diagram + actor table | Requirements / Analysis |
| 4 | Site map / navigation diagram + page table | System Design |
| 5 | Campaign status state diagram | System Design |
| 6 | Flowchart: confirmation stage (core workflow) | System Design / Implementation |
| 7 | Flowchart: registration and login | System Design |
| 8 | Flowchart: pledge and delivery | System Design |
| 9 | Sequence diagram: submit and confirm a call | System Design |
| 10 | Sequence diagram: login and session check | System Design |
| 11 | Sequence diagram: pledge, deliver, receive | System Design |
| 12 | ER diagram | Database Design |
| 13 | Data dictionary (column-level tables) | Database Design |
| 14 | Relationships and referential actions | Database Design |
| 15 | Enumerated values | Database Design |
| 16 | Data-flow diagram: context (Level 0) | Analysis / System Design |
| 17 | Data-flow diagram: Level 1 | Analysis / System Design |
| 18 | API endpoint table | Implementation |
| 19 | Validation rules table | Implementation / Testing |
| 20 | Role permission matrix | Requirements / Security |
| 21 | Frontend modules and components | Implementation |
| 22 | Backend modules | Implementation |
| 23 | Test cases | Testing |
| 24 | Demo accounts, environment variables, npm scripts | Appendix |

---

## 1. Technology stack

**Table 1 — Technologies used**

| Layer | Technology | Version (package.json) | Role in the project |
| --- | --- | --- | --- |
| UI library | React | ^19.1.1 | Builds every page from reusable components |
| Language | TypeScript | ~5.9.3 | Typed JavaScript for `src/` and API shapes |
| Styling | Tailwind CSS (+ `@tailwindcss/vite`) | ^4.1.14 | Utility-class styling; custom theme tokens in `src/index.css` |
| Routing | React Router (`react-router-dom`) | ^7.18.7 | Client-side URL routing without page reloads |
| Build tool / dev server | Vite (+ `@vitejs/plugin-react`) | ^7.1.7 | Dev server with `/api` proxy; production bundling into `dist/` |
| Web server | Express | ^5.3.0 | REST API and static hosting of the built frontend |
| Runtime | Node.js (22.5+) | — | Runs the backend; built-in `node:sqlite` module |
| Database | SQLite (`node:sqlite`) | built-in | Single-file relational database `server/data/nearaid.db` |
| Password hashing | `node:crypto` (`scryptSync`, `timingSafeEqual`) | built-in | Salted one-way password hashes |
| Session transport | HTTP cookie `na_session` | — | `HttpOnly; SameSite=Lax; Max-Age=7 days` (`Secure` in production) |
| Fonts | Archivo, Bricolage Grotesque | Google Fonts | Body and display typography |

**Table 2 — Development vs. production**

| Aspect | Development (`npm run dev` + `npm run server`) | Production (`npm run build` + `npm start`) |
| --- | --- | --- |
| Frontend served by | Vite on port 5173 | Express on port 3001 (from `dist/`) |
| API served by | Express on port 3001 | Express on port 3001 |
| `/api` requests | Proxied by Vite to 3001 (`vite.config.ts`) | Same origin, no proxy |
| Refresh on `/admin` | Vite fallback | Express sends `dist/index.html` for unknown GET paths |
| Type checking | Editor / `tsc -b` | `tsc -b` runs as part of `npm run build` |

---

## 2. System architecture

```mermaid
flowchart TB
    subgraph Client["Client — web browser"]
        UI["React pages & components<br/>(src/pages, src/components)"]
        ROUTER["React Router<br/>src/App.tsx"]
        AUTHCTX["AuthContext<br/>current user state"]
        APIWRAP["api() fetch wrapper<br/>src/lib/api.ts"]
        ROUTER --> UI
        UI --> AUTHCTX
        UI --> APIWRAP
        AUTHCTX --> APIWRAP
    end

    subgraph Server["Node.js + Express — server/index.js"]
        MW["express.json body parser<br/>API_DELAY_MS middleware"]
        SESS["Session check<br/>currentUser / requireUser"]
        ROUTES["REST route handlers<br/>/api/auth, /api/campaigns,<br/>/api/pledges, /api/users, /api/admin"]
        HELPERS["auth.js:<br/>hashPassword, verifyPassword,<br/>parseCookies, sessionCookie"]
        DBLAYER["db.js:<br/>schema, migrations, seed,<br/>toUser / toCampaign / toPledge"]
        STATIC["Static hosting of dist/<br/>+ SPA fallback"]
        MW --> SESS --> ROUTES
        ROUTES --> DBLAYER
        ROUTES --> HELPERS
        SESS --> DBLAYER
    end

    subgraph Storage["Storage"]
        DB[("SQLite file<br/>server/data/nearaid.db<br/>users, sessions, campaigns, pledges")]
        DIST["Built frontend<br/>dist/"]
    end

    APIWRAP -- "HTTP + JSON, cookie na_session" --> MW
    ROUTES -- "JSON responses" --> APIWRAP
    DBLAYER -- "SQL via node:sqlite" --> DB
    STATIC --> DIST
    Client -- "GET page files" --> STATIC
```

**Table 3 — Communication between components**

| From | To | Protocol / format | Example |
| --- | --- | --- | --- |
| Browser | Express | HTTPS/HTTP, JSON bodies, session cookie | `POST /api/campaigns` with `{ category, title, … }` |
| Express | SQLite | SQL statements via `db.prepare(...).get/all/run` | `SELECT * FROM campaigns WHERE status = 'approved'` |
| Express | Browser | JSON | `{ "campaign": { "id": 11, "status": "pending", … } }` |
| Express error handler | Browser | JSON + HTTP status | `400 { "error": "…", "errors": ["…"] }` |

---

## 3. Use cases

```mermaid
flowchart LR
    GUEST(("Guest"))
    USER(("User"))
    ORG(("Organization"))
    REC(("Recipient"))
    ADMIN(("Admin"))

    subgraph System["NearAid platform"]
        UC1(["Browse approved calls on the board"])
        UC2(["Filter calls by type"])
        UC3(["View a call's detail page"])
        UC4(["Register an account"])
        UC5(["Log in / log out"])
        UC6(["Pledge a donation or volunteer sign-up"])
        UC7(["Track own pledges"])
        UC8(["Submit a call for confirmation"])
        UC9(["Track own calls and review notes"])
        UC10(["Deliver a pledge to a recipient"])
        UC11(["View aid received"])
        UC12(["Sign in on the admin page"])
        UC13(["Review pending calls: Approve or Reject"])
        UC14(["View registered accounts"])
    end

    GUEST --> UC1
    GUEST --> UC2
    GUEST --> UC3
    GUEST --> UC4
    GUEST --> UC5
    GUEST --> UC12

    USER --> UC1
    USER --> UC2
    USER --> UC3
    USER --> UC6
    USER --> UC7

    ORG --> UC1
    ORG --> UC2
    ORG --> UC3
    ORG --> UC8
    ORG --> UC9
    ORG --> UC10

    REC --> UC1
    REC --> UC3
    REC --> UC11

    ADMIN --> UC12
    ADMIN --> UC13
    ADMIN --> UC14
    ADMIN --> UC10
```

**Table 4 — Actors and responsibilities**

| Actor | How the account is created | Main capabilities | Landing page after login |
| --- | --- | --- | --- |
| **Guest** | — | Read the public board and call pages; register; log in; use the admin sign-in form at `/admin` | — |
| **User** | Self-registration (`role = user`) | Pledge a donation (Campaign / Urgent Need) or sign up to volunteer (Volunteering) on **approved** calls; see own pledges | `/dashboard` ("Your pledges") |
| **Organization** | Self-registration (`role = organization`, organization name required) | Submit calls (they start as **pending**); track their status and admin notes; see and deliver pledges on own calls to a recipient | `/dashboard` ("Organization desk") |
| **Recipient** | Self-registration (`role = recipient`) | See pledges marked as delivered to them | `/dashboard` ("Recipient desk") |
| **Admin** | Seeded account `admin@nearaid.org` only (cannot self-register) | Open `/admin` by URL, sign in on the page, approve or reject pending calls with an optional review note, view all accounts, mark any pledge delivered | `/admin` ("Call confirmations") |

---

## 4. Site map and pages

```mermaid
flowchart TD
    ROOT["Public site layout<br/>SiteHeader + Outlet + SiteFooter"]
    ROOT --> HOME["/ — Board (HomePage)"]
    ROOT --> HOW["/how-it-works (HowItWorksPage)"]
    ROOT --> INST["/institutions (InstitutionsPage)"]
    ROOT --> DETAIL["/open-call/:id — Call detail (CampaignDetailPage)"]
    ROOT --> LOGIN["/login (LoginPage)"]
    ROOT --> REG["/register (RegisterPage)"]
    ROOT --> NEWCALL["/open-call — Submit a call<br/>(NewCampaignPage, requires login)"]
    ROOT --> DASH["/dashboard — Role desk<br/>(DashboardPage, requires login)"]
    ROOT --> ACCT["/account — Your calls<br/>(AccountPage, requires login)"]
    ROOT --> ADMIN["/admin — Admin sign-in / confirmation queue<br/>(AdminPage, URL only, no site link)"]
    ROOT --> NF["* — 404 (NotFoundPage)"]

    LOGIN -. "admin logs in without ?next" .-> ADMIN
    DETAIL -. "approved call" .-> HOME
    DASH -. "admin role" .-> ADMIN
```

**Table 5 — Pages / routes**

| URL | Component | Access control | Main purpose |
| --- | --- | --- | --- |
| `/` | `HomePage` | Public | Board of **approved** calls; type filter; urgent-this-week count |
| `/open-call/:id` | `CampaignDetailPage` | Public for approved calls; non-approved visible only to owner organization and admin (others get "not on the board" 404 view) | Call details and action strip: pledge form (User), status banner (owner/admin), manage link |
| `/open-call` | `NewCampaignPage` | `RequireAuth`; only organization role can see the form | Submit a call → stored as pending → "Submitted for confirmation" message |
| `/login` | `LoginPage` | Public | Email + password login; demo account fill buttons; safe `?next=` redirect |
| `/register` | `RegisterPage` | Public | Create User, Organization or Recipient account with per-field validation |
| `/account` | `AccountPage` | `RequireAuth` | Organization's own calls with Pending / Approved / Rejected stamps and review note |
| `/dashboard` | `DashboardPage` | `RequireAuth` | User: My pledges · Organization: My calls + Pledges to deliver · Recipient: Aid received; admin is redirected to `/admin` |
| `/admin` | `AdminPage` | URL only, no navigation link; page shows its own admin sign-in form when nobody is signed in as admin | Confirmation queue of pending calls with full details, submitter info, card preview, review note, Approve / Reject; read-only Accounts table |
| `/how-it-works` | `HowItWorksPage` | Public | Static 3-step explanation |
| `/institutions` | `InstitutionsPage` | Public | Organizations on the board with open-call counts |
| `*` | `NotFoundPage` | Public | 404 |

---

## 5. Campaign confirmation lifecycle (state diagram)

```mermaid
stateDiagram-v2
    [*] --> pending : Organization submits the form (POST /api/campaigns)
    pending --> approved : Admin clicks "Approve and publish"
    pending --> rejected : Admin clicks "Reject" with optional note
    approved --> [*] : Published on board, pledging open
    rejected --> [*] : Hidden but kept for the record
    note right of pending
        Hidden from the public board and public detail page.
        Visible to the owning organization in /account, /dashboard
        and on the call page. Listed in the admin confirmation queue.
    end note
    note right of approved
        Listed by GET /api/campaigns and reachable at /open-call/:id.
        Users can pledge donations or volunteer sign-ups.
    end note
    note right of rejected
        Hidden from the public board (404 for other visitors).
        review_note is shown to the owning organization.
    end note
```

The seeded sample calls are inserted directly with status `approved`
(`server/db.js`, `seedIfEmpty`). The admin page's queue only lists `pending`
calls; the `PATCH /api/admin/campaigns/:id` endpoint itself does not restrict
the transition by current status, so a call can also be switched between
`approved` and `rejected` by an admin API call.

---

## 6. Flowchart — confirmation stage (core workflow)

```mermaid
flowchart TD
    A["Organization opens /open-call"] --> B["Fills type, title, summary,<br/>details, location, deadline, organization"]
    B --> C{"Client validation<br/>(title ≥ 6, summary ≥ 20,<br/>location ≥ 2, deadline ≥ today)"}
    C -- "errors" --> B
    C -- "ok" --> D["POST /api/campaigns"]
    D --> E{"Server validation<br/>(role organization?<br/>all length rules?)"}
    E -- "no" --> F["400 with error list<br/>shown in red alert"]
    F --> B
    E -- "yes" --> G[("INSERT campaign<br/>status = 'pending'")]
    G --> H["NewCampaignPage shows<br/>'Submitted for confirmation —<br/>Your call is waiting for review'"]
    H --> I["Organization checks /account or /dashboard:<br/>stamp 'Pending review', not on board"]
    G --> J["Admin types /admin in the address bar"]
    J --> K{"Signed in as admin?"}
    K -- "no" --> L["AdminLogin form on /admin<br/>(email + password)"]
    L --> M{"login() returns role = admin?"}
    M -- "no" --> N["'This account does not have admin access.'"]
    M -- "yes" --> O["AdminReview"]
    K -- "yes" --> O
    O --> P["GET /api/admin/campaigns?status=pending<br/>+ GET /api/admin/users"]
    P --> Q["PendingCallCard: full details,<br/>submitter info, CardView preview,<br/>optional review note"]
    Q --> R{"Admin decision"}
    R -- "Approve and publish" --> S["PATCH /api/admin/campaigns/:id<br/>{action:'approve', note}"]
    R -- "Reject" --> T["PATCH /api/admin/campaigns/:id<br/>{action:'reject', note}"]
    S --> U[("status='approved',<br/>reviewed_at, reviewed_by")]
    T --> V[("status='rejected',<br/>review_note, reviewed_at, reviewed_by")]
    U --> W["Card removed from pending queue;<br/>call appears on public board and /open-call/:id"]
    V --> X["Card removed from pending queue;<br/>call stays hidden; note shown to organization"]
```

---

## 7. Flowchart — registration and login

```mermaid
flowchart TD
    subgraph Register["Registration (/register)"]
        R1["Choose role: User / Organization / Recipient"] --> R2["Fill name, organization, email,<br/>password, confirm password"]
        R2 --> R3{"Local validation"}
        R3 -- "invalid" --> R2
        R3 -- "valid" --> R4["POST /api/auth/register"]
        R4 --> R5{"Server checks:<br/>role in SIGNUP_ROLES, name 2–60,<br/>email format, password ≥ 8,<br/>org ≥ 2 for organization, ≤ 80;<br/>email not taken"}
        R5 -- "fail" --> R6["400/409 message in alert box"]
        R6 --> R2
        R5 -- "pass" --> R7[("INSERT users with<br/>scrypt salt:hash password")]
        R7 --> R8["INSERT sessions row +<br/>Set-Cookie na_session"]
        R8 --> R9["AuthContext user set → navigate /dashboard"]
    end

    subgraph Login["Login (/login)"]
        L1["Email + password"] --> L2["POST /api/auth/login"]
        L2 --> L3{"User found and<br/>verifyPassword true?"}
        L3 -- "no" --> L4["401 'Incorrect email or password.'"]
        L3 -- "yes" --> L5["INSERT sessions row +<br/>Set-Cookie na_session"]
        L5 --> L6{"role = admin and no ?next?"}
        L6 -- "yes" --> L7["Navigate /admin"]
        L6 -- "no" --> L8["Navigate ?next (safe in-site path) or /"]
    end
```

---

## 8. Flowchart — pledge and delivery

```mermaid
flowchart TD
    A["User opens an approved call page"] --> B{"Logged in as User?"}
    B -- "guest" --> C["Link: Log in to donate/volunteer<br/>/login?next=/open-call/:id"]
    B -- "other role" --> D["Message: only User accounts can pledge"]
    B -- "User" --> E["Click Donate / Volunteer"]
    E --> F["Form: amount (₺) for donations,<br/>optional message (≤ 500)"]
    F --> G{"Amount > 0 and ≤ 1,000,000<br/>(donations only)"}
    G -- "no" --> F
    G -- "yes" --> H["POST /api/campaigns/:id/pledges"]
    H --> I{"Call approved? role = user?"}
    I -- "no" --> J["403/404 error shown in form"]
    I -- "yes" --> K[("INSERT pledges:<br/>kind donation/volunteer,<br/>status 'pledged'")]
    K --> L["Thank-you message + link to /dashboard"]
    K --> M["Organization /dashboard → 'Pledges to deliver'"]
    M --> N["Pick recipient account<br/>from GET /api/users/recipients"]
    N --> O["PATCH /api/pledges/:id/deliver {recipientId}"]
    O --> P{"Admin or owner organization?<br/>pledge still 'pledged'?<br/>target role = recipient?"}
    P -- "no" --> Q["403 / 409 / 400 error"]
    P -- "yes" --> R[("status='delivered',<br/>recipient_id, delivered_at")]
    R --> S["Recipient /dashboard →<br/>GET /api/pledges/received shows aid"]
    S --> T["User /dashboard →<br/>'My pledges' shows Delivered + recipient"]
```

---

## 9. Sequence diagram — submit and confirm a call

```mermaid
sequenceDiagram
    autonumber
    actor Org as Organization (browser)
    participant Page as NewCampaignPage
    participant API as Express API
    participant DB as SQLite
    actor Admin as Admin (browser)
    participant AdminPage as AdminPage
    participant Acct as AccountPage

    Org->>Page: fill form, click "Submit for review"
    Page->>Page: validate fields
    Page->>API: POST /api/campaigns (cookie na_session)
    API->>DB: SELECT user from sessions (requireUser)
    DB-->>API: role = organization
    API->>API: validate body fields
    API->>DB: INSERT campaign (status = 'pending')
    DB-->>API: new row id
    API-->>Page: 201 { campaign: { status: 'pending', ... } }
    Page-->>Org: show "Submitted for confirmation" screen

    Org->>Acct: open /account
    Acct->>API: GET /api/campaigns/mine
    API->>DB: SELECT campaigns WHERE created_by = user.id
    DB-->>API: rows incl. pending
    API-->>Acct: { campaigns: [...] }
    Acct-->>Org: "Pending review" stamp

    Note over Admin,API: Public board GET /api/campaigns returns approved only;<br/>GET /api/campaigns/:id answers 404 for non-approved to others.

    Admin->>AdminPage: open /admin (typed URL)
    AdminPage->>API: GET /api/auth/me
    API-->>AdminPage: { user: null }
    AdminPage-->>Admin: admin sign-in form
    Admin->>AdminPage: email + password → Sign in as admin
    AdminPage->>API: POST /api/auth/login
    API->>DB: find user, verifyPassword
    API->>DB: INSERT session
    API-->>AdminPage: 200 { user: role admin } + Set-Cookie
    AdminPage->>API: GET /api/admin/campaigns?status=pending
    AdminPage->>API: GET /api/admin/users
    API->>DB: SELECT campaigns JOIN owner, SELECT users
    API-->>AdminPage: pending campaigns + users
    AdminPage-->>Admin: PendingCallCard (details, submitter, CardView preview)

    Admin->>AdminPage: optional note, click "Approve and publish"
    AdminPage->>API: PATCH /api/admin/campaigns/:id { action:'approve', note }
    API->>DB: UPDATE campaigns SET status='approved', review_note, reviewed_at, reviewed_by
    API-->>AdminPage: 200 { campaign: status approved }
    AdminPage-->>Admin: remove card, announce "approved and is now on the board"
```

For **Reject**, the final steps are identical with `action: 'reject'`; the
status becomes `rejected`, the note is stored in `review_note`, and the
organization sees the note on `/account`, `/dashboard` and the call page.

---

## 10. Sequence diagram — login and session check

```mermaid
sequenceDiagram
    autonumber
    actor Person as Visitor
    participant App as AuthProvider (React)
    participant Page as LoginPage
    participant API as Express API
    participant DB as SQLite

    App->>API: GET /api/auth/me (cookie na_session?)
    API->>DB: SELECT session JOIN user WHERE token = ? AND expires_at > now
    DB-->>API: row or none
    API-->>App: { user: User | null }
    App->>App: store user, ready = true

    Person->>Page: enter email + password, click Log in
    Page->>Page: check non-empty
    Page->>App: login(email, password)
    App->>API: POST /api/auth/login { email, password }
    API->>DB: SELECT * FROM users WHERE email = ?
    API->>API: verifyPassword(password, password_hash)
    alt valid
        API->>DB: INSERT INTO sessions (token, user_id, expires_at)
        API-->>App: 200 { user } + Set-Cookie na_session (HttpOnly, SameSite=Lax)
        App->>App: setUser(user)
        App-->>Page: user
        Page->>Page: navigate(admin ? '/admin' : target)
    else invalid
        API-->>App: 401 { error: "Incorrect email or password." }
        App-->>Page: throw ApiError
        Page-->>Person: red error box
    end

    Person->>Page: Log out
    Page->>API: POST /api/auth/logout (cookie)
    API->>DB: DELETE FROM sessions WHERE token = ?
    API-->>Page: Set-Cookie na_session Max-Age=0
```

---

## 11. Sequence diagram — pledge, deliver, receive

```mermaid
sequenceDiagram
    autonumber
    actor U as User (browser)
    participant Detail as CampaignDetailPage
    participant API as Express API
    participant DB as SQLite
    actor O as Organization (browser)
    participant Dash as DashboardPage
    actor R as Recipient (browser)

    U->>Detail: open /open-call/:id (approved)
    U->>Detail: click Donate / Volunteer
    Detail->>Detail: show form (amount for donations, message)
    U->>Detail: submit pledge
    Detail->>API: POST /api/campaigns/:id/pledges { amount?, message }
    API->>API: requireUser, role must be 'user'
    API->>DB: SELECT campaign; must exist and status = 'approved'
    API->>API: validate amount (>0, ≤1,000,000) and message (≤500)
    API->>DB: INSERT pledge (kind from category, status 'pledged')
    API-->>Detail: 201 { pledge }
    Detail-->>U: thank-you message

    O->>Dash: open /dashboard
    Dash->>API: GET /api/campaigns/mine
    Dash->>API: GET /api/pledges/manage
    Dash->>API: GET /api/users/recipients
    API-->>Dash: own calls, pledges on own calls, recipient accounts
    O->>Dash: choose recipient, click "Mark as delivered"
    Dash->>API: PATCH /api/pledges/:id/deliver { recipientId }
    API->>DB: SELECT pledge + campaign owner
    API->>API: allow if admin or owning organization;<br/>not already delivered; target role = recipient
    API->>DB: UPDATE pledge SET status='delivered', recipient_id, delivered_at
    API-->>Dash: 200 { pledge }
    Dash-->>O: updated "Delivered to …" badge

    R->>Dash: open /dashboard
    Dash->>API: GET /api/pledges/received
    API->>DB: SELECT pledges WHERE recipient_id = R AND status='delivered'
    API-->>Dash: { pledges }
    Dash-->>R: "Aid received" list

    U->>Dash: open /dashboard
    Dash->>API: GET /api/pledges/mine
    API-->>Dash: own pledges incl. recipient and delivered date
```

---

## 12. Entity–Relationship diagram

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "has (ON DELETE CASCADE)"
    USERS |o--o{ CAMPAIGNS : "submits as created_by (ON DELETE SET NULL)"
    USERS |o--o{ CAMPAIGNS : "reviews as reviewed_by (ON DELETE SET NULL)"
    USERS ||--o{ PLEDGES : "makes as user_id (ON DELETE CASCADE)"
    USERS |o--o{ PLEDGES : "receives as recipient_id (ON DELETE SET NULL)"
    CAMPAIGNS ||--o{ PLEDGES : "receives (ON DELETE CASCADE)"

    USERS {
        INTEGER id PK "AUTOINCREMENT"
        TEXT name "NOT NULL"
        TEXT email UK "NOT NULL, UNIQUE, COLLATE NOCASE"
        TEXT password_hash "NOT NULL, scrypt salt:hash"
        TEXT organization "NOT NULL, DEFAULT ''"
        TEXT role "NOT NULL, DEFAULT 'user', CHECK user|organization|recipient|admin"
        TEXT created_at "NOT NULL, datetime('now') UTC"
    }

    SESSIONS {
        TEXT token PK "random 32-byte hex, HttpOnly cookie na_session"
        INTEGER user_id FK "NOT NULL -> USERS.id"
        INTEGER expires_at "NOT NULL, Unix ms, now + 7 days"
    }

    CAMPAIGNS {
        INTEGER id PK "AUTOINCREMENT"
        TEXT category "NOT NULL, CHECK Campaign|Urgent Need|Volunteering"
        TEXT title "NOT NULL"
        TEXT summary "NOT NULL"
        TEXT details "NOT NULL, DEFAULT ''"
        TEXT location "NOT NULL"
        TEXT organization "NOT NULL"
        TEXT deadline "NULL = ongoing, YYYY-MM-DD"
        TEXT action_label "NOT NULL, Donate|Volunteer"
        INTEGER created_by FK "NULL -> USERS.id (NULL for seed calls)"
        TEXT created_at "NOT NULL, datetime('now') UTC"
        TEXT status "NOT NULL, DEFAULT 'pending', CHECK pending|approved|rejected"
        TEXT review_note "NOT NULL, DEFAULT ''"
        TEXT reviewed_at "NULL, UTC datetime"
        INTEGER reviewed_by FK "NULL -> USERS.id"
    }

    PLEDGES {
        INTEGER id PK "AUTOINCREMENT"
        INTEGER campaign_id FK "NOT NULL -> CAMPAIGNS.id"
        INTEGER user_id FK "NOT NULL -> USERS.id (donor / volunteer)"
        TEXT kind "NOT NULL, CHECK donation|volunteer"
        REAL amount "NULL for volunteer; TRY amount for donations"
        TEXT message "NOT NULL, DEFAULT ''"
        TEXT status "NOT NULL, DEFAULT 'pledged', CHECK pledged|delivered"
        INTEGER recipient_id FK "NULL -> USERS.id"
        TEXT delivered_at "NULL, UTC datetime"
        TEXT created_at "NOT NULL, datetime('now') UTC"
    }
```

A rendered/printable version of the same diagram plus notes is also in
[`docs/er-diagram.md`](er-diagram.md).

---

## 13. Data dictionary

### Table 6 — `users`

| Column | Type | Constraints | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | — | Surrogate key |
| `name` | TEXT | NOT NULL | — | Full name or display name (2–60 chars validated) |
| `email` | TEXT | NOT NULL, UNIQUE, COLLATE NOCASE | — | Login identifier; stored lower-case |
| `password_hash` | TEXT | NOT NULL | — | `salt:hash` produced by `scryptSync`; the password itself is never stored |
| `organization` | TEXT | NOT NULL | `''` | Organization name for organization accounts (optional text for others) |
| `role` | TEXT | NOT NULL, CHECK in (`user`, `organization`, `recipient`, `admin`) | `'user'` | Determines permissions and dashboard |
| `created_at` | TEXT | NOT NULL | `datetime('now')` | UTC registration timestamp |

### Table 7 — `sessions`

| Column | Type | Constraints | Default | Description |
| --- | --- | --- | --- | --- |
| `token` | TEXT | PRIMARY KEY | — | Random 64-hex-character session token stored in the `na_session` cookie |
| `user_id` | INTEGER | NOT NULL, FK → `users.id` ON DELETE CASCADE | — | Owner of the session |
| `expires_at` | INTEGER | NOT NULL | — | Expiry as Unix milliseconds; `Date.now() + 7 days` when created |

### Table 8 — `campaigns`

| Column | Type | Constraints | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | — | Surrogate key; also used in `/open-call/:id` |
| `category` | TEXT | NOT NULL, CHECK in (`Campaign`, `Urgent Need`, `Volunteering`) | — | Type of call; drives ink colour and action word |
| `title` | TEXT | NOT NULL | — | Card title (6–90 chars validated) |
| `summary` | TEXT | NOT NULL | — | Short text on the card, clamped to 3 lines (20–400 chars) |
| `details` | TEXT | NOT NULL | `''` | Long description, paragraphs separated by blank lines (≤ 1200) |
| `location` | TEXT | NOT NULL | — | District, city (2–60 chars) |
| `organization` | TEXT | NOT NULL | — | Name shown on the card (≤ 80 chars) |
| `deadline` | TEXT | NULL | — | `YYYY-MM-DD` or NULL = "Ongoing"; not earlier than today when created |
| `action_label` | TEXT | NOT NULL | — | `Donate` for Campaign/Urgent Need, `Volunteer` for Volunteering |
| `created_by` | INTEGER | FK → `users.id` ON DELETE SET NULL | — | Owning organization account; NULL for sample seed calls |
| `created_at` | TEXT | NOT NULL | `datetime('now')` | UTC submission timestamp |
| `status` | TEXT | NOT NULL, CHECK in (`pending`, `approved`, `rejected`) | `'pending'` | Confirmation-stage state; public board shows `approved` only |
| `review_note` | TEXT | NOT NULL | `''` | Optional admin message (≤ 500 chars), shown to the organization when rejected |
| `reviewed_at` | TEXT | NULL | — | UTC time of the last approve/reject decision |
| `reviewed_by` | INTEGER | FK → `users.id` ON DELETE SET NULL | — | Admin account that made the decision |

### Table 9 — `pledges`

| Column | Type | Constraints | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | — | Surrogate key |
| `campaign_id` | INTEGER | NOT NULL, FK → `campaigns.id` ON DELETE CASCADE | — | Call being supported |
| `user_id` | INTEGER | NOT NULL, FK → `users.id` ON DELETE CASCADE | — | User who donates or volunteers |
| `kind` | TEXT | NOT NULL, CHECK in (`donation`, `volunteer`) | — | Derived from the call category: Volunteering → volunteer, otherwise donation |
| `amount` | REAL | NULL | — | Donation amount in TRY (> 0, ≤ 1,000,000, 2 decimals); NULL for volunteer |
| `message` | TEXT | NOT NULL | `''` | Optional note from the user (≤ 500 chars) |
| `status` | TEXT | NOT NULL, CHECK in (`pledged`, `delivered`) | `'pledged'` | Delivery workflow state |
| `recipient_id` | INTEGER | NULL, FK → `users.id` ON DELETE SET NULL | — | Recipient chosen when delivered |
| `delivered_at` | TEXT | NULL | — | UTC delivery timestamp |
| `created_at` | TEXT | NOT NULL | `datetime('now')` | UTC pledge timestamp |

### Table 10 — Indexes and keys created by SQLite

| Table | Index / key | Columns | Reason |
| --- | --- | --- | --- |
| `users` | Primary key | `id` | Row identity |
| `users` | Implicit unique index from `UNIQUE` | `email` | One account per email, case-insensitive |
| `sessions` | Primary key | `token` | Cookie lookup |
| `campaigns` | Primary key | `id` | Row identity, URL parameter |
| `pledges` | Primary key | `id` | Row identity |

SQLite automatically creates indexes for primary keys and `UNIQUE`
constraints. No additional `CREATE INDEX` statements exist in `server/db.js`.

---

## 14. Relationships and referential actions

**Table 11 — Foreign keys**

| Child column | Parent | Cardinality | ON DELETE | ON UPDATE | Meaning |
| --- | --- | --- | --- | --- | --- |
| `sessions.user_id` | `users.id` | one user → many sessions | CASCADE | NO ACTION | Deleting a user removes their sessions |
| `campaigns.created_by` | `users.id` | one user → many calls | SET NULL | NO ACTION | Deleting an organization keeps its calls; ownership becomes NULL |
| `campaigns.reviewed_by` | `users.id` | one admin → many reviewed calls | SET NULL | NO ACTION | Review history stays even if the admin account is deleted |
| `pledges.campaign_id` | `campaigns.id` | one call → many pledges | CASCADE | NO ACTION | Deleting a call removes its pledges |
| `pledges.user_id` | `users.id` | one user → many pledges | CASCADE | NO ACTION | Deleting a user removes their pledges |
| `pledges.recipient_id` | `users.id` | one recipient → many delivered pledges | SET NULL | NO ACTION | Deleting a recipient keeps the pledge record, clears recipient |

`PRAGMA foreign_keys = ON` is executed when the database opens, so SQLite
enforces all six constraints.

---

## 15. Enumerated values

**Table 12 — Allowed coded values**

| Field | Allowed values | Where enforced |
| --- | --- | --- |
| `users.role` | `user`, `organization`, `recipient`, `admin` | DB CHECK + registration restricted to `user`, `organization`, `recipient` (`SIGNUP_ROLES`) |
| `campaigns.category` | `Campaign`, `Urgent Need`, `Volunteering` | DB CHECK + `CATEGORIES` in server/client |
| `campaigns.action_label` | `Donate`, `Volunteer` | Derived from category by `actionLabelFor()` |
| `campaigns.status` | `pending`, `approved`, `rejected` | DB CHECK + `CAMPAIGN_STATUSES` |
| `pledges.kind` | `donation`, `volunteer` | DB CHECK; derived from the call category |
| `pledges.status` | `pledged`, `delivered` | DB CHECK |

**Table 13 — Category presentation mapping**

| Category | Card tone (`toneFor`) | Tailwind ink class | Action label | Pledge kind | Deadline "urgent" rule |
| --- | --- | --- | --- | --- | --- |
| `Campaign` | `pine` | `bg-pine` | Donate | donation | Stamped when deadline ≤ 7 days away, today, or passed |
| `Urgent Need` | `brick` | `bg-brick` | Donate | donation | Same |
| `Volunteering` | `indigo` | `bg-indigo` | Volunteer | volunteer | Same |

---

## 16. Data-flow diagram — Level 0 (context)

```mermaid
flowchart LR
    GUEST["Guest"] -- "browse / filter requests" --> SYS(("0<br/>NearAid platform"))
    SYS -- "approved call cards, call pages" --> GUEST
    GUEST -- "registration / login data" --> SYS

    USER["User"] -- "login, pledge (amount, message)" --> SYS
    SYS -- "board, call details, own pledge status" --> USER

    ORG["Organization"] -- "login, new call data,<br/>deliver-pledge choice (recipientId)" --> SYS
    SYS -- "own call statuses, review note,<br/>pledges on own calls" --> ORG

    REC["Recipient"] -- "login" --> SYS
    SYS -- "delivered aid list" --> REC

    ADMIN["Admin"] -- "admin login, approve/reject decision,<br/>review note, recipient choice" --> SYS
    SYS -- "pending queue, all calls & accounts" --> ADMIN
```

---

## 17. Data-flow diagram — Level 1

```mermaid
flowchart TB
    GUEST["Guest"]
    USER["User"]
    ORG["Organization"]
    REC["Recipient"]
    ADMIN["Admin"]

    P1["1.0<br/>Manage accounts<br/>and sessions"]
    P2["2.0<br/>Submit and list calls<br/>(confirmation stage)"]
    P3["3.0<br/>Make pledges"]
    P4["4.0<br/>Deliver pledges"]
    P5["5.0<br/>Admin review<br/>and account overview"]

    D1[("D1 users")]
    D2[("D2 sessions")]
    D3[("D3 campaigns")]
    D4[("D4 pledges")]

    GUEST -- "name, email, password, role" --> P1
    USER -- "email, password" --> P1
    ORG -- "email, password" --> P1
    REC -- "email, password" --> P1
    ADMIN -- "email, password" --> P1
    P1 -- "user profile / login result" --> GUEST
    P1 -- "session token in cookie" --> USER
    P1 -- "session token in cookie" --> ORG
    P1 -- "session token in cookie" --> ADMIN
    P1 -- "insert / delete session" --> D2
    P1 -- "insert user, verify password" --> D1

    ORG -- "call form data" --> P2
    P2 -- "INSERT status = pending" --> D3
    P2 -- "approved calls (public)" --> GUEST
    P2 -- "approved + own calls with status/note" --> ORG
    P2 -- "non-approved call for owner or admin" --> D3

    USER -- "amount, message" --> P3
    P3 -- "INSERT pledge status = pledged" --> D4
    P3 -- "status check: call approved" --> D3

    ORG -- "recipientId" --> P4
    ADMIN -- "recipientId" --> P4
    P4 -- "UPDATE pledge status = delivered" --> D4
    P4 -- "delivered pledges" --> REC
    P4 -- "own pledge status" --> USER

    ADMIN -- "approve / reject + note" --> P5
    P5 -- "UPDATE status, review_note,<br/>reviewed_at, reviewed_by" --> D3
    P5 -- "pending queue / all calls" --> ADMIN
    P5 -- "all accounts (no password)" --> D1
```

---

## 18. API endpoints

**Table 14 — REST API**

| # | Method | Path | Access | Request body / query | Success response | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | GET | `/api/auth/me` | Public | — | `200 { user: User \| null }` | — |
| 2 | POST | `/api/auth/register` | Public | `{ name, email, password, organization?, role }` | `201 { user }` + session cookie | `400` validation, `409` email exists |
| 3 | POST | `/api/auth/login` | Public | `{ email, password }` | `200 { user }` + session cookie | `401` wrong credentials |
| 4 | POST | `/api/auth/logout` | Public | — | `200 { ok: true }`, cookie cleared | — |
| 5 | GET | `/api/campaigns` | Public | `?category=` optional | `200 { campaigns: Campaign[] }` — **approved only** | — |
| 6 | GET | `/api/campaigns/mine` | Organization | — | `200 { campaigns }` — own calls in every status, with `ownerName`, `ownerEmail`, `ownerOrganization` | `401`, `403` other roles |
| 7 | GET | `/api/campaigns/:id` | Public for approved; owner organization or admin for pending/rejected | — | `200 { campaign }` | `404` missing or hidden |
| 8 | POST | `/api/campaigns` | Organization | `{ category, title, summary, details, location, organization, deadline }` | `201 { campaign }` with `status: "pending"` | `400 { error, errors[] }`, `401`, `403` |
| 9 | POST | `/api/campaigns/:id/pledges` | User | `{ amount?, message? }` | `201 { pledge }` with `status: "pledged"` | `400`, `401`, `403`, `404` call missing/not approved |
| 10 | GET | `/api/pledges/mine` | Logged in (User) | — | `200 { pledges }` made by this account | `401` |
| 11 | GET | `/api/pledges/manage` | Organization or Admin | — | `200 { pledges }` — admin: all; organization: on own calls | `401`, `403` |
| 12 | GET | `/api/pledges/received` | Recipient | — | `200 { pledges }` delivered to this account | `401`, `403` |
| 13 | PATCH | `/api/pledges/:id/deliver` | Admin or owning Organization | `{ recipientId }` | `200 { pledge }` with `status: "delivered"` | `400` bad recipient, `403`, `404`, `409` already delivered |
| 14 | GET | `/api/users/recipients` | Organization or Admin | — | `200 { recipients: [{ id, name, email }] }` | `401`, `403` |
| 15 | GET | `/api/admin/campaigns` | Admin | `?status=pending\|approved\|rejected` optional | `200 { campaigns }` with owner info; pending first, newest first | `401`, `403` |
| 16 | PATCH | `/api/admin/campaigns/:id` | Admin | `{ action: "approve" \| "reject", note? }` | `200 { campaign }` updated (status, reviewNote) | `400` bad action/note too long, `401`, `403`, `404` |
| 17 | GET | `/api/admin/users` | Admin | — | `200 { users: [{ id, name, email, organization, role, createdAt }] }` | `401`, `403` |
| — | any | `/api/*` unknown | — | — | — | `404 { error: "Endpoint not found." }` |
| — | any | malformed JSON / body > 32 kb | — | — | — | `400` / `413` |

**Table 15 — HTTP status codes used**

| Code | Meaning in this API | Example |
| --- | --- | --- |
| 200 | OK | Successful read or update |
| 201 | Created | New user, call or pledge |
| 400 | Bad request / validation failure | Title too short; bad deadline; invalid action |
| 401 | Not authenticated | No or expired session cookie |
| 403 | Authenticated but wrong role | User calling `/api/admin/*`; organization trying to pledge |
| 404 | Not found (also hides unpublished calls) | Pending call requested by a guest |
| 409 | Conflict | Email already registered; pledge already delivered |
| 413 | Payload too large | Request body over 32 kb |
| 500 | Unexpected server error | Unhandled exception (logged on the server) |

---

## 19. Validation rules

**Table 16 — Input validation (client and server)**

| Form / field | Client-side rule | Server-side rule | Error message shown |
| --- | --- | --- | --- |
| Register — role | One of User / Organization / Recipient (radio) | Must be in `SIGNUP_ROLES` (`user`, `organization`, `recipient`) | "Choose an account type: User, Organization or Recipient." |
| Register — name | ≥ 2 characters | 2–60 characters after trim | "Full name must be between 2 and 60 characters." / "Enter your full name." |
| Register — organization | Required ≥ 2 chars when role is organization | Required ≥ 2 chars for organization role | "Organization name must be between 2 and 80 characters." |
| Register — organization (max) | `maxLength` not set on input; server enforces | ≤ 80 characters | "Organization name can be at most 80 characters." |
| Register — email | Regex `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$` | Same regex after trim + lower-case | "Enter a valid email address." |
| Register — email uniqueness | — | Lookup in `users` | `409` "An account with this email address already exists." |
| Register — password | ≥ 8 characters | ≥ 8 characters | "Password must be at least 8 characters." |
| Register — confirm | Must equal password | — (client only) | "Passwords do not match." |
| Login | Email and password not empty | Verify against hash; unknown email and wrong password share one message | "Incorrect email or password." |
| New call — category | One of three radio chips | Must be in `CATEGORIES` | "Choose a call type." |
| New call — title | ≥ 6 characters; `maxLength` 90 | 6–90 characters | "Title must be between 6 and 90 characters." |
| New call — summary | ≥ 20 characters; `maxLength` 400 | 20–400 characters | "Short summary must be between 20 and 400 characters." |
| New call — details | `maxLength` 1200 (optional) | ≤ 1200 characters | "Details can be at most 1200 characters." |
| New call — location | ≥ 2 characters; `maxLength` 60 | 2–60 characters | "Location must be between 2 and 60 characters." |
| New call — organization | `maxLength` 80 | ≤ 80 characters | "Organization name can be at most 80 characters." |
| New call — deadline | Optional; date input with `min` = today; not before today | Valid `YYYY-MM-DD` date and not before today, or empty | "Deadline cannot be earlier than today." / "Deadline must be a valid date (YYYY-MM-DD)." |
| New call — role | Form hidden for non-organizations | `role === 'organization'` required | "Only organization accounts can open a call." |
| Pledge — amount | Required for donations, > 0 (input `min=1`, `step=0.01`) | `Number.isFinite`, > 0, ≤ 1,000,000; rounded to 2 decimals | "Enter a donation amount greater than zero." / "Donation amount can be at most 1,000,000." |
| Pledge — message | `maxLength` 500 | ≤ 500 characters | "Message can be at most 500 characters." |
| Pledge — call state | Button only on approved call | Call must exist and `status = 'approved'` | `404` "Call not found." |
| Pledge — role | Form only for role user | `role === 'user'` required | "Only user accounts can donate or volunteer." |
| Deliver pledge — recipient | Dropdown only lists recipients; disabled when none | Must be an integer id of a user with role `recipient` | "Choose a recipient account." |
| Deliver pledge — state | Delivered ones show a badge, no button | Must still be `pledged` | `409` "This pledge has already been delivered." |
| Admin review — action | Two buttons only | `'approve'` or `'reject'` | "Choose approve or reject." |
| Admin review — note | Textarea `maxLength` 500 | ≤ 500 characters | "Review note can be at most 500 characters." |
| Admin access | Page checks `user.role === 'admin'` | Every `/api/admin/*` route checks `req.user.role === 'admin'` | "Only admins can review calls." |
| Request body | — | JSON, limit 32 kb | "Request body is not valid JSON." / "Request body is too large." |

---

## 20. Role permission matrix

**Table 17 — Permissions by role (✅ allowed, ❌ denied, ⚠ allowed only under the stated condition)**

| Action / endpoint | Guest | User | Organization | Recipient | Admin |
| --- | --- | --- | --- | --- | --- |
| View board (`GET /api/campaigns`) | ✅ | ✅ | ✅ | ✅ | ✅ |
| View approved call (`GET /api/campaigns/:id`) | ✅ | ✅ | ✅ | ✅ | ✅ |
| View pending/rejected call | ❌ | ❌ | ⚠ own calls only | ❌ | ✅ |
| Register as User / Organization / Recipient | ✅ | — | — | — | ❌ cannot self-register |
| Log in / log out | ✅ | ✅ | ✅ | ✅ | ✅ |
| Submit a call (`POST /api/campaigns`) | ❌ | ❌ | ✅ | ❌ | ❌ |
| See own submitted calls (`GET /api/campaigns/mine`) | ❌ | ❌ | ✅ | ❌ | ❌ |
| Pledge a donation / volunteer (`POST /api/campaigns/:id/pledges`) | ❌ | ✅ on approved calls | ❌ | ❌ | ❌ |
| See own pledges (`GET /api/pledges/mine`) | ❌ | ✅ | ✅ (empty) | ✅ (empty) | ✅ (empty) |
| See pledges to manage (`GET /api/pledges/manage`) | ❌ | ❌ | ⚠ own calls | ❌ | ✅ all |
| Deliver a pledge (`PATCH /api/pledges/:id/deliver`) | ❌ | ❌ | ⚠ own calls | ❌ | ✅ |
| List recipient accounts (`GET /api/users/recipients`) | ❌ | ❌ | ✅ | ❌ | ✅ |
| See received aid (`GET /api/pledges/received`) | ❌ | ❌ | ❌ | ✅ | ❌ |
| Open `/admin` page | sees sign-in form | sees form + notice | sees form + notice | sees form + notice | ✅ confirmation queue |
| Pending queue (`GET /api/admin/campaigns?status=pending`) | ❌ | ❌ | ❌ | ❌ | ✅ |
| Approve / reject a call (`PATCH /api/admin/campaigns/:id`) | ❌ | ❌ | ❌ | ❌ | ✅ |
| List all accounts (`GET /api/admin/users`) | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 21. Frontend modules and components

**Table 18 — Frontend files**

| File | Type | Responsibility |
| --- | --- | --- |
| `index.html` | Entry HTML | Single page with `<div id="root">`, loads `/src/main.tsx`, fonts, title, favicon |
| `src/main.tsx` | Entry script | Mounts `<App />` into `#root` inside `StrictMode` |
| `src/App.tsx` | Router | `BrowserRouter` + `AuthProvider` + all routes; `ScrollManager`; floating help button |
| `src/index.css` | Styles | Tailwind import; `@theme` colour/font tokens; `.cardboard`, `.cardboard-line`, `.board-sweep`, `.clamp-desc`, `.text-balance` |
| `src/types.ts` | Types | `Campaign`, `User`, `Pledge`, `AdminUser`, role/status unions, response wrappers |
| `src/auth/AuthContext.tsx` | Context | `user`, `ready`, `login`, `register`, `logout`; session check on mount |
| `src/hooks/useCampaigns.ts` | Hook | Loads approved calls with `loading / error / ready` state and `reload()` |
| `src/lib/api.ts` | Helper | `api<T>()` fetch wrapper; `ApiError` with `status` and `errors[]` |
| `src/lib/campaignMeta.ts` | Helper | Category lists, tone/action/ink lookups, shared input/label/button classes |
| `src/lib/deadline.ts` | Helper | `deadlinePreview`, `todayIso`, `formatPublished` |
| `src/lib/pledges.ts` | Helper | Role and status labels, `formatMoney`, `formatDateTime`, `pledgeHeadline`, `statusPillClass` |
| `src/components/CardView.tsx` | Component | Reusable "call slip" card (badge, deadline stamp, title, clamped summary, location, organization, action link) |
| `src/components/CampaignGrid.tsx` | Component | Responsive grid of `CardView`; intercepts internal link clicks for router navigation |
| `src/components/CardSkeleton.tsx` | Component | `CardSkeleton`, `CardSkeletonGrid` — grey cardboard loading placeholders |
| `src/components/SiteLayout.tsx` | Component | `SiteHeader` + `<main><Outlet /></main>` + `SiteFooter` |
| `src/components/SiteHeader.tsx` | Component | Brand, desktop/mobile nav, greeting link to `/account`, role link to `/dashboard`, Log in / Open a call / Log out |
| `src/components/SiteFooter.tsx` | Component | Footer text |
| `src/components/RequireAuth.tsx` | Component | Shows skeleton while `ready` is false; redirects guests to `/login?next=…` |
| `src/pages/HomePage.tsx` | Page | Board, type filters, urgent count, CTA block |
| `src/pages/CampaignDetailPage.tsx` | Page | Call detail, non-approved banner, role-dependent action strip, pledge form |
| `src/pages/NewCampaignPage.tsx` | Page | Submit-call form, live `CardView` preview, confirmation state after submit |
| `src/pages/AccountPage.tsx` | Page | "Your calls" for organizations with status stamps and review note |
| `src/pages/LoginPage.tsx` | Page | Login form, demo fill buttons, safe `?next=`, admin landing |
| `src/pages/RegisterPage.tsx` | Page | Role choice and registration form with per-field validation |
| `src/pages/DashboardPage.tsx` | Page | Role-based desk: My pledges / Organization desk / Recipient desk |
| `src/pages/AdminPage.tsx` | Page | Admin sign-in form; confirmation queue with `PendingCallCard`; Accounts table |
| `src/pages/HowItWorksPage.tsx` | Page | Static three-step explanation |
| `src/pages/InstitutionsPage.tsx` | Page | Organizations derived from approved calls with counts |
| `src/pages/NotFoundPage.tsx` | Page | 404 message and link |

**Table 19 — Component hierarchy (who renders whom)**

| Parent | Child components / parts |
| --- | --- |
| `App` | `BrowserRouter` → `AuthProvider` → `ScrollManager`, `Routes` → `SiteLayout` → page; plus floating help button |
| `SiteLayout` | `SiteHeader`, `<Outlet />` (current page), `SiteFooter` |
| `HomePage` | `CardSkeletonGrid` (loading) / `CampaignGrid` → `CardView` |
| `InstitutionsPage` | skeleton rows / organization list |
| `CampaignDetailPage` | `DetailSkeleton` / not-found view / error panel / detail article with facts list and action strip |
| `NewCampaignPage` | confirmation card / role notice / form + live `CardView` preview |
| `AccountPage` | skeleton / error panel / organization call list |
| `DashboardPage` | `UserDashboard` · `OrganizationDashboard` · `RecipientDashboard`, sharing `PageSkeleton`, `ErrorPanel`, `StatusPill`, `SectionHeading` |
| `AdminPage` | `SessionSkeleton` → `AdminLogin` (not admin) or `AdminReview` → `PendingCallCard` → `CardView`, `RolePill` |
| `LoginPage` / `RegisterPage` | auth form and side panel |
| `RequireAuth` | children (protected page) or loading block or redirect |

---

## 22. Backend modules

**Table 20 — Server files**

| File | Responsibility | Key functions / constants |
| --- | --- | --- |
| `server/auth.js` | Password and cookie helpers (no database) | `hashPassword`, `verifyPassword`, `parseCookies`, `sessionCookie`, `clearedSessionCookie`, `SESSION_COOKIE` (`na_session`), `SESSION_TTL_MS` (7 days) |
| `server/db.js` | Database connection, schema, migrations, seed, row mappers | `db`, `CATEGORIES`, `ROLES`, `SIGNUP_ROLES`, `CAMPAIGN_STATUSES`, `actionLabelFor`, `toneFor`, `toIsoDate`, `todayIso`, `deadlineInfo`, `toCampaign`, `toUser`, `toPledge`, `seedIfEmpty`, `DEMO_ACCOUNTS`, `DEMO_ACCOUNT` |
| `server/index.js` | Express app: middleware, 17 API routes, static hosting, error handling | `currentUser`, `startSession`, `requireUser`, `loadCampaign`, `loadPledge`, `CAMPAIGN_WITH_OWNER`, `PLEDGE_SELECT`, route handlers, `app.listen(PORT)` |
| `server/data/nearaid.db` | SQLite database file created at first start (not tracked by git) | tables `users`, `sessions`, `campaigns`, `pledges` |

**Table 21 — Database migrations applied automatically to older files**

| Condition (column missing) | Action |
| --- | --- |
| `users.role` | `ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'` |
| `campaigns.status` | Add column with default `'pending'`, then `UPDATE campaigns SET status = 'approved'` so old published calls stay public |
| `campaigns.review_note` | `ALTER TABLE campaigns ADD COLUMN review_note TEXT NOT NULL DEFAULT ''` |
| `campaigns.reviewed_at` | `ALTER TABLE campaigns ADD COLUMN reviewed_at TEXT` |
| `campaigns.reviewed_by` | `ALTER TABLE campaigns ADD COLUMN reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL` |

---

## 23. Test cases

**Table 22 — Functional test cases (expected results follow the implemented behaviour)**

| ID | Scenario | Steps / input | Expected result |
| --- | --- | --- | --- |
| TC-01 | Register with valid data | `/register`, role User, name, email, password ≥ 8, matching confirm | Account created, session cookie set, redirected to `/dashboard` |
| TC-02 | Register with short password | password `abc` | Field error "Password must be at least 8 characters."; nothing sent to server |
| TC-03 | Register with existing email | `demo@nearaid.org` | Alert "An account with this email address already exists." (HTTP 409) |
| TC-04 | Register as organization without organization name | role Organization, organization empty | Field error "Enter the organization name (at least 2 characters)." |
| TC-05 | Register as admin | role forced to `admin` in request | HTTP 400 "Choose an account type: User, Organization or Recipient." |
| TC-06 | Login with wrong password | any email + wrong password | Alert "Incorrect email or password." (HTTP 401) |
| TC-07 | Admin logs in from `/login` without `?next` | `admin@nearaid.org` / `admin1234` | Redirected to `/admin` |
| TC-08 | Organization submits a valid call | Fill `/open-call`, click Submit for review | HTTP 201, `status = "pending"`, page shows "Submitted for confirmation — Your call is waiting for review" |
| TC-09 | Submit with invalid fields | Title 3 chars, summary 5 chars | Red alert list at top of form, no API call made |
| TC-10 | Pending call is hidden publicly | Guest requests `GET /api/campaigns` and `/open-call/<new id>` | New call not in the list; detail returns 404 view "This call is not on the board." |
| TC-11 | Pending call visible to owner | Organization opens `/account` or `/dashboard` | Call listed with "Pending review" stamp |
| TC-12 | Non-organization opens submit form | User or Admin visits `/open-call` | "Only organization accounts can open a call." card |
| TC-13 | Guest opens `/dashboard` or `/account` | visit URL directly | Redirected to `/login?next=…`; after login returned to the page |
| TC-14 | Admin page without session | Open `/admin` in a fresh browser | Admin sign-in form is shown on `/admin` (no redirect to `/login`) |
| TC-15 | Non-admin signed in opens `/admin` | Log in as demo organization, then open `/admin` | Notice "You are signed in as … Admin access requires an admin account." plus sign-in form |
| TC-16 | Admin signs in on `/admin` with a normal account | `donor@nearaid.org` / `donor1234` | Message "This account does not have admin access." |
| TC-17 | Admin queue shows pending calls | Sign in as admin on `/admin` | "Waiting for confirmation" lists each pending call with details, submitter name/email/organization, card preview |
| TC-18 | Approve a pending call | Click "Approve and publish" | HTTP 200, `status = "approved"`, card removed from queue, green announcement; call appears on `/` and `/open-call/:id` |
| TC-19 | Reject a pending call with note | Type note, click "Reject" | HTTP 200, `status = "rejected"`, note stored; call hidden from public; organization sees "Rejected" and the note |
| TC-20 | Admin endpoints without admin role | Organization or User calls `GET /api/admin/campaigns` | HTTP 403 |
| TC-21 | Guest calls admin API | no cookie | HTTP 401 |
| TC-22 | User pledges a donation | Open approved Campaign call, click Donate, amount 250, submit | Thank-you message; pledge stored with `kind = "donation"`, `status = "pledged"` |
| TC-23 | Donation amount invalid | amount `0` or `-5` | Error "Enter a donation amount greater than zero." |
| TC-24 | Organization tries to pledge | Organization opens an approved call | No pledge form; message that only User accounts can pledge |
| TC-25 | Voluntary sign-up | User on an approved Volunteering call | No amount field; pledge stored with `kind = "volunteer"`, `amount = null` |
| TC-26 | Deliver a pledge | Organization `/dashboard` → choose recipient → "Mark as delivered" | Pledge updated to "Delivered" with recipient name and time |
| TC-27 | Deliver twice | Call deliver again | HTTP 409 "This pledge has already been delivered." |
| TC-28 | Recipient sees aid | Recipient `/dashboard` → "Aid received" | Delivered pledge listed with organization, campaign, date |
| TC-29 | User sees own pledges | User `/dashboard` → "My pledges" | Own pledges with status pill and delivered recipient when applicable |
| TC-30 | Filter board by type | Click "Urgent Need" on `/` | Only approved Urgent Need calls shown; count in filter matches |
| TC-31 | Malformed JSON body | POST `/api/campaigns` with invalid JSON | HTTP 400 "Request body is not valid JSON." |
| TC-32 | Unknown API path | GET `/api/nothing` | HTTP 404 "Endpoint not found." |
| TC-33 | Logout | Click Log out in header | Session row deleted, cookie cleared, header shows Log in |

---

## 24. Appendix tables

**Table 23 — Seeded demo accounts**

| Role | Name | Email | Password | Organization | Created by |
| --- | --- | --- | --- | --- | --- |
| Admin | NearAid Admin | `admin@nearaid.org` | `admin1234` | — | `DEMO_ACCOUNTS` in `server/db.js` |
| Organization | Deniz Yilmaz | `demo@nearaid.org` | `demo1234` | Goodwill Association | `DEMO_ACCOUNTS` |
| User | Elif Kaya | `donor@nearaid.org` | `donor1234` | — | `DEMO_ACCOUNTS` |
| Recipient | Mehmet Demir | `recipient@nearaid.org` | `recipient1234` | — | `DEMO_ACCOUNTS` |

Sample data added on first start: the four accounts above, 9 approved calls
across the three categories (owned by the organization account or ownerless),
and 2 pledges on the first approved call (one `pledged`, one `delivered`).

**Table 24 — Environment variables**

| Variable | Default | Used by | Effect |
| --- | --- | --- | --- |
| `PORT` | `3001` | `server/index.js` | Port the Express server listens on |
| `API_DELAY_MS` | `0` | `server/index.js` | Artificial delay before every `/api` response (for viewing skeletons) |
| `NODE_ENV` | — | `server/auth.js` | When `production`, the session cookie also gets `Secure` |

**Table 25 — npm scripts**

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `vite` | Frontend dev server on 5173 with hot reload |
| `npm run server` | `node --watch-path=... server/index.js` | API server on 3001, restarts on server file changes |
| `npm start` | `node server/index.js` | API server; also serves `dist/` when present |
| `npm run build` | `tsc -b && vite build` | Type-check and build production files into `dist/` |
| `npm run preview` | `vite preview` | Serve the built `dist/` locally |

**Table 26 — Suggested mapping to report chapters**

| Report chapter | Items from this file |
| --- | --- |
| Introduction / scope | Table 4 (actors), Use case diagram (section 3) |
| Materials and methods | Table 1, Table 2, Table 25 |
| System analysis | Use case diagram, DFD Level 0 and Level 1 (sections 16–17) |
| System design | Architecture (section 2), site map (section 4), state diagram (section 5), flowcharts (sections 6–8), sequence diagrams (sections 9–11) |
| Database design | ER diagram (section 12), data dictionary (section 13), relationships (section 14), enumerations (section 15) |
| Implementation | Pages table (section 4), API table (section 18), frontend/backend modules (sections 21–22), validation rules (section 19) |
| Security | Role permission matrix (section 20), password/session description in sections 2, 10 and 13 |
| Testing | Test cases (section 23) |
| Conclusion / appendix | Demo accounts, environment, scripts (section 24) |
