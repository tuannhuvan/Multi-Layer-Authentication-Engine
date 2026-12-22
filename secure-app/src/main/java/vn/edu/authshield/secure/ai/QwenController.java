package vn.edu.authshield.secure.ai;

import java.security.Principal;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import vn.edu.authshield.secure.AuditService;

@RestController
@RequestMapping("/api/v2/ai")
public class QwenController {
    private final QwenGateway gateway;
    private final AuditService audit;
    private final ConcurrentHashMap<String, Long> lastRequest = new ConcurrentHashMap<>();

    public QwenController(QwenGateway gateway, AuditService audit) {
        this.gateway = gateway;
        this.audit = audit;
    }

    @PostMapping("/chat")
    @PreAuthorize("isAuthenticated() and !hasRole('ADMIN')")
    public ResponseEntity<QwenGateway.Answer> chat(@RequestBody ChatRequest request, Principal principal) {
        // Bad input is neither an upstream outage nor a completed chat attempt.
        QwenGateway.validateMessage(request == null ? null : request.message());
        long now = Instant.now().getEpochSecond();
        lastRequest.compute(principal.getName(), (key, previous) -> {
            if (previous != null && now - previous < 3) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Chờ 3 giây trước yêu cầu AI tiếp theo");
            }
            return now;
        });
        audit.record(principal.getName(), "AI_CHAT_REQUEST", "qwen3");
        try {
            var answer = gateway.chat(request.message());
            audit.record(principal.getName(), "AI_CHAT_COMPLETE", "qwen3");
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(answer);
        } catch (ResponseStatusException ex) {
            audit.record(principal.getName(), "AI_CHAT_UNAVAILABLE", "qwen3");
            throw ex;
        }
    }

    public record ChatRequest(String message) {}
}
