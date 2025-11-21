import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';

test('POST /api/auth/supabase-exchange accepts test token and sets cookie', async () => {
  process.env.SUPABASE_TEST_MODE = 'true';
  process.env.USE_SUPABASE_AUTH = 'true';
  const app = (await import('../../src/server.js')).default;
  const res = await supertest(app).post('/api/auth/supabase-exchange').send({ accessToken: 'test-supabase-token' });
  assert.equal(res.status, 200);
  assert.ok(res.headers['set-cookie'] && res.headers['set-cookie'].some(c => c.startsWith('sas_refresh=')));
  const meRes = await supertest(app).get('/api/auth/me').set('Cookie', res.headers['set-cookie']);
  assert.equal(meRes.status, 200);
  assert.ok(meRes.body.user);
});
