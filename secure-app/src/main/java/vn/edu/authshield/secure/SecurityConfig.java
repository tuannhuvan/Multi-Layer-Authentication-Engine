package vn.edu.authshield.secure;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.web.filter.OncePerRequestFilter;
@Configuration @EnableMethodSecurity
public class SecurityConfig {
 @Bean SecurityContextRepository contextRepository(){return new HttpSessionSecurityContextRepository();}
 @Bean HttpSessionCsrfTokenRepository csrfRepository(){var repo=new HttpSessionCsrfTokenRepository();repo.setHeaderName("X-CSRF-TOKEN");return repo;}
 @Bean SecurityFilterChain security(HttpSecurity http,SecurityContextRepository contextRepository,AccountService accounts,HttpSessionCsrfTokenRepository csrf)throws Exception{
  http.csrf(c->c.csrfTokenRepository(csrf)).securityContext(c->c.securityContextRepository(contextRepository))
   .authorizeHttpRequests(a->a
    .requestMatchers("/api/v2/auth/csrf","/api/v2/admin/csrf","/api/v2/auth/login","/api/v2/admin/login","/api/v2/health").permitAll()
    .requestMatchers("/","/login","/admin/login","/workspace","/admin","/index.html","/assets/**","/favicon.ico","/error").permitAll()
    .requestMatchers("/api/v2/auth/me","/api/v2/auth/logout").authenticated()
    .requestMatchers("/api/v2/admin/**").hasRole("ADMIN")
    .requestMatchers("/api/v3/admin/**","/api/v3/lms/admin/**").hasRole("ADMIN")
    .requestMatchers("/api/v3/**").authenticated()
    .requestMatchers("/api/v2/ai/chat").authenticated()
    .requestMatchers("/api/v2/**").authenticated().anyRequest().denyAll())
   .formLogin(f->f.disable()).httpBasic(b->b.disable()).logout(l->l.disable())
   .exceptionHandling(e->e.authenticationEntryPoint((req,res,ex)->problem(res,401,"UNAUTHENTICATED"))
    .accessDeniedHandler((req,res,ex)->problem(res,403,"ACCESS_DENIED")))
   .headers(h->h.contentSecurityPolicy(c->c.policyDirectives("default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"))
    .referrerPolicy(r->r.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER)))
   .addFilterBefore(new OncePerRequestFilter(){
    @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws IOException,ServletException{
     var auth=SecurityContextHolder.getContext().getAuthentication();
     if(auth!=null&&auth.isAuthenticated()&&!(auth instanceof org.springframework.security.authentication.AnonymousAuthenticationToken)){
      var account=accounts.find(auth.getName());
      if(account==null||!Boolean.TRUE.equals(account.get("enabled"))){SecurityContextHolder.clearContext();if(request.getSession(false)!=null)request.getSession(false).invalidate();}
      else {String canonical=(String)account.get("username");SecurityContextHolder.getContext().setAuthentication(UsernamePasswordAuthenticationToken.authenticated(canonical,null,accounts.roles(canonical).stream().map(SimpleGrantedAuthority::new).toList()));}
     }
     chain.doFilter(request,response);
    }
   },AuthorizationFilter.class);
  return http.build();
 }
 static void problem(HttpServletResponse response,int status,String code)throws IOException{response.setStatus(status);response.setCharacterEncoding(java.nio.charset.StandardCharsets.UTF_8.name());response.setContentType("application/json;charset=UTF-8");response.getWriter().write("{\"status\":"+status+",\"error_code\":\""+code+"\",\"detail\":\"Yêu cầu bị từ chối.\"}");}
}
