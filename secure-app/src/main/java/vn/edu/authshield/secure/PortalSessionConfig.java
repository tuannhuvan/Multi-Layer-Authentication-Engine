package vn.edu.authshield.secure;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.web.http.CookieHttpSessionIdResolver;
import org.springframework.session.web.http.DefaultCookieSerializer;
import org.springframework.session.web.http.HttpSessionIdResolver;
@Configuration
public class PortalSessionConfig {
 @Bean HttpSessionIdResolver portalSessionResolver(@Value("${server.servlet.session.cookie.secure}") boolean secure,
 @Value("${authshield.session-prefix:AUTHSHIELD_SM}") String prefix){
  if(!prefix.matches("[A-Z0-9_]{8,40}"))throw new IllegalArgumentException("Invalid session cookie prefix");
  var user=resolver(prefix+"_USER_SESSION",secure);var admin=resolver(prefix+"_ADMIN_SESSION",secure);
  return new HttpSessionIdResolver(){
   private HttpSessionIdResolver forRequest(HttpServletRequest req){String path=req.getRequestURI();return path.startsWith("/api/v2/admin/")||path.startsWith("/api/v3/admin/")||path.startsWith("/api/v3/lms/admin/")?admin:user;}
   public List<String> resolveSessionIds(HttpServletRequest req){return forRequest(req).resolveSessionIds(req);}
   public void setSessionId(HttpServletRequest req,HttpServletResponse res,String id){forRequest(req).setSessionId(req,res,id);}
   public void expireSession(HttpServletRequest req,HttpServletResponse res){forRequest(req).expireSession(req,res);}
  };
 }
 private CookieHttpSessionIdResolver resolver(String name,boolean secure){var serializer=new DefaultCookieSerializer();serializer.setCookieName(name);serializer.setCookiePath("/");serializer.setUseHttpOnlyCookie(true);serializer.setSameSite("Strict");serializer.setUseSecureCookie(secure);var resolver=new CookieHttpSessionIdResolver();resolver.setCookieSerializer(serializer);return resolver;}
}
