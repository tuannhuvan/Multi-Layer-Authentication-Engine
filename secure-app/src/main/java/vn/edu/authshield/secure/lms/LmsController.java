package vn.edu.authshield.secure.lms;
import java.security.Principal;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.*;
import vn.edu.authshield.secure.ApiException;
@RestController
public class LmsController {
 private final LmsService service;
 public LmsController(LmsService service){this.service=service;}
 private boolean admin(HttpServletRequest req){return req.getRequestURI().startsWith("/api/v3/lms/admin/");}
 @GetMapping({"/api/v3/lms/catalog","/api/v3/lms/admin/catalog"}) Map<String,Object> catalog(Principal actor,HttpServletRequest req){return service.catalog(actor.getName(),admin(req));}
 @GetMapping({"/api/v3/lms/{resource}","/api/v3/lms/admin/{resource}"}) Map<String,Object> list(Principal actor,@PathVariable String resource,HttpServletRequest req){return service.list(actor.getName(),resource,admin(req));}
 @PostMapping({"/api/v3/lms/{resource}","/api/v3/lms/admin/{resource}"}) Map<String,Object> create(Principal actor,@PathVariable String resource,@RequestBody Map<String,Object> body,HttpServletRequest req){try{return service.create(actor.getName(),resource,body,admin(req));}catch(DataIntegrityViolationException e){throw new ApiException(409,"LMS_DATA_CONFLICT","Trùng dữ liệu hoặc liên kết học vụ không hợp lệ.");}}
 @PutMapping({"/api/v3/lms/{resource}/{id}","/api/v3/lms/admin/{resource}/{id}"}) Map<String,Object> update(Principal actor,@PathVariable String resource,@PathVariable String id,@RequestBody Map<String,Object> body,HttpServletRequest req){try{return service.update(actor.getName(),resource,id,body,admin(req));}catch(DataIntegrityViolationException e){throw new ApiException(409,"LMS_DATA_CONFLICT","Trùng dữ liệu hoặc liên kết học vụ không hợp lệ.");}}
}
