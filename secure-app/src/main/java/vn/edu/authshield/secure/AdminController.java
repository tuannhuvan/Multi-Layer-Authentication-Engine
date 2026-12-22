package vn.edu.authshield.secure;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/v2/admin")
public class AdminController {
 private final JdbcTemplate jdbc;private final AccountService accounts;
 public AdminController(JdbcTemplate jdbc,AccountService accounts){this.jdbc=jdbc;this.accounts=accounts;}
 @GetMapping("/accounts") Map<String,Object> accounts(){var result=jdbc.queryForList("SELECT username,full_name,enabled FROM accounts WHERE is_admin=FALSE ORDER BY username");result.forEach(a->a.put("roles",accounts.roles((String)a.get("username"))));return Map.of("accounts",result);}
 @GetMapping("/audit") Map<String,Object> audit(){return Map.of("events",jdbc.queryForList("SELECT id,actor,action,target,occurred_at FROM audit_events ORDER BY id DESC LIMIT 200"));}
}
