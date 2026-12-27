package vn.edu.authshield.secure;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
@RestControllerAdvice
public class ApiErrors {
 @ExceptionHandler(ApiException.class) ResponseEntity<?> domain(ApiException e){
  return ResponseEntity.status(e.status).body(Map.of("status",e.status,"error_code",e.code,"detail",e.getMessage()));
 }
 @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class, org.springframework.http.converter.HttpMessageNotReadableException.class, org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
 ResponseEntity<?> invalid(Exception e){return ResponseEntity.badRequest().body(Map.of("status",400,"error_code","INVALID_INPUT","detail","Dữ liệu không hợp lệ."));}
}
