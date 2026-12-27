package vn.edu.authshield.secure.lms;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:lmstest;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1","spring.datasource.username=sa","spring.datasource.password=","spring.flyway.user=sa","spring.flyway.password=","authshield.totp-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","spring.session.jdbc.cleanup-cron=-"})
@AutoConfigureMockMvc @Transactional
class LmsIntegrationTest {
 @Autowired MockMvc mvc;@Autowired ObjectMapper json;@Autowired JdbcTemplate jdbc;@Autowired LmsService service;@Autowired LmsSeed seed;
 static final String TEACHER="gv_kiem_pho_ht_01",BOARD="hieu_truong_01",ADMIN="admin_root",STUDENT="hs_nguyen_an_12a1",PARENT="ph_nguyen_van_hai",TERM="TERM-2026-HK1",SHEET="SHEET-12A1-MATH";
 @TestConfiguration static class Time{@Bean @Primary Clock clock(){return Clock.fixed(Instant.parse("2026-12-21T10:00:00Z"),ZoneOffset.UTC);}}
 Map<String,Object> m(Object...pairs){return LmsSupport.values(pairs);}
 JsonNode post(String actor,String resource,Map<String,Object>b,int status)throws Exception{return request(actor,resource,null,b,status);}
 JsonNode put(String actor,String resource,String id,Map<String,Object>b,int status)throws Exception{return request(actor,resource,id,b,status);}
 JsonNode request(String actor,String resource,String id,Map<String,Object>b,int status)throws Exception{var req=id==null?org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v3/lms/"+resource):org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/v3/lms/"+resource+"/"+id);var result=mvc.perform(req.with(user(actor)).with(csrf()).contentType("application/json").content(json.writeValueAsString(b))).andExpect(status().is(status)).andReturn();return json.readTree(result.getResponse().getContentAsString());}
 JsonNode list(String actor,String resource)throws Exception{return json.readTree(mvc.perform(get("/api/v3/lms/"+resource).with(user(actor))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("items");}
 Map<String,Object> learning(String title){return m("class_id","12A1","semester_id",TERM,"subject_id","SUB-MATH","title",title,"description","Lời giải bài tập","due_at","2026-12-20T10:00:00Z","max_attempts",2,"late_penalty_percent",20);}
 Map<String,Object> components(String sheet,String student){return m("sheet_id",sheet,"student_code",student,"tx1",9,"tx2",8,"exempt_tx2",false,"midterm",9,"final_exam",9);}
 @Test void academicManagementIsAdminOnlyAndVersioned()throws Exception{
  var body=m("name","2027-2028","start_date","2027-08-01","end_date","2028-07-31");
  post(TEACHER,"admin/years",body,403);String year=post(ADMIN,"admin/years",body,200).get("item").get("id").asText();
  var term=m("year_id",year,"name","HK1","start_date","2027-08-01","end_date","2028-01-31","status","OPEN");String termId=post(ADMIN,"admin/semesters",term,200).get("item").get("id").asText();
  post(ADMIN,"admin/classes",m("id","12B1","year_id",year,"name","Lớp 12B1"),200);
  post(ADMIN,"admin/enrolments",m("class_id","12B1","semester_id",termId,"student_code","HS001"),200);
  post(ADMIN,"admin/teacher-assignments",m("class_id","12B1","semester_id",termId,"subject_id","SUB-MATH","username",TEACHER),200);
  put(ADMIN,"admin/years",year,m("name","2027-2028 cập nhật","start_date","2027-08-01","end_date","2028-07-31","version",0),200);
  put(ADMIN,"admin/years",year,m("name","Ghi đè cũ","start_date","2027-08-01","end_date","2028-07-31","version",0),409);
  post(ADMIN,"admin/semesters",m("year_id",year,"name","Ngoài năm","start_date","2029-01-01","end_date","2029-02-01"),400);
 }
 @Test void subjectTermGradesAreIndependentAndLegacyRowsUnchanged()throws Exception{
  var legacy=jdbc.queryForList("SELECT * FROM grades ORDER BY student_code");
  post(ADMIN,"admin/teacher-assignments",m("class_id","12A1","semester_id",TERM,"subject_id","SUB-PHYS","username",TEACHER),200);
  String sheet=post(TEACHER,"grade-sheets",m("class_id","12A1","semester_id",TERM,"subject_id","SUB-PHYS","title","Vật lý 12A1"),200).get("item").get("id").asText();
  String grade=post(TEACHER,"grades",components(sheet,"HS001"),200).get("item").get("id").asText();
  var update=components(sheet,"HS001");update.put("version",0);update.put("final_exam",10);put(TEACHER,"grades",grade,update,200);
  assertEquals(1,jdbc.queryForObject("SELECT version FROM lms_grades WHERE id=?",Integer.class,grade));assertEquals(legacy,jdbc.queryForList("SELECT * FROM grades ORDER BY student_code"));
  assertEquals(4,jdbc.queryForObject("SELECT COUNT(*) FROM lms_grades WHERE sheet_id=?",Integer.class,SHEET));
 }
 @Test void scopeHeadersCannotGrantSubjectOrStudentData()throws Exception{
  post("gv_thinh_giang_01","grade-sheets",m("class_id","12A1","semester_id",TERM,"subject_id","SUB-MATH","title","Trái phép"),403);
  mvc.perform(get("/api/v3/lms/attendance").with(user(STUDENT)).header("X-Assigned-Classes","12A1").header("X-Workspace-Context","BOARD")).andExpect(status().isOk()).andExpect(jsonPath("$.items.length()").value(0));
  post(STUDENT,"grades",components(SHEET,"HS002"),403);
  assertEquals(0,list(STUDENT,"grades").size(),"Unsigned draft grades must not be published to students");
 }
 @Test void attendanceAndLeaveAreDurableScopedAndMakerCannotApprove()throws Exception{
  String attendance=post(TEACHER,"attendance",m("class_id","12A1","semester_id",TERM,"student_code","HS002","attendance_date","2026-12-21","period",1,"status","ABSENT"),200).get("item").get("id").asText();
  assertEquals(0,list(STUDENT,"attendance").size());put(TEACHER,"attendance",attendance,m("status","PRESENT","version",0),200);
  String leave=post(STUDENT,"leaves",m("class_id","12A1","semester_id",TERM,"student_code","HS001","from_date","2026-12-22","to_date","2026-12-23","reason","Khám bệnh"),200).get("item").get("id").asText();
  put(PARENT,"leaves",leave,m("status","APPROVED","version",0),403);
  put(TEACHER,"leaves",leave,m("status","APPROVED","version",0),200);
  put(TEACHER,"leaves",leave,m("status","REJECTED","version",1),409);
  assertEquals("APPROVED",jdbc.queryForObject("SELECT status FROM lms_leaves WHERE id=?",String.class,leave));
 }
 @Test void homeworkAttemptsLatePenaltyAndPolicyFreeze()throws Exception{
  String assignment=post(TEACHER,"assignments",learning("Bài nộp muộn"),200).get("item").get("id").asText();
  var submission=m("assignment_id",assignment,"student_code","HS001","content","Bài giải chi tiết");
  post(PARENT,"submissions",submission,403);String first=post(STUDENT,"submissions",submission,200).get("item").get("id").asText();
  post(STUDENT,"submissions",submission,200);post(STUDENT,"submissions",submission,409);
  var result=put(TEACHER,"submissions",first,m("score",10,"version",0),200).get("item");assertEquals(8,result.get("effective_score").asDouble());assertTrue(result.get("is_late").asBoolean());
  var policy=learning("Đổi hạn sau nộp");policy.put("due_at","2026-12-25T10:00:00Z");policy.put("version",0);put(TEACHER,"assignments",assignment,policy,409);
  put(TEACHER,"submissions",first,m("score",11,"version",1),400);
 }
 @Test void materialsRejectUnsafeLinksAndStudentsCannotPublish()throws Exception{
  var material=m("class_id","12A1","semester_id",TERM,"subject_id","SUB-MATH","title","Tài liệu","content","Nội dung học tập","resource_url","javascript:alert(1)");post(TEACHER,"materials",material,400);material.put("resource_url","https://example.org/lesson");post(STUDENT,"materials",material,403);post(TEACHER,"materials",material,200);assertTrue(list(STUDENT,"materials").size()>=1);
 }
 @Test void timetableChecksTeacherRoomAndClassCollisions()throws Exception{
  var slot=m("class_id","12A1","semester_id",TERM,"subject_id","SUB-MATH","teacher_username",TEACHER,"weekday",1,"start_period",1,"end_period",2,"room","A101");post(BOARD,"timetable",slot,200);
  slot.put("class_id","10A1");slot.put("room","A102");post(BOARD,"timetable",slot,409);
  slot.put("class_id","11A2");slot.put("subject_id","SUB-PHYS");slot.put("teacher_username","gv_thinh_giang_01");slot.put("room","A101");post(BOARD,"timetable",slot,409);post("gv_thinh_giang_01","timetable",slot,403);
 }
 @Test void internalPaymentNeedsBoardConfirmationAndCannotPayTwice()throws Exception{
  String intent=post(PARENT,"payment-intents",m("invoice_id","INV-12A1-HS001"),200).get("item").get("id").asText();
  post(STUDENT,"payment-intents",m("invoice_id","INV-12A1-HS001"),409);put(STUDENT,"payment-intents",intent,m("status","CONFIRMED","version",0),403);
  var paid=put(BOARD,"payment-intents",intent,m("status","CONFIRMED","version",0),200).get("item");assertTrue(paid.get("receipt_code").asText().startsWith("INT-"));assertEquals("PAID_INTERNAL",jdbc.queryForObject("SELECT status FROM lms_invoices WHERE id='INV-12A1-HS001'",String.class));
  put(BOARD,"payment-intents",intent,m("status","CONFIRMED","version",1),409);
 }
 @Test void noticesAndPrivateMessagesRespectRecipients()throws Exception{
  post("gv_thinh_giang_01","notices",m("title","Toàn trường trái phép","content","Không được"),403);
  post(BOARD,"notices",m("title","Thông báo toàn trường","content","Lịch học mới"),200);
  String message=post(STUDENT,"messages",m("recipient_username",TEACHER,"subject","Hỏi bài","content","Em cần hướng dẫn"),200).get("item").get("id").asText();
  assertEquals(0,list("gv_thinh_giang_01","messages").size());put(STUDENT,"messages",message,m("read",true,"version",0),403);put(TEACHER,"messages",message,m("read",true,"version",0),200);assertNotNull(jdbc.queryForObject("SELECT read_at FROM lms_messages WHERE id=?",java.sql.Timestamp.class,message));
 }
 @Test void exemptionRequiresIndependentApprovalAndChangesSigningPayload()throws Exception{
  String grade=jdbc.queryForObject("SELECT id FROM lms_grades WHERE sheet_id=? AND student_code='HS001'",String.class,SHEET);
  var update=components(SHEET,"HS001");update.put("version",0);update.put("exempt_tx2",true);put(TEACHER,"grades",grade,update,403);
  String exemption=post(TEACHER,"exemptions",m("sheet_id",SHEET,"student_code","HS001","reason","Quyết định miễn cột TX2"),200).get("item").get("id").asText();
  put(TEACHER,"exemptions",exemption,m("status","APPROVED","version",0),403);put(BOARD,"exemptions",exemption,m("status","APPROVED","version",0),200);
  var before=service.signingPayload(TEACHER,"GRADE_SHEET_LOCK",SHEET);put(TEACHER,"grades",grade,update,200);var after=service.signingPayload(TEACHER,"GRADE_SHEET_LOCK",SHEET);assertNotEquals(before,after);
 }
 @Test void closedSemesterAndExpiredUnlockFailClosed()throws Exception{
  String grade=jdbc.queryForObject("SELECT id FROM lms_grades WHERE sheet_id=? AND student_code='HS001'",String.class,SHEET);var update=components(SHEET,"HS001");update.put("version",0);
  jdbc.update("UPDATE lms_grade_sheets SET status='UNLOCKED',unlocked_student_code='HS001',unlock_maker_username=?,unlock_until=? WHERE id=?",TEACHER,java.sql.Timestamp.from(Instant.parse("2026-12-20T10:00:00Z")),SHEET);put(TEACHER,"grades",grade,update,409);
  jdbc.update("UPDATE lms_grade_sheets SET status='DRAFT' WHERE id=?",SHEET);jdbc.update("UPDATE lms_semesters SET status='CLOSED' WHERE id=?",TERM);put(TEACHER,"grades",grade,update,409);
 }
 @Test void seedRerunNeverChangesExistingLmsOrLegacyData(){var old=jdbc.queryForList("SELECT * FROM grades ORDER BY student_code");jdbc.update("UPDATE lms_assignments SET title='Đã chỉnh sửa' WHERE id='ASSIGN-12A1-01'");seed.initialize();assertEquals("Đã chỉnh sửa",jdbc.queryForObject("SELECT title FROM lms_assignments WHERE id='ASSIGN-12A1-01'",String.class));assertEquals(old,jdbc.queryForList("SELECT * FROM grades ORDER BY student_code"));}
 @Test void teacherReadScopeIncludesSubjectAndRevocation()throws Exception{
  post(ADMIN,"admin/teacher-assignments",m("class_id","12A1","semester_id",TERM,"subject_id","SUB-PHYS","username","gv_thinh_giang_01"),200);
  assertEquals(0,list("gv_thinh_giang_01","materials").size(),"Physics teacher cannot read math-only materials");
  assertEquals(0,list("gv_thinh_giang_01","grades").size(),"Subject scope applies to grade reads too");
 }
 @Test void withdrawnEnrolmentIsPreservedAndAllStoredGradesRemainInSigningPayload(){
  jdbc.update("UPDATE lms_enrolments SET status='INACTIVE' WHERE class_id='12A1' AND semester_id=? AND student_code='HS004'",TERM);
  var payload=service.signingPayload(TEACHER,"GRADE_SHEET_LOCK",SHEET);
  assertEquals(4,((java.util.List<?>)payload.get("grades")).size());assertEquals(3,((java.util.List<?>)payload.get("active_roster")).size());assertEquals(4,jdbc.queryForObject("SELECT COUNT(*) FROM lms_grades WHERE sheet_id=?",Integer.class,SHEET));
 }
 @Test void attendanceOutsideAcademicTermRejected()throws Exception{
  post(TEACHER,"attendance",m("class_id","12A1","semester_id",TERM,"student_code","HS001","attendance_date","2029-12-21","period",1,"status","PRESENT"),400);
 }

 @Test void anAppealCorrectionNeverWidensTheUnlockToOtherStudents()throws Exception{
  jdbc.update("UPDATE lms_grade_sheets SET status='UNLOCKED',unlock_until=?,unlocked_student_code='HS001',unlock_maker_username=? WHERE id=?",java.sql.Timestamp.from(Instant.parse("2026-12-22T10:00:00Z")),TEACHER,SHEET);
  String ownGrade=jdbc.queryForObject("SELECT id FROM lms_grades WHERE sheet_id=? AND student_code='HS001'",String.class,SHEET),otherGrade=jdbc.queryForObject("SELECT id FROM lms_grades WHERE sheet_id=? AND student_code='HS002'",String.class,SHEET);
  var mine=components(SHEET,"HS001");mine.put("version",0);put(TEACHER,"grades",ownGrade,mine,200);
  assertEquals("UNLOCKED",jdbc.queryForObject("SELECT status FROM lms_grade_sheets WHERE id=?",String.class,SHEET));
  var other=components(SHEET,"HS002");other.put("version",0);put(TEACHER,"grades",otherGrade,other,409);
  assertEquals("UNLOCKED",((Map<?,?>)service.signingPayload(TEACHER,"GRADE_SHEET_LOCK",SHEET).get("record")).get("status"));
  jdbc.update("UPDATE lms_grade_sheets SET unlock_until=? WHERE id=?",java.sql.Timestamp.from(Instant.parse("2026-12-20T10:00:00Z")),SHEET);
  assertThrows(vn.edu.authshield.secure.ApiException.class,()->service.signingPayload(TEACHER,"GRADE_SHEET_LOCK",SHEET));
 }
 @Test void noticeOwnerWithRevokedTeacherRoleCannotUseHistoricalAssignment()throws Exception{
  String actor="gv_thinh_giang_01";
  String notice=post(actor,"notices",m("class_id","11A2","title","Lớp Lý","content","Lịch ôn tập"),200).get("item").get("id").asText();
  jdbc.update("DELETE FROM account_roles WHERE username=? AND role_name='ROLE_TEACHER'",actor);jdbc.update("INSERT INTO account_roles(username,role_name) VALUES (?,'ROLE_STUDENT')",actor);
  assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM lms_teacher_assignments WHERE username=? AND status='ACTIVE'",Integer.class,actor)>0);
  put(actor,"notices",notice,m("title","Sửa trái phép","content","Không được","version",0),403);
 }

 @Test void movingEnrolmentMovesTeacherCatalogScopeWithoutRewritingLegacyClass()throws Exception{
  jdbc.update("DELETE FROM account_roles WHERE username=? AND role_name='ROLE_BOARD'",TEACHER);
  post(ADMIN,"admin/teacher-assignments",m("class_id","12A1","semester_id",TERM,"subject_id","SUB-MATH","username","gv_thinh_giang_01"),200);
  assertTrue(list("gv_thinh_giang_01","students").toString().contains("HS001"));
  post(ADMIN,"admin/enrolments",m("class_id","10A1","semester_id",TERM,"student_code","HS001"),200);
  String previous=jdbc.queryForObject("SELECT id FROM lms_enrolments WHERE class_id='12A1' AND semester_id=? AND student_code='HS001'",String.class,TERM);
  put(ADMIN,"admin/enrolments",previous,m("status","INACTIVE","version",0),200);
  assertFalse(list("gv_thinh_giang_01","students").toString().contains("HS001"));assertTrue(list(TEACHER,"students").toString().contains("HS001"));assertTrue(list(PARENT,"students").toString().contains("HS001"));
  assertEquals("12A1",jdbc.queryForObject("SELECT class_id FROM students WHERE student_code='HS001'",String.class));
 }

 @Test void expiredCorrectionRequiresANewIndependentlySignedAppeal()throws Exception{
  jdbc.update("UPDATE lms_grade_sheets SET status='UNLOCKED',unlock_until=?,unlocked_student_code='HS001',unlock_maker_username=? WHERE id=?",java.sql.Timestamp.from(Instant.parse("2026-12-20T10:00:00Z")),TEACHER,SHEET);
  String appeal=post(TEACHER,"appeals",m("sheet_id",SHEET,"student_code","HS001","reason","Đề nghị mới sau khi cửa sổ cũ hết hạn"),200).get("item").get("id").asText();
  assertEquals("PENDING",((Map<?,?>)service.signingPayload(BOARD,"APPEAL_APPROVE",appeal).get("record")).get("status"));
  put(BOARD,"appeals",appeal,m("status","APPROVED","version",0),400);
  assertEquals("UNLOCKED",jdbc.queryForObject("SELECT status FROM lms_grade_sheets WHERE id=?",String.class,SHEET));
 }

 @Test void assignmentDeadlineUpdateMustRemainInsideAcademicTerm()throws Exception{
  String assignment=post(TEACHER,"assignments",learning("Hạn trong học kỳ"),200).get("item").get("id").asText();
  var body=learning("Hạn trái phép");body.put("version",0);body.put("due_at","2029-01-01T10:00:00Z");put(TEACHER,"assignments",assignment,body,400);
  assertEquals(0,jdbc.queryForObject("SELECT version FROM lms_assignments WHERE id=?",Integer.class,assignment));
 }

 @Test void reactivatingEnrolmentCannotPublishAStoredGradeExcludedFromTheSignedPayload()throws Exception{
  jdbc.update("UPDATE lms_enrolments SET status='INACTIVE' WHERE class_id='12A1' AND semester_id=? AND student_code='HS001'",TERM);
  var snapshot=service.signingPayload(TEACHER,"GRADE_SHEET_LOCK",SHEET);
  var signedRows=(java.util.List<java.util.Map<String,Object>>)snapshot.get("grades");var included=signedRows.stream().filter(g->"HS001".equals(g.get("student_code"))).findFirst().orElseThrow();
  jdbc.update("UPDATE lms_grade_sheets SET status='LOCKED' WHERE id=?",SHEET);
  jdbc.update("UPDATE lms_enrolments SET status='ACTIVE' WHERE class_id='12A1' AND semester_id=? AND student_code='HS001'",TERM);
  var published=list(STUDENT,"grades");assertEquals(1,published.size());assertEquals(((Number)included.get("average_score")).doubleValue(),published.get(0).get("average_score").asDouble());assertEquals(included.get("student_code"),published.get(0).get("student_code").asText());
 }

 @Test void signatureSnapshotStorageSupportsMoreThan64KiB()throws Exception{
  String payload="{\"large_class_fixture\":\""+"Tiếng Việt ".repeat(12000)+"\"}";
  assertTrue(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>65535);
  String id=java.util.UUID.randomUUID().toString();
  // Storage-only fixture in the isolated test DB; no signature or approval is asserted here.
  jdbc.update("INSERT INTO signature_challenges(id,username,action,target_id,payload_hash,payload_json,target_version,expires_at) VALUES (?,?,'GRADE_SHEET_LOCK',?,?,?,0,?)",id,TEACHER,SHEET,"0".repeat(64),payload,java.sql.Timestamp.from(Instant.parse("2026-12-21T11:00:00Z")));
  assertEquals(payload,jdbc.queryForObject("SELECT payload_json FROM signature_challenges WHERE id=?",String.class,id));
  try(var connection=jdbc.getDataSource().getConnection();var columns=connection.getMetaData().getColumns(null,null,"signature_records","payload_json")){assertTrue(columns.next());assertTrue(columns.getLong("COLUMN_SIZE")>=payload.length());}
 }

 @Test void restCalendarDatesKeepIsoDaysAtUtcPlusSevenAndGradeTimestampKeepsItsInstant()throws Exception{
  var originalZone=java.util.TimeZone.getDefault();
  try{
   java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("Asia/Ho_Chi_Minh"));
   String year=post(ADMIN,"admin/years",m("name","DATE-TZ-2027","start_date","2027-08-01","end_date","2028-07-31"),200).get("item").get("id").asText();
   var term=post(ADMIN,"admin/semesters",m("year_id",year,"name","HK1 date regression","start_date","2027-08-01","end_date","2028-01-31","status","OPEN"),200).get("item");String termId=term.get("id").asText();
   assertEquals("2027-08-01",term.get("start_date").asText());assertEquals("2028-01-31",term.get("end_date").asText());
   var terms=list(ADMIN,"admin/semesters");boolean exact=false;for(var row:terms)if(termId.equals(row.get("id").asText())){assertEquals("2027-08-01",row.get("start_date").asText());assertEquals("2028-01-31",row.get("end_date").asText());exact=true;}assertTrue(exact);
   post(ADMIN,"admin/classes",m("id","DATE-TZ12A1","year_id",year,"name","Lớp kiểm thử ngày"),200);
   post(ADMIN,"admin/enrolments",m("class_id","DATE-TZ12A1","semester_id",termId,"student_code","HS001"),200);
   post(ADMIN,"admin/teacher-assignments",m("class_id","DATE-TZ12A1","semester_id",termId,"subject_id","SUB-MATH","username",TEACHER),200);
   var attendance=post(TEACHER,"attendance",m("class_id","DATE-TZ12A1","semester_id",termId,"student_code","HS001","attendance_date","2027-08-01","period",1,"status","PRESENT"),200).get("item");assertEquals("2027-08-01",attendance.get("attendance_date").asText());
   var leave=post(STUDENT,"leaves",m("class_id","DATE-TZ12A1","semester_id",termId,"student_code","HS001","from_date","2027-08-01","to_date","2027-08-02","reason","Kiểm thử ngày theo lịch"),200).get("item");assertEquals("2027-08-01",leave.get("from_date").asText());assertEquals("2027-08-02",leave.get("to_date").asText());
   var until=Instant.parse("2026-12-22T10:00:00Z");jdbc.update("UPDATE lms_grade_sheets SET status='UNLOCKED',unlocked_student_code='HS001',unlock_maker_username=?,unlock_until=? WHERE id=?",TEACHER,java.sql.Timestamp.from(until),SHEET);
   var sheets=list(TEACHER,"grade-sheets");assertEquals(until,Instant.parse(sheets.get(0).get("unlock_until").asText()));
  }finally{java.util.TimeZone.setDefault(originalZone);}
 }

}
