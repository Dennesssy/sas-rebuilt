#!/usr/bin/env node
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'sas.sqlite3');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);

function hasColumn(table, column) {
  try {
    const info = db.prepare(`PRAGMA table_info(${table});`).all();
    return info.some(i => i.name === column);
  } catch (err) {
    return false;
  }
}

function run() {
  console.log('Checking users table columns');
  if (!hasColumn('users', 'licenseEncrypted')) {
    console.log('Adding licenseEncrypted to users');
    db.prepare("ALTER TABLE users ADD COLUMN licenseEncrypted TEXT;").run();
  }
  if (!hasColumn('users', 'onboarded')) {
    console.log('Adding onboarded to users');
    db.prepare("ALTER TABLE users ADD COLUMN onboarded INTEGER DEFAULT 0;").run();
  }
  if (!hasColumn('users', 'features')) {
    console.log('Adding features to users');
    db.prepare("ALTER TABLE users ADD COLUMN features TEXT;").run();
  }
  if (!hasColumn('users', 'role')) {
    console.log('Adding role to users');
    db.prepare("ALTER TABLE users ADD COLUMN role TEXT;").run();
  }
  if (!hasColumn('invites', 'token')) {
    console.log('Creating invites table');
    db.prepare(`CREATE TABLE IF NOT EXISTS invites (
      token TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      role TEXT DEFAULT 'agent',
      expiresAt TEXT,
      used INTEGER DEFAULT 0,
      createdAt TEXT
    );`).run();
  }
  console.log('Migration complete');
}

run();
