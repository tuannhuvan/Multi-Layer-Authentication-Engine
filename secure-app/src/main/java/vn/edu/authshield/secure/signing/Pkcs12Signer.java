package vn.edu.authshield.secure.signing;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import vn.edu.authshield.secure.ApiException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.time.Clock;
import java.time.Instant;
import java.util.*;

/** Standard JCA signing implementation. A development certificate is never described as a qualified signature. */
@Service
public class Pkcs12Signer {
    private final String path, password, alias, assurance;
    private final Clock clock;
    public Pkcs12Signer(@Value("${authshield.signing.pkcs12-path:}") String path,
                        @Value("${authshield.signing.pkcs12-password:}") String password,
                        @Value("${authshield.signing.alias:authshield-staging}") String alias,
                        @Value("${authshield.signing.assurance:DEVELOPMENT_SELF_SIGNED}") String assurance,
                        Clock clock) {
        this.path=path; this.password=password; this.alias=alias; this.clock=clock;
        // A PKCS#12 file alone does not prove a qualified/legal identity or a hardware authentication level.
        if (!Set.of("DEVELOPMENT_SELF_SIGNED", "EXTERNALLY_ISSUED_PKCS12").contains(assurance))
            throw new IllegalArgumentException("Unsupported certificate assurance label");
        this.assurance=assurance;
    }
    private Material load() {
        if (path.isBlank() || password.isBlank()) throw unavailable();
        char[] secret=password.toCharArray();
        try (var input=Files.newInputStream(Path.of(path))) {
            var store=KeyStore.getInstance("PKCS12"); store.load(input,secret);
            if (!(store.getKey(alias,secret) instanceof PrivateKey key)
                || !(store.getCertificate(alias) instanceof X509Certificate certificate)) throw unavailable();
            if (!"RSA".equals(key.getAlgorithm()) || !(certificate.getPublicKey() instanceof java.security.interfaces.RSAPublicKey rsa) || rsa.getModulus().bitLength()<2048) throw unavailable();
            if (assurance.equals("EXTERNALLY_ISSUED_PKCS12") && certificate.getSubjectX500Principal().equals(certificate.getIssuerX500Principal())) throw unavailable();
            certificate.checkValidity(Date.from(clock.instant()));
            boolean[] usage=certificate.getKeyUsage();
            if (usage!=null && (usage.length==0 || !usage[0])) throw unavailable();
            return new Material(key,certificate);
        } catch (ApiException exception) { throw exception; }
        catch (Exception exception) { throw unavailable(); }
        finally { Arrays.fill(secret,'\0'); }
    }
    public Signed sign(byte[] payload) {
        var material=load();
        try {
            var signer=Signature.getInstance("SHA256withRSA"); signer.initSign(material.key());
            signer.update(payload);
            byte[] signature=signer.sign();
            // Verify every generated signature before publishing or committing a signed business action.
            var verifier=Signature.getInstance("SHA256withRSA"); verifier.initVerify(material.certificate());
            verifier.update(payload); if (!verifier.verify(signature)) throw unavailable();
            return new Signed(Base64.getEncoder().encodeToString(signature),
                Base64.getEncoder().encodeToString(material.certificate().getEncoded()),
                fingerprint(material.certificate().getEncoded()),"SHA256withRSA",assurance);
        } catch (ApiException exception) { throw exception; }
        catch (Exception exception) { throw unavailable(); }
    }
    public Map<String,Object> status() {
        try {
            var certificate=load().certificate();
            return Map.of("configured",true,"providerAssurance",assurance,"algorithm","SHA256withRSA",
                "certificateFingerprint",fingerprint(certificate.getEncoded()),
                "subject",certificate.getSubjectX500Principal().getName(),
                "expiresAt",certificate.getNotAfter().toInstant().toString(),
                "legalValidityAsserted",false,"qualifiedTimestamp",false);
        } catch (Exception exception) {
            return Map.of("configured",false,"providerAssurance",assurance,"legalValidityAsserted",false);
        }
    }
    public boolean verify(byte[] payload,String signatureBase64,String certificateBase64,String expectedFingerprint) {
        try {
            var configured=load().certificate();
            byte[] encoded=Base64.getDecoder().decode(certificateBase64);
            if (!fingerprint(encoded).equals(expectedFingerprint)
                || !fingerprint(configured.getEncoded()).equals(expectedFingerprint)) return false;
            var verifier=Signature.getInstance("SHA256withRSA"); verifier.initVerify(configured);
            verifier.update(payload); return verifier.verify(Base64.getDecoder().decode(signatureBase64));
        } catch (Exception exception) { return false; }
    }
    public static String fingerprint(byte[] value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value)); }
        catch (Exception exception) { throw new IllegalStateException(exception); }
    }
    private ApiException unavailable() { return new ApiException(503,"SIGNING_PROVIDER_UNAVAILABLE","Nhà cung cấp ký số chưa sẵn sàng hoặc chứng thư không hợp lệ."); }
    private record Material(PrivateKey key,X509Certificate certificate) {}
    public record Signed(String signatureBase64,String certificateBase64,String fingerprint,String algorithm,String providerAssurance) {}
}
