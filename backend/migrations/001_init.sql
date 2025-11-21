-- Create leads table
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  firstName TEXT,
  lastName TEXT,
  phone TEXT,
  serviceArea TEXT,
  signature TEXT,
  status TEXT,
  createdAt TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
  updatedAt TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Create users table (if not using Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  firstName TEXT,
  lastName TEXT,
  password TEXT,
  role TEXT DEFAULT 'user',
  createdAt TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_leads_createdAt ON leads(createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_serviceArea ON leads(serviceArea);
