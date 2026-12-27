package vn.edu.authshield.secure;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
@Component
public class LoginRateLimiter extends OncePerRequestFilter {
 private final JdbcTemplate jdbc;private final Clock clock;
 public LoginRateLimiter(JdbcTemplate jdbc,Clock clock){this.jdbc=jdbc;this.clock=clock;}
 private synchronized boolean allow(String address){long minute=clock.instant().getEpochSecond()/60;
  // The network peer is used, never a spoofable Forwarded or X-Forwarded-For header.
  int updated=jdbc.update("UPDATE login_attempt_windows SET attempts=attempts+1 WHERE client_address=? AND window_start=?",address,minute);
  if(updated==0){try{jdbc.update("INSERT INTO login_attempt_windows(client_address,window_start,attempts) VALUES (?,?,1)",address,minute);}catch(DuplicateKeyException e){jdbc.update("UPDATE login_attempt_windows SET attempts=attempts+1 WHERE client_address=? AND window_start=?",address,minute);}}
  jdbc.update("DELETE FROM login_attempt_windows WHERE window_start<?",minute-30);
  return jdbc.queryForObject("SELECT attempts FROM login_attempt_windows WHERE client_address=? AND window_start=?",Integer.class,address,minute)<=30;
 }
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws ServletException,IOException{
  String path=request.getRequestURI();
  if("POST".equals(request.getMethod())&&(path.equals("/api/v2/auth/login")||path.equals("/api/v2/admin/login"))&&!allow(request.getRemoteAddr())){rateLimited(response);return;}
  chain.doFilter(request,response);
 }
 static void rateLimited(HttpServletResponse response)throws IOException{
  response.setStatus(429);response.setHeader("Retry-After","60");response.setHeader("Cache-Control","no-store");
  response.setCharacterEncoding(java.nio.charset.StandardCharsets.UTF_8.name());response.setContentType("application/json;charset=UTF-8");
  response.getWriter().write("{\"status\":429,\"error_code\":\"LOGIN_RATE_LIMIT\",\"detail\":\"Quá nhiều lần đăng nhập.\"}");
 }

}
