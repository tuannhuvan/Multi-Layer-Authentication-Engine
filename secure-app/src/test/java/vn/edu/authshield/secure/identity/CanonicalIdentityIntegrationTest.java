package vn.edu.authshield.secure.identity;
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
import org.springframework.web.servlet.function.*;
import vn.edu.authshield.secure.*;
import vn.edu.authshield.secure.admin.AdminAccountsService;
import vn.edu.authshield.secure.lms.LmsService;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
/** H2 IGNORECASE exercises case aliases. MariaDB accent/trailing-space collation is verified separately. */
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:canonicalidentity;MODE=MySQL;IGNORECASE=TRUE;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1","spring.datasource.username=sa","spring.datasource.password=","spring.flyway.user=sa","spring.flyway.password=","authshield.totp-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","spring.session.jdbc.cleanup-cron=-"})
@AutoConfigureMockMvc @Transactional
class CanonicalIdentityIntegrationTest {
 static final String TEACHER="gv_kiem_pho_ht_01",ADMIN="admin_root",BOARD="hieu_truong_01",STUDENT="hs_nguyen_an_12a1",SHEET="SHEET-12A1-MATH";
 @Autowired AccountService accounts;@Autowired AuthService auth;@Autowired AdminAccountsService admin;@Autowired LmsService lms;@Autowired JdbcTemplate jdbc;@Autowired MockMvc mvc;
 @TestConfiguration static class Configuration {
  @Bean @Primary Clock clock(){return Clock.fixed(Instant.parse("2026-12-21T10:00:05Z"),ZoneOffset.UTC);}
  @Bean RouterFunction<ServerResponse> principalProbe(){return RouterFunctions.route(RequestPredicates.GET("/api/v3/test/canonical-principal"),request->ServerResponse.ok().body(Map.of("username",request.principal().orElseThrow().getName())));}
 }
 String upper(String value){return value.toUpperCase(Locale.ROOT);}
 Map<String,Object> item(Map<String,Object> result){return (Map<String,Object>)result.get("item");}
 void denied(Runnable action,String code){var error=assertThrows(ApiException.class,action::run);assertEquals(code,error.code);}
 @Test void loginSessionTotpIssueAndAuditUseStoredCanonicalUsernames(){
  var issued=auth.issue(upper(ADMIN),upper(TEACHER));var result=auth.login(upper(TEACHER),"AuthShield@2026",(String)issued.get("code"),false);
  assertEquals(TEACHER,result.get("username"));assertEquals(TEACHER,accounts.session(upper(TEACHER)).get("username"));
  assertEquals(TEACHER,jdbc.queryForObject("SELECT actor FROM audit_events WHERE action='USER_LOGIN' ORDER BY id DESC LIMIT 1",String.class));
  assertEquals(ADMIN,jdbc.queryForObject("SELECT admin_username FROM totp_issues ORDER BY id DESC LIMIT 1",String.class));assertEquals(TEACHER,jdbc.queryForObject("SELECT target_username FROM totp_issues ORDER BY id DESC LIMIT 1",String.class));
 }
 @Test void alreadyAuthenticatedAliasPrincipalIsRefreshedToTheDatabaseIdentity()throws Exception{
  mvc.perform(get("/api/v3/test/canonical-principal").with(user(upper(TEACHER)))).andExpect(status().isOk()).andExpect(jsonPath("$.username").value(TEACHER));
 }
 @Test void adminCannotDisableItselfThroughActorOrTargetSpellingAliases(){
  admin.create(ADMIN,"canonical_other_admin","Admin dự phòng kiểm thử","FixedPassword@2026",true,List.of("ROLE_ADMIN"),List.of(),List.of());
  denied(()->admin.update(upper(ADMIN),ADMIN,false,List.of("ROLE_ADMIN"),List.of(),List.of(),0),"SELF_DISABLE_DENIED");
  denied(()->admin.update(ADMIN,upper(ADMIN),false,List.of("ROLE_ADMIN"),List.of(),List.of(),0),"SELF_DISABLE_DENIED");
  assertTrue(jdbc.queryForObject("SELECT enabled FROM accounts WHERE username=?",Boolean.class,ADMIN));
 }
 @Test void makerCannotApproveOwnAppealUsingAnAliasOrHistoricalAliasReference(){
  jdbc.update("UPDATE lms_grade_sheets SET status='LOCKED' WHERE id=?",SHEET);
  var appeal=item(lms.create(upper(TEACHER),"appeals",Map.of("sheet_id",SHEET,"student_code","hs001","reason","Kiểm thử danh tính chuẩn"),false));String id=(String)appeal.get("id");
  assertEquals(TEACHER,appeal.get("maker_username"));assertEquals("HS001",appeal.get("student_code"));
  denied(()->lms.signingPayload(upper(TEACHER),"APPEAL_APPROVE",id),"MAKER_CHECKER_REQUIRED");
  jdbc.update("UPDATE lms_appeals SET maker_username=? WHERE id=?",upper(TEACHER),id);
  denied(()->lms.signingPayload(TEACHER,"APPEAL_APPROVE",id),"MAKER_CHECKER_REQUIRED");
 }
 @Test void makerCannotApproveOwnExemptionWithMixedCaseIdentity(){
  var exemption=item(lms.create(upper(TEACHER),"exemptions",Map.of("sheet_id",SHEET,"student_code","hs001","reason","Đề nghị miễn kiểm thử"),false));String id=(String)exemption.get("id");
  denied(()->lms.update(TEACHER,"exemptions",id,Map.of("status","APPROVED","version",0),false),"MAKER_CHECKER_REQUIRED");
  jdbc.update("UPDATE lms_exemptions SET maker_username=? WHERE id=?",upper(TEACHER),id);
  denied(()->lms.update(TEACHER,"exemptions",id,Map.of("status","APPROVED","version",0),false),"MAKER_CHECKER_REQUIRED");
 }
 @Test void recipientReferencesAndHistoricalMessageOwnershipResolveTheSameAccount(){
  var message=item(lms.create(upper(STUDENT),"messages",Map.of("recipient_username",upper(TEACHER),"subject","Hỏi bài","content","Nội dung kiểm thử"),false));String id=(String)message.get("id");
  assertEquals(STUDENT,message.get("sender_username"));assertEquals(TEACHER,message.get("recipient_username"));
  jdbc.update("UPDATE lms_messages SET recipient_username=? WHERE id=?",upper(TEACHER),id);
  var marked=item(lms.update(TEACHER,"messages",id,Map.of("read",true,"version",0),false));assertNotNull(marked.get("read_at"));
 }
 @Test void teacherBodyReferencesAreCanonicalBeforeAssignmentOrTimetableStorage(){
  var assignment=item(lms.create(upper(ADMIN),"teacher-assignments",Map.of("class_id","12A1","semester_id","TERM-2026-HK1","subject_id","SUB-PHYS","username",upper(TEACHER)),true));assertEquals(TEACHER,assignment.get("username"));
  var timetable=item(lms.create(upper(BOARD),"timetable",Map.of("class_id","12A1","semester_id","TERM-2026-HK1","subject_id","SUB-MATH","teacher_username",upper(TEACHER),"weekday",7,"start_period",12,"end_period",12,"room","CANONICAL-TEST"),false));assertEquals(TEACHER,timetable.get("teacher_username"));
 }
 @Test void historicalStudentAndMakerAliasesDoNotBreakTheNarrowCorrectionWindow(){
  jdbc.update("UPDATE lms_grade_sheets SET status='UNLOCKED',unlock_maker_username=?,unlocked_student_code='hs001',unlock_until=? WHERE id=?",upper(TEACHER),java.sql.Timestamp.from(Instant.parse("2026-12-22T10:00:00Z")),SHEET);
  var grade=jdbc.queryForMap("SELECT * FROM lms_grades WHERE sheet_id=? AND student_code='HS001'",SHEET);var body=new HashMap<String,Object>();for(String key:List.of("tx1","tx2","exempt_tx2","midterm","final_exam","version"))body.put(key,grade.get(key));body.put("tx1",9.25);
  lms.update(TEACHER,"grades",(String)grade.get("id"),body,false);assertEquals("UNLOCKED",jdbc.queryForObject("SELECT status FROM lms_grade_sheets WHERE id=?",String.class,SHEET));
  assertNotNull(lms.signingPayload(upper(TEACHER),"GRADE_SHEET_LOCK",SHEET));
 }
}
