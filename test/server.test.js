'use strict';

process.env.PORT = '0';
process.env.HOST = '127.0.0.1';

const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { server, tasks } = require('../server');

let baseUrl;

before(async () => {
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('health endpoints return successful status payloads', async () => {
  for (const path of ['/health/live', '/health/ready']) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: path.endsWith('live') ? 'live' : 'ready' });
  }
});

test('task can be created and listed', async () => {
  const response = await fetch(`${baseUrl}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Ship local platform baseline' }),
  });
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.title, 'Ship local platform baseline');
  assert.equal(created.status, 'open');
  assert.match(created.id, /^task-\d+$/);

  const listed = await fetch(`${baseUrl}/api/v1/tasks`);
  assert.equal(listed.status, 200);
  assert.ok((await listed.json()).some((task) => task.id === created.id));
});

test('invalid task titles are rejected', async () => {
  for (const title of ['', '   ', 'x'.repeat(121)]) {
    const response = await fetch(`${baseUrl}/api/v1/tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    assert.equal(response.status, 400);
  }
});

test('malformed JSON and unknown routes return errors', async () => {
  const malformed = await fetch(`${baseUrl}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{',
  });
  assert.equal(malformed.status, 400);

  const missing = await fetch(`${baseUrl}/missing`);
  assert.equal(missing.status, 404);
});

test('task storage is process-local', () => {
  assert.ok(Array.isArray(tasks));
});
