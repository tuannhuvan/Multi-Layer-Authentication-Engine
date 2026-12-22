import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { accountsView, gradesView, gradeDialogView, shellView, auditView } from '../src/view.mjs';

const session = { username: 'teacher', full_name: 'Giáo viên', is_admin: false, roles: ['ROLE_TEACHER'], assigned_classes: ['12A1'], current_acr: 'S2' };
const grade = { class_id: '12A1', student_code: 'HS001', full_name: 'Nguyễn Hải An', tx1: 9.25, tx2: 7, exempt_tx2: false, midterm: 8, final_exam: 9, average_score: 8.5, academic_rank: 'GIOI', status: 'DRAFT', version: 1 };

test('repeated table actions identify their target to assistive technology', () => {
  const accounts = [{ username: 'teacher', full_name: 'Giáo viên', roles: ['ROLE_TEACHER'], enabled: true }];
  assert.match(accountsView(accounts, new Map(), Date.now()), /aria-label="Lấy mã TOTP cho teacher"/);
  assert.match(gradesView(session, [grade], '12A1'), /aria-label="Cập nhật điểm Nguyễn Hải An \(HS001\)"/);
});

test('active navigation is announced and scrollable tables are reachable with a keyboard', () => {
  assert.match(shellView(session, 'grades'), /data-tab="grades" aria-current="page"/);
  assert.doesNotMatch(shellView(session, 'grades'), /data-tab="ai" aria-current="page"/);
  for (const html of [accountsView([], new Map(), Date.now()), gradesView(session, [], '12A1'), auditView([])]) {
    assert.match(html, /role="region" aria-label="Bảng dữ liệu học đường" tabindex="0"/);
    assert.match(html, /<th scope="col">/);
  }
});

test('grade dialog has an accessible name and accepts existing hundredth-precision values', () => {
  const html = gradeDialogView(grade);
  assert.match(html, /aria-labelledby="grade-dialog-title" aria-describedby="grade-dialog-description"/);
  assert.match(html, /id="grade-dialog-title">Nguyễn Hải An/);
  assert.match(html, /id="grade-dialog-description">HS001/);
  assert.match(html, /name="tx1"[^>]*step="0\.01"[^>]*value="9\.25"/);
  const steps = Math.round((grade.tx1 - 0) * 100);
  assert.equal(steps, 925, '9.25 is representable with the declared 0.01 step');
});

function luminance(hex) {
  const values = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  return values.reduce((sum, value, index) => sum + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4), 0);
}
function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('small text color overrides meet 4.5:1 on their declared surfaces', async () => {
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  function finalColor(selector) {
    let color;
    for (const [, selectors, declarations] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (selectors.trim().split(',').map((value) => value.trim()).includes(selector)) {
        const found = /(?:^|;)color:(#[a-fA-F0-9]{6})(?:;|$)/.exec(declarations);
        if (found) color = found[1];
      }
    }
    assert.ok(color, `No explicit color found for ${selector}`);
    return color;
  }
  for (const selector of ['.brand-sub', '.story-main>p', '.label-hint', '.field-help', '.login-switch', '.login-foot', '.sidebar-label', '.nav-item', '.breadcrumb', '.identity>div>span', 'th', 'td', '.cell-sub', '.muted-text', '.panel-note', '.empty', '.select-label', '.metric>span', '.metric>small', '.workspace-foot', '.chat-author', '.chat-pending', '.chat-empty p', 'code']) {
    assert.ok(contrast(finalColor(selector), '#ffffff') >= 4.5, `${selector} contrast is below 4.5:1`);
  }
  for (const [selector, background] of [['.eyebrow', '#edf4ff'], ['.pill', '#f1f6ff'], ['.pill.success', '#f2faf6'], ['.pill.muted', '#f5f6f8'], ['.environment', '#f8fbff']]) {
    assert.ok(contrast(finalColor(selector), background) >= 4.5, `${selector} surface contrast is below 4.5:1`);
  }
});
