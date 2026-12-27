package vn.edu.authshield.secure.admin;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import vn.edu.authshield.secure.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class AdminAccountsService {
 private final JdbcTemplate jdbc; private final AccountService accounts; private final TotpService totp; private final AuditService audit;
 private final ObjectMapper json=new ObjectMapper();
 public AdminAccountsService(JdbcTemplate jdbc,AccountService accounts,TotpService totp,AuditService audit){this.jdbc=jdbc;this.accounts=accounts;this.totp=totp;this.audit=audit;}
 public void requireAdmin(String actor){if(!accounts.admin(actor)||!Boolean.TRUE.equals(accounts.session(actor).get("is_admin")))throw new ApiException(403,"ADMIN_REQUIRED","Chỉ admin được quản lý tài khoản.");}
 public List<Map<String,Object>> list(String actor){requireAdmin(actor);return jdbc.queryForList("SELECT username,full_name,enabled,is_admin,version FROM accounts ORDER BY username").stream().map(this::scopes).toList();}
 private Map<String,Object> scopes(Map<String,Object> row){String u=(String)row.get("username");row.put("roles",accounts.roles(u));row.put("assignedClasses",jdbc.queryForList("SELECT class_id FROM teaching_assignments WHERE username=? UNION SELECT class_id FROM lms_teacher_assignments WHERE username=? AND status='ACTIVE' ORDER BY class_id",String.class,u,u));row.put("studentCodes",jdbc.queryForList("SELECT student_code FROM student_links WHERE username=? ORDER BY student_code",String.class,u));row.put("lmsAssignments",jdbc.queryForList("SELECT id,class_id,semester_id,subject_id,status,version FROM lms_teacher_assignments WHERE username=? ORDER BY id",u));return row;}
 @Transactional public Map<String,Object> create(String actor,String username,String fullName,String password,boolean admin,List<String> roles,List<String> classes,List<String> students){
  actor=accounts.requireActiveUsername(actor);requireAdmin(actor);if(username==null||!username.matches("[a-z][a-z0-9_]{2,79}")||fullName==null||fullName.isBlank()||fullName.length()>180||password==null||password.length()<12||password.getBytes(StandardCharsets.UTF_8).length>72)throw invalid();
  validate(admin,roles,classes,students);
  // Serialize creates without exposing whether a concurrent account exists through an internal SQL error.
  jdbc.queryForMap("SELECT username FROM accounts WHERE username=? FOR UPDATE",actor);
  if(accounts.find(username)!=null)throw new ApiException(409,"ACCOUNT_EXISTS","Tên tài khoản đã tồn tại.");
  jdbc.update("INSERT INTO accounts(username,full_name,password_hash,is_admin,default_scope) VALUES (?,?,?,?,?)",username,fullName.trim(),new BCryptPasswordEncoder(12).encode(password),admin,scope(roles));
  replaceScopes(username,roles,classes,students);
  if(!admin)jdbc.update("INSERT INTO mfa_credentials(username,encrypted_secret) VALUES (?,?)",username,totp.newEncryptedSecret());
  var after=state(username);history(actor,username,Map.of(),after);audit.record(actor,"ACCOUNT_CREATED",username);return after;
 }
 @Transactional public Map<String,Object> update(String actor,String username,boolean enabled,List<String> roles,List<String> classes,List<String> students,long version){
  actor=accounts.requireActiveUsername(actor);requireAdmin(actor);
  // Ordered administrator locks protect the last enabled administrator under concurrent updates.
  jdbc.queryForList("SELECT username FROM accounts WHERE is_admin=TRUE ORDER BY username FOR UPDATE");
  var found=jdbc.queryForList("SELECT username,full_name,enabled,is_admin,version FROM accounts WHERE username=? FOR UPDATE",username);
  if(found.isEmpty())throw new ApiException(404,"ACCOUNT_NOT_FOUND","Không tìm thấy tài khoản.");
  username=(String)found.getFirst().get("username");
  var before=scopes(found.getFirst());boolean admin=Boolean.TRUE.equals(before.get("is_admin"));validate(admin,roles,classes,students);
  if(actor.equals(username)&&!enabled)throw new ApiException(409,"SELF_DISABLE_DENIED","Không được tự vô hiệu hóa tài khoản đang dùng.");
  if(admin&&!enabled&&jdbc.queryForObject("SELECT COUNT(*) FROM accounts WHERE is_admin=TRUE AND enabled=TRUE AND username<>?",Integer.class,username)==0)throw new ApiException(409,"LAST_ADMIN_REQUIRED","Phải giữ ít nhất một admin hoạt động.");
  if(jdbc.update("UPDATE accounts SET enabled=?,default_scope=?,version=version+1 WHERE username=? AND version=?",enabled,scope(roles),username,version)!=1)throw new ApiException(409,"STALE_ACCOUNT_VERSION","Tài khoản đã thay đổi. Tải lại trước khi lưu.");
  replaceScopes(username,roles,classes,students);var after=state(username);history(actor,username,before,after);audit.record(actor,"ACCOUNT_ACCESS_UPDATED",username);return after;
 }
 private void validate(boolean admin,List<String> roles,List<String> classes,List<String> students){
  if(roles==null||classes==null||students==null||roles.isEmpty()||roles.size()>2||classes.size()>100||students.size()>100||new HashSet<>(roles).size()!=roles.size()||new HashSet<>(classes).size()!=classes.size()||new HashSet<>(students).size()!=students.size())throw invalid();
  var allowed=Set.of("ROLE_ADMIN","ROLE_TEACHER","ROLE_BOARD","ROLE_STUDENT","ROLE_PARENT");if(roles.stream().anyMatch(r->r==null||!allowed.contains(r)))throw invalid();
  if(admin?!roles.equals(List.of("ROLE_ADMIN")):roles.contains("ROLE_ADMIN"))throw invalid();
  if(roles.size()>1&&!new HashSet<>(roles).equals(Set.of("ROLE_BOARD","ROLE_TEACHER")))throw invalid();
  boolean learner=roles.contains("ROLE_STUDENT"),parent=roles.contains("ROLE_PARENT");
  if(!roles.contains("ROLE_TEACHER")&&!classes.isEmpty()||!(learner||parent)&&!students.isEmpty()||learner&&students.size()!=1||parent&&students.isEmpty())throw invalid();
  for(String c:classes)if(c==null||jdbc.queryForObject("SELECT COUNT(*) FROM classes WHERE class_id=?",Integer.class,c)!=1)throw invalid();
  for(String s:students)if(s==null||jdbc.queryForObject("SELECT COUNT(*) FROM students WHERE student_code=?",Integer.class,s)!=1)throw invalid();
 }
 private String scope(List<String> roles){return roles.contains("ROLE_ADMIN")?"ADMIN":roles.contains("ROLE_TEACHER")?"TEACHER":roles.contains("ROLE_BOARD")?"BOARD":"STUDENT";}
 private void replaceScopes(String username,List<String> roles,List<String> classes,List<String> students){
  jdbc.update("DELETE FROM account_roles WHERE username=?",username);for(String role:roles)jdbc.update("INSERT INTO account_roles(username,role_name) VALUES (?,?)",username,role);
  jdbc.update("DELETE FROM teaching_assignments WHERE username=?",username);for(String c:classes)jdbc.update("INSERT INTO teaching_assignments(username,class_id) VALUES (?,?)",username,c);
  jdbc.update("DELETE FROM student_links WHERE username=?",username);for(String s:students)jdbc.update("INSERT INTO student_links(username,student_code,relationship_type) VALUES (?,?,?)",username,s,roles.contains("ROLE_PARENT")?"PARENT":"STUDENT");
  if(!roles.contains("ROLE_TEACHER")||classes.isEmpty())jdbc.update("UPDATE lms_teacher_assignments SET status='INACTIVE',version=version+1 WHERE username=? AND status='ACTIVE'",username);
  else {var parameters=new ArrayList<Object>();parameters.add(username);parameters.addAll(classes);jdbc.update("UPDATE lms_teacher_assignments SET status='INACTIVE',version=version+1 WHERE username=? AND status='ACTIVE' AND class_id NOT IN ("+String.join(",",Collections.nCopies(classes.size(),"?"))+")",parameters.toArray());}
 }
 private Map<String,Object> state(String username){return scopes(jdbc.queryForMap("SELECT username,full_name,enabled,is_admin,version FROM accounts WHERE username=?",username));}
 private void history(String actor,String target,Map<String,Object> before,Map<String,Object> after){jdbc.update("INSERT INTO account_change_events(actor,target_username,previous_state,next_state) VALUES (?,?,?,?)",actor,target,json.writeValueAsString(before),json.writeValueAsString(after));}
 private ApiException invalid(){return new ApiException(400,"INVALID_ACCOUNT_CONFIGURATION","Thông tin tài khoản, mật khẩu cố định hoặc phạm vi quyền không hợp lệ.");}
}
