import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, loginView, accountsView, gradesView, gradeDialogView, aiView, auditView } from '../src/view.mjs';

const teacher = { roles: ['ROLE_TEACHER'], assigned_classes: ['12A1'], current_acr: 'S2' };
const row = { class_id: '12A1', student_code: 'HS001', full_name: 'Học sinh', tx1: 8, tx2: 7, exempt_tx2: false, midterm: 8, final_exam: 9, average_score: 8.3, academic_rank: 'GIOI', status: 'DRAFT', version: 1 };

test('user login needs TOTP; admin login is a separate form without user MFA field', () => {
  const userHtml = loginView(false);
  const adminHtml = loginView(true);
  assert.match(userHtml, /name="totp"/);
  assert.match(userHtml, /60 giây \/ mã/);
  assert.doesNotMatch(adminHtml, /name="totp"/);
  assert.match(adminHtml, /data-admin="true"/);
  assert.match(userHtml, /href="\/admin\/login"/);
  assert.match(adminHtml, /href="\/login"/);
  assert.doesNotMatch(userHtml, /AuthShield@2026|value="admin_root"|PRESET/);
});

test('hostile data is escaped in page content and attribute values', () => {
  const attack = '\"><img src=x onerror=alert(1)>';
  const html = gradeDialogView({ ...row, full_name: attack, student_code: attack });
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
  assert.equal(escapeHtml("&<>\"'"), '&amp;&lt;&gt;&quot;&#39;');
});

test('student table never exposes grade edit controls', () => {
  const html = gradesView({ ...teacher, roles: ['ROLE_STUDENT'] }, [row], '12A1');
  assert.doesNotMatch(html, /data-edit/);
  assert.doesNotMatch(html, /id="class-select"/);
});

test('teacher edit controls appear only for an assigned unlocked class', () => {
  assert.match(gradesView(teacher, [row], '12A1'), /data-edit="0"/);
  assert.doesNotMatch(gradesView(teacher, [{ ...row, class_id: '10B2' }], '12A1'), /data-edit/);
  assert.doesNotMatch(gradesView(teacher, [{ ...row, status: 'LOCKED_S3' }], '12A1'), /data-edit/);
});

test('an unlocked workflow status stays read-only until a trusted workflow grants edit access', () => {
  const html = gradesView(teacher, [{ ...row, status: 'UNLOCKED_FOR_EDIT' }], '12A1');
  assert.doesNotMatch(html, /data-edit/);
  assert.match(html, /Chỉ xem · Chờ quy trình mở khóa/);
  assert.doesNotMatch(html, /Đang nhập/);
});

test('admin cannot request a TOTP for another admin or disabled account', () => {
  const users = [
    { username: 'user', full_name: 'User', enabled: true, roles: ['ROLE_TEACHER'] },
    { username: 'admin', full_name: 'Admin', enabled: true, roles: ['ROLE_ADMIN'] },
    { username: 'disabled', full_name: 'Disabled', enabled: false, roles: ['ROLE_STUDENT'] }
  ];
  const html = accountsView(users, new Map(), Date.now());
  assert.match(html, /data-totp="user"/);
  assert.doesNotMatch(html, /data-totp="admin"/);
  assert.doesNotMatch(html, /data-totp="disabled"/);
});

test('expired TOTP code is absent from newly rendered account list', () => {
  const now = Date.parse('2026-12-22T10:01:00Z');
  const users = [{ username: 'user', full_name: 'User', enabled: true, roles: ['ROLE_TEACHER'] }];
  const codes = new Map([['user', { code: '123456', validUntil: '2026-12-22T10:01:00Z' }]]);
  const html = accountsView(users, codes, now);
  assert.doesNotMatch(html, /123456/);
  assert.match(html, /Mã đã hết hạn/);
});

test('AI response text cannot inject markup or executable code', () => {
  const html = aiView([{ role: 'assistant', content: '<script>alert(1)</script>' }], false);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /AI không cấp quyền hoặc thay đổi điểm số/);
});

test('audit values are escaped without exposing raw markup', () => {
  const html = auditView([{ actor: '<img>', action: '<script>', target: '<iframe>', occurred_at: '2026-12-22T00:00:00Z' }]);
  assert.doesNotMatch(html, /<img>|<script>|<iframe>/);
  assert.match(html, /&lt;script&gt;/);
});
