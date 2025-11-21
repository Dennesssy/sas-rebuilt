import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createUser, createAuditLog, setSetting, getUserByEmail } from '../../src/db.js';
import { encryptLicense } from '../../src/utils/crypto.js';

test('GET /api/admin/users/:id/details returns decrypted license for admin when audit enabled', async (t) => {
  process.env.SUPABASE_TEST_MODE = 'true';
  process.env.USE_SUPABASE_AUTH = 'true';
  const app = (await import('../../src/server.js')).default;
  // Ensure admin setting enabled
  await setSetting('admin_audit_enabled', true);

  // Create admin and agent user
  const admin = await createUser({ id: 'admin-test', email: 'admin@test.local', firstName: 'Admin', lastName: 'User', password: 'pass', role: 'admin' });
  const licenseNumber = 'LIC-1234-5678';
  const encrypted = encryptLicense(licenseNumber);
  const agent = await createUser({ id: 'agent-test', email: 'agent@test.local', firstName: 'Agent', lastName: 'Worker', password: 'pass', role: 'agent', licenseEncrypted: encrypted });

  // Create a token for admin via the existing createToken util or login flow; for test we'll create a simple JWT matching current logic
  const jwt = (await import('../../src/middleware/auth.js')).createToken({ id: admin.id, email: admin.email, role: 'admin' });

  // Make request (include reason query param required when admin audit is enabled)
  const res = await supertest(app).get(`/api/admin/users/${agent.id}/details?reason=test-audit`).set('Authorization', `Bearer ${jwt}`);
  assert.equal(res.status, 200);
  const { user } = res.body;
  assert.ok(user);
  assert.equal(user.license, licenseNumber);

  // Audit log should have been created
  const { getAuditLogsByTargetUser } = await import('../../src/db.js');
  const logs = await getAuditLogsByTargetUser(agent.id);
  assert.ok(Array.isArray(logs));
  assert.ok(logs.length > 0);
  assert.equal(logs[0].action, 'view_license');
});

test('GET /api/admin/users/:id/details returns masked license when audit disabled', async (t) => {
  await setSetting('admin_audit_enabled', false);
  const admin = await createUser({ id: 'admin-test-2', email: 'admin2@test.local', firstName: 'Admin', lastName: 'User2', password: 'pass', role: 'admin' });
  const agent = await getUserByEmail('agent@test.local');
  const jwt = (await import('../../src/middleware/auth.js')).createToken({ id: admin.id, email: admin.email, role: 'admin' });
  const res = await supertest(app).get(`/api/admin/users/${agent.id}/details`).set('Authorization', `Bearer ${jwt}`);
  assert.equal(res.status, 200);
  assert.ok(res.body.user.licenseMasked);
});

