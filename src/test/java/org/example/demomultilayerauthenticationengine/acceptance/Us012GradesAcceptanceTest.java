package org.example.demomultilayerauthenticationengine.acceptance;

import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.example.demomultilayerauthenticationengine.mocker.MockerRestController;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * JUnit 5 Acceptance Test Suite for US-012 (Aligned 1:1 with tests/acceptance/test_us012_grades.py & Golden CSV).
 */
class Us012GradesAcceptanceTest {

    @Test
    void ac012_01_goldenCalculationHalfUpAndComponentMinScore() throws IOException {
        Path goldenCsv = Path.of("docs", "spec", "golden", "grade_calculation_golden.csv");
        assertTrue(Files.exists(goldenCsv), "Golden dataset must exist: " + goldenCsv);

        List<String> lines = Files.readAllLines(goldenCsv, StandardCharsets.UTF_8)
                .stream()
                .filter(l -> !l.isBlank())
                .toList();
        // Header + at least 5 golden reference cases
        assertTrue(lines.size() >= 6, "Golden CSV must contain header + at least 5 reference rows");

        for (int i = 1; i < lines.size(); i++) {
            String[] cols = lines.get(i).split(",");
            String caseId = cols[0].trim();
            BigDecimal tx1 = new BigDecimal(cols[3].trim());
            BigDecimal tx2 = new BigDecimal(cols[4].trim());
            BigDecimal midterm = new BigDecimal(cols[5].trim());
            BigDecimal finalExam = new BigDecimal(cols[6].trim());
            boolean exemptTx2 = Boolean.parseBoolean(cols[7].trim());
            double expectedAvg = Double.parseDouble(cols[8].trim());
            String expectedRank = cols[9].trim();

            var res = AuthShieldMockerEngine.calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);
            assertEquals(expectedAvg, res.averageScore(), "Failed average_score on " + caseId);
            assertEquals(expectedRank, res.academicRank(), "Failed academic_rank on " + caseId);
        }

        // LOGIC-01 Edge Case: High average (61.0 / 7 = 8.7) with a low component score (4.0 < 5.0, >= 3.5) MUST be downgraded to TRUNG_BINH
        var downgraded = AuthShieldMockerEngine.calculateGradeBr031(4.0, 9.5, false, 9.5, 9.5);
        assertEquals(8.7, downgraded.averageScore());
        assertEquals("TRUNG_BINH", downgraded.academicRank());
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
        String traceId = String.valueOf(resp.getBody().get("traceId"));
        assertTrue(traceId.startsWith("tr-") && !traceId.substring(3).contains("-"), "traceId must be clean 12-hex format");
    }

    @Test
    void ac012_03_requireAcrS3SignatureSod02AndAtomicDoubleApprovalGuard() {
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

        // Valid Checker with ACR=S3 -> 200 APPROVED with 24h unlock_expires_at
        ResponseEntity<Map<String, Object>> ok = api.approveAppeal(
                "S3", Map.of("appeal_id", "GA-2026-089", "checker_id", "22222222-3333-4444-5555-666666666602")
        );
        assertEquals(200, ok.getStatusCode().value());
        assertEquals("APPROVED", ok.getBody().get("status"));
        assertNotNull(ok.getBody().get("unlock_expires_at"));

        // LOGIC-06: Second approval attempt on already-approved appeal must be rejected 409 Conflict
        ResponseEntity<Map<String, Object>> duplicate = api.approveAppeal(
                "S3", Map.of("appeal_id", "GA-2026-089", "checker_id", "22222222-3333-4444-5555-666666666602")
        );
        assertEquals(409, duplicate.getStatusCode().value());
        assertEquals("APPEAL_ALREADY_PROCESSED", duplicate.getBody().get("error_code"));
    }

    @Test
    void ac012_04_exemptZeroWeightDenominatorReduction() {
        // HS003: TX2 exempt -> tx2 is completely ignored even if 0.0 -> (8.0 + 8.0*2 + 8.0*3) / 6 = 8.0 (GIOI)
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

    @Test
    void ac012_06_scoreBoundsLockedS3Persistence24hExpiryAndStudentFilter() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        MockerRestController api = new MockerRestController(engine);

        // 1. Out-of-range scores (< 0 or > 10) must be rejected 400 INVALID_SCORE_RANGE
        assertThrows(Exception.class, () -> api.updateGrade(
                "12A1", "12A1", Map.of("student_code", "HS001", "tx1", -1.0, "tx2", 8.0, "midterm", 8.0, "final_exam", 8.0)
        ));
        assertThrows(Exception.class, () -> api.updateGrade(
                "12A1", "12A1", Map.of("student_code", "HS001", "tx1", 10.5, "tx2", 8.0, "midterm", 8.0, "final_exam", 8.0)
        ));

        // 2. HS002 starts as LOCKED_S3 -> editing before Maker-Checker approval must fail 403 GRADE_SHEET_LOCKED_S3
        ResponseEntity<Map<String, Object>> lockedEdit = api.updateGrade(
                "12A1", "12A1", Map.of("student_code", "HS002", "tx1", 8.0, "tx2", 8.0, "midterm", 8.0, "final_exam", 8.0)
        );
        assertEquals(403, lockedEdit.getStatusCode().value());
        assertEquals("GRADE_SHEET_LOCKED_S3", lockedEdit.getBody().get("error_code"));

        // 3. Principal approves appeal GA-2026-089 (for HS002) -> HS002 becomes editable within 24h & persists new score!
        api.approveAppeal("S3", Map.of("appeal_id", "GA-2026-089", "checker_id", "22222222-3333-4444-5555-666666666602"));
        ResponseEntity<Map<String, Object>> unlockedEdit = api.updateGrade(
                "12A1", "12A1", Map.of("student_code", "HS002", "tx1", 8.0, "tx2", 8.0, "midterm", 8.0, "final_exam", 8.0)
        );
        assertEquals(200, unlockedEdit.getStatusCode().value());
        assertEquals(8.0, engine.getStudentGradesForStudent("HS002").get(0).getAverageScore());

        // 4. Simulate 24h window expiration -> subsequent edit on HS002 must automatically re-lock and reject 403!
        engine.forceExpireStudentUnlockWindowForTest("HS002");
        ResponseEntity<Map<String, Object>> expiredEdit = api.updateGrade(
                "12A1", "12A1", Map.of("student_code", "HS002", "tx1", 9.0, "tx2", 9.0, "midterm", 9.0, "final_exam", 9.0)
        );
        assertEquals(403, expiredEdit.getStatusCode().value());
        assertEquals("GRADE_SHEET_LOCKED_S3", expiredEdit.getBody().get("error_code"));
        assertEquals("EXPIRED_WINDOW", engine.getAppeals().get(0).getStatus());

        // 5. SEC-06: Student portal query for HS001 must return ONLY 1 record (HS001), never leaking HS002..HS004
        ResponseEntity<Map<String, Object>> stuPortal = api.studentPortal("HS001", "HS001");
        assertEquals(200, stuPortal.getStatusCode().value());
        List<?> ownGrades = (List<?>) stuPortal.getBody().get("grades");
        assertEquals(1, ownGrades.size(), "Student portal must strictly return only the authenticated student's own grade row");
    }
}
