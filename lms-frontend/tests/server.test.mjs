import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('..', import.meta.url));

async function startPortal(backendPort) {
  const child = spawn(process.execPath, ['server.mjs'], { cwd, env: { ...process.env, PORT: '0', AUTHSHIELD_BACKEND_URL: `http://127.0.0.1:${backendPort}` }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let output = '';
  const origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(new Error('Portal startup timeout')); }, 5000);
    child.stdout.on('data', (chunk) => {
      output += chunk;
      const match = /http:\/\/127\.0\.0\.1:\d+/.exec(output);
      if (match) { clearTimeout(timer); resolve(match[0]); }
    });
    child.once('error', (error) => { clearTimeout(timer); reject(error); });
    child.once('exit', (code) => { clearTimeout(timer); if (!output) reject(new Error(`Portal exited (${code})`)); });
  });
  return { child, origin };
}

test('development portal serves only secure static assets and forwards session cookies and backend rejections', async () => {
  const received = [];
  const upstream = createServer((req, res) => {
    received.push({ url: req.url, cookie: req.headers.cookie, csrf: req.headers['x-csrf-token'] });
    res.writeHead(403, { 'Content-Type': 'application/json', 'Set-Cookie': 'AUTHSHIELD_USER_SESSION=staging; Path=/; HttpOnly; SameSite=Strict' });
    res.end(JSON.stringify({ status: 403, error_code: 'CLASS_FORBIDDEN', detail: 'Server từ chối quyền.' }));
  });
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  const portal = await startPortal(upstream.address().port);
  try {
    for (const path of ['/', '/login', '/admin/login', '/admin', '/workspace']) {
      const response = await fetch(portal.origin + path);
      assert.equal(response.status, 200, path);
      assert.match(await response.text(), /assets\/app\.mjs/);
      assert.match(response.headers.get('content-security-policy'), /script-src 'self'/);
    }
    assert.equal((await fetch(portal.origin + '/assets/app.mjs')).status, 200);
    for (const path of ['/server.mjs', '/package.json', '/src/app.mjs', '/assets/..%2Fserver.mjs', '/portal']) assert.equal((await fetch(portal.origin + path)).status, 404, path);
    for (const target of ['//external.invalid/api/v2/auth/me', 'http://external.invalid/api/v2/auth/me']) {
      const status = await new Promise((resolve, reject) => {
        const address = new URL(portal.origin);
        const attempt = request({ hostname: address.hostname, port: address.port, path: target, headers: { Cookie: 'AUTHSHIELD_ADMIN_SESSION=must-stay-local' } }, (response) => { response.resume(); resolve(response.statusCode); });
        attempt.once('error', reject);
        attempt.end();
      });
      assert.equal(status, 400, target);
    }
    assert.deepEqual(received, [], 'non-origin-form targets never reach the configured upstream');
    const response = await fetch(portal.origin + '/api/v2/classes/12A1/grades/HS001', { method: 'PUT', headers: { Cookie: 'AUTHSHIELD_USER_SESSION=old', 'X-CSRF-TOKEN': 'bound-token', 'Content-Type': 'application/json' }, body: '{"tx1":9}' });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error_code, 'CLASS_FORBIDDEN');
    assert.match(response.headers.get('set-cookie'), /HttpOnly/);
    assert.deepEqual(received, [{ url: '/api/v2/classes/12A1/grades/HS001', cookie: 'AUTHSHIELD_USER_SESSION=old', csrf: 'bound-token' }]);
  } finally { portal.child.kill(); upstream.closeAllConnections(); await new Promise((resolve) => upstream.close(resolve)); }
});

test('development portal reports 503 when the actual backend is unavailable', async () => {
  const upstream = createServer();
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  const port = upstream.address().port;
  await new Promise((resolve) => upstream.close(resolve));
  const portal = await startPortal(port);
  try {
    const response = await fetch(portal.origin + '/api/v2/auth/me');
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error_code, 'BACKEND_UNAVAILABLE');
  } finally { portal.child.kill(); }
});
