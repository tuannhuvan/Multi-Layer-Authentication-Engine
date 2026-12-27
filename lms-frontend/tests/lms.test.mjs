import test from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES, visibleResources, endpoint, serializeForm, canEdit, canSign } from '../src/lms-model.mjs';
import { lmsNavigation, resourceView, resourceDialog, signatureDialog, dashboardView } from '../src/lms-view.mjs';
import { ApiClient } from '../src/api.mjs';
import { accountsView } from '../src/view.mjs';

const admin = { username:'admin_root',full_name:'Admin',is_admin:true,roles:['ROLE_ADMIN'] };
const teacher = { username:'teacher',full_name:'GV',is_admin:false,roles:['ROLE_TEACHER'] };
const parent = { username:'parent',full_name:'PH',is_admin:false,roles:['ROLE_PARENT'] };
const student = { username:'student',full_name:'HS',is_admin:false,roles:['ROLE_STUDENT'] };
const board = { username:'board',full_name:'BGH',is_admin:false,roles:['ROLE_BOARD'] };
const catalog = { classes:[{id:'12A1',name:'Lớp 12A1'}],semesters:[{id:1,name:'Học kỳ 1'}],subjects:[{id:1,name:'Toán'}],students:[{student_code:'HS001',full_name:'Học sinh'}] };
const form = entries => { const values = new FormData(); for (const [key,value] of entries) values.append(key,String(value)); return values; };

