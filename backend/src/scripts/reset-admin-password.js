#!/usr/bin/env node
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { getUserByEmail, createUser } from '../db';

dotenv.config();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'password123';
  const existing = await getUserByEmail(email);
  const hashed = bcrypt.hashSync(password, 10);
  if (!existing) {
    await createUser({ id: 'seed-admin', email, firstName: 'Seed', lastName: 'Admin', password: hashed, role: 'admin' });
    console.log('Admin created', email);
    return;
  }
  // Update password by deleting and recreating to keep it simple
  const sqlite = (await import('../db.sqlite')).default;
  // Direct SQL update: set password (works for SQLite only); in supabase use update function
  await sqlite.prepare('UPDATE users SET password = ? WHERE email = ?').run(hashed, email);
  console.log('Admin password reset', email);
}

main().catch(e => { console.error('reset admin failed', e); process.exit(1); });
