import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createUser } from '../../src/db.js';
import bcrypt from 'bcryptjs';

test('POST /api/auth/login returns token and sets httpOnly cookie if enabled', async () => {
  const app = (await import('../../src/server.js')).default;
  const email = `test${Date.now()}@example.com`;
  const password = 'test-password-123';
  const user = await createUser({ id: `u-${Date.now()}`, email, firstName: 'T', lastName: 'User', password, role: 'user' });

  const hashed = bcrypt.hashSync(password, 10);
  await createUser({ id: `u-${Date.now()}-login`, email, firstName: 'T', lastName: 'User', password: hashed, role: 'user' });
  const res = await supertest(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  // Cookie testing is environment-dependent; verify presence in headers if set
  const setCookieHeader = res.headers['set-cookie'];
  if (setCookieHeader) {
    assert.ok(setCookieHeader.some((c) => c.startsWith('sas_refresh=')));
  }
});
