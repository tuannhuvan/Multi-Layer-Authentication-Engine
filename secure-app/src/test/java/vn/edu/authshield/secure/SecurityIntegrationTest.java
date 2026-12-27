package vn.edu.authshield.secure;
import java.time.*;
import java.util.*;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest(properties={
 "spring.datasource.url=jdbc:h2:mem:securetest;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
 "spring.datasource.username=sa","spring.datasource.password=", "spring.flyway.user=sa","spring.flyway.password=",
 "authshield.totp-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
 "spring.session.jdbc.cleanup-cron=-",
 // This suite exercises preserved V2 behavior in a disposable database, not V3 history policy.
 "authshield.legacy-grades.read-only=false"
})
@AutoConfigureMockMvc
class SecurityIntegrationTest {
 @Autowired MockMvc mvc;@Autowired JdbcTemplate jdbc;@Autowired ObjectMapper json;
 @Autowired GradeService gradeService;@Autowired TotpService totp;@Autowired AuthService auth;@Autowired DatabaseSeed seed;@Autowired MutableClock clock;
 static final String TEACHER="gv_kiem_pho_ht_01",STUDENT="hs_nguyen_an_12a1",ADMIN="admin_root";
 @TestConfiguration static class ClockConfig{@Bean @Primary MutableClock mutableClock(){return new MutableClock();}}
 static class MutableClock extends Clock {Instant value=Instant.parse("2026-12-21T12:00:10Z");public ZoneId getZone(){return ZoneOffset.UTC;}public Clock withZone(ZoneId zone){return this;}public Instant instant(){return value;}void advance(long n){value=value.plusSeconds(n);}}
 @BeforeEach void reset(){clock.value=Instant.parse("2026-12-21T12:00:10Z");
  jdbc.update("UPDATE accounts SET failed_attempts=0,locked_until=NULL,enabled=TRUE");jdbc.update("UPDATE mfa_credentials SET last_used_step=-1");jdbc.update("DELETE FROM totp_issues");jdbc.update("DELETE FROM login_attempt_windows");jdbc.update("UPDATE grades SET version=0,status='DRAFT',tx1=8.5 WHERE student_code='HS001'");jdbc.update("UPDATE grades SET status='LOCKED_S3' WHERE student_code='HS002'");}
 String code(String username){return (String)auth.issue(ADMIN,username).get("code");}
 String body(String username,String pass,String code){return json.writeValueAsString(Map.of("username",username,"password",pass,"totp",code));}
 String update(long version){return "{\"tx1\":9,\"tx2\":8,\"exempt_tx2\":false,\"midterm\":8,\"final_exam\":9,\"version\":"+version+"}";}
 @Test void anonymousAndLegacyRoutesDenied()throws Exception{
  mvc.perform(get("/api/v2/grades")).andExpect(status().isUnauthorized());
  mvc.perform(get("/api/v2/ai/chat")).andExpect(status().isUnauthorized());
  mvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json").content("{\"username\":\"admin_root\"}")).andExpect(status().isUnauthorized());
 }
 @Test void loginRequiresCsrf()throws Exception{mvc.perform(post("/api/v2/admin/login").contentType("application/json").content("{\"username\":\"admin_root\",\"password\":\"AdminShield@2026\"}")).andExpect(status().isForbidden());}
 @Test void passwordAndTotpBothRequired()throws Exception{
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"wrong",code(TEACHER)))).andExpect(status().isUnauthorized());
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"AuthShield@2026","000000"))).andExpect(status().isUnauthorized());
 }
 @Test void oversizedMultibytePasswordReturns401()throws Exception{mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"漢".repeat(40),"123456"))).andExpect(status().isUnauthorized());}
 @Test void adminIsSeparatePortal()throws Exception{
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(ADMIN,"AdminShield@2026","123456"))).andExpect(status().isUnauthorized());
  mvc.perform(post("/api/v2/admin/login").with(csrf()).contentType("application/json").content("{\"username\":\"admin_root\",\"password\":\"AdminShield@2026\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.is_admin").value(true));
 }
 @Test void totpValidExactlyCurrent60SecondPeriodAndOnlyOnce()throws Exception{
  String old=code(TEACHER);clock.advance(60);
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"AuthShield@2026",old))).andExpect(status().isUnauthorized());
  String current=code(TEACHER);
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"AuthShield@2026",current))).andExpect(status().isOk()).andExpect(jsonPath("$.current_acr").value("S2"));
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"AuthShield@2026",current))).andExpect(status().isUnauthorized());
 }
 @Test void loginLocksAfterFiveFailuresAndRecoversAfterTime()throws Exception{
  for(int i=0;i<5;i++)mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"bad","123456"))).andExpect(status().isUnauthorized());
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"AuthShield@2026",code(TEACHER)))).andExpect(status().isLocked());
  clock.advance(901);
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(body(TEACHER,"bad","123456"))).andExpect(status().isUnauthorized());
  assertEquals(1,jdbc.queryForObject("SELECT failed_attempts FROM accounts WHERE username=?",Integer.class,TEACHER));
 }
 @Test void onlyAdminMayIssueCodeAndSecretNeverReturned()throws Exception{
  mvc.perform(post("/api/v2/admin/totp/"+TEACHER).with(user(STUDENT)).with(csrf())).andExpect(status().isForbidden());
  mvc.perform(post("/api/v2/admin/totp/"+TEACHER).with(user(ADMIN)).with(csrf())).andExpect(status().isOk()).andExpect(jsonPath("$.periodSeconds").value(60)).andExpect(jsonPath("$.secret").doesNotExist()).andExpect(header().string("Cache-Control","no-store"));
  assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM audit_events WHERE actor=? AND action='ADMIN_TOTP_ISSUED'",Integer.class,ADMIN)>0);
 }
 @Test void adminCannotIssueAdminCodeAndRateLimitEnforced()throws Exception{
  mvc.perform(post("/api/v2/admin/totp/"+ADMIN).with(user(ADMIN)).with(csrf())).andExpect(status().isNotFound());
  for(int i=0;i<10;i++)auth.issue(ADMIN,TEACHER);
  mvc.perform(post("/api/v2/admin/totp/"+TEACHER).with(user(ADMIN)).with(csrf())).andExpect(status().isTooManyRequests());
 }
 @Test void forgedHeadersDoNotGrantClassAccess()throws Exception{
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user("gv_thinh_giang_01")).with(csrf())
   .header("X-Assigned-Classes","12A1").header("X-Workspace-Context","BOARD").header("X-Auth-ACR","S3").contentType("application/json").content(update(0))).andExpect(status().isForbidden());
 }
 @Test void studentGetsOnlyLinkedStudentAndCannotWrite()throws Exception{
  mvc.perform(get("/api/v2/student/portal").with(user(STUDENT)).param("studentCode","HS002").header("X-Student-Code","HS002")).andExpect(status().isOk()).andExpect(jsonPath("$.grades.length()").value(1)).andExpect(jsonPath("$.grades[0].student_code").value("HS001"));
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(STUDENT)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isForbidden());
 }
 @Test void parentGetsOnlyLinkedStudent()throws Exception{mvc.perform(get("/api/v2/student/portal").with(user("ph_nguyen_van_hai"))).andExpect(status().isOk()).andExpect(jsonPath("$.grades.length()").value(1)).andExpect(jsonPath("$.grades[0].student_code").value("HS001"));}
 @Test void adminMayNotReadOrWriteGrades()throws Exception{
  mvc.perform(get("/api/v2/grades").with(user(ADMIN))).andExpect(status().isForbidden());
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(ADMIN)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isForbidden());
 }
 @Test void validUpdatePersistsAndStaleVersionBlocked()throws Exception{
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(TEACHER)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isOk()).andExpect(jsonPath("$.grade.version").value(1));
  assertEquals(9,jdbc.queryForObject("SELECT tx1 FROM grades WHERE student_code='HS001'",Integer.class));
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(TEACHER)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isConflict());
 }
 @Test void invalidScoreAndLockedSheetBlocked()throws Exception{
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(TEACHER)).with(csrf()).contentType("application/json").content(update(0).replace("\"tx1\":9","\"tx1\":11"))).andExpect(status().isBadRequest());
  mvc.perform(put("/api/v2/classes/12A1/grades/HS002").with(user(TEACHER)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isConflict());
 }
 @Test void unavailableS3FailsClosed()throws Exception{mvc.perform(post("/api/v2/grades/lock-s3").with(user(TEACHER)).with(csrf()).header("X-Auth-ACR","S3")).andExpect(status().isServiceUnavailable());}
 @Test void repeatedSeedPreservesExistingPasswordSecretAndGrades()throws Exception{
  String hash=jdbc.queryForObject("SELECT password_hash FROM accounts WHERE username=?",String.class,TEACHER),secret=jdbc.queryForObject("SELECT encrypted_secret FROM mfa_credentials WHERE username=?",String.class,TEACHER);
  jdbc.update("UPDATE grades SET tx1=9.25 WHERE student_code='HS001'");seed.run(null);
  assertEquals(hash,jdbc.queryForObject("SELECT password_hash FROM accounts WHERE username=?",String.class,TEACHER));assertEquals(secret,jdbc.queryForObject("SELECT encrypted_secret FROM mfa_credentials WHERE username=?",String.class,TEACHER));assertEquals(9.25,jdbc.queryForObject("SELECT tx1 FROM grades WHERE student_code='HS001'",Double.class));assertNotEquals("AuthShield@2026",hash);
 }
 @Test void accountDisabledAfterLoginImmediatelyDenied()throws Exception{jdbc.update("UPDATE accounts SET enabled=FALSE WHERE username=?",TEACHER);mvc.perform(get("/api/v2/grades").with(user(TEACHER))).andExpect(status().isUnauthorized());}
 @Test void rerunDoesNotRestoreRemovedStudentRelationship(){
  jdbc.update("DELETE FROM student_links WHERE username=?",STUDENT);
  try {seed.run(null);assertEquals(0,jdbc.queryForObject("SELECT COUNT(*) FROM student_links WHERE username=?",Integer.class,STUDENT));}
  finally{jdbc.update("INSERT INTO student_links(username,student_code,relationship_type) VALUES (?,'HS001','STUDENT')",STUDENT);}
 }
 @Test void compositeClassForeignKeyPreventsCrossClassRows(){assertThrows(org.springframework.dao.DataIntegrityViolationException.class,()->jdbc.update("INSERT INTO grades(class_id,student_code,tx1,tx2,midterm,final_exam,average_score,academic_rank,status) VALUES ('10A1','HS001',8,8,8,8,8,'GIOI','DRAFT')"));}
 @Test void adminUserSessionsHaveIndependentPersistentCookies()throws Exception{
  MvcResult adminCsrf=mvc.perform(get("/api/v2/admin/csrf")).andExpect(status().isOk()).andReturn();
  Cookie adminCookie=adminCsrf.getResponse().getCookie("AUTHSHIELD_SM_ADMIN_SESSION");assertNotNull(adminCookie);assertTrue(adminCookie.isHttpOnly());
  String token=json.readTree(adminCsrf.getResponse().getContentAsString()).get("token").asText();
  MvcResult adminLogin=mvc.perform(post("/api/v2/admin/login").cookie(adminCookie).header("X-CSRF-TOKEN",token).contentType("application/json").content("{\"username\":\"admin_root\",\"password\":\"AdminShield@2026\"}")).andExpect(status().isOk()).andReturn();
  Cookie rotatedAdmin=adminLogin.getResponse().getCookie("AUTHSHIELD_SM_ADMIN_SESSION");assertNotNull(rotatedAdmin);
  mvc.perform(post("/api/v2/admin/totp/"+TEACHER).cookie(rotatedAdmin).header("X-CSRF-TOKEN",token)).andExpect(status().isForbidden());
  mvc.perform(get("/api/v2/admin/me").cookie(rotatedAdmin)).andExpect(status().isOk());
  mvc.perform(get("/api/v2/auth/me").cookie(rotatedAdmin)).andExpect(status().isUnauthorized());
  assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM SPRING_SESSION WHERE PRINCIPAL_NAME=?",Integer.class,ADMIN)>0);
 }
 @Test void unlockedStatusWithoutTrustedApprovalCannotBeEdited()throws Exception{
  jdbc.update("UPDATE grades SET status='UNLOCKED_FOR_EDIT' WHERE student_code='HS001'");
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(TEACHER)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isConflict()).andExpect(jsonPath("$.error_code").value("GRADE_LOCKED"));
 }
 @Test void removingTeacherRoleRevokesWriteOnNextRequest()throws Exception{
  jdbc.update("DELETE FROM account_roles WHERE username=? AND role_name='ROLE_TEACHER'",TEACHER);
  try{mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(TEACHER).roles("TEACHER","BOARD")).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isForbidden());}
  finally{jdbc.update("INSERT INTO account_roles(username,role_name) VALUES (?,'ROLE_TEACHER')",TEACHER);}
 }
 @Test void removingClassAssignmentRevokesWriteOnNextRequest()throws Exception{
  jdbc.update("DELETE FROM teaching_assignments WHERE username=? AND class_id='12A1'",TEACHER);
  try{mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user(TEACHER)).with(csrf()).contentType("application/json").content(update(0))).andExpect(status().isForbidden());}
  finally{jdbc.update("INSERT INTO teaching_assignments(username,class_id) VALUES (?,'12A1')",TEACHER);}
 }
 @Test void concurrentUpdatesCommitExactlyOneVersionAndOneAudit()throws Exception{
  int before=jdbc.queryForObject("SELECT COUNT(*) FROM audit_events WHERE action='GRADE_UPDATED' AND target='12A1:HS001'",Integer.class);
  var start=new java.util.concurrent.CountDownLatch(1);
  try(var executor=java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()){
   java.util.concurrent.Callable<Integer> operation=()->{start.await();try{gradeService.update(TEACHER,"12A1","HS001",new GradeService.GradeUpdate(new java.math.BigDecimal("9"),new java.math.BigDecimal("8"),false,new java.math.BigDecimal("8"),new java.math.BigDecimal("9"),0L));return 200;}catch(ApiException e){return e.status;}};
   var first=executor.submit(operation);var second=executor.submit(operation);start.countDown();
   var outcomes=new ArrayList<>(List.of(first.get(15,java.util.concurrent.TimeUnit.SECONDS),second.get(15,java.util.concurrent.TimeUnit.SECONDS)));Collections.sort(outcomes);assertEquals(List.of(200,409),outcomes);
  }
  assertEquals(1,jdbc.queryForObject("SELECT version FROM grades WHERE student_code='HS001'",Integer.class));
  assertEquals(before+1,jdbc.queryForObject("SELECT COUNT(*) FROM audit_events WHERE action='GRADE_UPDATED' AND target='12A1:HS001'",Integer.class));
 }
 @Test void concurrentSameTotpIsAcceptedOnlyOnce()throws Exception{
  String current=code(TEACHER);var start=new java.util.concurrent.CountDownLatch(1);
  try(var executor=java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()){
   java.util.concurrent.Callable<Integer> operation=()->{start.await();try{auth.login(TEACHER,"AuthShield@2026",current,false);return 200;}catch(ApiException e){return e.status;}};
   var first=executor.submit(operation);var second=executor.submit(operation);start.countDown();
   var outcomes=new ArrayList<>(List.of(first.get(15,java.util.concurrent.TimeUnit.SECONDS),second.get(15,java.util.concurrent.TimeUnit.SECONDS)));Collections.sort(outcomes);assertEquals(List.of(200,401),outcomes);
  }
 }

 private String strictUtf8(MvcResult result)throws Exception{
  return java.nio.charset.StandardCharsets.UTF_8.newDecoder().onMalformedInput(java.nio.charset.CodingErrorAction.REPORT).onUnmappableCharacter(java.nio.charset.CodingErrorAction.REPORT).decode(java.nio.ByteBuffer.wrap(result.getResponse().getContentAsByteArray())).toString();
 }
 @Test void anonymous401BodyIsStrictUtf8Json()throws Exception{
  var result=mvc.perform(get("/api/v2/auth/me")).andExpect(status().isUnauthorized()).andReturn();
  assertEquals("Yêu cầu bị từ chối.",json.readTree(strictUtf8(result)).get("detail").asText());
 }
 @Test void loginRateLimit429BodyIsStrictUtf8Json()throws Exception{
  jdbc.update("INSERT INTO login_attempt_windows(client_address,window_start,attempts) VALUES ('127.0.0.1',?,30)",clock.instant().getEpochSecond()/60);
  var result=mvc.perform(post("/api/v2/admin/login").with(csrf()).contentType("application/json").content("{\"username\":\"admin_root\",\"password\":\"AdminShield@2026\"}")).andExpect(status().isTooManyRequests()).andReturn();
  assertEquals("Quá nhiều lần đăng nhập.",json.readTree(strictUtf8(result)).get("detail").asText());
 }

}
