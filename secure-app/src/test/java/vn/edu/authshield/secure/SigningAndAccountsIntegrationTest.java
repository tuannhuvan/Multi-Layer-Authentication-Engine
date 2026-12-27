package vn.edu.authshield.secure;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.edu.authshield.secure.signing.*;
import vn.edu.authshield.secure.admin.AdminAccountsService;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:signingtest;MODE=MySQL;IGNORECASE=TRUE;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1","spring.datasource.username=sa","spring.datasource.password=","spring.flyway.user=sa","spring.flyway.password=","authshield.totp-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","spring.session.jdbc.cleanup-cron=-"})
@AutoConfigureMockMvc
class SigningAndAccountsIntegrationTest {
 static final String TEACHER="gv_kiem_pho_ht_01",ADMIN="admin_root",STUDENT="hs_nguyen_an_12a1",SHEET="SHEET-12A1-MATH";
 static Path keyDirectory;
 @DynamicPropertySource static void certificate(DynamicPropertyRegistry registry)throws Exception{
  keyDirectory=Files.createTempDirectory("authshield-signing-test-");var path=keyDirectory.resolve("fixture.p12");
  var command=new ProcessBuilder(Path.of(System.getProperty("java.home"),"bin","keytool.exe").toString(),"-J-Xmx48m","-genkeypair","-alias","authshield-staging","-keyalg","RSA","-keysize","2048","-sigalg","SHA256withRSA","-dname","CN=AuthShield test fixture","-startdate","-30d","-validity","365","-ext","KU=digitalSignature","-storetype","PKCS12","-keystore",path.toString(),"-storepass:env","FIXTURE_KEY_PASSWORD","-keypass:env","FIXTURE_KEY_PASSWORD");
  command.environment().put("FIXTURE_KEY_PASSWORD","test-fixture-password");var process=command.redirectErrorStream(true).redirectOutput(keyDirectory.resolve("keytool.log").toFile()).start();assertEquals(0,process.waitFor());
  registry.add("authshield.signing.pkcs12-path",path::toString);registry.add("authshield.signing.pkcs12-password",()->"test-fixture-password");
 }
 @Autowired SignatureService signatures;@Autowired SigningReauthentication reauthentication;@Autowired Pkcs12Signer signer;@Autowired AdminAccountsService admin;@Autowired JdbcTemplate jdbc;@Autowired MockMvc mvc;@Autowired AuthService auth;
 @BeforeEach void reset(){
  jdbc.update("UPDATE lms_grade_sheets SET status='DRAFT',signature_id=NULL,version=0 WHERE id=?",SHEET);
  jdbc.update("UPDATE lms_appeals SET signature_id=NULL");jdbc.update("UPDATE lms_timetable SET signature_id=NULL");
  jdbc.update("DELETE FROM signature_records");jdbc.update("DELETE FROM signature_challenges");jdbc.update("DELETE FROM totp_issues");jdbc.update("UPDATE mfa_credentials SET last_used_step=-1");jdbc.update("UPDATE accounts SET enabled=TRUE,failed_attempts=0,locked_until=NULL");
 }
 @AfterAll static void cleanup()throws Exception{if(keyDirectory!=null){try(var paths=Files.list(keyDirectory)){for(var path:paths.toList())Files.delete(path);}Files.delete(keyDirectory);}}
 ApiException failure(Runnable operation,int status){var exception=assertThrows(ApiException.class,operation::run);assertEquals(status,exception.status);return exception;}
 String challenge(){return (String)signatures.challenge(TEACHER,"GRADE_SHEET_LOCK",SHEET).get("challengeId");}
 @Test void realPkcs12SignAndVerifyPayload() {
  byte[] payload="Học kỳ 1: 9.25".getBytes(java.nio.charset.StandardCharsets.UTF_8);var signed=signer.sign(payload);
  assertTrue(signer.verify(payload,signed.signatureBase64(),signed.certificateBase64(),signed.fingerprint()));assertFalse(signer.verify("different document".getBytes(),signed.signatureBase64(),signed.certificateBase64(),signed.fingerprint()));assertFalse((Boolean)signer.status().get("legalValidityAsserted"));
 }
 @Test void signedSheetHasPersistedVerifiableArtifactAndCannotReplay(){String id=challenge();var result=signatures.confirmVerified(TEACHER,id);String signature=(String)result.get("signatureId");assertEquals("LOCKED",jdbc.queryForObject("SELECT status FROM lms_grade_sheets WHERE id=?",String.class,SHEET));assertTrue((Boolean)signatures.verify(TEACHER,signature).get("verificationValid"));failure(()->signatures.confirmVerified(TEACHER,id),409);failure(()->signatures.record(STUDENT,signature),403);failure(()->signatures.record(ADMIN,signature),403);}
 @Test void changedTargetInvalidatesChallenge(){String id=challenge();jdbc.update("UPDATE lms_grades SET tx1=9.13,version=version+1 WHERE sheet_id=? AND student_code='HS001'",SHEET);failure(()->signatures.confirmVerified(TEACHER,id),409);assertEquals(0,jdbc.queryForObject("SELECT COUNT(*) FROM signature_records",Integer.class));}
 @Test void expiredAndForeignChallengesFail(){String id=challenge();failure(()->signatures.checkConfirmation("hieu_truong_01",id),404);jdbc.update("UPDATE signature_challenges SET expires_at=DATEADD('SECOND',-1,CURRENT_TIMESTAMP) WHERE id=?",id);failure(()->signatures.confirmVerified(TEACHER,id),410);}
 @Test void signingRequiresReauthenticationAndRetainsFailedAttempt()throws Exception{String id=challenge();mvc.perform(post("/api/v3/signatures/confirm").with(user(TEACHER)).with(csrf()).contentType("application/json").content("{\"challengeId\":\""+id+"\",\"password\":\"wrong-password\",\"totp\":\"123456\"}")).andExpect(status().isUnauthorized());assertEquals(1,jdbc.queryForObject("SELECT failed_attempts FROM accounts WHERE username=?",Integer.class,TEACHER));assertEquals(0,jdbc.queryForObject("SELECT COUNT(*) FROM signature_records",Integer.class));}
 @Test void reauthenticationConsumesAdminIssuedTotp(){String code=(String)auth.issue(ADMIN,TEACHER).get("code");reauthentication.verify(TEACHER,"AuthShield@2026",code);failure(()->reauthentication.verify(TEACHER,"AuthShield@2026",code),401);}
 @Test void missingProviderFailsClosed(){var unavailable=new Pkcs12Signer("","","authshield-staging","DEVELOPMENT_SELF_SIGNED",java.time.Clock.systemUTC());assertFalse((Boolean)unavailable.status().get("configured"));failure(()->unavailable.sign(new byte[]{1}),503);}
 @Test void accountCreationKeepsPasswordAndRecordsHistory(){String name="test_user_"+System.nanoTime();var created=admin.create(ADMIN,name,"Tài khoản kiểm thử","FixedPassword@2026",false,List.of("ROLE_TEACHER"),List.of("12A1"),List.of());String hash=jdbc.queryForObject("SELECT password_hash FROM accounts WHERE username=?",String.class,name);assertTrue(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().matches("FixedPassword@2026",hash));admin.update(ADMIN,name,false,List.of("ROLE_TEACHER"),List.of("12A1"),List.of(),((Number)created.get("version")).longValue());assertEquals(hash,jdbc.queryForObject("SELECT password_hash FROM accounts WHERE username=?",String.class,name));assertEquals(2,jdbc.queryForObject("SELECT COUNT(*) FROM account_change_events WHERE target_username=?",Integer.class,name));failure(()->admin.update(ADMIN,name,true,List.of("ROLE_TEACHER"),List.of("12A1"),List.of(),0),409);}
 @Test void adminSeparationAndInvalidRoleCombinations(){failure(()->admin.list(TEACHER),403);failure(()->admin.update(ADMIN,ADMIN,false,List.of("ROLE_ADMIN"),List.of(),List.of(),0),409);failure(()->admin.update(ADMIN,TEACHER,true,List.of("ROLE_ADMIN"),List.of(),List.of(),0),400);failure(()->admin.create(ADMIN,"bad_student","Không phạm vi","FixedPassword@2026",false,List.of("ROLE_STUDENT"),List.of(),List.of()),400);}
 @Test void removingClassDeactivatesLmsScopeAndKeepsHistory(){String name="scoped_teacher_"+System.nanoTime();admin.create(ADMIN,name,"Phân công kiểm thử","FixedPassword@2026",false,List.of("ROLE_TEACHER"),List.of("12A1"),List.of());String assignment=UUID.randomUUID().toString();jdbc.update("INSERT INTO lms_teacher_assignments(id,class_id,semester_id,subject_id,username) VALUES (?,'12A1','TERM-2026-HK1','SUB-MATH',?)",assignment,name);admin.update(ADMIN,name,true,List.of("ROLE_TEACHER"),List.of(),List.of(),0);assertEquals("INACTIVE",jdbc.queryForObject("SELECT status FROM lms_teacher_assignments WHERE id=?",String.class,assignment));assertTrue(jdbc.queryForObject("SELECT next_state FROM account_change_events WHERE target_username=? ORDER BY id DESC LIMIT 1",String.class,name).contains("INACTIVE"));}
 @Autowired vn.edu.authshield.secure.lms.LmsService lms;
 @Test void actualSignaturesCoverAppealCorrectionAndRelockWithoutOpeningOtherStudents(){
  // Exercise the already-reauthenticated business entry point; controller credential enforcement has separate tests.
  String first=(String)signatures.confirmVerified(TEACHER,challenge()).get("signatureId");
  var created=lms.create(TEACHER,"appeals",Map.of("sheet_id",SHEET,"student_code","HS001","reason","Kiểm thử toàn luồng ký phúc khảo"),false);
  String appeal=(String)((Map<?,?>)created.get("item")).get("id");String board="hieu_truong_01";
  String request=(String)signatures.challenge(board,"APPEAL_APPROVE",appeal).get("challengeId");
  String approved=(String)signatures.confirmVerified(board,request).get("signatureId");
  var grade=jdbc.queryForMap("SELECT * FROM lms_grades WHERE sheet_id=? AND student_code='HS001'",SHEET);
  var values=new HashMap<String,Object>();for(String key:List.of("tx1","tx2","exempt_tx2","midterm","final_exam","version"))values.put(key,grade.get(key));values.put("tx1",9.25);
  lms.update(TEACHER,"grades",(String)grade.get("id"),values,false);
  assertEquals("UNLOCKED",jdbc.queryForObject("SELECT status FROM lms_grade_sheets WHERE id=?",String.class,SHEET));
  var other=jdbc.queryForMap("SELECT * FROM lms_grades WHERE sheet_id=? AND student_code='HS002'",SHEET);var forbidden=new HashMap<String,Object>();for(String key:List.of("tx1","tx2","exempt_tx2","midterm","final_exam","version"))forbidden.put(key,other.get(key));
  failure(()->lms.update(TEACHER,"grades",(String)other.get("id"),forbidden,false),409);
  String finalSignature=(String)signatures.confirmVerified(TEACHER,challenge()).get("signatureId");
  for(String id:List.of(first,approved,finalSignature))assertTrue((Boolean)signatures.verify(TEACHER,id).get("verificationValid"));
  assertEquals("LOCKED",jdbc.queryForObject("SELECT status FROM lms_grade_sheets WHERE id=?",String.class,SHEET));
  var timetable=lms.create(board,"timetable",Map.of("class_id","12A1","semester_id","TERM-2026-HK1","subject_id","SUB-MATH","teacher_username",TEACHER,"weekday",7,"start_period",12,"end_period",12,"room","SIGNING-TEST-"+UUID.randomUUID()),false);
  String timetableId=(String)((Map<?,?>)timetable.get("item")).get("id");
  String timetableChallenge=(String)signatures.challenge(board,"TIMETABLE_APPROVE",timetableId).get("challengeId");
  String timetableSignature=(String)signatures.confirmVerified(board,timetableChallenge).get("signatureId");
  assertEquals("APPROVED",jdbc.queryForObject("SELECT status FROM lms_timetable WHERE id=?",String.class,timetableId));
  assertEquals(timetableSignature,jdbc.queryForObject("SELECT signature_id FROM lms_timetable WHERE id=?",String.class,timetableId));
  assertTrue((Boolean)signatures.verify(board,timetableSignature).get("verificationValid"));
 }
 @Test void signingEnvelopeAndRecordUseCanonicalActorDespiteCaseAlias(){
  var issued=signatures.challenge(TEACHER.toUpperCase(Locale.ROOT),"GRADE_SHEET_LOCK",SHEET);
  String document=(String)issued.get("document");assertEquals(TEACHER,new tools.jackson.databind.ObjectMapper().readTree(document).get("actor").asText());
  String id=(String)signatures.confirmVerified(TEACHER.toUpperCase(Locale.ROOT),(String)issued.get("challengeId")).get("signatureId");
  assertEquals(TEACHER,jdbc.queryForObject("SELECT username FROM signature_records WHERE id=?",String.class,id));assertTrue((Boolean)signatures.verify(TEACHER,id).get("verificationValid"));
 }

}
