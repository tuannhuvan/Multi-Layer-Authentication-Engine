import { lmsNavigation } from './lms-view.mjs';
import { mountLms } from './lms.mjs';
import { ApiClient, ApiError, parseSession, remainingSeconds, gradeEndpoint } from './api.mjs';
import { loginView, shellView, accountsView, auditView, gradesView, legacyGradesView, gradeDialogView, aiView, escapeHtml } from './view.mjs';

const recordingMode = new URL(location.href).searchParams.get('recording') === '1';
const app = document.querySelector('#app');
const api = new ApiClient();
let session = null;
let tab = 'grades';
let classId = '';
let grades = [];
let accounts = [];
let events = [];
let messages = [];
const codes = new Map();
let countdown = null;
let pageVersion = 0;

function showNotice(id, message, error = true) {
  const element = document.getElementById(id);
  if (!element) return;
  element.className = message ? `notice ${error ? 'error' : 'success'}` : 'hidden';
  element.textContent = message;
}

function describeError(error) {
  const code = error instanceof ApiError ? ` (${error.code})` : '';
  return `${error.message || 'Thao tác chưa thành công.'}${code}`;
}

function setPath(path) { const target = path + (recordingMode ? '?recording=1' : ''); if (location.pathname + location.search !== target) history.replaceState(null, '', target); }

function clearLocalSession() {
  session = null;
  grades = [];
  accounts = [];
  events = [];
  messages = [];
  codes.clear();
  api.resetCsrf();
  clearInterval(countdown);
  pageVersion += 1;
}

function showLogin(admin = location.pathname.startsWith('/admin'), error = '') {
  clearLocalSession();
  setPath(admin ? '/admin/login' : '/login');
  app.innerHTML = loginView(admin, error);
  document.querySelector('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const data = new FormData(form);
    const username = String(data.get('username') || '').trim();
    const password = String(data.get('password') || '');
    const totp = String(data.get('totp') || '').trim();
    if (!username || !password || (!admin && !/^\d{6}$/.test(totp))) return;
    button.disabled = true;
    showNotice('login-message', '');
    try {
      const result = parseSession(await api.request(admin ? '/api/v2/admin/login' : '/api/v2/auth/login', { method: 'POST', body: { username, password, ...(admin ? {} : { totp }) } }));
      if (result.is_admin !== admin) throw new ApiError(403, 'WRONG_LOGIN_PORTAL', 'Tài khoản không thuộc cổng đăng nhập này.');
      // Only a successful, validated backend response creates a local session view.
      session = result;
      form.reset();
      tab = 'lms:dashboard';
      classId = session.assigned_classes[0] || '';
      setPath(admin ? '/admin' : '/workspace');
      renderShell();
      await loadPage();
    } catch (error) {
      showNotice('login-message', describeError(error));
      const otp = form.querySelector('#totp');
      if (otp) otp.value = '';
    } finally { button.disabled = false; }
  });
}

function renderShell() {
  clearInterval(countdown);
  app.innerHTML = shellView(session, tab);
  const navigation = document.querySelector('.sidebar nav');
  navigation.insertAdjacentHTML('afterbegin', lmsNavigation(session, tab.startsWith('lms:') ? tab.slice(4) : ''));
  navigation.querySelectorAll('[data-lms]').forEach(button => button.addEventListener('click', () => navigateLms(button.dataset.lms)));
  document.querySelectorAll('[data-tab]').forEach((button) => button.addEventListener('click', async () => {
    tab = button.dataset.tab;
    renderShell();
    await loadPage();
  }));
  document.querySelector('#logout').addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    try {
      await api.request(session.is_admin ? '/api/v2/admin/logout' : '/api/v2/auth/logout', { method: 'POST', body: {} });
      showLogin(session.is_admin);
    } catch (error) {
      // A network failure must not be presented as confirmed server logout.
      if (error.status === 401) showLogin(session.is_admin);
      else { event.currentTarget.disabled = false; showNotice('global-message', `Chưa xác nhận được đăng xuất. ${describeError(error)}`); }
    }
  });
}

