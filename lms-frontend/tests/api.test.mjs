import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient, ApiError, parseSession, remainingSeconds, gradeEndpoint } from '../src/api.mjs';

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } }); }
const account = { username: 'teacher', full_name: 'Giáo viên', roles: ['ROLE_TEACHER'], assigned_classes: ['12A1'], current_acr: 'S2', is_admin: false };

test('login obtains session-bound CSRF then submits credentials to the backend', async () => {
  const calls = [];
  const api = new ApiClient(async (path, options) => {
    calls.push({ path, options });
    if (path.endsWith('/csrf')) return json({ token: 'csrf-before-login', headerName: 'X-CSRF-TOKEN' });
    return json(account);
  });
  const result = parseSession(await api.request('/api/v2/auth/login', { method: 'POST', body: { username: 'teacher', password: 'fixed', totp: '123456' } }));
  assert.equal(result.username, 'teacher');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].path, '/api/v2/auth/csrf');
  assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'csrf-before-login');
  assert.equal(calls[1].options.credentials, 'same-origin');
  assert.equal(calls[1].options.cache, 'no-store');
  assert.deepEqual(JSON.parse(calls[1].options.body), { username: 'teacher', password: 'fixed', totp: '123456' });
});

test('admin and user mutation use separate CSRF endpoints and caches', async () => {
  const calls = [];
  const api = new ApiClient(async (path, options) => {
    calls.push({ path, options });
    if (path.endsWith('/csrf')) return json({ token: path.includes('/admin/') ? 'admin-token' : 'user-token', headerName: 'X-CSRF-TOKEN' });
    return json({ ok: true });
  });
  await api.request('/api/v2/admin/totp/user', { method: 'POST', body: {} });
  await api.request('/api/v2/classes/12A1/grades/HS001', { method: 'PUT', body: { tx1: 8 } });
  await api.request('/api/v2/admin/totp/user2', { method: 'POST', body: {} });
  assert.deepEqual(calls.map((call) => call.path), ['/api/v2/admin/csrf', '/api/v2/admin/totp/user', '/api/v2/auth/csrf', '/api/v2/classes/12A1/grades/HS001', '/api/v2/admin/totp/user2']);
  assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'admin-token');
  assert.equal(calls[3].options.headers['X-CSRF-TOKEN'], 'user-token');
  assert.equal(calls[4].options.headers['X-CSRF-TOKEN'], 'admin-token');
});

test('successful login rotates cached CSRF before a protected mutation', async () => {
  let csrfCount = 0;
  const sent = [];
  const api = new ApiClient(async (path, options) => {
    if (path.endsWith('/csrf')) return json({ token: `csrf-${++csrfCount}`, headerName: 'X-CSRF-TOKEN' });
    sent.push(options.headers['X-CSRF-TOKEN']);
    return json(account);
  });
  await api.request('/api/v2/auth/login', { method: 'POST', body: {} });
  await api.request('/api/v2/classes/12A1/grades/HS001', { method: 'PUT', body: {} });
  assert.equal(csrfCount, 2);
  assert.deepEqual(sent, ['csrf-1', 'csrf-2']);
});

test('wrong password or MFA remains a failure; no account is fabricated', async () => {
  const api = new ApiClient(async (path) => path.endsWith('/csrf') ? json({ token: 'csrf', headerName: 'X-CSRF-TOKEN' }) : json({ error_code: 'INVALID_CREDENTIALS', detail: 'Sai tài khoản hoặc mã xác thực.' }, 401));
  await assert.rejects(api.request('/api/v2/auth/login', { method: 'POST', body: { username: 'teacher', password: 'wrong', totp: '111111' } }), (error) => error instanceof ApiError && error.status === 401 && error.code === 'INVALID_CREDENTIALS');
});

test('API forbidden preserves backend reason and does not report success', async () => {
  const api = new ApiClient(async (path) => path.endsWith('/csrf') ? json({ token: 'csrf', headerName: 'X-CSRF-TOKEN' }) : json({ error_code: 'CLASS_FORBIDDEN', detail: 'Không có quyền cập nhật lớp.' }, 403));
  await assert.rejects(api.request('/api/v2/classes/OTHER/grades/HS001', { method: 'PUT', body: { tx1: 9 } }), { status: 403, code: 'CLASS_FORBIDDEN', message: 'Không có quyền cập nhật lớp.' });
});

