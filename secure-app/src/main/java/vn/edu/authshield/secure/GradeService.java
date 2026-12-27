package vn.edu.authshield.secure;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
@Service
public class GradeService {
 public record GradeUpdate(@NotNull @DecimalMin("0") @DecimalMax("10") @Digits(integer=2,fraction=2) BigDecimal tx1,
 @NotNull @DecimalMin("0") @DecimalMax("10") @Digits(integer=2,fraction=2) BigDecimal tx2,@NotNull Boolean exempt_tx2,
 @NotNull @DecimalMin("0") @DecimalMax("10") @Digits(integer=2,fraction=2) BigDecimal midterm,
 @NotNull @DecimalMin("0") @DecimalMax("10") @Digits(integer=2,fraction=2) BigDecimal final_exam,@NotNull @PositiveOrZero Long version){}
 public record Calculation(BigDecimal average,String rank){}
 private final JdbcTemplate jdbc;private final AccountService accounts;private final AuditService audit;
 public GradeService(JdbcTemplate jdbc,AccountService accounts,AuditService audit){this.jdbc=jdbc;this.accounts=accounts;this.audit=audit;}
 public static Calculation calculate(double tx1,double tx2,boolean exempt,double mid,double fin){return calculate(BigDecimal.valueOf(tx1),BigDecimal.valueOf(tx2),exempt,BigDecimal.valueOf(mid),BigDecimal.valueOf(fin));}
 public static Calculation calculate(BigDecimal tx1,BigDecimal tx2,boolean exempt,BigDecimal mid,BigDecimal fin){
  BigDecimal total=tx1.add(mid.multiply(BigDecimal.valueOf(2))).add(fin.multiply(BigDecimal.valueOf(3)));
  if(!exempt)total=total.add(tx2);BigDecimal avg=total.divide(BigDecimal.valueOf(exempt?6:7),1,RoundingMode.HALF_UP);
  BigDecimal min=tx1.min(mid).min(fin);if(!exempt)min=min.min(tx2);
  String rank=avg.compareTo(BigDecimal.valueOf(8))>=0&&min.compareTo(BigDecimal.valueOf(6.5))>=0?"GIOI":
   avg.compareTo(BigDecimal.valueOf(6.5))>=0&&min.compareTo(BigDecimal.valueOf(5))>=0?"KHA":
   avg.compareTo(BigDecimal.valueOf(5))>=0&&min.compareTo(BigDecimal.valueOf(3.5))>=0?"TRUNG_BINH":"YEU";
  return new Calculation(avg,rank);
 }
 private String query(){return "SELECT g.class_id,g.student_code,s.full_name,g.tx1,g.tx2,g.exempt_tx2,g.midterm,g.final_exam,g.average_score,g.academic_rank,g.status,g.version FROM grades g JOIN students s ON s.student_code=g.student_code AND s.class_id=g.class_id ";}
 public Map<String,Object> grades(String username,String classId){
  username=accounts.requireActiveUsername(username);accounts.requireNonAdmin(username);var roles=accounts.roles(username);
  if(roles.contains("ROLE_BOARD")){return Map.of("grades",classId==null?jdbc.queryForList(query()+"ORDER BY g.class_id,g.student_code"):jdbc.queryForList(query()+"WHERE g.class_id=? ORDER BY g.student_code",classId));}
  if(roles.contains("ROLE_TEACHER")){
   if(classId!=null)requireAssignment(username,classId);
   return Map.of("grades",classId==null?jdbc.queryForList(query()+"JOIN teaching_assignments a ON a.class_id=g.class_id WHERE a.username=? ORDER BY g.class_id,g.student_code",username):jdbc.queryForList(query()+"WHERE g.class_id=? ORDER BY g.student_code",classId));
  }
  throw new ApiException(403,"ROLE_REQUIRED","Cần quyền giáo viên hoặc ban giám hiệu.");
 }
 private void requireAssignment(String username,String classId){if(jdbc.queryForObject("SELECT COUNT(*) FROM teaching_assignments WHERE username=? AND class_id=?",Integer.class,username,classId)==0)throw new ApiException(403,"UNIT_SCOPE_FORBIDDEN","Lớp không được phân công.");}
 public Map<String,Object> student(String username){
  username=accounts.requireActiveUsername(username);accounts.requireNonAdmin(username);var roles=accounts.roles(username);
  if(!roles.contains("ROLE_STUDENT")&&!roles.contains("ROLE_PARENT"))throw new ApiException(403,"ROLE_REQUIRED","Cần tài khoản học sinh hoặc phụ huynh.");
  var grades=jdbc.queryForList(query()+"JOIN student_links l ON l.student_code=g.student_code WHERE l.username=? ORDER BY g.class_id,g.student_code",username);
  var links=jdbc.queryForList("SELECT student_code FROM student_links WHERE username=? ORDER BY student_code",String.class,username);
  return Map.of("student_code",links.isEmpty()?"":links.getFirst(),"grades",grades);
 }
 @Transactional public Map<String,Object> update(String username,String classId,String studentCode,GradeUpdate update){
  username=accounts.requireActiveUsername(username);accounts.requireNonAdmin(username);
  if(!accounts.roles(username).contains("ROLE_TEACHER"))throw new ApiException(403,"TEACHER_REQUIRED","Chỉ giáo viên được sửa điểm trong phạm vi phân công.");
  requireAssignment(username,classId);
  var rows=jdbc.queryForList("SELECT * FROM grades WHERE class_id=? AND student_code=? FOR UPDATE",classId,studentCode);
  if(rows.isEmpty())throw new ApiException(404,"GRADE_NOT_FOUND","Không tìm thấy bảng điểm.");var current=rows.getFirst();
  if(!"DRAFT".equals(current.get("status")))throw new ApiException(409,"GRADE_LOCKED","Bảng điểm không ở trạng thái nháp; cần luồng phê duyệt hợp lệ.");
  if(((Number)current.get("version")).longValue()!=update.version)throw new ApiException(409,"STALE_VERSION","Điểm đã thay đổi. Tải lại trước khi sửa.");
  var calc=calculate(update.tx1,update.tx2,update.exempt_tx2,update.midterm,update.final_exam);
  int count=jdbc.update("UPDATE grades SET tx1=?,tx2=?,exempt_tx2=?,midterm=?,final_exam=?,average_score=?,academic_rank=?,version=version+1 WHERE class_id=? AND student_code=? AND version=?",update.tx1,update.tx2,update.exempt_tx2,update.midterm,update.final_exam,calc.average,calc.rank,classId,studentCode,update.version);
  if(count!=1)throw new ApiException(409,"STALE_VERSION","Điểm đã thay đổi.");
  audit.record(username,"GRADE_UPDATED",classId+":"+studentCode);
  return Map.of("grade",jdbc.queryForMap(query()+"WHERE g.class_id=? AND g.student_code=?",classId,studentCode));
 }
}
