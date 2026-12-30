package org.example.demomultilayerauthenticationengine.security;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Batch 2 Verification Suite covering SEC-02, SEC-03, SEC-04, SEC-05, SEC-07, SEC-08, PERF-01, PERF-02, CLEAN-02.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class SecurityHardeningVerificationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthShieldMockerEngine engine;

    private final JsonMapper objectMapper = JsonMapper.builder().build();

    private String loginAndGetJwt(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", username, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        Map<String, Object> body = objectMapper.readValue(res.getResponse().getContentAsString(), new TypeReference<>() {});
        String jwt = String.valueOf(body.get("access_token"));
        assertNotNull(jwt);
        assertEquals(3, jwt.split("\\.").length, "Must issue a real 3-part signed HS256 JWT");
        return jwt;
    }

    @Test
    void sec04_missingOrTamperedBearerJwtIsRejectedWith401ProblemJson() throws Exception {
        // Anonymous request with forged X-Assigned-Classes & X-Auth-ACR must be blocked 401
        mockMvc.perform(put("/api/v1/classes/12A2/grades")
                        .header("X-Assigned-Classes", "12A2")
                        .header("X-Auth-ACR", "S3")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tx1\":9,\"tx2\":9,\"midterm\":9,\"final_exam\":9}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.error_code").value("MISSING_BEARER_TOKEN"))
                .andExpect(jsonPath("$.traceId").exists());

        // Tampered JWT signature must be blocked 401
        String validJwt = loginAndGetJwt("gv_kiem_pho_ht_01", "AuthShield@2026");
        String tamperedJwt = validJwt.substring(0, validJwt.length() - 4) + "AAAA";
        mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tamperedJwt))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error_code").value("JWT_SIGNATURE_TAMPERED"));
    }

    @Test
    void sec04_forgedClientHeadersCannotBypassAntiIdorOrSod02OrAdminRbac() throws Exception {
        String teacherJwt = loginAndGetJwt("gv_thinh_giang_01", "AuthShield@2026");

        // Visiting teacher is only assigned to 12A1; forging header X-Assigned-Classes: 10A2 must still be blocked 403!
        mockMvc.perform(put("/api/v1/classes/10A2/grades")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + teacherJwt)
                        .header("X-Assigned-Classes", "10A2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"student_code\":\"HS001\",\"tx1\":8,\"tx2\":8,\"midterm\":8,\"final_exam\":8}"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.error_code").value("UNIT_SCOPE_FORBIDDEN"));

        // Non-admin cannot access WORM audit logs -> 403
        mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + teacherJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("ADMIN_ROLE_REQUIRED"));

        // Dual-role Maker (gv_kiem_pho_ht_01) steps up to S3, forges checker_id in body, must STILL be blocked by SoD-02!
        String makerJwt = loginAndGetJwt("gv_kiem_pho_ht_01", "AuthShield@2026");
        MvcResult stepUpRes = mockMvc.perform(post("/api/auth/step-up/s3")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + makerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target_acr\":\"S3\",\"method\":\"SOFT_HSM_S3\",\"pin_or_passkey\":\"888888\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Map<String, Object> stepBody = objectMapper.readValue(stepUpRes.getResponse().getContentAsString(), new TypeReference<>() {});
        String makerS3Jwt = String.valueOf(stepBody.get("access_token"));

        mockMvc.perform(post("/api/v1/board/appeals/approve")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + makerS3Jwt)
                        .header("X-Auth-ACR", "S3")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"appeal_id\":\"GA-2026-089\",\"checker_id\":\"forged-other-principal-id\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("SOD_02_SELF_APPROVAL_BLOCKED"));
    }

    @Test
    void sec03_wrongPasswordTriggersRealProgressiveLockout423AndWrongPinBlocked() throws Exception {
        // 4 wrong passwords -> 401; 5th wrong password -> 423 Locked with Retry-After
        for (int attempt = 1; attempt <= 4; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"hieu_truong_01\",\"password\":\"WrongPass!" + attempt + "\"}"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error_code").value("INVALID_CREDENTIALS"));
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"hieu_truong_01\",\"password\":\"WrongPass!5\"}"))
                .andExpect(status().isLocked())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.error_code").value("ACCOUNT_PROGRESSIVE_LOCKED"))
                .andExpect(jsonPath("$.retry_after_seconds").isNumber());

        // Even valid password must now be rejected with 423 while lockedUntil is active
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"hieu_truong_01\",\"password\":\"AuthShield@2026\"}"))
                .andExpect(status().isLocked());

        // Wrong Step-Up S3 PIN must be rejected with 403 STEP_UP_PIN_INVALID
        String adminJwt = loginAndGetJwt("admin_root", "AuthShield@2026");
        mockMvc.perform(post("/api/auth/step-up/s3")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target_acr\":\"S3\",\"method\":\"SOFT_HSM_S3\",\"pin_or_passkey\":\"000000\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("STEP_UP_PIN_INVALID"));
    }

    @Test
    void sec02_ssrCsrfEnforcedAndGetLogoutDisabled() throws Exception {
        // SSR POST /login without CSRF token must be blocked 403
        mockMvc.perform(post("/login")
                        .param("portal", "STAFF_STUDENT")
                        .param("username", "admin_root")
                        .param("password", "AuthShield@2026"))
                .andExpect(status().isForbidden());

        // SSR POST /login WITH valid CSRF token & valid password succeeds
        mockMvc.perform(post("/login")
                        .with(csrf())
                        .param("portal", "STAFF_STUDENT")
                        .param("username", "admin_root")
                        .param("password", "AuthShield@2026"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/portal"));

        // GET /logout is no longer allowed (405 Method Not Allowed)
        mockMvc.perform(get("/logout"))
                .andExpect(status().isMethodNotAllowed());
    }

    @Test
    void sec05_and_sec07_piiMaskedInLoginAndProfileAndParentBlockedFromAssignmentSubmit() throws Exception {
        // Parent login with valid registered phone & OTP
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"portal\":\"PARENTS\",\"phone\":\"0912345678\",\"otp_code\":\"682419\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String loginJson = loginRes.getResponse().getContentAsString();
        // Raw 12-digit CCCD must NOT leak in /api/auth/login response
        assertFalse(loginJson.contains("001079019822"), "Raw CCCD must never leak in login response");

        Map<String, Object> session = objectMapper.readValue(loginJson, new TypeReference<>() {});
        String parentJwt = String.valueOf(session.get("access_token"));

        // /api/auth/me/profile must return masked CCCD (0010****9822) and masked phone
        mockMvc.perform(get("/api/auth/me/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + parentJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.masked_identity_number").value("0010****9822"))
                .andExpect(jsonPath("$.masked_telephone").value("091***5678"));

        // SEC-07: Parent attempting to submit homework via API must be blocked 403 PARENT_PORTAL_ACTION_FORBIDDEN
        mockMvc.perform(post("/api/v1/student/assignments/ASN-45/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + parentJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"file_name\":\"parent_bypass.pdf\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("PARENT_PORTAL_ACTION_FORBIDDEN"));
    }

    @Test
    void sec08_and_perf01_wormChainDetectsTimestampTamperingAndBoundsRingBuffer() {
        AuthShieldMockerEngine boundedEngine = new AuthShieldMockerEngine("Test-Secret-Key-TCVN11930-Level3-WORM", 32);
        for (int i = 0; i < 60; i++) {
            boundedEngine.appendWormLog("actor|pipe\"inject", "ADMIN", "S3", "PH2_ADMIN", "UC-ADM-01", "STRESS_APPEND", "audit_logs", "REC-" + i);
        }
        // PERF-01: Bounded ring buffer never exceeds maxEntries (32), yet verifies cleanly from anchor hash
        assertEquals(32, boundedEngine.getWormLogCount());
        assertTrue(boundedEngine.verifyWormChain(), "Bounded ring buffer must verify cleanly from anchor checkpoint");

        // SEC-08: Modifying createdAt by even 1 second MUST break verifyWormChain()
        List<AuthShieldMockerEngine.WormLogEntry> logs = boundedEngine.getWormLogs();
        AuthShieldMockerEngine.WormLogEntry target = logs.get(0);
        AuthShieldMockerEngine.WormLogEntry tampered = new AuthShieldMockerEngine.WormLogEntry(
                target.id(),
                target.actorUserId(),
                target.actorRole(),
                target.acrLevel(),
                target.subsystemCode(),
                target.useCaseCode(),
                target.actionType(),
                target.targetTable(),
                target.targetRecordId(),
                target.prevHmacHash(),
                target.entryHmacHash(),
                "1999-01-01T00:00:00Z" // Forged timestamp!
        );
        boundedEngine.replaceWormEntryForTamperTest(target.id(), tampered);
        assertFalse(boundedEngine.verifyWormChain(), "Tampering with createdAt must immediately invalidate WORM HMAC chain!");
    }
}
