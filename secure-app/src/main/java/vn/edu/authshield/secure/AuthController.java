package vn.edu.authshield.secure;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
@RestController
public class AuthController {
 public record Login(String username,String password,String totp){}
 public record AdminLogin(String username,String password){}
 private final AuthService auth;private final AccountService accounts;private final SecurityContextRepository contexts;private final AuditService audit;private final org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository csrf;
 public AuthController(AuthService auth,AccountService accounts,SecurityContextRepository contexts,AuditService audit,org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository csrf){this.auth=auth;this.accounts=accounts;this.contexts=contexts;this.audit=audit;this.csrf=csrf;}
 @GetMapping("/api/v2/health") Map<String,Object> health(){return Map.of("status","UP","mode","secure-staging","totpPeriodSeconds",60);}
 @GetMapping({"/api/v2/auth/csrf","/api/v2/admin/csrf"}) Map<String,Object> csrf(CsrfToken token,HttpServletResponse response){response.setHeader("Cache-Control","no-store");return Map.of("token",token.getToken(),"headerName",token.getHeaderName());}
 @PostMapping("/api/v2/auth/login") Map<String,Object> login(@RequestBody Login body,HttpServletRequest req,HttpServletResponse res){return complete(auth.login(body.username,body.password,body.totp,false),req,res);}
 @PostMapping("/api/v2/admin/login") Map<String,Object> admin(@RequestBody AdminLogin body,HttpServletRequest req,HttpServletResponse res){return complete(auth.login(body.username,body.password,null,true),req,res);}
 private Map<String,Object> complete(Map<String,Object> session,HttpServletRequest req,HttpServletResponse res){
  req.getSession(true);req.changeSessionId();String username=(String)session.get("username");
  var authentication=UsernamePasswordAuthenticationToken.authenticated(username,null,accounts.roles(username).stream().map(SimpleGrantedAuthority::new).toList());
  var context=SecurityContextHolder.createEmptyContext();context.setAuthentication(authentication);SecurityContextHolder.setContext(context);contexts.saveContext(context,req,res);csrf.saveToken(null,req,res);
  res.setHeader("Cache-Control","no-store");return session;
 }
 @GetMapping({"/api/v2/auth/me","/api/v2/admin/me"}) Map<String,Object> me(Principal principal,HttpServletResponse res){res.setHeader("Cache-Control","no-store");return accounts.session(principal.getName());}
 @PostMapping({"/api/v2/auth/logout","/api/v2/admin/logout"}) Map<String,Object> logout(Principal p,HttpServletRequest req){audit.record(p.getName(),"LOGOUT","session");req.getSession().invalidate();SecurityContextHolder.clearContext();return Map.of("ok",true);}
 @PostMapping("/api/v2/admin/totp/{username}") Map<String,Object> issue(@PathVariable String username,Principal p,HttpServletResponse res){res.setHeader("Cache-Control","no-store");res.setHeader("Pragma","no-cache");return auth.issue(p.getName(),username);}
}
