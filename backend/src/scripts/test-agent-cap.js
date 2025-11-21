#!/usr/bin/env node
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { getAgentsCount, createUser } from '../db';

dotenv.config();

const iterations = parseInt(process.env.TEST_ITER || '6', 10);
const cap = parseInt(process.env.DIRECTORY_CAP || '5', 10); // default small cap for test

async function main() {
  console.log('Starting agent cap test');
  console.log('Current agents count:', await getAgentsCount());
  for (let i = 0; i < iterations; i++) {
    const email = `agent${i}_${Date.now()}@example.com`;
    const pass = bcrypt.hashSync('password123', 10);
    try {
      const user = await createUser({ id: `agent-${i}-${Date.now()}`, email, firstName: 'Agent', lastName: `${i}`, password: pass, role: 'agent' });
      console.log('Created agent:', user.email);
    } catch (err) {
      console.warn('Create failed at iteration', i, 'error:', err.message || err);
      break;
    }
  }
  console.log('Final agents count:', await getAgentsCount());
}

main().catch(err => {
  console.error('Test failed', err);
  process.exit(1);
});
