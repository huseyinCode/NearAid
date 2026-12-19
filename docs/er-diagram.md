# Database — ER Diagram

NearAid uses **SQLite** (`node:sqlite`, file: `server/data/nearaid.db`), not Microsoft SQL Server.
The diagram below reflects the actual schema in `server/db.js`. If you want to move to SQL Server, a
one-to-one T-SQL equivalent is in `docs/sqlserver-schema.sql`.

## ER Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "owns (ON DELETE CASCADE)"
    USERS |o--o{ CAMPAIGNS : "creates (ON DELETE SET NULL)"

    USERS {
        INTEGER id PK "AUTOINCREMENT"
        TEXT name "NOT NULL"
        TEXT email UK "NOT NULL, UNIQUE, COLLATE NOCASE"
        TEXT password_hash "NOT NULL, scrypt salt:hash"
        TEXT organization "NOT NULL, DEFAULT ''"
        TEXT created_at "NOT NULL, datetime('now') UTC"
    }

    SESSIONS {
        TEXT token PK "random 64 hex, HttpOnly cookie"
        INTEGER user_id FK "NOT NULL -> USERS.id"
        INTEGER expires_at "NOT NULL, Unix ms (7 days)"
    }

    CAMPAIGNS {
        INTEGER id PK "AUTOINCREMENT"
        TEXT category "NOT NULL, CHECK: Campaign / Urgent Need / Volunteering"
        TEXT title "NOT NULL"
        TEXT summary "NOT NULL (clamped to 3 lines on the card)"
        TEXT details "NOT NULL, DEFAULT ''"
        TEXT location "NOT NULL"
        TEXT organization "NOT NULL"
        TEXT deadline "NULL = ongoing, YYYY-MM-DD"
        TEXT action_label "NOT NULL: Donate / Volunteer"
        INTEGER created_by FK "NULL -> USERS.id (NULL for seed calls)"
        TEXT created_at "NOT NULL, datetime('now') UTC"
    }
```

## Relationships

| Relationship | Cardinality | Behaviour | Notes |
| --- | --- | --- | --- |
| `USERS` → `SESSIONS` | 1 user, 0..N sessions | `ON DELETE CASCADE` | Deleting a user deletes their sessions. Each session belongs to exactly one user. |
| `USERS` → `CAMPAIGNS` | 0..1 user, 0..N calls | `ON DELETE SET NULL` | `created_by` is nullable (8 seed calls have no owner). Deleting a user keeps the call on the board and only clears its owner. |

There are no other tables or relationships. The call category is enforced by a `CHECK` constraint on
`campaigns.category`; derived values such as ink colour and action label are mapped in server code
(`TONES`, `ACTION_LABELS` in `server/db.js`).

## Category and action values

| `category` | `action_label` |
| --- | --- |
| `Campaign` | `Donate` |
| `Urgent Need` | `Donate` |
| `Volunteering` | `Volunteer` |

## SQLite → SQL Server type mapping

| SQLite | SQL Server | Notes |
| --- | --- | --- |
| `INTEGER PRIMARY KEY AUTOINCREMENT` | `INT IDENTITY(1,1) PRIMARY KEY` | PK, auto-increment |
| `TEXT` | `NVARCHAR(n)` | Unlimited-length text becomes `NVARCHAR(MAX)` if needed |
| `TEXT … COLLATE NOCASE UNIQUE` | `NVARCHAR(254)` + unique index | Default CI collation is enough |
| `TEXT` date (`datetime('now')`) | `DATETIME2(0) DEFAULT SYSUTCDATETIME()` | UTC |
| `TEXT` date (`YYYY-MM-DD`) | `DATE NULL` | Deadline |
| `INTEGER` (Unix ms) | `BIGINT` | Session expiry |

> The Mermaid diagram renders directly on GitHub, in VS Code (Mermaid extension) and on mermaid.live.
