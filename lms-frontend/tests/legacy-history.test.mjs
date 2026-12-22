import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyGradesView, shellView } from '../src/view.mjs';
test('preserved legacy draft grades remain read-only even for their assigned teacher', () => {
 const session={is_admin:false,roles:['ROLE_BOARD','ROLE_TEACHER'],username:'teacher',assigned_classes:['12A1'],current_acr:'S2',full_name:'Giáo viên'};
 const html=legacyGradesView(session,[{status:'DRAFT',class_id:'12A1',student_code:'HS001',full_name:'Học sinh',tx1:8,tx2:8,midterm:8,final_exam:8,average_score:8}],'12A1');
 assert.match(html,/Lịch sử điểm đã bảo toàn/);assert.match(html,/Bản nháp cũ · Chỉ xem/);assert.doesNotMatch(html,/data-edit=/);assert.match(shellView(session,'grades'),/Dữ liệu cũ · Chỉ xem/);
});
