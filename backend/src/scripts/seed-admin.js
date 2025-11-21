#!/usr/bin/env node
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { getUserByEmail, createUser } from '../db';

dotenv.config();

async function seed() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.error('No SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD found; skipping seeding');
    process.exit(1);
    return;
  }
  const existing = await getUserByEmail(email);
  if (existing) {
    console.log('Admin user already exists:', existing.email);
    process.exit(0);
  }
  const hashed = bcrypt.hashSync(password, 10);
  const user = await createUser({ id: 'seed-admin', email, firstName: 'Seed', lastName: 'Admin', password: hashed, role: 'admin' });
  console.log('Seeded admin:', user.email);
  process.exit(0);
}

seed().catch(e => {
  console.error('Seeding failed', e);
  process.exit(2);
});
