package vn.edu.authshield.secure;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
@Controller
public class SpaController {
 @GetMapping({"/login","/admin/login","/workspace","/admin"}) public String login(){return "forward:/index.html";}
}
