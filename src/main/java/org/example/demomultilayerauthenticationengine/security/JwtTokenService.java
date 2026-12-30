package org.example.demomultilayerauthenticationengine.security;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.example.demomultilayerauthenticationengine.exception.AuthShieldException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * SEC-04: Zero-external-dependency RFC 7519 HS256 JWT Signer & Verifier.
 * Uses constant-time signature verification (MessageDigest.isEqual) and strict expiration check.
 */
@Service
public class JwtTokenService {

    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final JsonMapper objectMapper = JsonMapper.builder().build();

    public record AuthPrincipal(
            String userId,
            String username,
            List<String> roles,
            String activeScope,
            String currentAcr,
            List<String> assignedClasses,
            String homeroomClass,
            String loginPortal,
            String linkedStudentCode,
            String jti,
            long expiresAtEpochSec
    ) {
        public boolean isParentPortal() {
            return "PARENTS".equalsIgnoreCase(loginPortal) || roles.contains("ROLE_PARENT");
        }

        public boolean hasRole(String role) {
            return roles != null && roles.contains(role);
        }
    }

    public JwtTokenService(
            @Value("${authshield.security.jwt-secret:AuthShield-ZeroTrust-HS256-Signing-Key-2026-TCVN11930-L3}") String secret) {
        if (secret == null || secret.trim().length() < 32) {
            throw new IllegalArgumentException("JWT secret must be at least 32 characters for HS256.");
        }
        this.secretBytes = secret.trim().getBytes(StandardCharsets.UTF_8);
    }

    public String issueToken(
            String userId,
            String username,
            List<String> roles,
            String activeScope,
            String currentAcr,
            List<String> assignedClasses,
            String homeroomClass,
            String loginPortal,
            String linkedStudentCode
    ) {
        long now = Instant.now().getEpochSecond();
        long ttlSeconds = "S3".equals(currentAcr) ? 900L : 3600L; // 15m for S3, 60m for S1/S2
        long exp = now + ttlSeconds;
        String jti = "jwt-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", userId);
        claims.put("username", username);
        claims.put("roles", roles == null ? List.of() : List.copyOf(roles));
        claims.put("active_scope", activeScope);
        claims.put("acr", currentAcr);
        claims.put("assigned_classes", assignedClasses == null ? List.of() : List.copyOf(assignedClasses));
        if (homeroomClass != null) {
            claims.put("homeroom_class", homeroomClass);
        }
        claims.put("portal", loginPortal == null ? "STAFF_STUDENT" : loginPortal);
        if (linkedStudentCode != null) {
            claims.put("student_code", linkedStudentCode);
        }
        claims.put("iat", now);
        claims.put("exp", exp);
        claims.put("jti", jti);

        try {
            String headerPart = B64_ENC.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
            String payloadPart = B64_ENC.encodeToString(objectMapper.writeValueAsBytes(claims));
            String signingInput = headerPart + "." + payloadPart;
            String sigPart = B64_ENC.encodeToString(hmacSha256(signingInput));
            return signingInput + "." + sigPart;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to serialize JWT token", e);
        }
    }

    @SuppressWarnings("unchecked")
    public AuthPrincipal verifyAndParse(String token) {
        if (token == null || token.isBlank()) {
            throw new AuthShieldException(401, "Unauthorized", "Thiếu Bearer Access Token xác thực.", "MISSING_BEARER_TOKEN");
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 3) {
            throw new AuthShieldException(401, "Invalid Token Format", "Định dạng JWT không hợp lệ.", "INVALID_JWT_FORMAT");
        }

        try {
            String signingInput = parts[0] + "." + parts[1];
            byte[] expectedSig = hmacSha256(signingInput);
            byte[] providedSig = B64_DEC.decode(parts[2]);

            if (!MessageDigest.isEqual(expectedSig, providedSig)) {
                throw new AuthShieldException(401, "Invalid Token Signature", "Chữ ký mật mã của JWT không hợp lệ hoặc đã bị giả mạo.", "JWT_SIGNATURE_TAMPERED");
            }

            Map<String, Object> header = objectMapper.readValue(B64_DEC.decode(parts[0]), new TypeReference<>() {});
            if (!"HS256".equals(header.get("alg"))) {
                throw new AuthShieldException(401, "Unsupported JWT Algorithm", "Thuật toán ký JWT không được phép.", "UNSUPPORTED_JWT_ALG");
            }

            Map<String, Object> claims = objectMapper.readValue(B64_DEC.decode(parts[1]), new TypeReference<>() {});
            Number expNum = (Number) claims.get("exp");
            long now = Instant.now().getEpochSecond();
            if (expNum == null || now >= expNum.longValue()) {
                throw new AuthShieldException(401, "Token Expired", "Phiên đăng nhập (JWT) đã hết hạn. Vui lòng đăng nhập lại.", "JWT_TOKEN_EXPIRED");
            }

            List<String> roles = claims.get("roles") instanceof List<?> rList
                    ? rList.stream().map(String::valueOf).toList()
                    : List.of();
            List<String> classes = claims.get("assigned_classes") instanceof List<?> cList
                    ? cList.stream().map(String::valueOf).toList()
                    : List.of();

            return new AuthPrincipal(
                    String.valueOf(claims.getOrDefault("sub", "")),
                    String.valueOf(claims.getOrDefault("username", "")),
                    roles,
                    String.valueOf(claims.getOrDefault("active_scope", "STUDENT")),
                    String.valueOf(claims.getOrDefault("acr", "S1")),
                    classes,
                    claims.get("homeroom_class") == null ? null : String.valueOf(claims.get("homeroom_class")),
                    String.valueOf(claims.getOrDefault("portal", "STAFF_STUDENT")),
                    claims.get("student_code") == null ? null : String.valueOf(claims.get("student_code")),
                    String.valueOf(claims.getOrDefault("jti", "")),
                    expNum.longValue()
            );
        } catch (AuthShieldException ase) {
            throw ase;
        } catch (Exception ex) {
            throw new AuthShieldException(401, "Malformed Token", "Không thể giải mã hoặc xác thực JWT.", "MALFORMED_JWT");
        }
    }

    private byte[] hmacSha256(String signingInput) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            return mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("HmacSHA256 unavailable", e);
        }
    }
}
