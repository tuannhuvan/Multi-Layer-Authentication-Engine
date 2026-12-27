package vn.edu.authshield.mobilev3;
import okhttp3.mockwebserver.*;
import org.json.JSONObject;
import org.junit.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.*;
import static org.junit.Assert.*;

public class SecureApiTest {
 private FixtureServer server;private SecureApi api;
 @Before public void setup()throws Exception{server=new FixtureServer();server.start();api=new SecureApi("http://127.0.0.1:"+server.getPort());}
 @After public void stop()throws Exception{api.close();server.close();}
 private void reply(Exchange exchange,int status,String value){exchange.response.setResponseCode(status).addHeader("Content-Type","application/json; charset=UTF-8").setBody(value);}
 /** This adapter only arranges established MockWebServer responses; it does not implement HTTP parsing. */
 private interface Handler {void handle(Exchange exchange)throws Exception;}
 private static final class Headers {
  private final RecordedRequest request;private final MockResponse response;
  Headers(RecordedRequest request,MockResponse response){this.request=request;this.response=response;}
  String getFirst(String name){return request.getHeader(name);}
  void add(String name,String value){response.addHeader(name,value);}
 }
 private static final class Exchange {
  final RecordedRequest request;final MockResponse response=new MockResponse();
  Exchange(RecordedRequest request){this.request=request;}
  Headers getRequestHeaders(){return new Headers(request,response);}
  Headers getResponseHeaders(){return new Headers(request,response);}
  String getRequestMethod(){return request.getMethod();}
 }
 private static final class FixtureServer implements AutoCloseable {
  private final MockWebServer delegate=new MockWebServer();
  private final java.util.Map<String,Handler> routes=new ConcurrentHashMap<>();
  private final AtomicReference<Throwable> failure=new AtomicReference<>();
  void createContext(String path,Handler handler){routes.put(path,handler);}
  void start()throws Exception{
   delegate.setDispatcher(new Dispatcher(){@Override public MockResponse dispatch(RecordedRequest request){
    Exchange exchange=new Exchange(request);Handler handler=routes.get(request.getRequestUrl().encodedPath());
    if(handler==null)return new MockResponse().setResponseCode(404).setBody("{}");
    try{handler.handle(exchange);return exchange.response;}catch(Throwable error){failure.compareAndSet(null,error);return new MockResponse().setResponseCode(500).setBody("{\"detail\":\"Fixture failed\"}");}
   }});
   delegate.start(InetAddress.getByName("127.0.0.1"),0);
  }
  int getPort(){return delegate.getPort();}
  @Override public void close()throws Exception{delegate.shutdown();if(failure.get()!=null)throw new AssertionError("TCP fixture handler failed",failure.get());}
 }
 @Test public void sessionCsrfAndUtf8UseActualHttp()throws Exception{
  AtomicReference<String> headers=new AtomicReference<>();
  server.createContext("/api/v2/auth/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=user-test; HttpOnly; Path=/");reply(e,200,"{\"token\":\"session-csrf\"}");});
  server.createContext("/api/v2/auth/login",e->{headers.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,401,"{\"detail\":\"Mật khẩu không hợp lệ.\"}");});
  try{api.send("POST","/api/v2/auth/login",new JSONObject().put("username","teacher").put("password","wrong"));fail();}catch(SecureApi.Failure e){assertEquals(401,e.status);assertEquals("Mật khẩu không hợp lệ.",e.getMessage());}
  assertEquals("AUTHSHIELD_SM_USER_SESSION=user-test|session-csrf",headers.get());
 }
 @Test public void adminCookieDoesNotCrossIntoUserApi()throws Exception{
  AtomicReference<String> observed=new AtomicReference<>("not-called");
  server.createContext("/api/v2/admin/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_ADMIN_SESSION=admin-test; Path=/");reply(e,200,"{\"token\":\"admin-csrf\"}");});
  server.createContext("/api/v2/auth/me",e->{observed.set(e.getRequestHeaders().getFirst("Cookie"));reply(e,401,"{\"detail\":\"Không có phiên người dùng.\"}");});
  api.send("GET","/api/v2/admin/csrf",null);
  try{api.send("GET","/api/v2/auth/me",null);fail();}catch(SecureApi.Failure e){assertEquals(401,e.status);}
  assertNull(observed.get());
 }
 @Test public void invalidJsonNeverBecomesSuccess()throws Exception{server.createContext("/api/v3/lms/grades",e->reply(e,200,"<html>broken</html>"));try{api.send("GET","/api/v3/lms/grades",null);fail();}catch(SecureApi.Failure e){assertEquals(503,e.status);}}
 @Test public void logoutClearRemovesAllCookies()throws Exception{AtomicReference<String> observed=new AtomicReference<>("not-called");server.createContext("/api/v2/auth/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=user-test; Path=/");reply(e,200,"{\"token\":\"csrf\"}");});server.createContext("/api/v2/auth/me",e->{observed.set(e.getRequestHeaders().getFirst("Cookie"));reply(e,200,"{}");});api.send("GET","/api/v2/auth/csrf",null);api.clear();api.send("GET","/api/v2/auth/me",null);assertNull(observed.get());}
 @Test public void legacyAndRemoteRoutesAreRejected()throws Exception{try{api.send("GET","/api/auth/login",null);fail();}catch(IllegalArgumentException expected){}try{new SecureApi("http://example.invalid");fail();}catch(IllegalArgumentException expected){}}
 @Test public void redirectsNeverForwardCookies()throws Exception{java.util.concurrent.atomic.AtomicInteger followed=new java.util.concurrent.atomic.AtomicInteger();server.createContext("/api/v3/lms/grades",e->{e.getResponseHeaders().add("Location","/api/v3/redirect-target");reply(e,302,"{\"detail\":\"Redirect rejected\"}");});server.createContext("/api/v3/redirect-target",e->{followed.incrementAndGet();reply(e,200,"{}");});try{api.send("GET","/api/v3/lms/grades",null);fail();}catch(SecureApi.Failure expected){assertEquals(302,expected.status);}assertEquals(0,followed.get());}
 @Test public void loginRefreshesCsrfAndRotatedSessionForNextMutation()throws Exception{java.util.concurrent.atomic.AtomicInteger tokens=new java.util.concurrent.atomic.AtomicInteger();AtomicReference<String> seen=new AtomicReference<>();server.createContext("/api/v2/auth/csrf",e->{int count=tokens.incrementAndGet();if(count==1)e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=before; Path=/");reply(e,200,"{\"token\":\"csrf-"+count+"\"}");});server.createContext("/api/v2/auth/login",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=after; Path=/");reply(e,200,"{\"username\":\"teacher\"}");});server.createContext("/api/v3/lms/messages",e->{seen.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});api.send("POST","/api/v2/auth/login",new JSONObject());api.send("POST","/api/v3/lms/messages",new JSONObject());assertEquals("AUTHSHIELD_SM_USER_SESSION=after|csrf-2",seen.get());}
 @Test public void bothV3AdministrativeNamespacesUseAdminCookieAndCsrf()throws Exception{AtomicReference<String> account=new AtomicReference<>(),academic=new AtomicReference<>();server.createContext("/api/v2/admin/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_ADMIN_SESSION=administrator; Path=/");reply(e,200,"{\"token\":\"admin-token\"}");});server.createContext("/api/v3/admin/accounts",e->{account.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});server.createContext("/api/v3/lms/admin/years",e->{academic.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});api.send("POST","/api/v3/admin/accounts",new JSONObject());api.send("POST","/api/v3/lms/admin/years",new JSONObject());assertEquals("AUTHSHIELD_SM_ADMIN_SESSION=administrator|admin-token",account.get());assertEquals(account.get(),academic.get());}
 @Test public void patchUsesActualHttpMethodAndAdminNamespace()throws Exception{AtomicReference<String> seen=new AtomicReference<>();server.createContext("/api/v2/admin/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_ADMIN_SESSION=admin; Path=/");reply(e,200,"{\"token\":\"csrf\"}");});server.createContext("/api/v3/admin/accounts/teacher",e->{seen.set(e.getRequestMethod()+"|"+e.getRequestHeaders().getFirst("Cookie"));reply(e,200,"{}");});api.send("PATCH","/api/v3/admin/accounts/teacher",new JSONObject().put("enabled",true).put("version",1));assertEquals("PATCH|AUTHSHIELD_SM_ADMIN_SESSION=admin",seen.get());}
 private void slowReply(Exchange exchange,int status,String value,CountDownLatch entered,CountDownLatch release)throws Exception{
  reply(exchange,status,value);entered.countDown();
  if(!release.await(5,TimeUnit.SECONDS))throw new java.io.IOException("Fixture timed out");
 }
 private void expectCanceled(Future<JSONObject> request)throws Exception{try{request.get(3,TimeUnit.SECONDS);fail("Canceled request returned success");}catch(ExecutionException error){assertTrue(error.getCause() instanceof SecureApi.Failure);assertEquals(499,((SecureApi.Failure)error.getCause()).status);}}
 @Test public void clearDuringSlowCsrfDoesNotBlockOrResurrectCredentials()throws Exception{
  CountDownLatch entered=new CountDownLatch(1),release=new CountDownLatch(1);AtomicInteger tokens=new AtomicInteger();AtomicReference<String> seen=new AtomicReference<>();ExecutorService clients=Executors.newSingleThreadExecutor();
  server.createContext("/api/v2/auth/csrf",e->{if(tokens.incrementAndGet()==1){e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=stale; Path=/");slowReply(e,200,"{\"token\":\"stale-token\"}",entered,release);}else reply(e,200,"{\"token\":\"fresh-token\"}");});
  server.createContext("/api/v3/lms/messages",e->{seen.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});
  try{Future<JSONObject> old=clients.submit(()->api.send("POST","/api/v3/lms/messages",new JSONObject()));assertTrue(entered.await(3,TimeUnit.SECONDS));long started=System.nanoTime();api.clear();long elapsed=TimeUnit.NANOSECONDS.toMillis(System.nanoTime()-started);System.out.println("clearDuringSlowCsrfMillis="+elapsed);assertTrue("clear blocked on network",elapsed<500);release.countDown();expectCanceled(old);api.send("POST","/api/v3/lms/messages",new JSONObject());assertEquals(2,tokens.get());assertEquals("null|fresh-token",seen.get());}finally{release.countDown();clients.shutdownNow();}
 }
 @Test public void closeCancelsSlowBodyWithoutBlockingAndIsTerminal()throws Exception{
  CountDownLatch entered=new CountDownLatch(1),release=new CountDownLatch(1);AtomicInteger calls=new AtomicInteger();ExecutorService clients=Executors.newSingleThreadExecutor();
  server.createContext("/api/v2/auth/me",e->{calls.incrementAndGet();e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=late; Path=/");slowReply(e,200,"{}",entered,release);});
  try{Future<JSONObject> old=clients.submit(()->api.send("GET","/api/v2/auth/me",null));assertTrue(entered.await(3,TimeUnit.SECONDS));long started=System.nanoTime();api.close();long elapsed=TimeUnit.NANOSECONDS.toMillis(System.nanoTime()-started);System.out.println("closeDuringSlowBodyMillis="+elapsed);assertTrue("close blocked on network",elapsed<500);release.countDown();expectCanceled(old);api.clear();try{api.send("GET","/api/v2/auth/me",null);fail("Closed client reopened");}catch(SecureApi.Failure failure){assertEquals(499,failure.status);}assertEquals(1,calls.get());}finally{release.countDown();clients.shutdownNow();}
 }
 @Test public void clearingAdminDoesNotCancelConcurrentUserOrLoseUserCsrf()throws Exception{
  CountDownLatch userEntered=new CountDownLatch(1),adminEntered=new CountDownLatch(1),release=new CountDownLatch(1);ExecutorService clients=Executors.newFixedThreadPool(2);AtomicReference<String> userSeen=new AtomicReference<>(),adminSeen=new AtomicReference<>();AtomicInteger userTokens=new AtomicInteger();
  server.createContext("/api/v2/auth/csrf",e->{userTokens.incrementAndGet();e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=user; Path=/");reply(e,200,"{\"token\":\"user-token\"}");});
  server.createContext("/api/v2/admin/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_ADMIN_SESSION=admin; Path=/");reply(e,200,"{\"token\":\"admin-token\"}");});
  server.createContext("/api/v3/lms/messages",e->{userSeen.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});
  server.createContext("/api/v3/admin/accounts",e->reply(e,200,"{}"));
  server.createContext("/api/v2/auth/me",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=user-refreshed; Path=/");slowReply(e,200,"{\"username\":\"user\"}",userEntered,release);});
  server.createContext("/api/v2/admin/me",e->slowReply(e,200,"{}",adminEntered,release));
  server.createContext("/api/v2/admin/audit",e->{adminSeen.set(e.getRequestHeaders().getFirst("Cookie"));reply(e,200,"{}");});
  api.send("POST","/api/v3/lms/messages",new JSONObject());api.send("POST","/api/v3/admin/accounts",new JSONObject());
  try{Future<JSONObject> user=clients.submit(()->api.send("GET","/api/v2/auth/me",null));Future<JSONObject> admin=clients.submit(()->api.send("GET","/api/v2/admin/me",null));assertTrue("Portals must run concurrently",userEntered.await(3,TimeUnit.SECONDS)&&adminEntered.await(3,TimeUnit.SECONDS));long started=System.nanoTime();api.clearPortal(true);long elapsed=TimeUnit.NANOSECONDS.toMillis(System.nanoTime()-started);System.out.println("clearAdminDuringConcurrentUserMillis="+elapsed);assertTrue(elapsed<500);release.countDown();assertEquals("user",user.get(3,TimeUnit.SECONDS).getString("username"));expectCanceled(admin);api.send("POST","/api/v3/lms/messages",new JSONObject());api.send("GET","/api/v2/admin/audit",null);assertEquals("AUTHSHIELD_SM_USER_SESSION=user-refreshed|user-token",userSeen.get());assertEquals(1,userTokens.get());assertNull(adminSeen.get());}finally{release.countDown();clients.shutdownNow();}
 }
 @Test public void forbiddenMutationRefreshesOnlyTargetCsrfOnExplicitRetry()throws Exception{
  AtomicInteger userTokens=new AtomicInteger(),adminTokens=new AtomicInteger(),mutations=new AtomicInteger();AtomicReference<String> userSeen=new AtomicReference<>(),adminSeen=new AtomicReference<>();
  server.createContext("/api/v2/auth/csrf",e->reply(e,200,"{\"token\":\"user-"+userTokens.incrementAndGet()+"\"}"));
  server.createContext("/api/v2/admin/csrf",e->reply(e,200,"{\"token\":\"admin-"+adminTokens.incrementAndGet()+"\"}"));
  server.createContext("/api/v3/admin/accounts",e->{adminSeen.set(e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});
  server.createContext("/api/v3/lms/messages",e->{userSeen.set(e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,mutations.incrementAndGet()==1?403:200,"{\"detail\":\"CSRF expired\"}");});
  api.send("POST","/api/v3/admin/accounts",new JSONObject());try{api.send("POST","/api/v3/lms/messages",new JSONObject());fail();}catch(SecureApi.Failure failure){assertEquals(403,failure.status);}assertEquals("No automatic POST replay",1,mutations.get());api.send("POST","/api/v3/lms/messages",new JSONObject());api.send("POST","/api/v3/admin/accounts",new JSONObject());assertEquals("user-2",userSeen.get());assertEquals("admin-1",adminSeen.get());assertEquals(1,adminTokens.get());
 }
 @Test public void unauthorizedMutationAlsoInvalidatesCsrfBeforeExplicitRetry()throws Exception{
  AtomicInteger tokens=new AtomicInteger(),mutations=new AtomicInteger();AtomicReference<String> seen=new AtomicReference<>();server.createContext("/api/v2/auth/csrf",e->reply(e,200,"{\"token\":\"token-"+tokens.incrementAndGet()+"\"}"));server.createContext("/api/v3/lms/leaves",e->{seen.set(e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,mutations.incrementAndGet()==1?401:200,"{}");});try{api.send("POST","/api/v3/lms/leaves",new JSONObject());fail();}catch(SecureApi.Failure failure){assertEquals(401,failure.status);}api.send("POST","/api/v3/lms/leaves",new JSONObject());assertEquals("token-2",seen.get());assertEquals(2,mutations.get());
 }
 @Test public void normalAdminLogoutPreservesUserSessionAndToken()throws Exception{
  AtomicReference<String> seen=new AtomicReference<>();AtomicInteger userTokens=new AtomicInteger();
  server.createContext("/api/v2/auth/csrf",e->{userTokens.incrementAndGet();e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=user; Path=/");reply(e,200,"{\"token\":\"user-token\"}");});
  server.createContext("/api/v2/admin/csrf",e->{e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_ADMIN_SESSION=admin; Path=/");reply(e,200,"{\"token\":\"admin-token\"}");});
  server.createContext("/api/v2/admin/logout",e->{assertEquals("AUTHSHIELD_SM_ADMIN_SESSION=admin",e.getRequestHeaders().getFirst("Cookie"));e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_ADMIN_SESSION=; Max-Age=0; Path=/");reply(e,200,"{}");});
  server.createContext("/api/v3/lms/messages",e->{seen.set(e.getRequestHeaders().getFirst("Cookie")+"|"+e.getRequestHeaders().getFirst("X-CSRF-TOKEN"));reply(e,200,"{}");});
  api.send("POST","/api/v3/lms/messages",new JSONObject());api.send("POST","/api/v2/admin/logout",new JSONObject());api.clearPortal(true);api.send("POST","/api/v3/lms/messages",new JSONObject());assertEquals("AUTHSHIELD_SM_USER_SESSION=user|user-token",seen.get());assertEquals(1,userTokens.get());
 }
 @Test public void concurrentMutationsWithinPortalShareOneCsrfFetch()throws Exception{
  AtomicInteger tokens=new AtomicInteger(),mutations=new AtomicInteger();CountDownLatch begin=new CountDownLatch(1);ExecutorService clients=Executors.newFixedThreadPool(2);
  server.createContext("/api/v2/auth/csrf",e->{tokens.incrementAndGet();e.getResponseHeaders().add("Set-Cookie","AUTHSHIELD_SM_USER_SESSION=shared; Path=/");reply(e,200,"{\"token\":\"shared-token\"}");});
  server.createContext("/api/v3/lms/messages",e->{if("AUTHSHIELD_SM_USER_SESSION=shared".equals(e.getRequestHeaders().getFirst("Cookie"))&&"shared-token".equals(e.getRequestHeaders().getFirst("X-CSRF-TOKEN")))mutations.incrementAndGet();reply(e,200,"{}");});
  try{Callable<JSONObject> send=()->{assertTrue(begin.await(2,TimeUnit.SECONDS));return api.send("POST","/api/v3/lms/messages",new JSONObject());};Future<JSONObject> first=clients.submit(send),second=clients.submit(send);begin.countDown();first.get(3,TimeUnit.SECONDS);second.get(3,TimeUnit.SECONDS);assertEquals(1,tokens.get());assertEquals(2,mutations.get());}finally{clients.shutdownNow();}
 }
}
