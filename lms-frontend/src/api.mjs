export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Same-origin session client. Never persists tokens or substitutes mock success. */
export class ApiClient {
  #fetch;
  #csrf = new Map();
  constructor(fetcher = globalThis.fetch.bind(globalThis)) { this.#fetch = fetcher; }

  resetCsrf() { this.#csrf.clear(); }

  async #read(response) {
    let data;
    try { data = await response.json(); }
    catch { throw new ApiError(response.status || 502, 'INVALID_SERVER_RESPONSE', 'Backend trả dữ liệu không hợp lệ. Thao tác chưa được xác nhận.'); }
    if (!response.ok) {
      throw new ApiError(response.status, data.error_code || 'REQUEST_FAILED', data.detail || data.message || `Yêu cầu bị từ chối (HTTP ${response.status}).`);
    }
    return data;
  }

  async request(path, { method = 'GET', body, timeoutMs = 15000 } = {}) {
    if (!/^\/api\/v[23]\//.test(path) || path.startsWith('//') || path.includes('://')) throw new Error('Only relative /api/v2/ or /api/v3/ endpoints are allowed.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const portal = (path.startsWith('/api/v2/admin/') || path.startsWith('/api/v3/admin/') || path.startsWith('/api/v3/lms/admin/')) ? 'admin' : 'auth';
    try {
      const headers = { Accept: 'application/json' };
      if (!['GET', 'HEAD'].includes(method)) {
        if (!this.#csrf.has(portal)) {
          const response = await this.#fetch(`/api/v2/${portal}/csrf`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal, headers: { Accept: 'application/json' } });
          const csrf = await this.#read(response);
          if (!csrf.token || !/^[A-Za-z0-9-]+$/.test(csrf.headerName || '')) throw new ApiError(502, 'INVALID_CSRF_RESPONSE', 'Không lấy được thông tin bảo vệ phiên.');
          this.#csrf.set(portal, csrf);
        }
        const csrf = this.#csrf.get(portal);
        headers[csrf.headerName] = csrf.token;
      }
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await this.#fetch(path, { method, credentials: 'same-origin', cache: 'no-store', signal: controller.signal, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      if (response.status === 204 && response.ok) return null;
      const data = await this.#read(response);
      // Authentication changes rotate the server's CSRF token.
      if (path.endsWith('/login') || path.endsWith('/logout')) this.#csrf.delete(portal);
      return data;
    } catch (error) {
      if (error instanceof ApiError) { if (error.status === 401 || error.status === 403) this.#csrf.delete(portal); throw error; }
      if (error.name === 'AbortError') throw new ApiError(504, 'REQUEST_TIMEOUT', 'Backend phản hồi quá chậm. Thao tác chưa được xác nhận.');
      throw new ApiError(503, 'BACKEND_UNAVAILABLE', 'Không kết nối được backend. Hãy kiểm tra kết nối rồi thử lại.');
    } finally { clearTimeout(timer); }
  }
}

export function parseSession(data) {
  if (!data || typeof data.username !== 'string' || !Array.isArray(data.roles) || typeof data.is_admin !== 'boolean') throw new ApiError(502, 'INVALID_SESSION', 'Thông tin phiên từ backend không hợp lệ.');
  return { ...data, assigned_classes: Array.isArray(data.assigned_classes) ? data.assigned_classes : [] };
}

export function remainingSeconds(validUntil, now = Date.now()) {
  const end = Date.parse(validUntil);
  return Number.isFinite(end) ? Math.max(0, Math.ceil((end - now) / 1000)) : 0;
}

export function gradeEndpoint(session, classId = '') {
  if (session.roles.some((role) => role === 'ROLE_STUDENT' || role === 'ROLE_PARENT')) return '/api/v2/student/portal';
  return `/api/v2/grades${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`;
}
