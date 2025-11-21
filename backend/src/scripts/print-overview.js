#!/usr/bin/env node
import dotenv from 'dotenv';
import { getLeadsCount, getAgentsCount, getNewLeadsCountSince } from '../db';

dotenv.config();

async function main() {
  const totalLeads = (await getLeadsCount()) || 0;
  const totalAgents = (await getAgentsCount()) || 0;
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const newLeads30Days = await getNewLeadsCountSince(since);
  const cap = parseInt(process.env.DIRECTORY_CAP || '2000', 10);
  console.log({ totalLeads, totalAgents, newLeads30Days, directoryCap: cap, remainingSlots: Math.max(0, cap - totalAgents) });
}

main().catch((e) => { console.error('Print overview failed', e.message || e); process.exit(1); });
