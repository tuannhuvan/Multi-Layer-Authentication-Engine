import { escapeHtml, rolesLabel } from './view.mjs';
import { RESOURCES, LABELS, STATUS_LABELS, visibleResources, hasRole, canEdit, canSign } from './lms-model.mjs';

export function lmsNavigation(session, active) {
  let group = '';
  return `<button class="nav-item ${active === 'dashboard' ? 'selected' : ''}" data-lms="dashboard" ${active === 'dashboard' ? 'aria-current="page"' : ''}>Tổng quan LMS</button>` + visibleResources(session).map(([key, spec]) => {
    const heading = group === spec.group ? '' : `<div class="lms-nav-group">${spec.group}</div>`; group = spec.group;
    return `${heading}<button type="button" class="nav-item ${active === key ? 'selected' : ''}" data-lms="${key}" ${active === key ? 'aria-current="page"' : ''}>${spec.title}</button>`;
  }).join('');
}

export function referenceOptions(field, catalog) {
  return (catalog[field.source] || []).map((item) => {
    const id = field.source === 'students' ? item.student_code : ['teachers','users'].includes(field.source) ? item.username : item.id;
    return { value: id, label: item.name || item.title || item.full_name || id };
  });
}

export function displayValue(key, value, catalog) {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'roles') return rolesLabel(Array.isArray(value) ? value : []);
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (key === 'status' || key === 'sheet_status') return STATUS_LABELS[value] || String(value);
  if (key === 'amount') return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value));
  const source = ({ year_id: 'years', semester_id: 'semesters', subject_id: 'subjects', class_id: 'classes', student_code: 'students', teacher_username: 'teachers' })[key];
  if (source) {
    const found = (catalog[source] || []).find((item) => String(item.id ?? item.student_code ?? item.username) === String(value));
    if (found) return `${found.name || found.full_name || value}${String(found.name || found.full_name) !== String(value) ? ` (${value})` : ''}`;
  }
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

export function dashboardView(session, catalog) {
  const summary = session.is_admin ? [['Năm học', catalog.years], ['Lớp học', catalog.classes], ['Môn học', catalog.subjects], ['Giáo viên', catalog.teachers]] : [['Lớp trong phạm vi', catalog.classes], ['Học kỳ', catalog.semesters], ['Môn học', catalog.subjects], ['Hồ sơ được cấp quyền', catalog.students]];
  return `<div class="page-heading"><div><span class="eyebrow">${session.is_admin ? 'TRUNG TÂM QUẢN TRỊ RIÊNG' : 'KHÔNG GIAN HỌC ĐƯỜNG'}</span><h1>Xin chào, ${escapeHtml(session.full_name)}</h1><p>${session.is_admin ? 'Quản lý học vụ, tài khoản và chính sách trong một cơ sở dữ liệu. Admin được tách khỏi nghiệp vụ điểm và tài chính.' : 'Theo dõi học tập và công việc trong đúng phạm vi được phân công. Dữ liệu và quyền được kiểm tra tại backend.'}</p></div><span class="pill">LMS · STAGING</span></div><div class="metrics lms-metrics">${summary.map(([title, records]) => `<div class="metric"><span>${title}</span><strong>${Array.isArray(records) ? records.length : '—'}</strong><small>Từ danh mục backend</small></div>`).join('')}</div><div class="lms-dashboard-grid">${visibleResources(session).map(([key, spec]) => `<button class="panel lms-feature" data-lms="${key}" type="button"><span class="eyebrow">${spec.group}</span><strong>${spec.title}</strong><span>${hasRole(session, spec.create) ? 'Xem và thêm dữ liệu trong phạm vi' : 'Xem dữ liệu được cấp quyền'}</span></button>`).join('')}</div>${session.is_admin ? '<section class="panel lms-assurance"><h2>Chữ ký của môi trường thử nghiệm</h2><p id="signing-status">Đang đọc trạng thái provider…</p><p>Chứng thư phần mềm tự ký chỉ phục vụ staging; không tương đương chữ ký số hợp lệ pháp lý hoặc bảo đảm S3.</p></section>' : '<p class="lms-disclaimer">Thanh toán trong hệ thống là đối soát nội bộ. Thao tác ký chỉ thành công sau khi backend xác thực và lưu bằng chứng thật; không giả lập cổng ngân hàng.</p>'}`;
}

