package vn.edu.authshield.secure.signing;
import java.security.Principal;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

@RestController
public class SignatureController {
    private final SignatureService signatures;private final SigningReauthentication reauthentication;private final Pkcs12Signer signer;
    public SignatureController(SignatureService signatures,SigningReauthentication reauthentication,Pkcs12Signer signer){this.signatures=signatures;this.reauthentication=reauthentication;this.signer=signer;}
    public record Challenge(@NotBlank String action,@NotBlank @Size(max=80) String targetId){}
    public record Confirm(@NotBlank @Size(max=36) String challengeId,@NotBlank @Size(max=72) String password,@NotBlank @Pattern(regexp="[0-9]{6}") String totp){}
    @GetMapping("/api/v3/admin/signing/status") public Map<String,Object> status(){return signer.status();}
    @PostMapping("/api/v3/signatures/challenges") public Map<String,Object> challenge(Principal principal,@Valid @RequestBody Challenge value){return signatures.challenge(principal.getName(),value.action(),value.targetId());}
    @PostMapping("/api/v3/signatures/confirm") public Map<String,Object> confirm(Principal principal,@Valid @RequestBody Confirm value){
        signatures.checkConfirmation(principal.getName(),value.challengeId());
        reauthentication.verify(principal.getName(),value.password(),value.totp());
        return signatures.confirmVerified(principal.getName(),value.challengeId());
    }
    @GetMapping("/api/v3/signatures/{id}") public ResponseEntity<Map<String,Object>> record(Principal principal,@PathVariable String id){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(signatures.record(principal.getName(),id));}
    @GetMapping("/api/v3/signatures/{id}/verify") public Map<String,Object> verify(Principal principal,@PathVariable String id){return signatures.verify(principal.getName(),id);}
}
