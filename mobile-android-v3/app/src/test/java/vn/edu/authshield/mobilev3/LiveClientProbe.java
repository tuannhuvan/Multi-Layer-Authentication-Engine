package vn.edu.authshield.mobilev3;
import org.json.JSONObject;
import java.net.URI;
import java.time.Instant;

/** Explicit desktop JVM probe of the exact native app transport, not an Android/device test. */
public final class LiveClientProbe {
 private static void check(boolean condition,String name){if(!condition)throw new IllegalStateException("Live client check failed: "+name);}
 public static void main(String[] args)throws Exception{
  String base=System.getenv("AUTHSHIELD_SM_LIVE_API");
  if(base==null||URI.create(base).getPort()!=18096)throw new IllegalStateException("Explicit V3 fixture port18096 required");
  String adminPassword=System.getenv("AUTHSHIELD_TEST_ADMIN_PASSWORD"),userPassword=System.getenv("AUTHSHIELD_TEST_USER_PASSWORD");
  if(adminPassword==null||userPassword==null)throw new IllegalStateException("Test credentials must come from process environment");
  String username="hieu_truong_01";
  // One app transport holds both portals so real logout also proves local cookie isolation.
  SecureApi admin=new SecureApi(base),user=admin;
  boolean adminLogged=false,userLogged=false;
  JSONObject checks=new JSONObject();
  try{
   check("UP".equals(user.send("GET","/api/v2/health",null).optString("status")),"health");checks.put("health",true);
   try{user.send("GET","/api/v3/lms/grades",null);throw new IllegalStateException("Anonymous read succeeded");}catch(SecureApi.Failure expected){check(expected.status==401,"anonymous");}checks.put("anonymous_denied",true);
   JSONObject logged=admin.send("POST","/api/v2/admin/login",new JSONObject().put("username","admin_root").put("password",adminPassword));
   check(logged.optBoolean("is_admin"),"actual admin login");adminLogged=true;checks.put("actual_admin_login",true);
   check(admin.send("GET","/api/v3/admin/accounts",null).optJSONArray("accounts")!=null,"v3 admin accounts");checks.put("v3_admin_accounts_cookie",true);
   check(admin.send("GET","/api/v3/lms/admin/catalog",null).optJSONArray("classes")!=null,"v3 academic admin");checks.put("v3_academic_admin_cookie",true);
   JSONObject issued=admin.send("POST","/api/v2/admin/totp/"+username,new JSONObject());
   try{user.send("POST","/api/v2/auth/login",new JSONObject().put("username",username).put("password",userPassword).put("totp",issued.getString("code")));}
   catch(SecureApi.Failure failure){if(failure.status!=401)throw failure;long wait=Instant.parse(issued.getString("validUntil")).toEpochMilli()-System.currentTimeMillis()+1100;if(wait<0||wait>62000)throw failure;System.out.println("Waiting for a fresh TOTP period; no database counters reset.");Thread.sleep(wait);issued=admin.send("POST","/api/v2/admin/totp/"+username,new JSONObject());user.send("POST","/api/v2/auth/login",new JSONObject().put("username",username).put("password",userPassword).put("totp",issued.getString("code")));}
   userLogged=true;check(username.equals(user.send("GET","/api/v2/auth/me",null).getString("username")),"actual board login");checks.put("actual_board_login",true);
   check(user.send("GET","/api/v3/lms/catalog",null).optJSONArray("classes")!=null,"catalog");checks.put("catalog_strings",true);
   for(String resource:new String[]{"grades","attendance","assignments"}){check(user.send("GET","/api/v3/lms/"+resource,null).optJSONArray("items")!=null,"read "+resource);checks.put("read_"+resource,true);}
   user.send("POST","/api/v2/auth/logout",new JSONObject());user.clearPortal(false);userLogged=false;
   try{user.send("GET","/api/v2/auth/me",null);throw new IllegalStateException("Logged out read succeeded");}catch(SecureApi.Failure expected){check(expected.status==401,"logout");}checks.put("logout_revokes_session",true);
   check(admin.send("GET","/api/v2/admin/me",null).getBoolean("is_admin"),"independent admin");checks.put("admin_session_independent",true);
   admin.send("POST","/api/v2/admin/logout",new JSONObject());adminLogged=false;
   System.out.println(new JSONObject().put("client","Native Java SecureApi on desktop JVM").put("base",base).put("checks",checks).put("passed",true));
  }finally{if(userLogged)try{user.send("POST","/api/v2/auth/logout",new JSONObject());}catch(Exception ignored){}if(adminLogged)try{admin.send("POST","/api/v2/admin/logout",new JSONObject());}catch(Exception ignored){}admin.close();}
 }
}