export function resourceView(resource, items, catalog, session, query = '') {
  const spec = RESOURCES[resource];
  const rows = items.map((row, index) => ({ row, index })).filter(({ row }) => !query || spec.columns.some((key) => displayValue(key, row[key], catalog).toLocaleLowerCase('vi-VN').includes(query.toLocaleLowerCase('vi-VN'))));
  return `<div class="page-heading"><div><span class="eyebrow">${spec.group}</span><h1>${spec.title}</h1><p>${spec.note || 'Dữ liệu được lấy từ backend theo vai trò và phạm vi tài khoản. Thay đổi được lưu cùng phiên bản và nhật ký.'}</p></div>${hasRole(session, spec.create) ? `<button class="primary" id="lms-create">Thêm ${spec.title.toLocaleLowerCase('vi-VN')}</button>` : ''}</div><div id="lms-message" role="status" class="hidden"></div><section class="panel"><div class="panel-heading"><h2>${items.length} bản ghi trong phạm vi</h2><div class="lms-toolbar"><label class="sr-only" for="lms-search">Tìm trong ${spec.title.toLocaleLowerCase('vi-VN')}</label><input id="lms-search" type="search" value="${escapeHtml(query)}" placeholder="Tìm trong danh sách…"><button id="lms-refresh" class="secondary">Làm mới</button></div></div><div class="table-scroll" tabindex="0" role="region" aria-label="${spec.title}"><table class="lms-table"><thead><tr><th scope="col">Mã</th>${spec.columns.filter((key) => key !== 'id').map((key) => `<th scope="col">${LABELS[key] || escapeHtml(key)}</th>`).join('')}<th scope="col">Thao tác</th></tr></thead><tbody>${rows.length ? rows.map(({ row, index }) => {
    const title = row.title || row.name || row.full_name || row.username || row.student_code || row.id;
    return `<tr><td><code>${escapeHtml(row.id ?? row.username)}</code></td>${spec.columns.filter((key) => key !== 'id').map((key) => `<td class="${['content', 'reason', 'description'].includes(key) ? 'lms-long' : ''}">${['status','sheet_status'].includes(key) ? `<span class="pill">${escapeHtml(displayValue(key, row[key], catalog))}</span>` : escapeHtml(displayValue(key, row[key], catalog))}</td>`).join('')}<td><div class="lms-actions">${canEdit(resource, row, session) ? `<button class="secondary small" data-lms-edit="${index}" aria-label="Cập nhật ${escapeHtml(title)}">Cập nhật</button>` : ''}${canSign(resource, row, session) ? `<button class="secondary small" data-lms-sign="${index}" aria-label="Ký xác thực ${escapeHtml(title)}">Ký xác thực</button>` : ''}${row.signature_id ? `<button class="secondary small" data-lms-verify="${escapeHtml(row.signature_id)}">Kiểm tra chữ ký</button>` : ''}${!canEdit(resource, row, session) && !canSign(resource, row, session) && !row.signature_id ? '<span class="muted-text">Chỉ xem</span>' : ''}</div></td></tr>`;
  }).join('') : `<tr><td colspan="${spec.columns.length + 2}" class="empty">${query ? 'Không tìm thấy bản ghi phù hợp.' : 'Chưa có dữ liệu trong phạm vi này.'}</td></tr>`}</tbody></table></div></section>`;
}

