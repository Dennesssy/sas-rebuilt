#!/usr/bin/env node
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import { setInvite, getInviteByToken, useInvite, createUser, getUserByEmail, getUserById } from '../db';
import bcrypt from 'bcryptjs';
import { encryptLicense, decryptLicense } from '../utils/crypto.js';

dotenv.config();

async function main() {
  console.log('Testing invite flow');
  const email = `invite-test-${Date.now()}@example.com`;
  const token = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await setInvite({ token, email, role: 'agent', expiresAt });
  const invite = await getInviteByToken(token);
  console.log('Created invite:', invite.email, invite.token);

  // Accept invite by creating user directly (simulate POST /api/invites/accept)
  const hashed = bcrypt.hashSync('password123', 10);
  const licenseNumber = 'LIC-TEST-1234';
  const encrypted = encryptLicense(licenseNumber);
  const user = await createUser({ id: `agent-${Date.now()}`, email, firstName: 'Invited', lastName: 'Agent', password: hashed, role: 'agent', licenseEncrypted: encrypted, onboarded: 0 });
  await useInvite(token);
  console.log('Created user via invite:', user.email, user.id);
  const fetched = await getUserByEmail(email);
  console.log('Fetch user, licenseEncrypted (stored):', fetched.licenseEncrypted ? 'ENCRYPTED' : 'NONE');
  console.log('Encrypted stored equals?', fetched.licenseEncrypted === encrypted);
  console.log('Decrypted license equals original?', decryptLicense(fetched.licenseEncrypted) === licenseNumber);
}

main().catch(e => { console.error('Invite test failed', e); process.exit(1); });