test('optimistic concurrency conflict remains a 409 for the editor', async () => {
  const api = new ApiClient(async (path) => path.endsWith('/csrf') ? json({ token: 'csrf', headerName: 'X-CSRF-TOKEN' }) : json({ error_code: 'STALE_VERSION', detail: 'Dữ liệu đã thay đổi.' }, 409));
  await assert.rejects(api.request('/api/v2/classes/12A1/grades/HS001', { method: 'PUT', body: { version: 1 } }), { status: 409, code: 'STALE_VERSION' });
});

test('unreachable backend is unavailable; never offline success', async () => {
  const api = new ApiClient(async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(api.request('/api/v2/auth/me'), { status: 503, code: 'BACKEND_UNAVAILABLE' });
});

test('invalid JSON does not become a successful action', async () => {
  const api = new ApiClient(async () => new Response('<html>Gateway error</html>', { status: 502 }));
  await assert.rejects(api.request('/api/v2/auth/me'), { status: 502, code: 'INVALID_SERVER_RESPONSE' });
});

test('invalid csrf prevents submitting the password', async () => {
  const calls = [];
  const api = new ApiClient(async (path) => { calls.push(path); return json({ token: 'csrf', headerName: 'injected\r\nheader' }); });
  await assert.rejects(api.request('/api/v2/auth/login', { method: 'POST', body: { password: 'sensitive' } }), { code: 'INVALID_CSRF_RESPONSE' });
  assert.deepEqual(calls, ['/api/v2/auth/csrf']);
});

test('timed out request explicitly reports an unconfirmed action', async () => {
  const api = new ApiClient((path, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  }));
  await assert.rejects(api.request('/api/v2/auth/me', { timeoutMs: 5 }), { status: 504, code: 'REQUEST_TIMEOUT' });
});

test('remote URLs and legacy mock endpoints are not accepted', async () => {
  let calls = 0;
  const api = new ApiClient(async () => { calls++; return json({}); });
  for (const path of ['https://external.example/api/v2/login', '//external.example/api/v2/login', '/api/auth/login']) await assert.rejects(api.request(path));
  assert.equal(calls, 0);
});

test('successful 204 logout needs no fabricated JSON body', async () => {
  const api = new ApiClient(async (path) => path.endsWith('/csrf') ? json({ token: 'csrf', headerName: 'X-CSRF-TOKEN' }) : new Response(null, { status: 204 }));
  assert.equal(await api.request('/api/v2/auth/logout', { method: 'POST', body: {} }), null);
});

test('session parser rejects missing identity and role fields', () => {
  for (const value of [null, {}, { username: 'x' }, { ...account, roles: 'ROLE_ADMIN' }, { ...account, is_admin: undefined }]) assert.throws(() => parseSession(value), { code: 'INVALID_SESSION' });
  assert.deepEqual(parseSession(account).assigned_classes, ['12A1']);
});

test('TOTP expiry has a precise one-minute boundary and never becomes negative', () => {
  const now = Date.parse('2026-12-22T10:00:00Z');
  assert.equal(remainingSeconds('2026-12-22T10:01:00Z', now), 60);
  assert.equal(remainingSeconds('2026-12-22T10:01:00Z', now + 59999), 1);
  assert.equal(remainingSeconds('2026-12-22T10:01:00Z', now + 60000), 0);
  assert.equal(remainingSeconds('2026-12-22T10:01:00Z', now + 100000), 0);
  assert.equal(remainingSeconds('invalid', now), 0);
});

test('student and parent accounts both use the server-scoped student endpoint', () => {
  assert.equal(gradeEndpoint({ roles: ['ROLE_PARENT'] }, 'OTHER'), '/api/v2/student/portal');
  assert.equal(gradeEndpoint({ roles: ['ROLE_STUDENT'] }, 'OTHER'), '/api/v2/student/portal');
  assert.equal(gradeEndpoint({ roles: ['ROLE_TEACHER'] }, '12A1'), '/api/v2/grades?classId=12A1');
  assert.equal(gradeEndpoint({ roles: ['ROLE_BOARD'] }), '/api/v2/grades');
});
