package vn.edu.authshield.secure.lms;
import vn.edu.authshield.secure.*;
import java.math.*;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
@Component
public class LmsSupport {
 final JdbcTemplate jdbc;final AccountService accounts;final AuditService audit;final Clock clock;
 static final Map<String,String> TABLES=Map.ofEntries(Map.entry("years","lms_years"),Map.entry("semesters","lms_semesters"),Map.entry("subjects","lms_subjects"),Map.entry("classes","lms_classes"),Map.entry("enrolments","lms_enrolments"),Map.entry("teacher-assignments","lms_teacher_assignments"),Map.entry("grade-sheets","lms_grade_sheets"),Map.entry("grades","lms_grades"),Map.entry("exemptions","lms_exemptions"),Map.entry("attendance","lms_attendance"),Map.entry("leaves","lms_leaves"),Map.entry("materials","lms_materials"),Map.entry("assignments","lms_assignments"),Map.entry("submissions","lms_submissions"),Map.entry("timetable","lms_timetable"),Map.entry("invoices","lms_invoices"),Map.entry("payment-intents","lms_payment_intents"),Map.entry("notices","lms_notices"),Map.entry("messages","lms_messages"),Map.entry("appeals","lms_appeals"));
 static final Set<String> ACADEMIC=Set.of("years","semesters","subjects","classes","enrolments","teacher-assignments","students");
 public LmsSupport(JdbcTemplate jdbc,AccountService accounts,AuditService audit,Clock clock){this.jdbc=jdbc;this.accounts=accounts;this.audit=audit;this.clock=clock;}
 String canonical(String actor){return accounts.requireActiveUsername(actor);}
 boolean sameActor(String actor,Object stored){return stored instanceof String reference&&accounts.sameIdentity(actor,reference);}
 String student(String reference){var rows=jdbc.queryForList("SELECT student_code FROM students WHERE student_code=?",String.class,reference);if(rows.isEmpty())throw bad("STUDENT_NOT_FOUND","Không tìm thấy học sinh.");return rows.getFirst();}
 boolean sameStudent(String first,Object second){return second instanceof String reference&&student(first).equals(student(reference));}
 ApiException bad(String code,String detail){return new ApiException(400,code,detail);} ApiException denied(){return new ApiException(403,"LMS_SCOPE_FORBIDDEN","Không có quyền trong phạm vi học vụ này.");}
 void role(String actor,String role){if(!accounts.roles(actor).contains("ROLE_"+role))throw denied();}
 boolean has(String actor,String role){return accounts.roles(actor).contains("ROLE_"+role);}
 void nonAdmin(String actor){accounts.requireNonAdmin(actor);}
 String text(Map<String,Object>b,String key,int max){Object v=b.get(key);if(!(v instanceof String s)||s.isBlank()||s.length()>max)throw bad("INVALID_FIELD","Trường không hợp lệ: "+key);return s.trim();}
 String optional(Map<String,Object>b,String key,int max){if(b.get(key)==null||"".equals(b.get(key)))return null;return text(b,key,max);}
 long version(Map<String,Object>b){Object value=b.get("version");if(!(value instanceof Number n)||n.longValue()<0||n.doubleValue()!=n.longValue())throw bad("VERSION_REQUIRED","Cần version nguyên không âm.");return n.longValue();}
 int integer(Map<String,Object>b,String key,int min,int max){Object v=b.get(key);if(!(v instanceof Number n)||n.doubleValue()!=n.intValue()||n.intValue()<min||n.intValue()>max)throw bad("INVALID_FIELD","Trường số không hợp lệ: "+key);return n.intValue();}
 BigDecimal number(Map<String,Object>b,String key,BigDecimal min,BigDecimal max){try{var n=new BigDecimal(String.valueOf(b.get(key)));if(n.scale()>2||n.compareTo(min)<0||n.compareTo(max)>0)throw new NumberFormatException();return n;}catch(Exception e){throw bad("INVALID_FIELD","Trường số không hợp lệ: "+key);}}
 LocalDate date(Map<String,Object>b,String key){try{return LocalDate.parse(text(b,key,10));}catch(Exception e){throw bad("INVALID_DATE","Ngày phải có dạng YYYY-MM-DD: "+key);}}
 Instant instant(Map<String,Object>b,String key){try{return Instant.parse(text(b,key,40));}catch(Exception e){throw bad("INVALID_DATE","Thời điểm phải là ISO UTC: "+key);}}
 String choice(Map<String,Object>b,String key,String...allowed){String v=text(b,key,40);if(!List.of(allowed).contains(v))throw bad("INVALID_STATUS","Trạng thái không hợp lệ: "+key);return v;}
 Map<String,Object> row(String resource,String id,boolean lock){String table=TABLES.get(resource);if(table==null)throw new ApiException(404,"RESOURCE_NOT_FOUND","Không có tài nguyên.");var rows=jdbc.queryForList("SELECT * FROM "+table+" WHERE id=?"+(lock?" FOR UPDATE":""),id);if(rows.isEmpty())throw new ApiException(404,"NOT_FOUND","Không tìm thấy bản ghi.");return rows.getFirst();}
 void expected(Map<String,Object>row,long version){if(((Number)row.get("version")).longValue()!=version)throw new ApiException(409,"STALE_VERSION","Dữ liệu đã thay đổi. Tải lại trước khi ghi.");}
 int count(String sql,Object...args){return jdbc.queryForObject(sql,Integer.class,args);}
 void openTerm(String id){var term=row("semesters",id,true);if(!"OPEN".equals(term.get("status")))throw new ApiException(409,"SEMESTER_CLOSED","Học kỳ đã đóng.");}
 void withinTerm(LocalDate day,String term){var row=row("semesters",term,false);if(day.isBefore(((java.sql.Date)row.get("start_date")).toLocalDate())||day.isAfter(((java.sql.Date)row.get("end_date")).toLocalDate()))throw bad("DATE_OUTSIDE_SEMESTER","Ngày phải nằm trong học kỳ.");}
 void enrolled(String student,String clazz,String term){if(count("SELECT COUNT(*) FROM lms_enrolments WHERE status='ACTIVE' AND student_code=? AND class_id=? AND semester_id=?",student,clazz,term)==0)throw bad("NOT_ENROLLED","Học sinh chưa được xếp vào lớp/học kỳ này.");}
 void ownStudent(String actor,String student){if(count("SELECT COUNT(*) FROM student_links WHERE username=? AND student_code=?",actor,student)==0)throw denied();}
 void assigned(String actor,String clazz,String term,String subject){role(actor,"TEACHER");String sql="SELECT COUNT(*) FROM lms_teacher_assignments WHERE status='ACTIVE' AND username=? AND class_id=? AND semester_id=?";int n=subject==null?count(sql,actor,clazz,term):count(sql+" AND subject_id=?",actor,clazz,term,subject);if(n==0)throw denied();}
 void assignmentScope(String actor,Map<String,Object>r){assigned(actor,(String)r.get("class_id"),(String)r.get("semester_id"),(String)r.get("subject_id"));}
 void sameYear(String clazz,String term){var c=row("classes",clazz,false);var t=row("semesters",term,false);if(!c.get("year_id").equals(t.get("year_id")))throw bad("YEAR_MISMATCH","Lớp và học kỳ phải thuộc cùng năm học.");}
 Map<String,Object> insert(String actor,String resource,Map<String,Object>values){String table=TABLES.get(resource);var data=new LinkedHashMap<String,Object>();data.put("id",UUID.randomUUID().toString());data.putAll(values);String cols=String.join(",",data.keySet());String placeholders=String.join(",",Collections.nCopies(data.size(),"?"));jdbc.update("INSERT INTO "+table+"("+cols+") VALUES ("+placeholders+")",data.values().toArray());audit.record(actor,"LMS_CREATE_"+resource,(String)data.get("id"));return Map.of("item",row(resource,(String)data.get("id"),false));}
 Map<String,Object> change(String actor,String resource,String id,long version,Map<String,Object>values){var data=new LinkedHashMap<>(values);String sets=String.join(",",data.keySet().stream().map(k->k+"=?").toList());var args=new ArrayList<>(data.values());args.add(id);args.add(version);int n=jdbc.update("UPDATE "+TABLES.get(resource)+" SET "+sets+",version=version+1 WHERE id=? AND version=?",args.toArray());if(n!=1)throw new ApiException(409,"STALE_VERSION","Dữ liệu đã thay đổi.");audit.record(actor,"LMS_UPDATE_"+resource,id);return Map.of("item",row(resource,id,false));}
 static Map<String,Object> values(Object...pairs){var m=new LinkedHashMap<String,Object>();for(int i=0;i<pairs.length;i+=2)m.put((String)pairs[i],pairs[i+1]);return m;}
 static String str(Map<String,Object>row,String key){return (String)row.get(key);}
}
