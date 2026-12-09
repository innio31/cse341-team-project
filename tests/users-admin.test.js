import { describe, expect, test } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import app from '../app.js';
import { createUser, getRoleByName } from '../src/models/users.js';

const seedAccount = async ({ displayName, username, email, password, roleName }) => {
  const roleDoc = await getRoleByName(roleName);
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser({
    displayName,
    username,
    email,
    passwordHash,
    role: roleDoc._id
  });
  return user._id.toString();
};

const loginAs = async (identifier, password) => {
  const agent = request.agent(app);
  const loginRes = await agent
    .post('/login')
    .type('form')
    .send({ identifier, password });

  expect(loginRes.status).toBe(302);
  return agent;
};

describe('Protected User Admin Page and API (Feature Set 3)', () => {
  test('redirects signed-out visitors from GET /users to /login', async () => {
    const response = await request(app).get('/users');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  test('returns 401 for signed-out calls to /api/users endpoints', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    const rGet = await request(app).get('/api/users');
    const rPut = await request(app).put(`/api/users/${fakeId}`).send({
      displayName: 'Test',
      username: 'testuser',
      email: 'test@example.com'
    });
    const rDel = await request(app).delete(`/api/users/${fakeId}`);

    expect(rGet.status).toBe(401);
    expect(rPut.status).toBe(401);
    expect(rDel.status).toBe(401);
  });

  test('customer sees only their own account, can update/delete self, and gets 403 on other users', async () => {
    const otherId = await seedAccount({
      displayName: 'Other User',
      username: 'otheruser',
      email: 'other@example.com',
      password: 'Password123!',
      roleName: 'customer'
    });
    const userId = await seedAccount({
      displayName: 'Alice Rider',
      username: 'alice',
      email: 'alice@example.com',
      password: 'Password123!',
      roleName: 'customer'
    });
    const agent = await loginAs('alice@example.com', 'Password123!');

    const pageRes = await agent.get('/users');
    expect(pageRes.status).toBe(200);
    expect(pageRes.text).toContain('My Account');

    const listRes = await agent.get('/api/users');
    expect(listRes.status).toBe(200);
    expect(listRes.body.users).toHaveLength(1);
    expect(listRes.body.users[0].id).toBe(userId);
    expect(listRes.body.users[0]).not.toHaveProperty('passwordHash');

    expect(listRes.body.pagination).toEqual({
      currentPage: 1,
      perPage: 10,
      totalItems: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false
    });

    // Cannot update another user
    const forbiddenUpdate = await agent.put(`/api/users/${otherId}`).send({
      displayName: 'Hacked',
      username: 'hacked',
      email: 'hacked@example.com'
    });
    expect(forbiddenUpdate.status).toBe(403);

    // Cannot escalate own role to admin
    const escalateRole = await agent.put(`/api/users/${userId}`).send({
      displayName: 'Alice Rider',
      username: 'alice',
      email: 'alice@example.com',
      role: 'admin'
    });
    expect(escalateRole.status).toBe(403);

    // Can update own profile
    const ownUpdate = await agent.put(`/api/users/${userId}`).send({
      displayName: 'Alice Updated',
      username: 'alice_updated',
      email: 'alice.updated@example.com'
    });
    expect(ownUpdate.status).toBe(200);
    expect(ownUpdate.body.displayName).toBe('Alice Updated');
    expect(ownUpdate.body.username).toBe('alice_updated');
    expect(ownUpdate.body.role).toBe('customer');
    expect(ownUpdate.body).not.toHaveProperty('passwordHash');

    // Cannot delete another user
    const forbiddenDelete = await agent.delete(`/api/users/${otherId}`);
    expect(forbiddenDelete.status).toBe(403);

    // Can delete own account and session is cleared
    const selfDelete = await agent.delete(`/api/users/${userId}`);
    expect(selfDelete.status).toBe(200);
    expect(selfDelete.body.selfDeleted).toBe(true);

    const afterDelete = await agent.get('/api/users');
    expect(afterDelete.status).toBe(401);
  });

  test('admin sees dashboard link, all users, and can update/delete any user', async () => {
    const targetId = await seedAccount({
      displayName: 'Bob Customer',
      username: 'bob',
      email: 'bob@example.com',
      password: 'Password123!',
      roleName: 'customer'
    });
    await seedAccount({
      displayName: 'Admin Boss',
      username: 'adminuser',
      email: 'admin@example.com',
      password: 'Password123!',
      roleName: 'admin'
    });
    const agent = await loginAs('admin@example.com', 'Password123!');

    // Admin dashboard includes link to /users
    const dashRes = await agent.get('/admin-dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.text).toContain('/users');

    // Admin gets all users without passwordHash
    const listRes = await agent.get('/api/users');
    expect(listRes.status).toBe(200);
    expect(listRes.body.users).toHaveLength(2);
    expect(
      listRes.body.users.every((u) => !Object.hasOwn(u, 'passwordHash'))
    ).toBe(true);

    expect(listRes.body.pagination).toEqual({
      currentPage: 1,
      perPage: 10,
      totalItems: 2,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false
    });

    // Admin updates another user including role
    const updateRes = await agent.put(`/api/users/${targetId}`).send({
      displayName: 'Bob Promoted',
      username: 'bob_admin',
      email: 'bob.admin@example.com',
      role: 'admin'
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.displayName).toBe('Bob Promoted');
    expect(updateRes.body.role).toBe('admin');

    // Invalid ObjectId returns 400
    const badIdRes = await agent.put('/api/users/not-a-valid-id').send({
      displayName: 'X',
      username: 'x',
      email: 'x@example.com'
    });
    expect(badIdRes.status).toBe(400);

    // Non-existent valid ObjectId returns 404
    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await agent.put(`/api/users/${missingId}`).send({
      displayName: 'Ghost',
      username: 'ghost',
      email: 'ghost@example.com'
    });
    expect(notFoundRes.status).toBe(404);

    // Admin deletes another user -> 204
    const deleteRes = await agent.delete(`/api/users/${targetId}`);
    expect(deleteRes.status).toBe(204);

    // Deleting again -> 404
    const deleteAgain = await agent.delete(`/api/users/${targetId}`);
    expect(deleteAgain.status).toBe(404);
  });

  test('enforces role changes and user deletion immediately on existing sessions', async () => {
    const primaryAdminId = await seedAccount({
      displayName: 'Primary Admin',
      username: 'primaryadmin',
      email: 'primary@example.com',
      password: 'Password123!',
      roleName: 'admin'
    });
    const secondaryAdminId = await seedAccount({
      displayName: 'Secondary Admin',
      username: 'secondaryadmin',
      email: 'secondary@example.com',
      password: 'Password123!',
      roleName: 'admin'
    });

    const primaryAgent = await loginAs('primary@example.com', 'Password123!');
    const secondaryAgent = await loginAs('secondary@example.com', 'Password123!');

    // Secondary admin initially has admin privileges
    const initialDash = await secondaryAgent.get('/admin-dashboard');
    expect(initialDash.status).toBe(200);

    const initialList = await secondaryAgent.get('/api/users');
    expect(initialList.status).toBe(200);
    expect(initialList.body.users).toHaveLength(2);

    // Primary admin demotes secondary admin to customer
    const demoteRes = await primaryAgent.put(`/api/users/${secondaryAdminId}`).send({
      displayName: 'Secondary Admin',
      username: 'secondaryadmin',
      email: 'secondary@example.com',
      role: 'customer'
    });
    expect(demoteRes.status).toBe(200);
    expect(demoteRes.body.role).toBe('customer');

    // Without logging in again, secondary admin immediately loses admin access
    const demotedDash = await secondaryAgent.get('/admin-dashboard');
    expect(demotedDash.status).toBe(403);

    const demotedList = await secondaryAgent.get('/api/users');
    expect(demotedList.status).toBe(200);
    expect(demotedList.body.users).toHaveLength(1);
    expect(demotedList.body.users[0].id).toBe(secondaryAdminId);
    expect(demotedList.body.users[0].role).toBe('customer');

    const demotedEditOther = await secondaryAgent.put(`/api/users/${primaryAdminId}`).send({
      displayName: 'Hacked Primary',
      username: 'primaryadmin',
      email: 'primary@example.com'
    });
    expect(demotedEditOther.status).toBe(403);

    // Primary admin deletes secondary user -> secondary session is invalidated immediately
    const deleteRes = await primaryAgent.delete(`/api/users/${secondaryAdminId}`);
    expect(deleteRes.status).toBe(204);

    const deletedApiRes = await secondaryAgent.get('/api/users');
    expect(deletedApiRes.status).toBe(401);

    const deletedPageRes = await secondaryAgent.get('/users');
    expect(deletedPageRes.status).toBe(302);
    expect(deletedPageRes.headers.location).toBe('/login');
  });

  test('prevents demoting or deleting the last remaining administrator', async () => {
    const soloAdminId = await seedAccount({
      displayName: 'Solo Admin',
      username: 'soloadmin',
      email: 'solo@example.com',
      password: 'Password123!',
      roleName: 'admin'
    });
    const customerId = await seedAccount({
      displayName: 'Regular Customer',
      username: 'regcustomer',
      email: 'customer@example.com',
      password: 'Password123!',
      roleName: 'customer'
    });

    const adminAgent = await loginAs('solo@example.com', 'Password123!');

    // Cannot demote the only admin
    const demoteLastRes = await adminAgent.put(`/api/users/${soloAdminId}`).send({
      displayName: 'Solo Admin',
      username: 'soloadmin',
      email: 'solo@example.com',
      role: 'customer'
    });
    expect(demoteLastRes.status).toBe(409);

    // Cannot delete the only admin
    const deleteLastRes = await adminAgent.delete(`/api/users/${soloAdminId}`);
    expect(deleteLastRes.status).toBe(409);

    // Promoting another user creates a second admin
    const promoteRes = await adminAgent.put(`/api/users/${customerId}`).send({
      displayName: 'Regular Customer',
      username: 'regcustomer',
      email: 'customer@example.com',
      role: 'admin'
    });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.role).toBe('admin');

    // Now the original admin can be demoted safely because another admin remains
    const demoteWithBackupRes = await adminAgent.put(`/api/users/${soloAdminId}`).send({
      displayName: 'Solo Admin',
      username: 'soloadmin',
      email: 'solo@example.com',
      role: 'customer'
    });
    expect(demoteWithBackupRes.status).toBe(200);
    expect(demoteWithBackupRes.body.role).toBe('customer');
  });
});
test('admin can paginate users with correct metadata and username sorting', async () => {
  for (let i = 1; i <= 12; i += 1) {
    await seedAccount({
      displayName: `Page User ${i}`,
      username: `pageuser${String(i).padStart(2, '0')}`,
      email: `pageuser${i}@example.com`,
      password: 'Password123!',
      roleName: 'customer'
    });
  }

  await seedAccount({
    displayName: 'Pagination Admin',
    username: 'paginationadmin',
    email: 'paginationadmin@example.com',
    password: 'Password123!',
    roleName: 'admin'
  });

  const agent = await loginAs(
    'paginationadmin@example.com',
    'Password123!'
  );

  const firstPage = await agent.get('/api/users?page=1&limit=10');

  expect(firstPage.status).toBe(200);
  expect(firstPage.body.users).toHaveLength(10);
  expect(firstPage.body.pagination).toEqual({
    currentPage: 1,
    perPage: 10,
    totalItems: 13,
    totalPages: 2,
    hasNextPage: true,
    hasPreviousPage: false
  });

  const usernames = firstPage.body.users.map((user) => user.username);
  expect(usernames).toEqual([...usernames].sort());

  const secondPage = await agent.get('/api/users?page=2&limit=10');

  expect(secondPage.status).toBe(200);
  expect(secondPage.body.users).toHaveLength(3);
  expect(secondPage.body.pagination).toEqual({
    currentPage: 2,
    perPage: 10,
    totalItems: 13,
    totalPages: 2,
    hasNextPage: false,
    hasPreviousPage: true
  });
});
test('rejects invalid pagination parameters', async () => {
  await seedAccount({
    displayName: 'Pagination Admin',
    username: 'paginationadmin',
    email: 'paginationadmin@example.com',
    password: 'Password123!',
    roleName: 'admin'
  });

  const agent = await loginAs(
    'paginationadmin@example.com',
    'Password123!'
  );

  const invalidQueries = [
    '?page=0',
    '?page=-1',
    '?page=abc',
    '?page=1.5',
    '?limit=0',
    '?limit=-1',
    '?limit=abc',
    '?limit=11'
  ];

  for (const query of invalidQueries) {
    const response = await agent.get(`/api/users${query}`);
    expect(response.status).toBe(400);
  }
});