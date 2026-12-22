package vn.edu.authshield.secure.history;
import java.time.*;
import java.util.*;
import java.nio.*;
import java.nio.charset.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.*;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import vn.edu.authshield.secure.AuthService;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:historyreadonly;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1","spring.datasource.username=sa","spring.datasource.password=","spring.flyway.user=sa","spring.flyway.password=","authshield.totp-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","spring.session.jdbc.cleanup-cron=-"})
@AutoConfigureMockMvc @Transactional
class LegacyGradesReadOnlyIntegrationTest {
 @Autowired MockMvc mvc;@Autowired JdbcTemplate jdbc;@Autowired ObjectMapper json;@Autowired AuthService auth;
 @Autowired LegacyGradesReadOnlyFilter guard;
 @TestConfiguration static class Time{@Bean @Primary Clock clock(){return Clock.fixed(Instant.parse("2026-12-21T10:00:05Z"),ZoneOffset.UTC);}}
 @Test void defaultPolicyRejectsAuthorizedTeacherWriteWithoutChangingProtectedRows()throws Exception{
  var before=jdbc.queryForList("SELECT * FROM grades ORDER BY class_id,student_code");
  var result=mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(user("gv_kiem_pho_ht_01")).with(csrf()).contentType("application/json").content("{\"tx1\":9.75,\"tx2\":8,\"exempt_tx2\":false,\"midterm\":8,\"final_exam\":9,\"version\":0}"))
   .andExpect(status().isForbidden()).andExpect(jsonPath("$.error_code").value("LEGACY_GRADES_READ_ONLY")).andExpect(header().string("Cache-Control","no-store")).andReturn();
  String text=StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(result.getResponse().getContentAsByteArray())).toString();assertTrue(text.contains("Dữ liệu điểm cũ chỉ xem"));assertEquals(before,jdbc.queryForList("SELECT * FROM grades ORDER BY class_id,student_code"));
 }
 @Test void allLegacyMutationMethodsAndAppealPathsAreBlocked()throws Exception{
  var gradesBefore=jdbc.queryForList("SELECT * FROM grades ORDER BY class_id,student_code");var appealsBefore=jdbc.queryForList("SELECT * FROM grade_appeals ORDER BY appeal_code");
  for(HttpMethod method:new HttpMethod[]{HttpMethod.PUT,HttpMethod.POST,HttpMethod.PATCH,HttpMethod.DELETE})for(String path:List.of("/api/v2/classes/12A1/grades/HS001","/api/v2/grades/lock-s3","/api/v2/board/appeals/approve")){
   mvc.perform(request(method,path).with(user("gv_kiem_pho_ht_01")).with(csrf()).contentType("application/json").content("{}"))
    .andExpect(status().isForbidden()).andExpect(jsonPath("$.error_code").value("LEGACY_GRADES_READ_ONLY"));
  }
  assertEquals(gradesBefore,jdbc.queryForList("SELECT * FROM grades ORDER BY class_id,student_code"));assertEquals(appealsBefore,jdbc.queryForList("SELECT * FROM grade_appeals ORDER BY appeal_code"));
 }
 @Test void historicalReadsStillRespectTheExistingStudentScope()throws Exception{
  mvc.perform(get("/api/v2/grades?classId=12A1").with(user("gv_kiem_pho_ht_01"))).andExpect(status().isOk()).andExpect(jsonPath("$.grades.length()").value(4));
  mvc.perform(get("/api/v2/student/portal").with(user("hs_nguyen_an_12a1"))).andExpect(status().isOk()).andExpect(jsonPath("$.grades.length()").value(1)).andExpect(jsonPath("$.grades[0].student_code").value("HS001"));
 }
 @Test void adminAndUserAuthenticationRemainFunctional()throws Exception{
  mvc.perform(get("/api/v2/auth/csrf")).andExpect(status().isOk()).andExpect(jsonPath("$.token").isString());
  mvc.perform(post("/api/v2/admin/login").with(csrf()).contentType("application/json").content("{\"username\":\"admin_root\",\"password\":\"AdminShield@2026\"}")).andExpect(status().isOk());
  var code=auth.issue("admin_root","gv_kiem_pho_ht_01");
  mvc.perform(post("/api/v2/auth/login").with(csrf()).contentType("application/json").content(json.writeValueAsString(Map.of("username","gv_kiem_pho_ht_01","password","AuthShield@2026","totp",code.get("code")))))
   .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("gv_kiem_pho_ht_01"));
 }
 @Test void guardDelegatesAuthTotpAiAndNewLmsWritesWithoutCallingExternalServices()throws Exception{
  for(String path:List.of("/api/v2/auth/login","/api/v2/auth/logout","/api/v2/admin/login","/api/v2/admin/totp/gv_kiem_pho_ht_01","/api/v2/ai/chat","/api/v3/lms/grades","/api/v3/signatures/confirm")){
   var req=new MockHttpServletRequest("POST",path);var response=new MockHttpServletResponse();var chain=new MockFilterChain();guard.doFilter(req,response,chain);assertSame(req,chain.getRequest(),path);assertEquals(200,response.getStatus());
  }
 }
 @Test void anonymousWritesStillRequireAuthenticationBeforeHistoryPolicy()throws Exception{
  mvc.perform(put("/api/v2/classes/12A1/grades/HS001").with(csrf()).contentType("application/json").content("{}"))
   .andExpect(status().isUnauthorized());
 }
}
