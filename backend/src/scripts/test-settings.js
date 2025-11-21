#!/usr/bin/env node
import { setSetting, getSetting } from '../db';
import dotenv from 'dotenv';
dotenv.config();

async function main() {
  const features = { listing_uploads: true, photo_uploads: true, beta_feature: false };
  await setSetting('global_features', features);
  const got = await getSetting('global_features');
  console.log('Global features:', got);
}

main().catch(e => { console.error('settings test failed', e); process.exit(1); });
