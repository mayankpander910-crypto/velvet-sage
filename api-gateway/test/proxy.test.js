import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let backend;
let gateway;
let gatewayUrl;

before(async () => {
  backend = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    res.statusCode = 201;
    res.setHeader('content-type', 'application/json');
    res.setHeader('set-cookie', ['session=one; HttpOnly', 'csrf=two; SameSite=Lax']);
    res.end(JSON.stringify({
      method: req.method,
      url: req.url,
      body: Buffer.concat(chunks).toString(),
      cookie: req.headers.cookie,
      origin: req.headers.origin || null,
    }));
  });
  await new Promise((resolve) => backend.listen(0, '127.0.0.1', resolve));
  process.env.BACKEND_URL = `http://127.0.0.1:${backend.address().port}`;

  gateway = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => gateway.once('listening', resolve));
  gatewayUrl = `http://127.0.0.1:${gateway.address().port}`;
});

after(async () => {
  await Promise.all([
    new Promise((resolve, reject) => gateway.close((error) => error ? reject(error) : resolve())),
    new Promise((resolve, reject) => backend.close((error) => error ? reject(error) : resolve())),
  ]);
});

test('proxies API path, query, method, body, and cookies while stripping browser origin', async () => {
  const response = await fetch(`${gatewayUrl}/api/test?source=spa`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: 'vs_admin_token=session',
      origin: 'https://velvetsage.example',
    },
    body: JSON.stringify({ ok: true }),
  });

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    method: 'POST',
    url: '/api/test?source=spa',
    body: '{"ok":true}',
    cookie: 'vs_admin_token=session',
    origin: null,
  });
  assert.deepEqual(response.headers.getSetCookie(), [
    'session=one; HttpOnly',
    'csrf=two; SameSite=Lax',
  ]);
});
