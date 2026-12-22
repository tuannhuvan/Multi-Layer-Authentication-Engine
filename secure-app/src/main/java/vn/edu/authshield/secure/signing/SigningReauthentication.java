package vn.edu.authshield.secure.signing;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.authshield.secure.*;

@Service
public class SigningReauthentication {
    private final AuthService auth; private final AuditService audit;
    public SigningReauthentication(AuthService auth,AuditService audit){this.auth=auth;this.audit=audit;}
    /** Credential failure counters and one-time-code consumption commit even if the subsequent action becomes stale. */
    @Transactional(propagation=Propagation.REQUIRES_NEW,noRollbackFor=ApiException.class)
    public void verify(String username,String password,String totp){
        var session=auth.login(username,password,totp,false);
        audit.record((String)session.get("username"),"SIGNING_REAUTHENTICATED","local-certificate");
    }
}
