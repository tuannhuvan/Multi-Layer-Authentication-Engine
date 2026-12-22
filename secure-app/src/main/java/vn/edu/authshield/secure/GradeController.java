package vn.edu.authshield.secure;
import java.security.Principal;
import java.util.Map;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
@RestController
public class GradeController {
 private final GradeService grades;
 public GradeController(GradeService grades){this.grades=grades;}
 @GetMapping("/api/v2/grades") Map<String,Object> grades(Principal p,@RequestParam(required=false) String classId){return grades.grades(p.getName(),classId);}
 @GetMapping("/api/v2/student/portal") Map<String,Object> student(Principal p){return grades.student(p.getName());}
 @PutMapping("/api/v2/classes/{classId}/grades/{studentCode}") Map<String,Object> update(Principal p,@PathVariable String classId,@PathVariable String studentCode,@Valid @RequestBody GradeService.GradeUpdate body){return grades.update(p.getName(),classId,studentCode,body);}
 @PostMapping({"/api/v2/grades/lock-s3","/api/v2/board/appeals/approve","/api/v2/auth/step-up/s3"})
 @PreAuthorize("!hasRole('ADMIN')") Map<String,Object> unsupported(){throw new ApiException(503,"S3_PROVIDER_UNAVAILABLE","Chưa cấu hình nhà cung cấp chữ ký số S3. TOTP chỉ xác thực S2, không thể thay chữ ký số.");}
}
