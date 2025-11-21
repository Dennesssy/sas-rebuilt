-- Leads table
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  firstName TEXT,
  lastName TEXT,
  phone TEXT,
  serviceArea TEXT,
  signature TEXT,
  status TEXT,
  createdAt TIMESTAMPTZ DEFAULT NOW(),
  updatedAt TIMESTAMPTZ DEFAULT NOW()
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  firstName TEXT,
  lastName TEXT,
  password TEXT,
  "licenseEncrypted" TEXT,
  onboarded BOOLEAN DEFAULT FALSE,
  features JSONB,
  role TEXT DEFAULT 'user',
  createdAt TIMESTAMPTZ DEFAULT NOW()
);

-- invites
CREATE TABLE IF NOT EXISTS invites (
  token TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'agent',
  "expiresAt" TIMESTAMPTZ,
  used BOOLEAN DEFAULT FALSE,
  createdAt TIMESTAMPTZ DEFAULT NOW()
);

-- settings
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_leads_createdAt ON leads (createdAt);
CREATE INDEX IF NOT EXISTS idx_users_onboarded ON users (onboarded);
