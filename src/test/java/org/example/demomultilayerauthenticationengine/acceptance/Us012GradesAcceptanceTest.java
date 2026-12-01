package org.example.demomultilayerauthenticationengine.acceptance;

import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.example.demomultilayerauthenticationengine.mocker.MockerRestController;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * JUnit 5 Acceptance Test Suite for US-012 (Java port of tests/acceptance/test_us012_grades.py).
 */
class Us012GradesAcceptanceTest {

    @Test
    void ac012_01_goldenCalculationHalfUp() {
        // HS001: (8.5 + 8.0 + 8.5*2 + 9.0*3) / 7 = 60.5 / 7 = 8.6428 -> 8.6 (GIOI)
        var r1 = AuthShieldMockerEngine.calculateGradeBr031(8.5, 8.0, false, 8.5, 9.0);
        assertEquals(8.6, r1.averageScore());
        assertEquals("GIOI", r1.academicRank());

        // HS002: (7.5 + 7.0 + 6.5*2 + 6.5*3) / 7 = 47.0 / 7 = 6.714 -> 6.7 (KHA)
        var r2 = AuthShieldMockerEngine.calculateGradeBr031(7.5, 7.0, false, 6.5, 6.5);
        assertEquals(6.7, r2.averageScore());
        assertEquals("KHA", r2.academicRank());

        // HS004: (4.5 + 4.0 + 4.5*2 + 4.5*3) / 7 = 31.0 / 7 = 4.428 -> 4.4 (YEU)
        var r4 = AuthShieldMockerEngine.calculateGradeBr031(4.5, 4.0, false, 4.5, 4.5);
        assertEquals(4.4, r4.averageScore());
        assertEquals("YEU", r4.academicRank());
    }

    @Test
    void ac012_02_antiIdorUnitScopeBlockedWithTraceId() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        MockerRestController api = new MockerRestController(engine);

        ResponseEntity<Map<String, Object>> resp = api.updateGrade(
            "10A2", "10A1", Map.of("tx1", 8.0, "tx2", 8.0, "midterm", 8.0, "final_exam", 8.0)
        );
        assertEquals(403, resp.getStatusCode().value());
        assertNotNull(resp.getBody());
        assertEquals("UNIT_SCOPE_FORBIDDEN", resp.getBody().get("error_code"));
        assertNotNull(resp.getBody().get("traceId"));
    }

    @Test
    void ac012_03_requireAcrS3SignatureAndSod02() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        MockerRestController api = new MockerRestController(engine);

        // Missing ACR=S3 -> 403
        ResponseEntity<Map<String, Object>> noS3 = api.approveAppeal(
            "S2", Map.of("appeal_id", "GA-2026-089", "checker_id", "22222222-3333-4444-5555-666666666602")
        );
        assertEquals(403, noS3.getStatusCode().value());
        assertEquals("STEP_UP_S3_REQUIRED", noS3.getBody().get("error_code"));

        // Self-approval (Maker == Checker) -> 403 SoD-02
        ResponseEntity<Map<String, Object>> selfApprove = api.approveAppeal(
            "S3", Map.of("appeal_id", "GA-2026-089", "checker_id", "8f14e45f-ceea-467a-a830-15b3a7490101")
        );
        assertEquals(403, selfApprove.getStatusCode().value());
        assertEquals("SOD_02_SELF_APPROVAL_BLOCKED", selfApprove.getBody().get("error_code"));

        // Valid Checker with ACR=S3 -> 200 APPROVED
        ResponseEntity<Map<String, Object>> ok = api.approveAppeal(
            "S3", Map.of("appeal_id", "GA-2026-089", "checker_id", "22222222-3333-4444-5555-666666666602")
        );
        assertEquals(200, ok.getStatusCode().value());
        assertEquals("APPROVED", ok.getBody().get("status"));
    }

    @Test
    void ac012_04_exemptZeroWeightDenominatorReduction() {
        // HS003: TX2 exempt -> (8.0 + 0 + 8.0*2 + 8.0*3) / 6 = 48.0 / 6 = 8.0 (GIOI)
        var r = AuthShieldMockerEngine.calculateGradeBr031(8.0, 0.0, true, 8.0, 8.0);
        assertEquals(8.0, r.averageScore());
        assertEquals("GIOI", r.academicRank());
    }

    @Test
    void ac012_05_wormHmacChainIntegrity() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        engine.appendWormLog("u1", "TEACHER", "S3", "PH4_EXAM", "UC-TCH-07", "LOCK_S3", "exam_grade_sheets", "GS-1");
        assertTrue(engine.verifyWormChain());
        assertTrue(engine.getWormLogs().size() >= 3);
    }
}
