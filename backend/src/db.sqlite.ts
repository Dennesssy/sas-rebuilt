import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

export interface Lead {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  serviceArea?: string;
  signature?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  licenseEncrypted?: string;
  onboarded?: number | boolean;
  features?: string | null;
  role?: string;
  createdAt?: string;
}

export interface Invite {
  token: string;
  email: string;
  role?: string;
  expiresAt?: string;
  used?: number | boolean;
  createdAt?: string;
}

export interface AuditLog {
  id?: string;
  actor_id: string;
  target_user_id: string;
  action: string;
  reason?: string | null;
  ip_address?: string | null;
  createdAt?: string;
}

const DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'sas.sqlite3');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// create tables
db.prepare(`
  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    firstName TEXT,
    lastName TEXT,
    phone TEXT,
    serviceArea TEXT,
    signature TEXT,
    status TEXT,
    createdAt TEXT,
    updatedAt TEXT
  );
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    firstName TEXT,
    lastName TEXT,
    password TEXT,
    licenseEncrypted TEXT,
    onboarded INTEGER DEFAULT 0,
    features TEXT,
    role TEXT,
    createdAt TEXT
  );
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS invites (
    token TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    role TEXT DEFAULT 'agent',
    expiresAt TEXT,
    used INTEGER DEFAULT 0,
    createdAt TEXT
  );
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    target_user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    reason TEXT,
    ip_address TEXT,
    createdAt TEXT NOT NULL
  );
`).run();

export const createLead = ({ id, email, firstName, lastName, phone, serviceArea, signature, status }: Lead) => {
  const now = new Date().toISOString();
  const leadId = id || Math.random().toString(36).substr(2, 9);
  const stmt = db.prepare(`
    INSERT INTO leads (id, email, firstName, lastName, phone, serviceArea, signature, status, createdAt, updatedAt)
    VALUES (@id, @email, @firstName, @lastName, @phone, @serviceArea, @signature, @status, @createdAt, @updatedAt)
  `);
  stmt.run({
    id: leadId,
    email,
    firstName: firstName || '',
    lastName: lastName || '',
    phone: phone || '',
    serviceArea: serviceArea || '',
    signature: signature || '',
    status: status || 'pending_verification',
    createdAt: now,
    updatedAt: now,
  });
  return getLeadById(leadId);
};

export const getLeadById = (id: string) => db.prepare('SELECT * FROM leads WHERE id = ?').get(id);

export const getLeads = (limit = 500, offset = 0) => db.prepare('SELECT * FROM leads ORDER BY createdAt DESC LIMIT ? OFFSET ?').all(limit, offset);

export const getLeadsCount = () => {
  const r = db.prepare('SELECT COUNT(*) as count FROM leads').get();
  return r ? r.count : 0;
};

export const getLeadsCountByStatus = () => db.prepare('SELECT status, COUNT(*) as count FROM leads GROUP BY status').all();

export const getLeadsCountByServiceArea = () => db.prepare('SELECT serviceArea, COUNT(*) as count FROM leads GROUP BY serviceArea').all();

export const getNewLeadsCountSince = (isoDate: string) => {
  const r = db.prepare('SELECT COUNT(*) as count FROM leads WHERE createdAt >= ?').get(isoDate);
  return r ? r.count : 0;
};

// Users
export const createUser = ({ id, email, firstName, lastName, password, role = 'user', licenseEncrypted = '', onboarded = 0, features = null }: User) => {
  const now = new Date().toISOString();
  const userId = id || Math.random().toString(36).substr(2, 9);
  const cap = parseInt(process.env.DIRECTORY_CAP || '2000', 10);
  if (role === 'agent') {
    const rc: any = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('agent');
    const count = rc ? rc.count : 0;
    if (count >= cap) {
      const err: any = new Error(`Directory capacity reached (${cap})`);
      err.statusCode = 403;
      throw err;
    }
  }
  const stmt = db.prepare(`
    INSERT INTO users (id, email, firstName, lastName, password, licenseEncrypted, onboarded, features, role, createdAt)
    VALUES (@id, @email, @firstName, @lastName, @password, @licenseEncrypted, @onboarded, @features, @role, @createdAt)
  `);
  stmt.run({ id: userId, email, firstName: firstName || '', lastName: lastName || '', password: password || '', licenseEncrypted: licenseEncrypted || '', onboarded: onboarded ? 1 : 0, features: features ? JSON.stringify(features) : null, role, createdAt: now });
  return getUserById(userId);
};

export const getUserByEmail = (email: string) => db.prepare('SELECT id, email, firstName, lastName, password, licenseEncrypted, onboarded, features, role, createdAt FROM users WHERE email = ?').get(email);

export const getUserById = (id: string) => db.prepare('SELECT id, email, firstName, lastName, licenseEncrypted, onboarded, features, role, createdAt FROM users WHERE id = ?').get(id);

export const updateUserFeatures = (id: string, features: any) => db.prepare('UPDATE users SET features = @features WHERE id = @id').run({ id, features: features ? JSON.stringify(features) : null });

export const getAgentsCount = () => {
  const r = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'agent'").get();
  return r ? r.count : 0;
};

export const getActiveAgentsCount = () => {
  const r = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'agent' AND onboarded = 1").get();
  return r ? r.count : 0;
};

export const setOnboarded = (id: string, onboarded: boolean | number) => db.prepare('UPDATE users SET onboarded = ? WHERE id = ?').run(onboarded ? 1 : 0, id);

export const setSetting = (key: string, value: any) => {
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (@key, @value)');
  stmt.run({ key, value: value ? JSON.stringify(value) : null });
  return getSetting(key);
};

export const getSetting = (key: string) => {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return r ? JSON.parse(r.value) : null;
};

export const setInvite = ({ token, email, role = 'agent', expiresAt }: Invite) => {
  const now = new Date().toISOString();
  const i: Invite = {
    token,
    email,
    role,
    expiresAt: expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    used: 0,
    createdAt: now,
  };
  const stmt = db.prepare('INSERT OR REPLACE INTO invites (token, email, role, expiresAt, used, createdAt) VALUES (@token, @email, @role, @expiresAt, @used, @createdAt)');
  stmt.run(i);
  return getInviteByToken(token);
};

export const getInviteByToken = (token: string) => db.prepare('SELECT * FROM invites WHERE token = ?').get(token);

export const useInvite = (token: string) => db.prepare('UPDATE invites SET used = 1 WHERE token = ?').run(token);

export const createAuditLog = ({ id, actorId, targetUserId, action, reason = null, ipAddress = null }: any) => {
  const now = new Date().toISOString();
  const logId = id || Math.random().toString(36).substr(2, 9);
  const stmt = db.prepare('INSERT INTO audit_logs (id, actor_id, target_user_id, action, reason, ip_address, createdAt) VALUES (@id, @actorId, @targetUserId, @action, @reason, @ipAddress, @createdAt)');
  stmt.run({ id: logId, actorId, targetUserId, action, reason, ipAddress, createdAt: now });
  return { id: logId, actorId, targetUserId, action, reason, ipAddress, createdAt: now };
};

export default db;
