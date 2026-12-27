package vn.edu.authshield.secure.lms;
import java.sql.Timestamp;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.authshield.secure.GradeService;
@Component
public class LmsSeed {
 private final LmsSupport s;private final boolean enabled;
 public LmsSeed(LmsSupport support,@Value("${authshield.seed.enabled}")boolean enabled){this.s=support;this.enabled=enabled;}
 @EventListener(ApplicationReadyEvent.class) @Transactional public void initialize(){
  if(!enabled||s.count("SELECT COUNT(*) FROM lms_years WHERE id='YR-2026'")>0)return;
  s.jdbc.update("INSERT INTO lms_years(id,name,start_date,end_date) VALUES ('YR-2026','2026-2027','2026-08-01','2027-07-31')");
  s.jdbc.update("INSERT INTO lms_semesters(id,year_id,name,start_date,end_date) VALUES ('TERM-2026-HK1','YR-2026','Học kỳ 1','2026-08-01','2027-01-31')");
  s.jdbc.update("INSERT INTO lms_subjects(id,code,name) VALUES ('SUB-MATH','MATH','Toán'),('SUB-PHYS','PHYS','Vật lý')");
  for(var row:s.jdbc.queryForList("SELECT class_id,display_name FROM classes")){s.jdbc.update("INSERT INTO lms_classes(id,year_id,name) VALUES (?,'YR-2026',?)",row.get("class_id"),row.get("display_name"));}
  for(var row:s.jdbc.queryForList("SELECT student_code,class_id FROM students WHERE class_id IN (SELECT id FROM lms_classes)")){s.jdbc.update("INSERT INTO lms_enrolments(id,class_id,semester_id,student_code) VALUES (?,?,'TERM-2026-HK1',?)",UUID.randomUUID().toString(),row.get("class_id"),row.get("student_code"));}
  for(var row:s.jdbc.queryForList("SELECT username,class_id FROM teaching_assignments")){s.jdbc.update("INSERT INTO lms_teacher_assignments(id,class_id,semester_id,subject_id,username) VALUES (?,?,'TERM-2026-HK1',?,?)",UUID.randomUUID().toString(),row.get("class_id"),"gv_thinh_giang_01".equals(row.get("username"))?"SUB-PHYS":"SUB-MATH",row.get("username"));}
  s.jdbc.update("INSERT INTO lms_grade_sheets(id,class_id,semester_id,subject_id,title) VALUES ('SHEET-12A1-MATH','12A1','TERM-2026-HK1','SUB-MATH','Toán 12A1 - Học kỳ 1')");
  for(var row:s.jdbc.queryForList("SELECT student_code,tx1,tx2,exempt_tx2,midterm,final_exam FROM grades WHERE class_id='12A1'")){
   String student=(String)row.get("student_code");boolean exempt=Boolean.TRUE.equals(row.get("exempt_tx2"));
   if(exempt)s.jdbc.update("INSERT INTO lms_exemptions(id,sheet_id,student_code,maker_username,checker_username,reason,status) VALUES (?,'SHEET-12A1-MATH',?,'gv_kiem_pho_ht_01','hieu_truong_01','Bảo tồn miễn trừ đã có trong dữ liệu demo cũ.','APPROVED')",UUID.randomUUID().toString(),student);
   var calc=GradeService.calculate(((Number)row.get("tx1")).doubleValue(),((Number)row.get("tx2")).doubleValue(),exempt,((Number)row.get("midterm")).doubleValue(),((Number)row.get("final_exam")).doubleValue());
   s.jdbc.update("INSERT INTO lms_grades(id,sheet_id,student_code,tx1,tx2,exempt_tx2,midterm,final_exam,average_score,academic_rank) VALUES (?,'SHEET-12A1-MATH',?,?,?,?,?,?,?,?)",UUID.randomUUID().toString(),student,row.get("tx1"),row.get("tx2"),exempt,row.get("midterm"),row.get("final_exam"),calc.average(),calc.rank());
  }
  s.jdbc.update("INSERT INTO lms_materials(id,class_id,semester_id,subject_id,title,content,created_by) VALUES ('MAT-12A1-01','12A1','TERM-2026-HK1','SUB-MATH','Ôn tập Toán học kỳ 1','Học sinh giải các bài tập ôn tập và trình bày lời giải trong phần nộp bài.','gv_kiem_pho_ht_01')");
  s.jdbc.update("INSERT INTO lms_assignments(id,class_id,semester_id,subject_id,title,description,due_at,max_attempts,late_penalty_percent,created_by) VALUES ('ASSIGN-12A1-01','12A1','TERM-2026-HK1','SUB-MATH','Bài tập ôn tập 01','Trình bày lời giải bài tập đã học.',?,2,10,'gv_kiem_pho_ht_01')",Timestamp.from(s.clock.instant().plusSeconds(604800)));
  s.jdbc.update("INSERT INTO lms_invoices(id,class_id,semester_id,student_code,title,amount,created_by) VALUES ('INV-12A1-HS001','12A1','TERM-2026-HK1','HS001','Học phí học kỳ 1',1500000,'hieu_truong_01')");
  s.jdbc.update("INSERT INTO lms_notices(id,title,content,created_by) VALUES ('NOTICE-01','Chào mừng học kỳ mới','Dữ liệu học vụ mới độc lập, bảo toàn dữ liệu cũ.','hieu_truong_01')");
  s.audit.record("system","LMS_SEED_CREATED","YR-2026");
 }
}
