-- NearAid — SQL Server (T-SQL) equivalent schema
-- Source of truth: server/db.js (SQLite). The app does NOT run this script today;
-- it is a starting point if you migrate the database to SQL Server.
--
-- Run: sqlcmd -S <server> -d <database> -i docs/sqlserver-schema.sql

IF OBJECT_ID(N'dbo.campaigns', N'U') IS NOT NULL DROP TABLE dbo.campaigns;
IF OBJECT_ID(N'dbo.sessions', N'U')  IS NOT NULL DROP TABLE dbo.sessions;
IF OBJECT_ID(N'dbo.users', N'U')     IS NOT NULL DROP TABLE dbo.users;
GO

CREATE TABLE dbo.users (
    id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_users PRIMARY KEY,
    name          NVARCHAR(60)      NOT NULL,
    email         NVARCHAR(254)     NOT NULL,
    password_hash NVARCHAR(200)     NOT NULL,
    organization  NVARCHAR(80)      NOT NULL CONSTRAINT DF_users_organization DEFAULT (N''),
    created_at    DATETIME2(0)      NOT NULL CONSTRAINT DF_users_created_at DEFAULT (SYSUTCDATETIME())
);
GO

-- Equivalent of SQLite's COLLATE NOCASE UNIQUE: a unique index under the default CI collation.
CREATE UNIQUE INDEX UX_users_email ON dbo.users (email);
GO

CREATE TABLE dbo.sessions (
    token      CHAR(64)     NOT NULL CONSTRAINT PK_sessions PRIMARY KEY,
    user_id    INT          NOT NULL,
    expires_at BIGINT       NOT NULL,  -- Unix timestamp (ms)
    CONSTRAINT FK_sessions_users FOREIGN KEY (user_id)
        REFERENCES dbo.users (id) ON DELETE CASCADE
);
GO

CREATE INDEX IX_sessions_user_id ON dbo.sessions (user_id);
GO

CREATE TABLE dbo.campaigns (
    id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_campaigns PRIMARY KEY,
    category     NVARCHAR(20)      NOT NULL,  -- Campaign | Urgent Need | Volunteering
    title        NVARCHAR(90)      NOT NULL,
    summary      NVARCHAR(400)     NOT NULL,
    details      NVARCHAR(1200)    NOT NULL CONSTRAINT DF_campaigns_details DEFAULT (N''),
    location     NVARCHAR(60)      NOT NULL,
    organization NVARCHAR(80)      NOT NULL,
    deadline     DATE              NULL,      -- NULL = ongoing
    action_label NVARCHAR(20)      NOT NULL,  -- Donate | Volunteer
    created_by   INT               NULL,      -- NULL for seed calls
    created_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_campaigns_created_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT CK_campaigns_category CHECK (
        category IN (N'Campaign', N'Urgent Need', N'Volunteering')
    ),
    CONSTRAINT CK_campaigns_action_label CHECK (
        action_label IN (N'Donate', N'Volunteer')
    ),
    CONSTRAINT FK_campaigns_users FOREIGN KEY (created_by)
        REFERENCES dbo.users (id) ON DELETE SET NULL
);
GO

CREATE INDEX IX_campaigns_category ON dbo.campaigns (category);
CREATE INDEX IX_campaigns_created_by ON dbo.campaigns (created_by);
GO
