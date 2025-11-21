#!/usr/bin/env node
import dotenv from 'dotenv';
import { createLead, getLeadById, getLeads } from '../db';

dotenv.config();

async function main() {
  console.log('Testing DB connection...');
  const lead = await createLead({ email: `test${Date.now()}@example.com`, firstName: 'Test', lastName: 'User', phone: '555-1234', serviceArea: 'Test', signature: '' });
  console.log('Created lead:', lead?.id || lead);
  const fetched = await getLeadById(lead.id || lead.id);
  console.log('Fetched lead:', fetched?.email || fetched);
  const list = await getLeads(5, 0);
  console.log('Leads total fetched:', (list || []).length);
  process.exit(0);
}

main().catch(err => {
  console.error('DB test failed:', err.message);
  process.exit(2);
});