test('admin has academic and user management without grade or financial menus',()=>{
 const resources=visibleResources(admin).map(([key])=>key);
 for(const key of ['users','years','semesters','subjects','classes','enrolments','teacher-assignments'])assert.ok(resources.includes(key),key);
 for(const key of ['grades','attendance','invoices','payment-intents'])assert.ok(!resources.includes(key),key);
 assert.match(lmsNavigation(admin,'classes'),/data-lms="classes" aria-current="page"/);
 assert.equal(endpoint('classes'),'/api/v3/lms/admin/classes');
 assert.equal(endpoint('users'),'/api/v3/admin/accounts');
});
test('student and parent can read scoped LMS resources while only student submits',()=>{
 for(const actor of [student,parent])for(const key of ['grades','attendance','leaves','materials','assignments','timetable','invoices','messages'])assert.ok(visibleResources(actor).some(([name])=>name===key),key);
 assert.equal(RESOURCES.submissions.create.includes('ROLE_PARENT'),false);
 assert.equal(RESOURCES.submissions.create.includes('ROLE_STUDENT'),true);
 assert.doesNotMatch(resourceView('submissions',[],catalog,parent),/id="lms-create"/);
 assert.match(resourceView('submissions',[],catalog,student),/id="lms-create"/);
});
test('grade edits require DRAFT sheet and a teacher, never a board-only user',()=>{
 for(const status of ['LOCKED_S3','SIGNED','UNLOCKED_FOR_EDIT',undefined])assert.equal(canEdit('grades',{sheet_status:status},teacher),false);
 assert.equal(canEdit('grades',{sheet_status:'DRAFT'},teacher),true);
 assert.equal(canEdit('grades',{sheet_status:'DRAFT'},board),false);
});
test('optimistic updates only send mutable fields and current version',()=>{
 const payload=serializeForm(RESOURCES.grades,form([['tx1',9.25],['tx2',8],['midterm',8],['final_exam',9],['sheet_id',99],['student_code','OTHER']]),true,{version:4});
 assert.deepEqual(payload,{tx1:9.25,tx2:8,midterm:8,final_exam:9,exempt_tx2:false,version:4});
 const changed=serializeForm(RESOURCES.classes,form([['name','Lớp mới'],['id','ATTACK']]),true,{version:2});
 assert.deepEqual(changed,{name:'Lớp mới',version:2});
});
test('forms validate missing references, score bounds, roles and HTTPS resources',()=>{
 assert.throws(()=>serializeForm(RESOURCES.enrolments,form([['class_id','12A1'],['student_code','HS001']])));
 assert.throws(()=>serializeForm(RESOURCES.grades,form([['tx1',11],['tx2',8],['midterm',8],['final_exam',9]]),true,{version:1}));
 assert.throws(()=>serializeForm(RESOURCES.users,form([['username','x'],['fullName','X'],['password','fixed'],['roles','ROLE_ADMIN']])));
 assert.throws(()=>serializeForm(RESOURCES.materials,form([['title','X'],['content','Y'],['resource_url','javascript:alert(1)']]),true,{version:1}));
});
test('new account keeps chosen password bytes and does not create admin accounts',()=>{
 const payload=serializeForm(RESOURCES.users,form([['username','x'],['fullName','X'],['password',' Fixed@Password2026 '],['roles','ROLE_TEACHER'],['assignedClasses','12A1, 10A1'],['studentCodes','']]));
 assert.equal(payload.password,' Fixed@Password2026 '); assert.equal(payload.admin,false);assert.deepEqual(payload.assignedClasses,['12A1','10A1']);
});
test('financial UI explicitly records internal reconciliation without a fake gateway',()=>{
 const html=resourceView('payment-intents',[{id:1,invoice_id:2,status:'PENDING',version:0}],catalog,board);
 assert.match(html,/Không thực hiện giao dịch ngân hàng/);assert.match(html,/Cập nhật/);
 assert.equal(canEdit('payment-intents',{status:'CONFIRMED'},board),false);
 assert.equal(canEdit('payment-intents',{status:'PENDING'},student),false);
});
test('LMS tables, forms and dialogs expose labels and escape server content',()=>{
 const html=resourceView('materials',[{id:1,title:'<img onerror=x>',content:'<script>x</script>'}],catalog,teacher);
 assert.doesNotMatch(html,/<img|<script/);assert.match(html,/tabindex="0" role="region"/);assert.match(html,/aria-label="Cập nhật &lt;img/);
 const dialog=resourceDialog('grades',catalog);
 assert.match(dialog,/aria-labelledby="lms-dialog-title"/);assert.match(dialog,/for="lms-field-tx1"/);assert.match(dialog,/step="0.01"/);
});
test('signing requires an explicit server challenge and labels software certificate assurance',()=>{
 assert.equal(canSign('grade-sheets',{status:'DRAFT'},teacher),true);assert.equal(canSign('grade-sheets',{status:'LOCKED_S3'},teacher),false);
 assert.equal(canSign('appeals',{status:'PENDING_APPROVAL'},board),true);assert.equal(canSign('appeals',{status:'PENDING_APPROVAL'},student),false);
 const html=signatureDialog({action:'GRADE_SHEET_LOCK',targetId:'1',payloadHash:'hash',expiresAt:'future',providerAssurance:'SOFTWARE_STAGING'});
 assert.match(html,/Không coi chứng thư tự ký là chữ ký hợp pháp hoặc S3/);assert.match(html,/Mã đã dùng đăng nhập không được dùng để ký/);assert.match(html,/data-sensitive/);assert.doesNotMatch(html,/verificationValid.*true/);
});
test('v3 admin routes use independent admin CSRF; LMS and signing use user CSRF',async()=>{
 const calls=[];const api=new ApiClient(async(path,options)=>{calls.push({path,options});return new Response(JSON.stringify(path.endsWith('/csrf')?{token:path.includes('/admin/')?'admin':'user',headerName:'X-CSRF-TOKEN'}:{ok:true}),{status:200});});
 await api.request('/api/v3/admin/accounts',{method:'POST',body:{}});await api.request('/api/v3/lms/admin/classes',{method:'POST',body:{}});await api.request('/api/v3/lms/leaves',{method:'POST',body:{}});await api.request('/api/v3/signatures/challenges',{method:'POST',body:{}});
 assert.deepEqual(calls.filter(c=>!c.path.endsWith('/csrf')).map(c=>c.options.headers['X-CSRF-TOKEN']),['admin','admin','user','user']);
});
test('dashboard statistics are calculated from actual received catalog records',()=>{
 const html=dashboardView(admin,{years:[{},{}],classes:[{}],subjects:[],teachers:[]});
 assert.match(html,/<strong>2<\/strong>/);assert.match(html,/<strong>0<\/strong>/);assert.match(html,/Từ danh mục backend/);
});
test('recording mode issues a real code but never places the code digits in DOM markup',()=>{
 const accounts=[{username:'teacher',full_name:'GV',enabled:true,roles:['ROLE_TEACHER']}];
 const codes=new Map([['teacher',{code:'123456',validUntil:'2026-12-22T10:01:00Z'}]]);
 const now=Date.parse('2026-12-22T10:00:10Z');
 assert.match(accountsView(accounts,codes,now,false),/123456/);
 const recorded=accountsView(accounts,codes,now,true);
 assert.doesNotMatch(recorded,/123456/);assert.match(recorded,/Đã cấp — mã ẩn khi ghi hình/);assert.match(recorded,/Lấy mã TOTP/);
});
test('academic references and document references preserve real string identifiers',()=>{
 const enrolment=serializeForm(RESOURCES.enrolments,form([['class_id','12A1'],['semester_id','TERM-2026-HK1'],['student_code','HS001']]));
 assert.equal(enrolment.semester_id,'TERM-2026-HK1');assert.equal(typeof enrolment.semester_id,'string');
 const intent=serializeForm(RESOURCES['payment-intents'],form([['invoice_id','INV-12A1-HS001']]));assert.equal(intent.invoice_id,'INV-12A1-HS001');
 const grade=serializeForm(RESOURCES.grades,form([['sheet_id','SHEET-12A1-MATH'],['student_code','HS001'],['tx1',8],['tx2',8],['midterm',8],['final_exam',8]]));assert.equal(grade.sheet_id,'SHEET-12A1-MATH');
});
test('assignment editing preserves original seconds when the displayed minute was unchanged',()=>{
 const due='2027-01-01T10:20:35Z'; const date=new Date(due); const local=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
 const result=serializeForm(RESOURCES.assignments,form([['title','Bài tập'],['description','Yêu cầu'],['due_at',local],['max_attempts',2],['late_penalty_percent',10]]),true,{due_at:due,version:1});
 assert.equal(result.due_at,due);assert.equal(result.late_penalty_percent,10);assert.equal(Number.isInteger(result.late_penalty_percent),true);
});
test('real signed appeal unlock only offers the named maker the named student before expiry',()=>{
 const now=Date.parse('2026-12-22T10:00:00Z');
 const row={sheet_status:'UNLOCKED',student_code:'HS001',unlocked_student_code:'HS001',unlock_maker_username:'teacher',unlock_until:'2026-12-22T11:00:00Z'};
 assert.equal(canEdit('grades',row,teacher,now),true);
 assert.equal(canEdit('grades',{...row,student_code:'HS002'},teacher,now),false);
 assert.equal(canEdit('grades',{...row,unlock_maker_username:'other'},teacher,now),false);
 assert.equal(canEdit('grades',row,teacher,now+3600000),false);
 assert.equal(canEdit('grades',row,board,now),false);
});
test('signed re-lock remains reachable only to the current maker within the approved window',()=>{
 const now=Date.parse('2026-12-22T10:00:00Z');const row={status:'UNLOCKED',unlock_maker_username:'teacher',unlock_until:'2026-12-22T11:00:00Z'};
 assert.equal(canSign('grade-sheets',row,teacher,now),true);assert.equal(canSign('grade-sheets',{...row,unlock_maker_username:'other'},teacher,now),false);assert.equal(canSign('grade-sheets',row,teacher,now+3600000),false);
 const html=signatureDialog({document:'{"snapshot":"<script>unsafe</script>"}',payloadHash:'hash',action:'GRADE_SHEET_LOCK'});
 assert.match(html,/<summary>Xem nội dung ký<\/summary>/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);
});