async function loadPage() {
  const version = ++pageVersion;
  clearInterval(countdown);
  const content = document.querySelector('#page-content');
  if (!content || !session) return;
  if (tab === 'ai') { renderAi(); return; }
  content.innerHTML = '<div class="loading" role="status">Đang tải dữ liệu được cấp quyền…</div>';
  try {
    if (tab.startsWith('lms:')) { await mountLms({ api, session, resource: tab.slice(4), container: content, navigate: navigateLms, expired: () => showLogin(session?.is_admin, 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'), current: () => version === pageVersion }); return; }
    if (tab === 'accounts') {
      const data = await api.request('/api/v2/admin/accounts');
      if (!Array.isArray(data.accounts)) throw new ApiError(502, 'INVALID_SERVER_RESPONSE', 'Danh sách tài khoản không hợp lệ.');
      if (version !== pageVersion) return;
      accounts = data.accounts;
      renderAccounts();
    } else if (tab === 'audit') {
      const data = await api.request('/api/v2/admin/audit');
      if (!Array.isArray(data.events)) throw new ApiError(502, 'INVALID_SERVER_RESPONSE', 'Danh sách nhật ký không hợp lệ.');
      if (version !== pageVersion) return;
      events = data.events;
      content.innerHTML = auditView(events);
      bindRefresh();
    } else {
      const path = gradeEndpoint(session, classId);
      const data = await api.request(path);
      if (!Array.isArray(data.grades)) throw new ApiError(502, 'INVALID_SERVER_RESPONSE', 'Bảng điểm không hợp lệ.');
      if (version !== pageVersion) return;
      grades = data.grades;
      content.innerHTML = legacyGradesView(session, grades, classId);
      bindRefresh();
      document.querySelector('#class-select')?.addEventListener('change', async (event) => { classId = event.target.value; await loadPage(); });
      document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openGradeDialog(grades[Number(button.dataset.edit)])));
    }
  } catch (error) {
    if (version !== pageVersion) return;
    if (error.status === 401) { showLogin(session?.is_admin, 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.'); return; }
    content.innerHTML = `<div class="panel error-state"><span class="eyebrow">CHƯA TẢI ĐƯỢC DỮ LIỆU</span><h1>Yêu cầu chưa thành công</h1><p>${escapeHtml(describeError(error))}</p><button id="refresh" class="primary">Thử lại</button></div>`;
    bindRefresh();
  }
}

async function navigateLms(resource) { tab = `lms:${resource}`; renderShell(); await loadPage(); }

function bindRefresh() { document.querySelector('#refresh')?.addEventListener('click', loadPage); }

function renderAccounts() {
  clearInterval(countdown);
  document.querySelector('#page-content').innerHTML = accountsView(accounts, codes, Date.now(), recordingMode);
  bindRefresh();
  document.querySelectorAll('[data-totp]').forEach((button) => button.addEventListener('click', async () => {
    button.disabled = true;
    showNotice('global-message', '');
    const version = pageVersion;
    try {
      const result = await api.request(`/api/v2/admin/totp/${encodeURIComponent(button.dataset.totp)}`, { method: 'POST', body: {} });
      if (!/^\d{6}$/.test(result.code) || result.periodSeconds !== 60 || remainingSeconds(result.validUntil) <= 0 || remainingSeconds(result.validUntil) > 61) throw new ApiError(502, 'INVALID_TOTP_RESPONSE', 'Mã xác thực từ backend không hợp lệ hoặc đã hết hạn.');
      if (!session?.is_admin || version !== pageVersion) return;
      codes.set(button.dataset.totp, result);
      renderAccounts();
    } catch (error) {
      if (error.status === 401) showLogin(true, 'Phiên admin đã hết hạn. Vui lòng đăng nhập lại.');
      else if (version === pageVersion) { button.disabled = false; showNotice('global-message', describeError(error)); }
    }
  }));
  countdown = setInterval(() => {
    document.querySelectorAll('[data-expires]').forEach((element) => {
      const seconds = remainingSeconds(element.dataset.expires);
      element.textContent = seconds > 0 ? `Còn ${seconds} giây` : 'Mã đã hết hạn';
      if (seconds === 0) { const value = element.previousElementSibling; if (value) value.textContent = '------'; }
    });
    for (const [username, code] of codes) if (remainingSeconds(code.validUntil) === 0) codes.delete(username);
  }, 250);
}

function openGradeDialog(row) {
  if (tab === 'grades') { showNotice('global-message', 'Dữ liệu cũ chỉ được xem. Dùng Điểm học tập của LMS để nhập điểm theo môn/học kỳ.'); return; }
  document.querySelector('#grade-dialog')?.remove();
  app.insertAdjacentHTML('beforeend', gradeDialogView(row));
  const dialog = document.querySelector('#grade-dialog');
  const close = () => { dialog.close(); dialog.remove(); };
  document.querySelector('#close-dialog').addEventListener('click', close);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  document.querySelector('#grade-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const body = { version: row.version, exempt_tx2: values.get('exempt_tx2') === 'on' };
    for (const key of ['tx1', 'tx2', 'midterm', 'final_exam']) body[key] = Number(values.get(key));
    if (['tx1', 'tx2', 'midterm', 'final_exam'].some((key) => !Number.isFinite(body[key]) || body[key] < 0 || body[key] > 10)) { showNotice('grade-error', 'Điểm phải nằm trong khoảng từ 0 đến 10.'); return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api.request(`/api/v2/classes/${encodeURIComponent(row.class_id)}/grades/${encodeURIComponent(row.student_code)}`, { method: 'PUT', body });
      close();
      await loadPage();
      showNotice('global-message', 'Đã lưu điểm. Backend đã xác nhận thay đổi.', false);
    } catch (error) {
      showNotice('grade-error', error.status === 409 ? 'Dữ liệu đã thay đổi. Đóng cửa sổ và làm mới bảng điểm trước khi cập nhật lại.' : describeError(error));
      button.disabled = false;
    }
  });
  dialog.showModal();
}

function renderAi(pending = false) {
  const content = document.querySelector('#page-content');
  if (!content) return;
  content.innerHTML = aiView(messages, pending);
  document.querySelector('#chat-log').scrollTop = document.querySelector('#chat-log').scrollHeight;
  document.querySelector('#ai-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('message') || '').trim();
    if (!text || text.length > 2000) return;
    const version = pageVersion;
    const owner = session;
    messages.push({ role: 'user', content: text });
    renderAi(true);
    try {
      const result = await api.request('/api/v2/ai/chat', { method: 'POST', body: { message: text }, timeoutMs: 65000 });
      if (typeof result.reply !== 'string' || !result.reply.trim()) throw new ApiError(502, 'INVALID_AI_RESPONSE', 'Qwen3 chưa trả câu trả lời hợp lệ.');
      if (session !== owner) return;
      messages.push({ role: 'assistant', content: result.reply });
      if (version === pageVersion && tab === 'ai') renderAi();
    } catch (error) {
      if (error.status === 401) { showLogin(false, 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.'); return; }
      if (version === pageVersion && tab === 'ai') {
        renderAi();
        showNotice('ai-error', `Chưa có câu trả lời. ${describeError(error)}`);
      }
    }
  });
}

async function start() {
  try {
    const adminPath = location.pathname.startsWith('/admin');
    session = parseSession(await api.request(adminPath ? '/api/v2/admin/me' : '/api/v2/auth/me'));
    if (session.is_admin !== adminPath) throw new ApiError(403, 'WRONG_LOGIN_PORTAL', 'Phiên làm việc không thuộc cổng đăng nhập này.');
    tab = 'lms:dashboard';
    classId = session.assigned_classes[0] || '';
    setPath(session.is_admin ? '/admin' : '/workspace');
    renderShell();
    await loadPage();
  } catch (error) {
    showLogin(location.pathname.startsWith('/admin'), error.status === 401 ? '' : describeError(error));
  }
}

// Returning from a browser's back/forward cache must re-check the server session.
window.addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Remove visible MFA codes immediately when the admin leaves the tab.
    codes.clear();
    if (session?.is_admin && tab === 'accounts') renderAccounts();
  }
});
document.addEventListener('click', event => { if (!recordingMode) return; const link = event.target.closest('a[href]'); if (link && link.getAttribute('href').startsWith('/') && !link.getAttribute('href').startsWith('/api/')) { const target = new URL(link.href); target.searchParams.set('recording','1'); link.href = target.href; } });
await start();
