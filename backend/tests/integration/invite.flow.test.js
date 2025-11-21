import test from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import { createUser, setInvite, getInviteByToken, getUserByEmail } from '../../src/db.js';

test('Admin can create invite; user can accept invite and be added to db', async () => {
  // Ensure we import server after setting any test-mode envs if needed
  const app = (await import('../../src/server.js')).default;
  const adminEmail = 'seedadmin@example.com';
  const admin = await createUser({ id: `admin-${Date.now()}`, email: adminEmail, firstName: 'Seed', lastName: 'Admin', password: 'hashed', role: 'admin' });
  const jwt = (await import('../../src/middleware/auth.js')).createToken({ id: admin.id, email: admin.email, role: 'admin' });

  const inviteResponse = await supertest(app).post('/api/invites').set('Authorization', `Bearer ${jwt}`).send({ email: 'invited@example.com', role: 'agent' });
  assert.equal(inviteResponse.status, 200);
  const token = inviteResponse.body.invite.token;
  assert.ok(token);

  const acceptRes = await supertest(app).post('/api/invites/accept').send({ token, firstName: 'Invited', lastName: 'User', email: 'invited@example.com', password: 'password123', licenseNumber: 'LIC-TEST-123' });
  assert.equal(acceptRes.status, 201);
  const user = await getUserByEmail('invited@example.com');
  assert.ok(user);
  assert.equal(user.email, 'invited@example.com');
});
