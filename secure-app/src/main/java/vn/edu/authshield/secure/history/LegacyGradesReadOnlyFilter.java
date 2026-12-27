package vn.edu.authshield.secure.history;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterProperties;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
/** V3 preserves imported grade history. Authentication, TOTP, AI and read endpoints stay available. */
@Component
@Order(SecurityFilterProperties.DEFAULT_FILTER_ORDER+10)
@ConditionalOnProperty(name="authshield.legacy-grades.read-only",havingValue="true",matchIfMissing=true)
public class LegacyGradesReadOnlyFilter extends OncePerRequestFilter {
 private static final Set<String> READ_METHODS=Set.of("GET","HEAD","OPTIONS");
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws ServletException,IOException{
  String path=request.getRequestURI();String context=request.getContextPath();
  if(!context.isEmpty()&&path.startsWith(context))path=path.substring(context.length());
  boolean gradeCollection=path.equals("/api/v2/grades")||path.startsWith("/api/v2/grades/");
  boolean classGrades=path.startsWith("/api/v2/classes/")&&(path.endsWith("/grades")||path.contains("/grades/"));
  boolean appeals=path.equals("/api/v2/board/appeals")||path.startsWith("/api/v2/board/appeals/");
  if(!READ_METHODS.contains(request.getMethod())&&(gradeCollection||classGrades||appeals)){
   response.setStatus(403);response.setHeader("Cache-Control","no-store");response.setHeader("Pragma","no-cache");
   response.setCharacterEncoding(StandardCharsets.UTF_8.name());response.setContentType("application/json;charset=UTF-8");
   response.getWriter().write("{\"status\":403,\"error_code\":\"LEGACY_GRADES_READ_ONLY\",\"detail\":\"Dữ liệu điểm cũ chỉ xem trên bản LMS mới. Cập nhật tại sổ điểm môn và học kỳ V3.\"}");return;
  }
  chain.doFilter(request,response);
 }
}
