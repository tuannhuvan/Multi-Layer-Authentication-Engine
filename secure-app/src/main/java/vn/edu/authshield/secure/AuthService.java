package vn.edu.authshield.secure;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service
public class AuthService {
 private final JdbcTemplate jdbc;private final AccountService accounts;private final TotpService totp;private final AuditService audit;
 private final BCryptPasswordEncoder passwords=new BCryptPasswordEncoder(12);
 private final String dummy=passwords.encode("not-a-user-password");
 public AuthService(JdbcTemplate jdbc,AccountService accounts,TotpService totp,AuditService audit){this.jdbc=jdbc;this.accounts=accounts;this.totp=totp;this.audit=audit;}
 @Transactional(noRollbackFor=ApiException.class)
 public Map<String,Object> login(String username,String password,String code,boolean adminPortal){
  if(username==null||username.length()>80||password==null||password.getBytes(StandardCharsets.UTF_8).length>72)throw invalid();
  var rows=jdbc.queryForList("SELECT * FROM accounts WHERE username=? FOR UPDATE",username);
  if(rows.isEmpty()){passwords.matches(password,dummy);throw invalid();}
  var account=rows.getFirst();username=(String)account.get("username");
  var locked=(Timestamp)account.get("locked_until");
  if(locked!=null&&locked.toInstant().isAfter(totp.now()))throw new ApiException(423,"ACCOUNT_LOCKED","Tài khoản tạm khóa. Thử lại sau 15 phút.");
  if(locked!=null){account.put("failed_attempts",0);jdbc.update("UPDATE accounts SET failed_attempts=0,locked_until=NULL WHERE username=?",username);}
  boolean matches=passwords.matches(password,(String)account.get("password_hash"));
  if(!matches||!Boolean.TRUE.equals(account.get("enabled"))||Boolean.TRUE.equals(account.get("is_admin"))!=adminPortal){fail(username,((Number)account.get("failed_attempts")).intValue());throw invalid();}
  if(!adminPortal){
   if(code==null||!code.matches("[0-9]{6}")){fail(username,((Number)account.get("failed_attempts")).intValue());throw invalid();}
   var mfa=jdbc.queryForMap("SELECT * FROM mfa_credentials WHERE username=? FOR UPDATE",username);
   var verificationTime=totp.now();long step=verificationTime.getEpochSecond()/60;
   boolean issued=jdbc.queryForObject("SELECT COUNT(*) FROM totp_issues WHERE target_username=? AND issued_step=?",Integer.class,username,step)>0;
   String expected=totp.codeAt((String)mfa.get("encrypted_secret"),verificationTime);
   if(!issued||((Number)mfa.get("last_used_step")).longValue()>=step||!MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),code.getBytes(StandardCharsets.US_ASCII))){fail(username,((Number)account.get("failed_attempts")).intValue());throw invalid();}
   jdbc.update("UPDATE mfa_credentials SET last_used_step=? WHERE username=?",step,username);
  }
  jdbc.update("UPDATE accounts SET failed_attempts=0,locked_until=NULL WHERE username=?",username);
  audit.record(username,adminPortal?"ADMIN_LOGIN":"USER_LOGIN","session");return accounts.session(username);
 }
 private void fail(String username,int previous){int failures=previous+1;
  jdbc.update("UPDATE accounts SET failed_attempts=?,locked_until=? WHERE username=?",failures,failures>=5?Timestamp.from(totp.now().plusSeconds(900)):null,username);
  audit.record(username,"LOGIN_FAILED","session");
 }
 private ApiException invalid(){return new ApiException(401,"INVALID_CREDENTIALS","Thông tin đăng nhập hoặc TOTP không hợp lệ.");}
 @Transactional public Map<String,Object> issue(String admin,String username){
  // Serialize issue requests per administrator so the rate limit is also valid under concurrency.
  admin=accounts.requireActiveUsername(admin);
  jdbc.queryForMap("SELECT username FROM accounts WHERE username=? FOR UPDATE",admin);
  if(!accounts.admin(admin))throw new ApiException(403,"ADMIN_REQUIRED","Cần quyền quản trị.");
  var target=accounts.find(username);
  if(target==null||!Boolean.TRUE.equals(target.get("enabled"))||accounts.admin(username))throw new ApiException(404,"ACCOUNT_NOT_FOUND","Tài khoản người dùng không tồn tại.");
  username=(String)target.get("username");
  var issuedTime=totp.now();long step=issuedTime.getEpochSecond()/60;
  int issued=jdbc.queryForObject("SELECT COUNT(*) FROM totp_issues WHERE admin_username=? AND issued_step=?",Integer.class,admin,step);
  if(issued>=10)throw new ApiException(429,"TOTP_RATE_LIMIT","Tối đa 10 lần cấp mã mỗi phút.");
  var mfa=jdbc.queryForMap("SELECT encrypted_secret FROM mfa_credentials WHERE username=?",username);
  jdbc.update("INSERT INTO totp_issues(admin_username,target_username,issued_step) VALUES (?,?,?)",admin,username,step);
  audit.record(admin,"ADMIN_TOTP_ISSUED",username);
  return Map.of("code",totp.codeAt((String)mfa.get("encrypted_secret"),issuedTime),"validUntil",java.time.Instant.ofEpochSecond((step+1)*60).toString(),"periodSeconds",60);
 }
}
