package vn.edu.authshield.secure.admin;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import vn.edu.authshield.secure.ApiException;
@RestController @RequestMapping("/api/v3/admin/accounts")
public class AdminAccountsController {
 private final AdminAccountsService service;
 public AdminAccountsController(AdminAccountsService service){this.service=service;}
 @GetMapping public Map<String,Object> list(Principal actor){return Map.of("accounts",service.list(actor.getName()));}
 public record Create(String username,String fullName,String password,boolean admin,List<String> roles,List<String> assignedClasses,List<String> studentCodes){}
 public record Update(Boolean enabled,List<String> roles,List<String> assignedClasses,List<String> studentCodes,Long version){}
 @PostMapping public Map<String,Object> create(Principal actor,@RequestBody Create body){try{return service.create(actor.getName(),body.username(),body.fullName(),body.password(),body.admin(),body.roles(),body.assignedClasses(),body.studentCodes());}catch(DataIntegrityViolationException exception){throw new ApiException(409,"ACCOUNT_EXISTS","Tài khoản hoặc liên kết đã tồn tại.");}}
 @PatchMapping("/{username}") public Map<String,Object> update(Principal actor,@PathVariable String username,@RequestBody Update body){if(body.enabled()==null||body.version()==null||body.version()<0)throw new ApiException(400,"ACCOUNT_VERSION_REQUIRED","Cần enabled và version hợp lệ.");return service.update(actor.getName(),username,body.enabled(),body.roles(),body.assignedClasses(),body.studentCodes(),body.version());}
}
