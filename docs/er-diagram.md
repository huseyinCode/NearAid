# Database — ER Diagram

NearAid uses **SQLite** (`node:sqlite`, file: `server/data/nearaid.db`), not Microsoft SQL Server.
The diagram below reflects the actual schema in `server/db.js` (including user roles, the campaign
confirmation stage and pledges). If you want to move to SQL Server, a one-to-one T-SQL equivalent
is in `docs/sqlserver-schema.sql`. A full report pack (data dictionary tables, DFDs, flowcharts,
sequence diagrams, permission matrix, test cases) is in
[`docs/REPORT_TABLES_AND_DIAGRAMS.md`](REPORT_TABLES_AND_DIAGRAMS.md).

## ER Diagram (Mermaid)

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

## Relationships

| Relationship | Cardinality | ON DELETE | Notes |
| --- | --- | --- | --- |
| `USERS` → `SESSIONS` (`sessions.user_id`) | 1 user, 0..N sessions | CASCADE | Deleting a user deletes their sessions. Each session belongs to exactly one user. |
| `USERS` → `CAMPAIGNS` (`campaigns.created_by`) | 0..1 user, 0..N calls | SET NULL | Nullable: ownerless sample calls have no owner. Deleting an organization keeps its calls on the board and only clears the owner. |
| `USERS` → `CAMPAIGNS` (`campaigns.reviewed_by`) | 0..1 admin, 0..N reviewed calls | SET NULL | Remembers which admin approved or rejected a call. |
| `CAMPAIGNS` → `PLEDGES` (`pledges.campaign_id`) | 1 call, 0..N pledges | CASCADE | Deleting a call removes its pledges. |
| `USERS` → `PLEDGES` (`pledges.user_id`) | 1 user, 0..N pledges | CASCADE | The donor / volunteer who made the pledge. |
| `USERS` → `PLEDGES` (`pledges.recipient_id`) | 0..1 recipient, 0..N pledges | SET NULL | Recipient chosen when the pledge is delivered; NULL while only pledged. |

`PRAGMA foreign_keys = ON` is executed when the database opens, so SQLite enforces all six foreign
keys. There are no other tables or relationships.

## Enumerated values

| Column | Allowed values | Notes |
| --- | --- | --- |
| `users.role` | `user`, `organization`, `recipient`, `admin` | Only `user`, `organization`, `recipient` can self-register (`SIGNUP_ROLES`); admin is seeded. |
| `campaigns.category` | `Campaign`, `Urgent Need`, `Volunteering` | Enforced by a `CHECK` constraint. |
| `campaigns.action_label` | `Donate`, `Volunteer` | Derived from category by `actionLabelFor()` in `server/db.js`. |
| `campaigns.status` | `pending`, `approved`, `rejected` | New submissions default to `pending`; the public board only lists `approved`. |
| `pledges.kind` | `donation`, `volunteer` | `Volunteering` calls produce `volunteer`, all others `donation`. |
| `pledges.status` | `pledged`, `delivered` | `delivered` also stores `recipient_id` and `delivered_at`. |

## Category and action values

| `category` | Card tone | `action_label` | Pledge kind |
| --- | --- | --- | --- |
| `Campaign` | pine | `Donate` | donation |
| `Urgent Need` | brick | `Donate` | donation |
| `Volunteering` | indigo | `Volunteer` | volunteer |

## SQLite → SQL Server type mapping

| SQLite | SQL Server | Notes |
| --- | --- | --- |
| `INTEGER PRIMARY KEY AUTOINCREMENT` | `INT IDENTITY(1,1) PRIMARY KEY` | PK, auto-increment |
| `TEXT` | `NVARCHAR(n)` | Unlimited-length text becomes `NVARCHAR(MAX)` if needed |
| `TEXT … COLLATE NOCASE UNIQUE` | `NVARCHAR(254)` + unique index | Default CI collation is enough |
| `TEXT` date (`datetime('now')`) | `DATETIME2(0) DEFAULT SYSUTCDATETIME()` | UTC |
| `TEXT` date (`YYYY-MM-DD`) | `DATE NULL` | Deadline |
| `INTEGER` (Unix ms) | `BIGINT` | Session expiry (ms) |
| `REAL` | `DECIMAL(12,2)` | Pledge amount |
| `CHECK (col IN (…))` | `CHECK (col IN (…))` constraint | Same allowed lists |

> The Mermaid diagram renders directly on GitHub, in VS Code (Mermaid extension) and on mermaid.live.
