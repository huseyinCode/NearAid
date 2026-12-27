# NearAid

**Social Aid Platform** — a community aid board: React + TypeScript + Tailwind CSS front end, Express + SQLite (`node:sqlite`) back end.

New to programming or to this repo? Read [`docs/CODE_EXPLAINED.md`](docs/CODE_EXPLAINED.md) — it explains every file, every term and the full request flow in plain language.

Giving a talk about this project? The 7-minute slide deck is in [`presentation/`](presentation/README.md).

## Running

You need two terminals (Node 22.5+; `node:sqlite` may print an experimental warning):

```bash
npm install

# 1) API + SQLite server (http://localhost:3001)
npm run server

# 2) Vite dev server (http://localhost:5173, proxies /api to 3001)
npm run dev
```

For production:

```bash
npm run build
npm start          # serves dist/ + API from the same server: http://localhost:3001
```

Environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | API / production server port |
| `API_DELAY_MS` | `0` | Artificial delay on `/api` responses; use e.g. `API_DELAY_MS=1500 npm run server` to inspect the grey cardboard loading cards |

On first start `server/data/nearaid.db` is created with 9 sample calls and a demo account. To start fresh, delete the `server/data/` folder.

**Demo account:** `demo@nearaid.org` / `demo1234` (the "Fill in the form with demo details" button on the login page does this for you).

## Pages

| Path | Page | Notes |
| --- | --- | --- |
| `/` | Board | Grid of call cards, filter by type; shows 6 grey cardboard skeleton cards while loading |
| `/open-call/:id` | Call detail | Details, organization info, action; 404 / error / skeleton states |
| `/login` | Log in | Returns to the protected page via `?next=` |
| `/register` | Register | Name, optional organization, email, password |
| `/open-call` | Open a new call | **Requires login**; live card preview, validation |
| `/how-it-works` | How it works | Three-step flow |
| `/institutions` | Institutions | Organizations on the board and their open-call counts |
| `*` | 404 | |

## API

| Endpoint | Auth | Description |
| --- | --- | --- |
| `GET /api/auth/me` | — | User in the current session, or `null` |
| `POST /api/auth/register` | — | Register + set session cookie |
| `POST /api/auth/login` | — | Log in + set session cookie |
| `POST /api/auth/logout` | — | Delete session and clear cookie |
| `GET /api/campaigns` | — | All calls (`?category=` to filter) |
| `GET /api/campaigns/:id` | — | Single call |
| `POST /api/campaigns` | Session | Create a new call |

Sessions: passwords hashed with `scrypt`, random session token, `HttpOnly; SameSite=Lax` cookie (`Secure` in production), 7-day lifetime.

## Loading state: grey cardboard cards

`CardSkeleton` / `CardSkeletonGrid` in `src/components/CardSkeleton.tsx` mimic the skeleton of the real `CardView`. The `.cardboard` utility gives a grey surface with horizontal flute lines for a cardboard feel; `.board-sweep` sweeps a soft light across it (switched off under `prefers-reduced-motion`). The grid uses `role="status"` + `aria-busy` to announce a single "Loading calls…" message; the cards themselves are hidden from screen readers.

## Database

ER diagram of the SQLite schema: [`docs/er-diagram.md`](docs/er-diagram.md).
T-SQL equivalent for SQL Server: [`docs/sqlserver-schema.sql`](docs/sqlserver-schema.sql).

## Folder structure

```
server/
  index.js      Express app, routes, static hosting
  db.js         SQLite schema, seed data, deadline labels
  auth.js       scrypt hashing, cookies, session constants
  data/         nearaid.db (created on first run)
public/
  favicon.svg   Tab icon: white "N" on pine green
src/
  App.tsx       Routes, scroll manager
  auth/         AuthContext (session state)
  components/   CardView, CardSkeleton, CampaignGrid, SiteHeader/Footer/Layout, RequireAuth
  hooks/        useCampaigns
  lib/          api, deadline, campaignMeta
  pages/        HomePage, CampaignDetailPage, LoginPage, RegisterPage, NewCampaignPage, HowItWorksPage, InstitutionsPage, NotFoundPage
  types.ts      Shared types
```
