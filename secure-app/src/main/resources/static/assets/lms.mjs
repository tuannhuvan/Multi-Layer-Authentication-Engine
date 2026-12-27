import { RESOURCES, endpoint, serializeForm, visibleResources } from './lms-model.mjs';
import { dashboardView, resourceView, resourceDialog, signatureDialog } from './lms-view.mjs';
import { escapeHtml } from './view.mjs';

function message(target, text, failed = true) { target.className = `notice ${failed ? 'error' : 'success'}`; target.textContent = text; }
function closeDialog(dialog) { dialog.close(); dialog.remove(); }

export async function mountLms({ api, session, resource, container, navigate, expired, current = () => true }) {
  container.innerHTML = '<div class="loading" role="status">Đang lấy dữ liệu học đường…</div>';
  const base = session.is_admin ? '/api/v3/lms/admin/' : '/api/v3/lms/';
  const catalog = await api.request(base + 'catalog');
  if (!current()) return;
  if (['grades','appeals','exemptions'].includes(resource)) catalog.gradeSheets = (await api.request('/api/v3/lms/grade-sheets')).items;
  if (resource === 'submissions') catalog.assignments = (await api.request('/api/v3/lms/assignments')).items;
  if (resource === 'payment-intents') catalog.invoices = (await api.request('/api/v3/lms/invoices')).items;
  if (!current()) return;
  if (resource === 'dashboard') {
    container.innerHTML = dashboardView(session, catalog);
    container.querySelectorAll('[data-lms]').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.lms)));
    if (session.is_admin) {
      try { const result = await api.request('/api/v3/admin/signing/status'); if (current()) container.querySelector('#signing-status').textContent = JSON.stringify(result); }
      catch (error) { if (current()) container.querySelector('#signing-status').textContent = `Chưa lấy được trạng thái provider: ${error.message}`; }
    }
    return;
  }
  if (!visibleResources(session).some(([key]) => key === resource)) throw new Error('Không có quyền mở phân hệ này.');
  const spec = RESOURCES[resource];
  const response = await api.request(endpoint(resource));
  const items = spec.account ? response.accounts : response.items;
  if (!Array.isArray(items)) throw new Error('Backend chưa trả danh sách hợp lệ. Không dùng dữ liệu mô phỏng.');
  if (!current()) return;
  let search = '';
  const refresh = () => mountLms({ api, session, resource, container, navigate, expired, current });
  function render() {
    container.innerHTML = resourceView(resource, items, catalog, session, search);
    container.querySelector('#lms-refresh').addEventListener('click', () => refresh().catch(showError));
    container.querySelector('#lms-search').addEventListener('input', (event) => { const start = event.target.selectionStart; search = event.target.value; render(); const field = container.querySelector('#lms-search'); field.focus(); field.setSelectionRange(start, start); });
    container.querySelector('#lms-create')?.addEventListener('click', () => edit(null));
    container.querySelectorAll('[data-lms-edit]').forEach((button) => button.addEventListener('click', () => edit(items[Number(button.dataset.lmsEdit)])));
    container.querySelectorAll('[data-lms-sign]').forEach((button) => button.addEventListener('click', () => sign(items[Number(button.dataset.lmsSign)])));
    container.querySelectorAll('[data-lms-verify]').forEach((button) => button.addEventListener('click', () => verify(button.dataset.lmsVerify)));
  }
  function showError(error) { if (error.status === 401) expired(); else if (current()) message(container.querySelector('#lms-message'), `${error.message}${error.code ? ` (${error.code})` : ''}`); }
  function edit(row) {
    document.querySelector('#lms-dialog')?.remove();
    document.body.insertAdjacentHTML('beforeend', resourceDialog(resource, catalog, row, session));
    const dialog = document.querySelector('#lms-dialog');
    dialog.querySelector('#lms-close').addEventListener('click', () => closeDialog(dialog));
    dialog.querySelector('form').addEventListener('submit', async (event) => {
      event.preventDefault(); const button = event.currentTarget.querySelector('button[type="submit"]'); button.disabled = true;
      try {
        const body = serializeForm(spec, new FormData(event.currentTarget), !!row, row || {});
        const id = spec.account ? row?.username : row?.id;
        await api.request(endpoint(resource) + (row ? `/${encodeURIComponent(id)}` : ''), { method: row ? (spec.account ? 'PATCH' : 'PUT') : 'POST', body });
        closeDialog(dialog); await refresh(); if (current()) message(container.querySelector('#lms-message'), 'Backend đã lưu thay đổi và ghi nhận phiên bản mới.', false);
      } catch (error) { if (error.status === 401) { closeDialog(dialog); expired(); } else { message(dialog.querySelector('#lms-form-error'), error.status === 409 ? 'Bản ghi đã đổi hoặc trạng thái không cho phép sửa. Đóng và làm mới dữ liệu trước khi thử lại.' : error.message); button.disabled = false; } }
    });
    dialog.showModal();
  }
  async function sign(row) {
    try {
      const challenge = await api.request('/api/v3/signatures/challenges', { method: 'POST', body: { action: spec.sign, targetId: String(row.id) } });
      if (!challenge.challengeId || !challenge.payloadHash || typeof challenge.document !== 'string' || !challenge.document.trim()) throw new Error('Backend chưa tạo bằng chứng challenge hợp lệ.');
      document.querySelector('#lms-sign-dialog')?.remove(); document.body.insertAdjacentHTML('beforeend', signatureDialog(challenge));
      const dialog = document.querySelector('#lms-sign-dialog'); dialog.querySelector('#lms-sign-close').addEventListener('click', () => closeDialog(dialog));
      dialog.querySelector('form').addEventListener('submit', async (event) => {
        event.preventDefault(); const data = new FormData(event.currentTarget); const button = event.currentTarget.querySelector('button[type="submit"]'); button.disabled = true;
        try {
          const result = await api.request('/api/v3/signatures/confirm', { method: 'POST', body: { challengeId: challenge.challengeId, password: String(data.get('password')), totp: String(data.get('totp')) } });
          if (result.verificationValid !== true || !result.signatureId) throw new Error('Backend chưa xác nhận chữ ký hợp lệ. Không ghi nhận thành công.');
          event.currentTarget?.reset(); closeDialog(dialog); await refresh(); if (current()) { message(container.querySelector('#lms-message'), `Đã ký và kiểm tra nội dung tại backend. Mã chữ ký ${result.signatureId}. Mức bảo đảm: ${result.providerAssurance}.`, false); await verify(result.signatureId); }
        } catch (error) { message(dialog.querySelector('#lms-sign-error'), error.message); button.disabled = false; }
      }); dialog.showModal();
    } catch (error) { showError(error); }
  }
  async function verify(id) {
    try {
      const result = await api.request(`/api/v3/signatures/${encodeURIComponent(id)}/verify`);
      const output = document.createElement('section'); output.className = 'panel lms-proof-result';
      output.innerHTML = `<h2>Kết quả kiểm tra chữ ký</h2><p>Kết quả do backend kiểm tra trên nội dung lưu và chứng thư cấu hình. Không tự nâng mức bảo đảm pháp lý.</p><pre>${escapeHtml(JSON.stringify(result, null, 2))}</pre><a href="/api/v3/signatures/${encodeURIComponent(id)}" target="_blank" rel="noopener">Mở bằng chứng chữ ký JSON</a>`;
      container.append(output);
    } catch (error) { showError(error); }
  }
  render();
}
