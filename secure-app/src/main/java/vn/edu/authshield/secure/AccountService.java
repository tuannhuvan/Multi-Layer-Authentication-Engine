package vn.edu.authshield.secure;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
@Service
public class AccountService {
 private final JdbcTemplate jdbc;
 public AccountService(JdbcTemplate jdbc){this.jdbc=jdbc;}
 public Map<String,Object> find(String username){var rows=jdbc.queryForList("SELECT username,full_name,password_hash,enabled,is_admin,default_scope,failed_attempts,locked_until FROM accounts WHERE username=?",username);return rows.isEmpty()?null:rows.getFirst();}
 public String canonicalUsername(String username){var account=find(username);if(account==null)throw new ApiException(401,"INVALID_IDENTITY","Không tìm thấy danh tính tài khoản.");return (String)account.get("username");}
 public String requireActiveUsername(String username){var account=find(username);if(account==null||!Boolean.TRUE.equals(account.get("enabled")))throw new ApiException(401,"INVALID_SESSION","Phiên không hợp lệ.");return (String)account.get("username");}
 public boolean sameIdentity(String first,String second){if(first==null||second==null)return false;var a=find(first);var b=find(second);return a!=null&&b!=null&&a.get("username").equals(b.get("username"));}
 public List<String> roles(String username){return jdbc.queryForList("SELECT role_name FROM account_roles WHERE username=? ORDER BY role_name",String.class,username);}
 public boolean admin(String username){var acc=find(username);return acc!=null&&Boolean.TRUE.equals(acc.get("is_admin"));}
 public Map<String,Object> session(String username){
  var a=find(username);if(a==null||!Boolean.TRUE.equals(a.get("enabled")))throw new ApiException(401,"INVALID_SESSION","Phiên không hợp lệ.");
  username=(String)a.get("username");
  var result=new LinkedHashMap<String,Object>();result.put("username",username);result.put("full_name",a.get("full_name"));result.put("roles",roles(username));
  result.put("active_scope",a.get("default_scope"));result.put("current_acr",admin(username)?"S1":"S2");result.put("is_admin",admin(username));
  result.put("assigned_classes",jdbc.queryForList("SELECT class_id FROM teaching_assignments WHERE username=? ORDER BY class_id",String.class,username));
  var students=jdbc.queryForList("SELECT student_code FROM student_links WHERE username=? ORDER BY student_code",String.class,username);
  result.put("student_code",students.isEmpty()?null:students.getFirst());return result;
 }
 public void requireNonAdmin(String username){if(admin(username))throw new ApiException(403,"ADMIN_SEPARATION","Admin không có quyền thao tác dữ liệu điểm.");}
}
