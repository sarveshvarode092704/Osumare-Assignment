const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

describe('Task Manager API', () => {
  let server;
  let baseUrl;
  let app;

  before(async () => {
    app = createApp({ seed: false });
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    process.env.ENABLE_AUTH = 'false';
    app.locals.store.reset({ seed: false });
  });

  it('creates, reads, updates, and deletes a task', async () => {
    const createRes = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Write integration tests',
        description: 'Cover all CRUD endpoints and status codes',
        priority: 'high'
      })
    });

    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.data.id, 1);
    assert.equal(created.data.status, 'pending');
    assert.equal(created.data.priority, 'high');

    const getRes = await fetch(`${baseUrl}/tasks/1`);
    assert.equal(getRes.status, 200);
    const fetched = await getRes.json();
    assert.equal(fetched.data.title, 'Write integration tests');

    const updateRes = await fetch(`${baseUrl}/tasks/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Write full integration tests',
        description: 'Cover CRUD, filtering, sorting, and auth',
        status: 'completed',
        priority: 'medium'
      })
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.data.status, 'completed');
    assert.equal(updated.data.title, 'Write full integration tests');

    const deleteRes = await fetch(`${baseUrl}/tasks/1`, { method: 'DELETE' });
    assert.equal(deleteRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/tasks/1`);
    assert.equal(missingRes.status, 404);
  });

  it('returns 400 on missing required fields and malformed IDs', async () => {
    const badCreate = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' })
    });
    assert.equal(badCreate.status, 400);
    const errBody = await badCreate.json();
    assert.equal(errBody.error, 'Validation failed');
    assert.equal(errBody.details.length, 2);

    const badId = await fetch(`${baseUrl}/tasks/abc`);
    assert.equal(badId.status, 400);
  });

  it('returns 400 on malformed JSON syntax', async () => {
    const res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": "Broken JSON"'
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, 'Invalid JSON payload');
  });

  it('supports filtering, searching, sorting, and pagination', async () => {
    const seedItems = [
      { title: 'Alpha task', description: 'First', status: 'pending', priority: 'low' },
      { title: 'Beta task', description: 'Second', status: 'in_progress', priority: 'high' },
      { title: 'Gamma task', description: 'Third', status: 'in_progress', priority: 'medium' },
      { title: 'Delta task', description: 'Fourth', status: 'completed', priority: 'high' }
    ];

    for (const item of seedItems) {
      await fetch(`${baseUrl}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
    }

    const filtered = await fetch(
      `${baseUrl}/tasks?status=in_progress&sortBy=priority&order=desc&page=1&limit=1`
    );
    assert.equal(filtered.status, 200);
    const filteredBody = await filtered.json();
    assert.equal(filteredBody.data.length, 1);
    assert.equal(filteredBody.data[0].title, 'Beta task');
    assert.deepEqual(filteredBody.pagination, {
      total: 2,
      page: 1,
      limit: 1,
      totalPages: 2
    });

    const searched = await fetch(`${baseUrl}/tasks?search=fourth`);
    assert.equal(searched.status, 200);
    const searchedBody = await searched.json();
    assert.equal(searchedBody.data.length, 1);
    assert.equal(searchedBody.data[0].title, 'Delta task');
  });

  it('enforces authentication and role authorization when ENABLE_AUTH=true', async () => {
    process.env.ENABLE_AUTH = 'true';

    const unauthRes = await fetch(`${baseUrl}/tasks`);
    assert.equal(unauthRes.status, 401);

    const userLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'user', password: 'user123' })
    });
    assert.equal(userLogin.status, 200);
    const { token: userToken } = await userLogin.json();

    const createRes = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`
      },
      body: JSON.stringify({
        title: 'Protected task',
        description: 'Created by standard user'
      })
    });
    assert.equal(createRes.status, 201);

    // Non-admin user cannot delete tasks
    const forbiddenDelete = await fetch(`${baseUrl}/tasks/1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(forbiddenDelete.status, 403);

    const adminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const { token: adminToken } = await adminLogin.json();

    const allowedDelete = await fetch(`${baseUrl}/tasks/1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(allowedDelete.status, 200);
  });
});
