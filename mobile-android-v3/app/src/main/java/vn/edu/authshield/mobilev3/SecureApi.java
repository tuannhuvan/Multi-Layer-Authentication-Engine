package vn.edu.authshield.mobilev3;

import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import okhttp3.*;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

/** Session credentials are only retained in this client's memory, never a global CookieHandler. */
public final class SecureApi implements AutoCloseable {
 private final URI origin;
 private final OkHttpClient http=new OkHttpClient.Builder().connectTimeout(8,TimeUnit.SECONDS).readTimeout(70,TimeUnit.SECONDS).writeTimeout(30,TimeUnit.SECONDS).callTimeout(70,TimeUnit.SECONDS).followRedirects(false).followSslRedirects(false).build();
 private final Map<Boolean,String> csrf = new HashMap<>();
 private final Map<String,HttpCookie> cookies = new HashMap<>();
 private final Object stateLock = new Object();
 // Requests in one portal stay ordered, while the other portal and lifecycle cleanup never wait for its network.
 private final ReentrantLock[] portalLocks = {new ReentrantLock(),new ReentrantLock()};
 private final long[] generations = new long[2];
 private final Map<Call,Integer> activeCalls = new HashMap<>();
 private boolean closed;
 public static final class Failure extends IOException {
  public final int status;
  public Failure(int status,String message){super(message);this.status=status;}
 }
 public SecureApi(String base){
  origin=URI.create(base);
  if(!Arrays.asList("http","https").contains(origin.getScheme())||origin.getHost()==null||origin.getUserInfo()!=null||origin.getQuery()!=null||origin.getFragment()!=null||!(origin.getPath().isEmpty()||origin.getPath().equals("/")))throw new IllegalArgumentException("Expected an HTTP(S) origin");
  if(origin.getScheme().equals("http")&&!Arrays.asList("10.0.2.2","127.0.0.1","localhost").contains(origin.getHost()))throw new IllegalArgumentException("Remote API requires HTTPS");
 }
 public JSONObject send(String method,String path,JSONObject body)throws IOException {
  if(!path.startsWith("/api/v2/")&&!path.startsWith("/api/v3/"))throw new IllegalArgumentException("Only staged API routes allowed");
  URI target=origin.resolve(path);
  if(!Objects.equals(target.getHost(),origin.getHost())||target.getPort()!=origin.getPort()||!target.getScheme().equals(origin.getScheme()))throw new IllegalArgumentException("Unexpected API origin");
  boolean admin=path.startsWith("/api/v2/admin/")||path.startsWith("/api/v3/admin/")||path.startsWith("/api/v3/lms/admin/");
  int portal=admin?1:0;
  final long generation;
  synchronized(stateLock){generation=generations[portal];requireCurrent(portal,generation);}
  ReentrantLock operation=portalLocks[portal];
  operation.lock();
  try {
   synchronized(stateLock){requireCurrent(portal,generation);}
   boolean needsToken;
   synchronized(stateLock){needsToken=!method.equals("GET")&&!method.equals("HEAD")&&!csrf.containsKey(admin);}
   if(needsToken){
    JSONObject token=exchange("GET",admin?"/api/v2/admin/csrf":"/api/v2/auth/csrf",null,admin,generation);
    String value=token.optString("token","");
    if(value.isEmpty())throw new Failure(502,"CSRF server không hợp lệ.");
    synchronized(stateLock){requireCurrent(portal,generation);csrf.put(admin,value);}
   }
   return exchange(method,path,body,admin,generation);
  } finally {operation.unlock();}
 }
 private JSONObject exchange(String method,String path,JSONObject body,boolean admin,long generation)throws IOException {
  int portal=admin?1:0;
  boolean mutation=!method.equals("GET")&&!method.equals("HEAD");
  String cookieName=admin?"AUTHSHIELD_SM_ADMIN_SESSION":"AUTHSHIELD_SM_USER_SESSION";
  Call call=null;
  try {
   Request.Builder builder=new Request.Builder().url(origin.resolve(path).toString()).header("Content-Type","application/json; charset=UTF-8");
   synchronized(stateLock){
    requireCurrent(portal,generation);
    HttpCookie cookie=cookies.get(cookieName);if(cookie!=null)builder.header("Cookie",cookie.getName()+"="+cookie.getValue());
    if(mutation)builder.header("X-CSRF-TOKEN",csrf.get(admin));
   }
   RequestBody requestBody=mutation?RequestBody.create((body==null?"{}":body.toString()).getBytes(StandardCharsets.UTF_8),MediaType.get("application/json; charset=UTF-8")):null;
   builder.method(method,requestBody);
   call=http.newCall(builder.build());
   synchronized(stateLock){requireCurrent(portal,generation);activeCalls.put(call,portal);}
   try(Response response=call.execute()) {
    int status=response.code();
    // Invalidate only this generation's token. A canceled old response cannot erase a new login's token.
    synchronized(stateLock){requireCurrent(portal,generation);if(status==401||status==403)csrf.remove(admin);}
    List<HttpCookie> received=new ArrayList<>();
    for(String value:response.headers("Set-Cookie"))for(HttpCookie set:HttpCookie.parse(value))if(set.getName().equals(cookieName))received.add(set);
    InputStream stream=response.body()==null?null:response.body().byteStream();
    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
    if(stream!=null)try(stream){byte[] buffer=new byte[4096];int size;while((size=stream.read(buffer))!=-1){if(bytes.size()+size>1048576)throw new Failure(502,"Phản hồi quá lớn.");bytes.write(buffer,0,size);}}
    String text=bytes.toString(StandardCharsets.UTF_8.name());
    JSONObject result=text.isEmpty()?new JSONObject():new JSONObject(text);
    synchronized(stateLock){
     requireCurrent(portal,generation);
     for(HttpCookie set:received){if(set.getMaxAge()==0||set.getValue().isEmpty())cookies.remove(cookieName);else cookies.put(cookieName,set);}
     if(status>=200&&status<300&&path.endsWith("/login"))csrf.remove(admin);
    }
    if(status<200||status>=300)throw new Failure(status,result.optString("detail","Yêu cầu bị từ chối: "+status));
    return result;
   }
  } catch(Failure failure){throw failure;}
  catch(Exception error){synchronized(stateLock){requireCurrent(portal,generation);}throw new Failure(503,"Không kết nối được backend; không có thành công giả lập.");}
  finally {if(call!=null)synchronized(stateLock){activeCalls.remove(call);}}
 }
 private void requireCurrent(int portal,long generation)throws Failure {
  if(closed||generations[portal]!=generation)throw new Failure(499,"Yêu cầu đã hủy; phiên trên thiết bị đã được xóa.");
 }
 /** Clears one portal without waiting for its network or discarding the other portal's session. */
 public void clearPortal(boolean admin){invalidate(admin?1:0,false);}
 /** Clears both RAM sessions. This reusable reset does not reopen an already closed client. */
 public void clear(){invalidate(-1,false);}
 /** Lifecycle disposal is terminal and never waits for a response or a portal operation lock. */
 @Override public void close(){invalidate(-1,true);}
 private void invalidate(int portal,boolean terminal){
  List<Call> cancel=new ArrayList<>();
  synchronized(stateLock){
   if(terminal)closed=true;
   for(int selected=0;selected<2;selected++)if(portal<0||portal==selected){
    generations[selected]++;
    csrf.remove(selected==1);
    cookies.remove(selected==1?"AUTHSHIELD_SM_ADMIN_SESSION":"AUTHSHIELD_SM_USER_SESSION");
   }
   for(Map.Entry<Call,Integer> entry:activeCalls.entrySet())if(portal<0||entry.getValue()==portal)cancel.add(entry.getKey());
  }
  for(Call pending:cancel)pending.cancel();
 }
}
