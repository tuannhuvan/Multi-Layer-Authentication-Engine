package vn.edu.authshield.secure;
import java.time.Clock;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
@SpringBootApplication(exclude=org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration.class)
public class SecureApplication {
 public static void main(String[] args) { SpringApplication.run(SecureApplication.class,args); }
 @Bean Clock applicationClock() { return Clock.systemUTC(); }
}
