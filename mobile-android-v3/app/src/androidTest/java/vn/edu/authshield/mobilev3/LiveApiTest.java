package vn.edu.authshield.mobilev3;
import android.os.Bundle;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.*;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.time.Instant;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;
import okhttp3.*;
import android.app.Activity;
import android.content.Intent;
import android.view.*;
import android.widget.*;
import static org.junit.Assert.*;
/** Runs only on the separately created staging AVD, never a user's emulator. */
@RunWith(AndroidJUnit4.class)
public class LiveApiTest {
 @Test public void testRealBackendHealthAndAnonymousDenial()throws Exception{
  SecureApi api=new SecureApi(BuildConfig.API_BASE_URL);
  try{assertEquals("UP",api.send("GET","/api/v2/health",null).getString("status"));denied(401,()->api.send("GET","/api/v3/lms/grades",null));}finally{api.close();}
 }
 private interface Request {void run()throws Exception;}
 private static void denied(int status,Request request)throws Exception{try{request.run();fail("Unexpected protected API success");}catch(SecureApi.Failure failure){assertEquals("Expected rejection status",status,failure.status);}}
 private static JSONObject login(String username,String password,String code)throws Exception{JSONObject value=new JSONObject().put("username",username).put("password",password);if(code!=null)value.put("totp",code);return value;}
 private static JSONObject disableFixture(SecureApi api,String username,String classId)throws Exception{
  JSONArray accounts=api.send("GET","/api/v3/admin/accounts",null).getJSONArray("accounts");
  for(int i=0;i<accounts.length();i++){JSONObject row=accounts.getJSONObject(i);if(username.equals(row.getString("username"))){
   if(!row.getBoolean("enabled"))return row;
   return api.send("PATCH","/api/v3/admin/accounts/"+username,new JSONObject().put("roles",new JSONArray().put("ROLE_TEACHER")).put("assignedClasses",new JSONArray().put(classId)).put("studentCodes",new JSONArray()).put("enabled",false).put("version",row.getLong("version")));
  }}return null;
 }
 private static JSONObject privateBootstrap()throws Exception{
  File file=new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getCacheDir(),"authshield-device-bootstrap.json");
  JSONObject config;
  try{
   assertTrue("Private bootstrap coordinates are required",file.isFile()&&file.length()>0&&file.length()<=2048);
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream stream=new FileInputStream(file)){byte[] buffer=new byte[512];int count;while((count=stream.read(buffer))!=-1){if(bytes.size()+count>2048)throw new IOException("Bootstrap configuration is too large");bytes.write(buffer,0,count);}}
   try{config=new JSONObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));}catch(JSONException invalid){throw new IOException("Private bootstrap configuration is invalid");}
  }finally{if(file.exists()&&!file.delete())throw new IOException("Could not remove the exact private bootstrap configuration");}
  String url=config.optString("url"),token=config.optString("token");
  assertTrue("Bridge must remain on the emulator host",url.matches("http://10\\.0\\.2\\.2:[0-9]{4,5}/bootstrap"));
  int port=java.net.URI.create(url).getPort();assertTrue("Bridge port must be unprivileged",port>=1024&&port<=65535);assertTrue("Invalid bootstrap capability",token.matches("[A-Za-z0-9_-]{32,128}"));
  OkHttpClient client=new OkHttpClient.Builder().connectTimeout(8,TimeUnit.SECONDS).readTimeout(8,TimeUnit.SECONDS).callTimeout(10,TimeUnit.SECONDS).followRedirects(false).followSslRedirects(false).build();
  okhttp3.Request request=new okhttp3.Request.Builder().url(url).header("X-Device-Probe-Token",token).build();
  try(Response response=client.newCall(request).execute()){
   assertEquals("One-use bootstrap must succeed",200,response.code());assertEquals("no-store",response.header("Cache-Control"));assertNotNull(response.body());
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream stream=response.body().byteStream()){byte[] buffer=new byte[512];int count;while((count=stream.read(buffer))!=-1){if(bytes.size()+count>4096)throw new IOException("Private bootstrap exceeds size limit");bytes.write(buffer,0,count);}}
   JSONObject value;try{value=new JSONObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));}catch(JSONException invalid){throw new IOException("Private bootstrap JSON is invalid");}
   assertTrue("Unexpected backend origin",value.optString("origin").equals("http://10.0.2.2:18096"));assertTrue("Expected the staging admin",value.optString("adminUsername").equals("admin_root"));return value;
  }
 }
 private static View findView(View root,String label){
  if(label.contentEquals(root.getContentDescription()==null?"":root.getContentDescription())||root instanceof TextView&&label.contentEquals(((TextView)root).getText()))return root;
  if(root instanceof ViewGroup)for(int i=0;i<((ViewGroup)root).getChildCount();i++){View found=findView(((ViewGroup)root).getChildAt(i),label);if(found!=null)return found;}return null;
 }
 private static boolean hasView(Activity activity,String label){boolean[] found={false};InstrumentationRegistry.getInstrumentation().runOnMainSync(()->found[0]=findView(activity.getWindow().getDecorView(),label)!=null);return found[0];}
 private static void awaitView(Activity activity,String label)throws Exception{long deadline=System.currentTimeMillis()+30000;while(System.currentTimeMillis()<deadline){if(hasView(activity,label))return;Thread.sleep(100);}fail("Expected native UI state was not rendered");}
 private static void actualLoginUi(String username,String password,String code,JSONObject checks)throws Exception{
  final Activity activity=InstrumentationRegistry.getInstrumentation().startActivitySync(new Intent(InstrumentationRegistry.getInstrumentation().getTargetContext(),LmsActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));boolean loggedOut=false;
  try{
   awaitView(activity,"Đăng nhập");checks.put("ui_login_form_rendered",true);
   InstrumentationRegistry.getInstrumentation().runOnMainSync(()->{View root=activity.getWindow().getDecorView();((EditText)findView(root,"Tên đăng nhập")).setText(username);((EditText)findView(root,"Mật khẩu")).setText(password);((EditText)findView(root,"TOTP 60 giây do admin cấp")).setText(code);findView(root,"Đăng nhập").performClick();});
   awaitView(activity,"Đăng xuất");checks.put("ui_actual_login_workspace",true);
   assertFalse("Teacher UI must not expose admin issuer",hasView(activity,"Cấp TOTP cho người dùng"));checks.put("ui_admin_controls_hidden",true);
   InstrumentationRegistry.getInstrumentation().runOnMainSync(()->findView(activity.getWindow().getDecorView(),"Đăng xuất").performClick());awaitView(activity,"Đăng nhập");loggedOut=true;checks.put("ui_actual_logout_returns_login",true);
  }finally{
   if(!loggedOut){java.lang.reflect.Field field=LmsActivity.class.getDeclaredField("api");field.setAccessible(true);SecureApi uiApi=(SecureApi)field.get(activity);try{uiApi.send("POST","/api/v2/auth/logout",new JSONObject());}finally{uiApi.close();}}
   InstrumentationRegistry.getInstrumentation().runOnMainSync(activity::finish);
  }
 }
 /** Passwords use a RAM-only bridge; only its temporary coordinates enter private app cache. */
 @Test(timeout=240000) public void testActualDeviceAuthenticationTotpAndRbac()throws Exception{
  assertEquals("Only the isolated emulator fixture is permitted","http://10.0.2.2:18096",BuildConfig.API_BASE_URL);
  JSONObject bootstrap=privateBootstrap();
  final String adminPassword=bootstrap.optString("adminPassword"),userPassword=bootstrap.optString("userPassword");
  assertTrue("Private staging bootstrap values are required",adminPassword.length()>=12&&userPassword.length()>=12);
  final String suffix=Long.toString(System.currentTimeMillis()),username="native_device_"+suffix,classId="NATIVE_DEVICE_"+suffix;
  final SecureApi api=new SecureApi(BuildConfig.API_BASE_URL);JSONObject checks=new JSONObject();
  boolean adminLogged=false,userLogged=false,fixtureDisabled=false,fixtureCreated=false;Throwable failure=null;long waitedMillis=0;
  try{
   assertTrue(api.send("POST","/api/v2/admin/login",login("admin_root",adminPassword,null)).getBoolean("is_admin"));adminLogged=true;checks.put("admin_login",true);
   denied(401,()->api.send("GET","/api/v2/auth/me",null));checks.put("admin_cookie_not_user_session",true);
   JSONObject year=api.send("POST","/api/v3/lms/admin/years",new JSONObject().put("name","Native device "+suffix).put("start_date","2026-01-01").put("end_date","2027-12-31")).getJSONObject("item");
   api.send("POST","/api/v3/lms/admin/classes",new JSONObject().put("id",classId).put("name","Lớp thiết bị Native").put("year_id",year.getString("id")));
   JSONObject account=api.send("POST","/api/v3/admin/accounts",new JSONObject().put("username",username).put("fullName","Thiết bị Native staging").put("password",userPassword).put("admin",false).put("roles",new JSONArray().put("ROLE_TEACHER")).put("assignedClasses",new JSONArray().put(classId)).put("studentCodes",new JSONArray()));
   assertEquals(username,account.getString("username"));fixtureCreated=true;checks.put("append_only_fixture_created",true);
   JSONObject semester=api.send("POST","/api/v3/lms/admin/semesters",new JSONObject().put("year_id",year.getString("id")).put("name","Native device term "+suffix).put("start_date","2026-01-01").put("end_date","2027-12-31")).getJSONObject("item");
   JSONObject subject=api.send("POST","/api/v3/lms/admin/subjects",new JSONObject().put("code","NDEV"+suffix).put("name","Môn thiết bị Native")).getJSONObject("item");
   api.send("POST","/api/v3/lms/admin/teacher-assignments",new JSONObject().put("username",username).put("class_id",classId).put("semester_id",semester.getString("id")).put("subject_id",subject.getString("id")));
   denied(401,()->api.send("POST","/api/v2/auth/login",login(username,userPassword+"-wrong","000000")));checks.put("wrong_password_denied",true);
   JSONObject expired=api.send("POST","/api/v2/admin/totp/"+username,new JSONObject());assertEquals(60,expired.getInt("periodSeconds"));
   Instant deadline=Instant.parse(expired.getString("validUntil"));assertEquals(0,deadline.getEpochSecond()%60);long remaining=deadline.toEpochMilli()-System.currentTimeMillis();assertTrue("Device clock must match the server period",remaining>0&&remaining<=61000);checks.put("admin_issued_period_sixty",true);
   final String expiredCode=expired.getString("code");assertTrue("Issued code must contain six digits",expiredCode.matches("[0-9]{6}"));
   waitedMillis=remaining+1200;Thread.sleep(waitedMillis);
   denied(401,()->api.send("POST","/api/v2/auth/login",login(username,userPassword,expiredCode)));checks.put("unused_totp_expired",true);
   JSONObject fresh=api.send("POST","/api/v2/admin/totp/"+username,new JSONObject());assertEquals(60,fresh.getInt("periodSeconds"));final String code=fresh.getString("code");final Instant freshDeadline=Instant.parse(fresh.getString("validUntil"));
   assertEquals(username,api.send("POST","/api/v2/auth/login",login(username,userPassword,code)).getString("username"));userLogged=true;checks.put("fresh_totp_login",true);
   assertTrue(api.send("GET","/api/v2/admin/me",null).getBoolean("is_admin"));checks.put("admin_session_survives_user_login",true);
   api.send("POST","/api/v2/admin/logout",new JSONObject());api.clearPortal(true);adminLogged=false;
   assertEquals(username,api.send("GET","/api/v2/auth/me",null).getString("username"));checks.put("admin_logout_preserves_user",true);
   denied(401,()->api.send("GET","/api/v2/admin/me",null));denied(401,()->api.send("POST","/api/v2/admin/totp/"+username,new JSONObject()));checks.put("user_cannot_access_admin",true);
   JSONArray classes=api.send("GET","/api/v3/lms/catalog",null).getJSONArray("classes");assertEquals(1,classes.length());assertEquals(classId,classes.getJSONObject(0).getString("id"));checks.put("teacher_class_scope",true);
   assertEquals(0,api.send("GET","/api/v3/lms/grades",null).getJSONArray("items").length());checks.put("old_grade_rows_not_leaked",true);
   denied(403,()->api.send("GET","/api/v3/lms/invoices",null));checks.put("teacher_invoice_forbidden",true);
   assertTrue(api.send("POST","/api/v2/admin/login",login("admin_root",adminPassword,null)).getBoolean("is_admin"));adminLogged=true;checks.put("admin_relogin_independent",true);
   api.send("POST","/api/v2/auth/logout",new JSONObject());api.clearPortal(false);userLogged=false;
   denied(401,()->api.send("GET","/api/v2/auth/me",null));checks.put("user_logout_revokes",true);
   assertTrue(api.send("GET","/api/v2/admin/me",null).getBoolean("is_admin"));checks.put("user_logout_keeps_admin",true);
   assertTrue("Replay must be tested before current code expiry",System.currentTimeMillis()<freshDeadline.toEpochMilli());denied(401,()->api.send("POST","/api/v2/auth/login",login(username,userPassword,code)));checks.put("totp_replay_denied",true);
   long uiWait=freshDeadline.toEpochMilli()-System.currentTimeMillis()+1200;if(uiWait>0){waitedMillis+=uiWait;Thread.sleep(uiWait);}
   JSONObject uiIssued=api.send("POST","/api/v2/admin/totp/"+username,new JSONObject());assertEquals(60,uiIssued.getInt("periodSeconds"));actualLoginUi(username,userPassword,uiIssued.getString("code"),checks);
   assertTrue(api.send("GET","/api/v2/admin/me",null).getBoolean("is_admin"));checks.put("ui_logout_preserves_admin",true);
   JSONObject disabled=disableFixture(api,username,classId);assertNotNull(disabled);assertFalse(disabled.getBoolean("enabled"));fixtureDisabled=true;checks.put("fixture_account_disabled",true);
   api.send("POST","/api/v2/admin/logout",new JSONObject());api.clearPortal(true);adminLogged=false;
   denied(401,()->api.send("GET","/api/v2/admin/me",null));checks.put("admin_logout_revokes",true);
  }catch(Throwable error){failure=error;}
  finally{
   if(userLogged)try{api.send("POST","/api/v2/auth/logout",new JSONObject());api.clearPortal(false);userLogged=false;}catch(Throwable cleanup){if(failure==null)failure=cleanup;else failure.addSuppressed(cleanup);}
   if(fixtureCreated&&!fixtureDisabled&&!adminLogged)try{assertTrue(api.send("POST","/api/v2/admin/login",login("admin_root",adminPassword,null)).getBoolean("is_admin"));adminLogged=true;}catch(Throwable cleanup){if(failure==null)failure=cleanup;else failure.addSuppressed(cleanup);}
   if(adminLogged&&fixtureCreated&&!fixtureDisabled)try{JSONObject disabled=disableFixture(api,username,classId);assertNotNull(disabled);assertFalse(disabled.getBoolean("enabled"));fixtureDisabled=true;}catch(Throwable cleanup){if(failure==null)failure=cleanup;else failure.addSuppressed(cleanup);}
   if(adminLogged)try{api.send("POST","/api/v2/admin/logout",new JSONObject());adminLogged=false;}catch(Throwable cleanup){if(failure==null)failure=cleanup;else failure.addSuppressed(cleanup);}
   api.close();
  }
  if(failure!=null)throw new AssertionError("Actual private-device security checks failed",failure);
  assertFalse(userLogged);assertFalse(adminLogged);assertTrue(fixtureDisabled);
  JSONObject evidence=new JSONObject().put("checks",checks).put("passedChecks",checks.length()).put("fixtureUsername",username).put("fixtureClass",classId).put("fixtureDisabled",true).put("unusedTotpWaitMillis",waitedMillis).put("allOwnedAuthenticatedSessionsLoggedOut",true).put("singleClientBothPortals",true).put("onlyNewFixtureBusinessRows",true);
  Bundle status=new Bundle();status.putString("authshield_device_evidence",evidence.toString());InstrumentationRegistry.getInstrumentation().sendStatus(100,status);
 }
}
