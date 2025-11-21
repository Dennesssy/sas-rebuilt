#!/usr/bin/env node
import dotenv from 'dotenv';
import sqliteDB from '../db.sqlite';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function migrateLeads() {
  const leads = sqliteDB.prepare('SELECT * FROM leads').all();
  for (const l of leads) {
    const insert = { ...l };
    insert.createdAt = l.createdAt || new Date().toISOString();
    insert.updatedAt = l.updatedAt || insert.createdAt;
    const { error } = await supabase.from('leads').upsert([insert]);
    if (error) console.warn('Insert lead failed', error.message, insert.id);
  }
  console.log('Leads migrated:', leads.length);
}

async function migrateUsers() {
  const users = sqliteDB.prepare('SELECT id, email, firstName, lastName, password, role, createdAt FROM users').all();
  for (const u of users) {
    const insert = { ...u };
    insert.createdAt = u.createdAt || new Date().toISOString();
    const { error } = await supabase.from('users').upsert([insert]);
    if (!error && u.password) {
      try {
        await supabase.auth.admin.createUser({ email: u.email, password: u.password, user_metadata: { role: u.role } });
      } catch (e) {
        console.warn('Supabase createUser failed for', u.email, e.message || e);
      }
    }
    if (error) console.warn('Insert user failed', error.message, insert.email);
  }
  console.log('Users migrated:', users.length);
}

async function migrateInvites() {
  const invites = sqliteDB.prepare('SELECT * FROM invites').all();
  for (const i of invites) {
    const insert = { ...i };
    insert.createdAt = i.createdAt || new Date().toISOString();
    const { error } = await supabase.from('invites').upsert([insert]);
    if (error) console.warn('Insert invite failed', error.message, insert.token);
  }
  console.log('Invites migrated:', invites.length);
}

async function migrateAuditLogs() {
  const logs = sqliteDB.prepare('SELECT * FROM audit_logs').all();
  for (const l of logs) {
    const insert = { ...l };
    insert.createdAt = l.createdAt || new Date().toISOString();
    const { error } = await supabase.from('audit_logs').upsert([insert]);
    if (error) console.warn('Insert audit log failed', error.message, insert.id);
  }
  console.log('Audit logs migrated:', logs.length);
}

async function main() {
  try {
    await migrateLeads();
    await migrateUsers();
    await migrateInvites();
    await migrateAuditLogs();
    console.log('Migration complete');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed', err);
    process.exit(2);
  }
}

main();
