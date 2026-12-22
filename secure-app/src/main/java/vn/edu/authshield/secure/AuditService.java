package vn.edu.authshield.secure;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
@Service
public class AuditService {
 private final JdbcTemplate jdbc;
 public AuditService(JdbcTemplate jdbc){this.jdbc=jdbc;}
 public void record(String actor,String action,String target){
  jdbc.update("INSERT INTO audit_events(actor,action,target) VALUES (?,?,?)",actor,action,target);
 }
}