function fieldValue(field, row) { const aliases = { assignedClasses: 'assigned_classes', studentCodes: 'student_codes' }; return row[field.name] ?? row[aliases[field.name]] ?? (field.type === 'boolean' ? false : ''); }
export function fieldView(field, catalog, row = {}) {
  let value = fieldValue(field, row);
  const id = `lms-field-${field.name}`;
  const attrs = `id="${id}" name="${field.name}" ${field.required ? 'required' : ''}`;
  let control;
  if (field.type === 'boolean') return `<label class="checkbox-label"><input ${attrs} type="checkbox" ${value ? 'checked' : ''}> ${field.label}</label>`;
  if (field.type === 'textarea') control = `<textarea ${attrs} rows="4" maxlength="10000">${escapeHtml(value)}</textarea>`;
  else if (field.type === 'reference' || field.type === 'select' || field.type === 'roles') {
    const options = field.type === 'reference' ? referenceOptions(field, catalog) : (field.type === 'roles' ? ['ROLE_BOARD', 'ROLE_TEACHER', 'ROLE_STUDENT', 'ROLE_PARENT'] : field.values).map((item) => ({ value: item, label: field.type === 'roles' ? rolesLabel([item]) : STATUS_LABELS[item] || item }));
    control = `<select ${attrs} ${field.type === 'roles' ? 'multiple size="4"' : ''}>${field.type !== 'roles' ? '<option value="">Chọn…</option>' : ''}${options.map((option) => `<option value="${escapeHtml(option.value)}" ${(Array.isArray(value) ? value.map(String) : [String(value)]).includes(String(option.value)) ? 'selected' : ''}>${escapeHtml(option.label)} (${escapeHtml(option.value)})</option>`).join('')}</select>`;
  } else {
    if (Array.isArray(value)) value = value.join(', ');
    if (field.type === 'datetime-local' && value) { const date = new Date(value); value = Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
    control = `<input ${attrs} type="${['integer', 'number'].includes(field.type) ? 'number' : field.type === 'csv' ? 'text' : field.type}" value="${field.type === 'password' ? '' : escapeHtml(value)}" ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''} ${['integer', 'number'].includes(field.type) ? `step="${field.step || '1'}"` : ''} ${field.type === 'password' ? 'autocomplete="new-password" minlength="12" maxlength="72" data-sensitive' : ''}>`;
  }
  return `<div class="lms-field"><label for="${id}">${field.label}${field.required ? ' *' : ''}</label>${control}</div>`;
}

export function resourceDialog(resource, catalog, row = null, session = null) {
  const spec = RESOURCES[resource];
  let fields = row ? spec.editFields || spec.fields : spec.fields;
  if (resource === 'notices' && session?.roles.includes('ROLE_TEACHER') && !session.roles.includes('ROLE_BOARD')) fields = fields.map(field => field.name === 'class_id' ? { ...field, required: true } : field);
  return `<dialog id="lms-dialog" class="grade-dialog lms-dialog" aria-labelledby="lms-dialog-title"><form id="lms-form"><div class="dialog-heading"><div><span class="eyebrow">${row ? 'CẬP NHẬT CÓ KIỂM SOÁT PHIÊN BẢN' : 'THÊM DỮ LIỆU'}</span><h2 id="lms-dialog-title">${spec.title}</h2></div><button type="button" class="icon-button" id="lms-close" aria-label="Đóng cửa sổ">×</button></div><div id="lms-form-error" class="hidden" role="alert"></div><div class="lms-form-grid">${fields.map((field) => fieldView(field, catalog, row || {})).join('')}</div><p class="field-help">* Trường bắt buộc. Backend kiểm tra quyền, phạm vi và dữ liệu trước khi lưu. Không ghi đè dữ liệu đã đổi phiên bản.</p><button class="primary full" type="submit">${row ? 'Lưu thay đổi' : 'Tạo bản ghi'}</button></form></dialog>`;
}

export function signatureDialog(challenge) {
  return `<dialog id="lms-sign-dialog" class="grade-dialog lms-dialog" aria-labelledby="lms-sign-title"><form id="lms-sign-form"><div class="dialog-heading"><div><span class="eyebrow">CHỮ KÝ CÓ BẰNG CHỨNG</span><h2 id="lms-sign-title">Xác nhận thao tác ký</h2></div><button id="lms-sign-close" type="button" class="icon-button" aria-label="Đóng">×</button></div><div class="notice"><strong>Chứng thư staging / phần mềm.</strong> Không coi chứng thư tự ký là chữ ký hợp pháp hoặc S3. Mức bảo đảm do provider: ${escapeHtml(challenge.providerAssurance || 'Chưa xác nhận')}.</div><dl class="lms-proof"><dt>Thao tác</dt><dd>${escapeHtml(challenge.action)}</dd><dt>Đối tượng</dt><dd>${escapeHtml(challenge.targetId)}</dd><dt>SHA-256 nội dung</dt><dd><code>${escapeHtml(challenge.payloadHash)}</code></dd><dt>Hết hạn</dt><dd>${escapeHtml(challenge.expiresAt)}</dd></dl><details class="lms-sign-document"><summary>Xem nội dung ký</summary><pre>${escapeHtml(challenge.document || '')}</pre></details><div id="lms-sign-error" class="hidden" role="alert"></div><label class="lms-field">Mật khẩu hiện tại<input name="password" type="password" required autocomplete="current-password" maxlength="72" data-sensitive></label><label class="lms-field">TOTP mới do admin cấp<input name="totp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code" data-sensitive></label><p class="field-help">Mã đã dùng đăng nhập không được dùng để ký. Cần mã mới ở chu kỳ 60 giây tiếp theo. Chữ ký chỉ được ghi nhận khi server kiểm tra thành công.</p><button class="primary full" type="submit">Xác thực & ký nội dung</button></form></dialog>`;
}
