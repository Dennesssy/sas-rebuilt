#!/usr/bin/env node
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { createUser, getAgentsCount } from '../db';

dotenv.config();

async function main() {
  console.log('Test that non-agent users are not prevented by cap');
  const initialAgents = await getAgentsCount();
  const cap = parseInt(process.env.DIRECTORY_CAP || '2000', 10);
  console.log('Cap:', cap, 'agents count:', initialAgents);
  // Create a regular 'user' even if cap reached
  const hashed = bcrypt.hashSync('pass123', 10);
  const userA = await createUser({ email: `u-${Date.now()}@example.com`, password: hashed, firstName: 'Test', lastName: 'UserA', role: 'user' });
  const userB = await createUser({ email: `u2-${Date.now()}@example.com`, password: hashed, firstName: 'Test', lastName: 'UserB', role: 'user' });
  console.log('Created users:', userA.email, userB.email);
  process.exit(0);
}

main().catch(e => {
  console.error('User cap test failed', e.message || e);
  process.exit(1);
});
