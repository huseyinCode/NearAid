-- NearAid — SQL Server (T-SQL) equivalent schema
-- Source of truth: server/db.js (SQLite). The app does NOT run this script today;
-- it is a starting point if you migrate the database to SQL Server.
--
-- Run: sqlcmd -S <server> -d <database> -i docs/sqlserver-schema.sql

IF OBJECT_ID(N'dbo.pledges', N'U')   IS NOT NULL DROP TABLE dbo.pledges;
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
    role          NVARCHAR(20)      NOT NULL CONSTRAINT DF_users_role DEFAULT (N'user'),
    created_at    DATETIME2(0)      NOT NULL CONSTRAINT DF_users_created_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT CK_users_role CHECK (role IN (N'user', N'organization', N'recipient', N'admin'))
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
    id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_campaigns PRIMARY KEY,
    category      NVARCHAR(20)      NOT NULL,  -- Campaign | Urgent Need | Volunteering
    title         NVARCHAR(90)      NOT NULL,
    summary       NVARCHAR(400)     NOT NULL,
    details       NVARCHAR(1200)    NOT NULL CONSTRAINT DF_campaigns_details DEFAULT (N''),
    location      NVARCHAR(60)      NOT NULL,
    organization  NVARCHAR(80)      NOT NULL,
    deadline      DATE              NULL,      -- NULL = ongoing
    action_label  NVARCHAR(20)      NOT NULL,  -- Donate | Volunteer
    created_by    INT               NULL,      -- NULL for seed calls
    created_at    DATETIME2(0)      NOT NULL CONSTRAINT DF_campaigns_created_at DEFAULT (SYSUTCDATETIME()),
    status        NVARCHAR(10)      NOT NULL CONSTRAINT DF_campaigns_status DEFAULT (N'pending'),
    review_note   NVARCHAR(500)     NOT NULL CONSTRAINT DF_campaigns_review_note DEFAULT (N''),
    reviewed_at   DATETIME2(0)      NULL,
    reviewed_by   INT               NULL,
    CONSTRAINT CK_campaigns_category CHECK (
        category IN (N'Campaign', N'Urgent Need', N'Volunteering')
    ),
    CONSTRAINT CK_campaigns_action_label CHECK (
        action_label IN (N'Donate', N'Volunteer')
    ),
    CONSTRAINT CK_campaigns_status CHECK (
        status IN (N'pending', N'approved', N'rejected')
    ),
    CONSTRAINT FK_campaigns_users_created_by FOREIGN KEY (created_by)
        REFERENCES dbo.users (id) ON DELETE SET NULL,
    CONSTRAINT FK_campaigns_users_reviewed_by FOREIGN KEY (reviewed_by)
        REFERENCES dbo.users (id) ON DELETE SET NULL
);
GO

CREATE INDEX IX_campaigns_category ON dbo.campaigns (category);
CREATE INDEX IX_campaigns_status ON dbo.campaigns (status);
CREATE INDEX IX_campaigns_created_by ON dbo.campaigns (created_by);
CREATE INDEX IX_campaigns_reviewed_by ON dbo.campaigns (reviewed_by);
GO

CREATE TABLE dbo.pledges (
    id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_pledges PRIMARY KEY,
    campaign_id  INT               NOT NULL,
    user_id      INT               NOT NULL,
    kind         NVARCHAR(10)      NOT NULL,  -- donation | volunteer
    amount       DECIMAL(12,2)     NULL,      -- NULL for volunteer sign-ups
    message      NVARCHAR(500)     NOT NULL CONSTRAINT DF_pledges_message DEFAULT (N''),
    status       NVARCHAR(10)      NOT NULL CONSTRAINT DF_pledges_status DEFAULT (N'pledged'),
    recipient_id INT               NULL,
    delivered_at DATETIME2(0)      NULL,
    created_at   DATETIME2(0)      NOT NULL CONSTRAINT DF_pledges_created_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT CK_pledges_kind CHECK (kind IN (N'donation', N'volunteer')),
    CONSTRAINT CK_pledges_status CHECK (status IN (N'pledged', N'delivered')),
    CONSTRAINT FK_pledges_campaigns FOREIGN KEY (campaign_id)
        REFERENCES dbo.campaigns (id) ON DELETE CASCADE,
    CONSTRAINT FK_pledges_users_donor FOREIGN KEY (user_id)
        REFERENCES dbo.users (id) ON DELETE CASCADE,
    CONSTRAINT FK_pledges_users_recipient FOREIGN KEY (recipient_id)
        REFERENCES dbo.users (id) ON DELETE SET NULL
);
GO

CREATE INDEX IX_pledges_campaign_id ON dbo.pledges (campaign_id);
CREATE INDEX IX_pledges_user_id ON dbo.pledges (user_id);
CREATE INDEX IX_pledges_recipient_id ON dbo.pledges (recipient_id);
GO
