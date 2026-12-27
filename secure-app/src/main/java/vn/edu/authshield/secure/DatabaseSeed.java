package vn.edu.authshield.secure;
import java.util.List;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ApplicationArguments;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
@Component
public class DatabaseSeed implements ApplicationRunner {
 private final JdbcTemplate jdbc;private final TotpService totp;
 private final boolean enabled;private final String userPassword,adminPassword;
 public DatabaseSeed(JdbcTemplate jdbc,TotpService totp,@Value("${authshield.seed.enabled}") boolean enabled,
 @Value("${authshield.seed.user-password}") String userPassword,@Value("${authshield.seed.admin-password}") String adminPassword){
 this.jdbc=jdbc;this.totp=totp;this.enabled=enabled;this.userPassword=userPassword;this.adminPassword=adminPassword;
 }
 @Override @Transactional public void run(ApplicationArguments args){
  if(!enabled)return;
  if(userPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72||adminPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72||userPassword.length()<12||adminPassword.length()<12)throw new IllegalStateException("Seed passwords must be at least 12 characters and at most 72 UTF-8 bytes");
  for(String c:List.of("12A1","10A1","11A2"))if(count("SELECT COUNT(*) FROM classes WHERE class_id=?",c)==0)jdbc.update("INSERT INTO classes(class_id,display_name) VALUES (?,?)",c,c);
  account("gv_kiem_pho_ht_01","TS. Nguyễn Văn Minh","TEACHER",false,List.of("ROLE_BOARD","ROLE_TEACHER"),List.of("12A1","10A1"));
  account("hieu_truong_01","NGƯT. Trần Thị Thu Hà","BOARD",false,List.of("ROLE_BOARD"),List.of());
  account("gv_thinh_giang_01","ThS. Phạm Quốc Tuấn","TEACHER",false,List.of("ROLE_TEACHER"),List.of("11A2"));
  boolean studentCreated=account("hs_nguyen_an_12a1","Nguyễn Hải An","STUDENT",false,List.of("ROLE_STUDENT"),List.of());
  boolean parentCreated=account("ph_nguyen_van_hai","Ông Nguyễn Văn Hải","STUDENT",false,List.of("ROLE_PARENT"),List.of());
  account("admin_root","Quản trị hệ thống","ADMIN",true,List.of("ROLE_ADMIN"),List.of());
  student("HS001","Nguyễn Hải An",8.5,8,8.5,9,false,"DRAFT");
  student("HS002","Trần Minh Châu",7.5,7,6.5,6.5,false,"LOCKED_S3");
  student("HS003","Lê Quốc Bảo",8,0,8,8,true,"DRAFT");
  student("HS004","Phạm Hoàng Long",4.5,4,4.5,4.5,false,"DRAFT");
  if(studentCreated)link("hs_nguyen_an_12a1","STUDENT");if(parentCreated)link("ph_nguyen_van_hai","PARENT");
 }
 private int count(String sql,Object...p){return jdbc.queryForObject(sql,Integer.class,p);}
 private boolean account(String u,String name,String scope,boolean admin,List<String> roles,List<String> classes){
  // A rerun never changes an existing password, role, MFA secret, or assignment.
  if(count("SELECT COUNT(*) FROM accounts WHERE username=?",u)>0)return false;
  jdbc.update("INSERT INTO accounts(username,full_name,password_hash,is_admin,default_scope) VALUES (?,?,?,?,?)",u,name,new BCryptPasswordEncoder(12).encode(admin?adminPassword:userPassword),admin,scope);
  for(String role:roles)jdbc.update("INSERT INTO account_roles(username,role_name) VALUES (?,?)",u,role);
  for(String c:classes)jdbc.update("INSERT INTO teaching_assignments(username,class_id) VALUES (?,?)",u,c);
  if(!admin)jdbc.update("INSERT INTO mfa_credentials(username,encrypted_secret) VALUES (?,?)",u,totp.newEncryptedSecret());
  return true;
 }
 private void student(String code,String name,double tx1,double tx2,double mid,double fin,boolean exempt,String status){
  if(count("SELECT COUNT(*) FROM students WHERE student_code=?",code)>0)return;
  jdbc.update("INSERT INTO students(student_code,full_name,class_id) VALUES (?,?,'12A1')",code,name);
  var calc=GradeService.calculate(tx1,tx2,exempt,mid,fin);
  jdbc.update("INSERT INTO grades(class_id,student_code,tx1,tx2,exempt_tx2,midterm,final_exam,average_score,academic_rank,status) VALUES ('12A1',?,?,?,?,?,?,?,?,?)",code,tx1,tx2,exempt,mid,fin,calc.average(),calc.rank(),status);
 }
 private void link(String username,String relation){if(count("SELECT COUNT(*) FROM student_links WHERE username=? AND student_code='HS001'",username)==0)jdbc.update("INSERT INTO student_links(username,student_code,relationship_type) VALUES (?,'HS001',?)",username,relation);}
}
