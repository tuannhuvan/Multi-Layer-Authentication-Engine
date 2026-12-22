package vn.edu.authshield.mobilev3;
import org.json.*;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Writes only new, named fixture rows in the isolated V3 database; no old row is overwritten. */
public final class LiveWriteProbe {
 private static void check(boolean condition,String name){if(!condition)throw new IllegalStateException("Native live write failed: "+name);}
 public static void main(String[] args)throws Exception{
  String base=System.getenv("AUTHSHIELD_SM_LIVE_API"),adminPassword=System.getenv("AUTHSHIELD_TEST_ADMIN_PASSWORD"),fixedPassword=System.getenv("AUTHSHIELD_TEST_USER_PASSWORD");
  if(base==null||URI.create(base).getPort()!=18096||adminPassword==null||fixedPassword==null)throw new IllegalStateException("Explicit V3 fixture and process test credentials required");
  MobileModel model;try(java.io.InputStream stream=LiveWriteProbe.class.getResourceAsStream("/lms-forms.json")){model=new MobileModel(new String(stream.readAllBytes(),StandardCharsets.UTF_8));}
  SecureApi api=new SecureApi(base);boolean logged=false;JSONObject checks=new JSONObject();
  String suffix=Long.toString(System.currentTimeMillis()),actor="native_probe_"+suffix,classId="NATIVE_"+suffix;
  try{
   check(api.send("POST","/api/v2/admin/login",new JSONObject().put("username","admin_root").put("password",adminPassword)).getBoolean("is_admin"),"admin login");logged=true;checks.put("admin_login",true);
   Map<String,Object> year=new HashMap<>();year.put("name","Native probe "+suffix);year.put("start_date","2026-01-01");year.put("end_date","2027-12-31");
   JSONObject createdYear=api.send("POST",model.endpoint("years"),model.serialize("years",year,false,null)).getJSONObject("item");check(createdYear.get("id") instanceof String,"year String ID");checks.put("create_year",true);
   year.put("name","Native probe updated "+suffix);JSONObject changedYear=api.send("PUT",model.endpoint("years")+"/"+createdYear.getString("id"),model.serialize("years",year,true,createdYear)).getJSONObject("item");check(changedYear.getLong("version")==createdYear.getLong("version")+1,"year version");checks.put("put_year",true);
   Map<String,Object> subject=new HashMap<>();subject.put("code","NAT"+suffix);subject.put("name","Môn kiểm thử Native");JSONObject createdSubject=api.send("POST",model.endpoint("subjects"),model.serialize("subjects",subject,false,null)).getJSONObject("item");checks.put("create_subject",true);
   subject.put("name","Môn Native đã sửa");JSONObject changedSubject=api.send("PUT",model.endpoint("subjects")+"/"+createdSubject.getString("id"),model.serialize("subjects",subject,true,createdSubject)).getJSONObject("item");check(changedSubject.getLong("version")==createdSubject.getLong("version")+1,"subject version");checks.put("put_subject",true);
   Map<String,Object> clazz=new HashMap<>();clazz.put("id",classId);clazz.put("name","Lớp kiểm thử Native");clazz.put("year_id",createdYear.getString("id"));JSONObject createdClass=api.send("POST",model.endpoint("classes"),model.serialize("classes",clazz,false,null)).getJSONObject("item");check(classId.equals(createdClass.getString("id")),"class String ID");checks.put("create_class",true);
   Map<String,Object> account=new HashMap<>();account.put("username",actor);account.put("fullName","Tài khoản kiểm thử Native");account.put("password",fixedPassword);account.put("roles",new JSONArray().put("ROLE_TEACHER"));account.put("assignedClasses",new JSONArray().put(classId));account.put("studentCodes",new JSONArray());
   JSONObject createdAccount=api.send("POST",model.endpoint("users"),model.serialize("users",account,false,null));check(actor.equals(createdAccount.getString("username")),"account create");checks.put("create_fixed_password_account",true);
   account.put("enabled",false);JSONObject changedAccount=api.send("PATCH",model.endpoint("users")+"/"+actor,model.serialize("users",account,true,createdAccount));check(!changedAccount.getBoolean("enabled")&&changedAccount.getLong("version")==createdAccount.getLong("version")+1,"PATCH status+version");checks.put("patch_fixture_account",true);
   JSONArray records=api.send("GET",model.endpoint("users"),null).getJSONArray("accounts");boolean found=false;for(int i=0;i<records.length();i++)if(actor.equals(records.getJSONObject(i).optString("username"))){found=!records.getJSONObject(i).getBoolean("enabled");break;}check(found,"disabled account persisted");checks.put("read_persisted_patch",true);
   api.send("POST","/api/v2/admin/logout",new JSONObject());logged=false;
   System.out.println(new JSONObject().put("client","Native Java typed forms + OkHttp").put("passed",true).put("checks",checks).put("fixtureAccount",actor).put("fixtureClass",classId).put("note","Only new V3 fixture rows created; fixture account disabled, not deleted. Admin session logged out. No legacy grades or existing user data edited."));
  }finally{if(logged)try{api.send("POST","/api/v2/admin/logout",new JSONObject());}catch(Exception ignored){}api.clear();}
 }
}
