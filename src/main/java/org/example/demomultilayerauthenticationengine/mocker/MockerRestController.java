package org.example.demomultilayerauthenticationengine.mocker;

import org.example.demomultilayerauthenticationengine.dto.ApiDtos;
import org.example.demomultilayerauthenticationengine.exception.AuthShieldException;
import org.example.demomultilayerauthenticationengine.security.JwtTokenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * CLEAN-02 / SEC-03 / SEC-04 / SEC-05 / SEC-07:
 * Thin REST Controller delegating domain rules to AuthShieldMockerEngine & enforcing JWT AuthPrincipal.
 */
@RestController
@RequestMapping("/api")
public class MockerRestController {

    private final AuthShieldMockerEngine engine;
    private final JwtTokenService jwtTokenService;

    /**
     * Convenience constructor preserving 100% compatibility with direct JUnit instantiation in Us012GradesAcceptanceTest.
     */
    public MockerRestController(AuthShieldMockerEngine engine) {
        this(engine, new JwtTokenService("AuthShield-ZeroTrust-HS256-Signing-Key-2026-TCVN11930-L3"));
    }

    @Autowired
    public MockerRestController(AuthShieldMockerEngine engine, JwtTokenService jwtTokenService) {
        this.engine = engine;
        this.jwtTokenService = jwtTokenService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        // PERF-02: O(1) cached integrity read instead of O(N) full chain re-hashing on healthcheck
        return Map.of(
                "status", "UP",
                "engine", "AuthShield-LMS Java Zero-Trust Engine V2.1",
                "worm_chain_valid", engine.isCachedWormChainValid(),
                "worm_entries_retained", engine.getWormLogCount(),
                "accounts", engine.getAllAccounts().size()
        );
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String portal = body.getOrDefault("portal", "STAFF_STUDENT");
        AuthShieldMockerEngine.UserAccount acc;
        if ("PARENTS".equalsIgnoreCase(portal)) {
            acc = engine.authenticateParentOtp(body.get("phone"), body.get("otp_code"));
        } else {
            acc = engine.authenticateStaffOrStudent(body.get("username"), body.get("password"));
        }
        return ResponseEntity.ok(toSessionResponse(acc, acc.defaultScope(), acc.defaultAcr()));
    }

    @GetMapping("/auth/me/profile")
    public ResponseEntity<ApiDtos.MaskedUserProfileResponse> myProfile() {
        JwtTokenService.AuthPrincipal principal = requireJwtPrincipal();
        return ResponseEntity.ok(
                engine.getMaskedProfile(principal.username(), principal.activeScope(), principal.currentAcr())
        );
    }

    @PostMapping("/auth/switch-context")
    public ResponseEntity<?> switchContext(@RequestBody Map<String, String> body) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        String username = principal != null ? principal.username() : body.getOrDefault("username", "");
        String currentAcr = principal != null ? principal.currentAcr() : "S2";
        String target = body.getOrDefault("target_workspace", "");

        AuthShieldMockerEngine.UserAccount acc = engine.validateWorkspaceSwitch(username, target);
        String resolvedTarget = target.trim().toUpperCase(Locale.ROOT);
        return ResponseEntity.ok(toSessionResponse(acc, resolvedTarget, currentAcr));
    }

    @PostMapping("/auth/step-up/s3")
    public ResponseEntity<ApiDtos.StepUpResponse> stepUpS3(@RequestBody Map<String, String> body) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        String username = principal != null ? principal.username() : body.getOrDefault("username", "");
        String activeScope = principal != null ? principal.activeScope() : "TEACHER";

        String targetAcr = body.getOrDefault("target_acr", "S3").trim().toUpperCase(Locale.ROOT);
        String method = body.getOrDefault("method", "SOFT_HSM_S3");
        String pinOrPasskey = body.get("pin_or_passkey");
        String actionContext = body.getOrDefault("action_context", "STEP_UP_S3");

        String sig = engine.verifyStepUpAndSign(username, activeScope, targetAcr, method, pinOrPasskey, actionContext);
        AuthShieldMockerEngine.UserAccount acc = engine.getAccount(username);
        String upgradedToken = jwtTokenService.issueToken(
                acc.userId(), acc.username(), acc.roles(), activeScope, targetAcr,
                acc.assignedClasses(), acc.homeroomClass(), acc.loginPortal(), acc.linkedStudentCode()
        );
        String expiresAt = Instant.now().plusSeconds(900).toString();
        return ResponseEntity.ok(new ApiDtos.StepUpResponse(true, targetAcr, sig, expiresAt, upgradedToken));
    }

    @PostMapping("/v1/grades/calculate")
    public ResponseEntity<Map<String, Object>> calculateGrade(@RequestBody Map<String, Object> body) {
        String studentCode = String.valueOf(body.getOrDefault("student_code", "HS001")).trim();
        String classId = String.valueOf(body.getOrDefault("class_id", "10A1")).trim();
        boolean exemptTx2 = parseExemptFlag(body.get("exempt_tx2"));

        var tx1 = AuthShieldMockerEngine.validateScoreDecimal(body.get("tx1"), "tx1", null);
        var tx2 = exemptTx2
                ? java.math.BigDecimal.ZERO
                : AuthShieldMockerEngine.validateScoreDecimal(body.get("tx2"), "tx2", java.math.BigDecimal.ZERO);
        var midterm = AuthShieldMockerEngine.validateScoreDecimal(body.get("midterm"), "midterm", null);
        var finalExam = AuthShieldMockerEngine.validateScoreDecimal(body.get("final_exam"), "final_exam", null);

        AuthShieldMockerEngine.GradeResult res =
                AuthShieldMockerEngine.calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("student_code", studentCode);
        resp.put("class_id", classId);
        resp.put("average_score", res.averageScore());
        resp.put("academic_rank", res.academicRank());
        resp.put("formula_version", "BR-031-SPEC-003");
        return ResponseEntity.ok(resp);
    }

    /**
     * Backward-compatible 3-arg overload for direct JUnit tests (defaults contract headers to TEACHER / S2).
     */
    public ResponseEntity<Map<String, Object>> updateGrade(
            String classId,
            String assignedClassesHeader,
            Map<String, Object> body
    ) {
        return updateGrade(classId, "S2", "TEACHER", assignedClassesHeader, body);
    }

    @PutMapping("/v1/classes/{classId}/grades")
    public ResponseEntity<Map<String, Object>> updateGrade(
            @PathVariable String classId,
            @RequestHeader(value = "X-Auth-ACR", required = false, defaultValue = "S2") String acrHeader,
            @RequestHeader(value = "X-Workspace-Context", required = false, defaultValue = "TEACHER") String workspaceHeader,
            @RequestHeader(value = "X-Assigned-Classes", required = false, defaultValue = "12A1,10A1") String assignedClassesHeader,
            @RequestBody Map<String, Object> body
    ) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        String actorId = principal != null ? principal.userId() : "teacher";
        String activeScope = principal != null ? principal.activeScope() : workspaceHeader;
        String effectiveAcr = principal != null ? principal.currentAcr() : acrHeader;
        List<String> assigned = principal != null
                ? principal.assignedClasses()
                : Arrays.stream(assignedClassesHeader.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();

        boolean exemptTx2 = parseExemptFlag(body.get("exempt_tx2"));
        var tx1 = AuthShieldMockerEngine.validateScoreDecimal(body.get("tx1"), "tx1", new java.math.BigDecimal("8.0"));
        var tx2 = exemptTx2
                ? java.math.BigDecimal.ZERO
                : AuthShieldMockerEngine.validateScoreDecimal(body.get("tx2"), "tx2", new java.math.BigDecimal("8.0"));
        var midterm = AuthShieldMockerEngine.validateScoreDecimal(body.get("midterm"), "midterm", new java.math.BigDecimal("8.0"));
        var finalExam = AuthShieldMockerEngine.validateScoreDecimal(body.get("final_exam"), "final_exam", new java.math.BigDecimal("8.0"));
        String studentCode = String.valueOf(body.getOrDefault("student_code", "HS001")).trim();

        try {
            Map<String, Object> resp = engine.updateStudentGradeAtomically(
                    actorId, activeScope, effectiveAcr, assigned, classId, studentCode,
                    tx1, tx2, exemptTx2, midterm, finalExam
            );
            return ResponseEntity.ok(resp);
        } catch (AuthShieldException ex) {
            return problemEntity(ex.getStatus(), ex.getTitle(), ex.getMessage(), ex.getErrorCode());
        }
    }

    @PostMapping("/v1/grades/approvals/{approvalId}/sign")
    public ResponseEntity<Map<String, Object>> signGradeChangeApproval(
            @PathVariable String approvalId,
            @RequestHeader(value = "X-Auth-ACR", required = false, defaultValue = "S2") String acrHeader
    ) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        if (principal != null && !principal.hasRole("ROLE_BOARD")) {
            return problemEntity(403, "Board Role Required",
                    "Chỉ Ban Giám hiệu (ROLE_BOARD) được ký số phê duyệt sửa điểm sau khóa sổ.", "BOARD_ROLE_REQUIRED");
        }
        String effectiveAcr = principal != null ? principal.currentAcr() : acrHeader;
        if (!"S3".equals(effectiveAcr)) {
            return problemEntity(403, "Step-Up ACR=S3 Required",
                    "Maker-Checker approval requires digital signature ACR=S3 (current: " + effectiveAcr + ").", "STEP_UP_S3_REQUIRED");
        }
        String actorId = principal != null ? principal.userId() : "board-checker";
        engine.appendWormLog(actorId, "BOARD", "S3", "PH4_EXAM", "AC-012-03", "SIGN_GRADE_APPROVAL_S3", "grade_appeals", approvalId);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("approval_id", approvalId);
        resp.put("status", "APPROVED");
        resp.put("acr_verified", "S3");
        resp.put("signed_at", Instant.now().toString());
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/v1/grades/lock-s3")
    public ResponseEntity<Map<String, Object>> lockGradeSheetApi(@RequestBody(required = false) Map<String, String> body) {
        JwtTokenService.AuthPrincipal principal = requireJwtPrincipal();
        String classId = body != null ? body.getOrDefault("class_id", "12A1") : "12A1";
        if (!principal.assignedClasses().contains(classId) && !principal.hasRole("ROLE_BOARD")) {
            return problemEntity(403, "Anti-IDOR Data Scope Blocked",
                    "Không có quyền ký khóa bảng điểm lớp " + classId + ".", "UNIT_SCOPE_FORBIDDEN");
        }
        engine.lockGradeSheetS3(principal.userId(), principal.activeScope(), principal.currentAcr(), classId);
        return ResponseEntity.ok(Map.of(
                "ok", true,
                "class_id", classId,
                "status", "LOCKED_S3",
                "locked_at", Instant.now().toString()
        ));
    }

    @PostMapping("/v1/board/appeals/approve")
    public ResponseEntity<Map<String, Object>> approveAppeal(
            @RequestHeader(value = "X-Auth-ACR", required = false, defaultValue = "S2") String acrHeader,
            @RequestBody Map<String, String> body
    ) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        if (principal != null && !principal.hasRole("ROLE_BOARD")) {
            return problemEntity(403, "Board Role Required",
                    "Chỉ thành viên Ban Giám hiệu (ROLE_BOARD) mới có quyền phê duyệt mở khóa sửa điểm.", "BOARD_ROLE_REQUIRED");
        }

        // SEC-04: Always take ACR & checkerId from cryptographically verified JWT when present!
        String effectiveAcr = principal != null ? principal.currentAcr() : acrHeader;
        String effectiveCheckerId = principal != null ? principal.userId() : body.getOrDefault("checker_id", "");
        String appealId = body.getOrDefault("appeal_id", "GA-2026-089");

        try {
            AuthShieldMockerEngine.GradeAppeal approved = engine.approveGradeAppealChecker(appealId, effectiveCheckerId, effectiveAcr);
            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("ok", true);
            resp.put("appeal_code", approved.getAppealCode());
            resp.put("student_code", approved.getStudentCode());
            resp.put("status", approved.getStatus());
            resp.put("checker_s3_sig", approved.getCheckerS3Sig());
            resp.put("unlock_expires_at", approved.getUnlockExpiresAt().toString());
            return ResponseEntity.ok(resp);
        } catch (AuthShieldException ex) {
            return problemEntity(ex.getStatus(), ex.getTitle(), ex.getMessage(), ex.getErrorCode());
        }
    }

    @GetMapping("/v1/student/portal")
    public ResponseEntity<Map<String, Object>> studentPortal(
            @RequestParam(defaultValue = "HS001") String studentCode,
            @RequestHeader(value = "X-Student-Code", required = false, defaultValue = "HS001") String tokenStudentCodeHeader
    ) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        String allowedStudentCode = principal != null
                ? (principal.linkedStudentCode() == null ? "" : principal.linkedStudentCode())
                : tokenStudentCodeHeader;

        if (!allowedStudentCode.equals(studentCode)) {
            String actor = principal != null ? principal.userId() : allowedStudentCode;
            engine.appendWormLog(actor, "STUDENT", "S1", "PH5_LMS_FIN", "UC-STU-01", "STUDENT_IDOR_BLOCKED_403", "student_profiles", studentCode);
            return problemEntity(403, "Anti-IDOR Student Scope Blocked",
                    "Chặn Anti-IDOR: Không được phép truy cập hồ sơ của học sinh " + studentCode + "!", "STUDENT_IDOR_FORBIDDEN");
        }

        // SEC-06: Return ONLY the authenticated student's own grade row, never the entire class list
        return ResponseEntity.ok(Map.of(
                "ok", true,
                "student_code", studentCode,
                "grades", engine.getStudentGradesForStudent(studentCode)
        ));
    }

    @PostMapping("/v1/student/assignments/{assignmentId}/submit")
    public ResponseEntity<Map<String, Object>> submitAssignment(
            @PathVariable String assignmentId,
            @RequestBody(required = false) Map<String, String> body
    ) {
        JwtTokenService.AuthPrincipal principal = requireJwtPrincipal();
        String fileName = body == null ? null : body.get("file_name");
        return ResponseEntity.ok(
                engine.submitStudentAssignment(principal.userId(), principal.isParentPortal(), assignmentId, fileName)
        );
    }

    @GetMapping("/v1/admin/overview")
    public Map<String, Object> adminOverview() {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        if (principal != null && !principal.hasRole("ROLE_ADMIN")) {
            throw new AuthShieldException(403, "Admin Privilege Required",
                    "Chỉ ROLE_ADMIN được phép xem tổng quan quản trị hệ thống.", "ADMIN_ROLE_REQUIRED");
        }
        return Map.of(
                "ok", true,
                "active_academic_year", "2026-2027",
                "active_semester", "HK1",
                "total_accounts", engine.getAllAccounts().size(),
                "worm_chain_valid", engine.isCachedWormChainValid(),
                "worm_total_retained", engine.getWormLogCount(),
                "sod_01_grade_isolation", true
        );
    }

    @GetMapping("/v1/board/statistics")
    public Map<String, Object> boardStatistics() {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        if (principal != null && !principal.hasRole("ROLE_BOARD")) {
            throw new AuthShieldException(403, "Board Privilege Required",
                    "Chỉ Ban Giám hiệu (ROLE_BOARD) được xem thống kê điều hành toàn trường.", "BOARD_ROLE_REQUIRED");
        }
        long pendingAppeals = engine.getAppeals().stream()
                .filter(a -> "PENDING_APPROVAL".equals(a.getStatus()))
                .count();
        return Map.of(
                "ok", true,
                "total_students_kpi", 1240,
                "attendance_rate_pct", 98.4,
                "locked_s3_sheets_ratio", "86/90",
                "pending_appeals_count", pendingAppeals,
                "appeals", engine.getAppeals()
        );
    }

    @GetMapping({"/v1/admin/worm-logs", "/v1/admin/audit-logs"})
    public Map<String, Object> wormLogs(@RequestParam(defaultValue = "false") boolean verify) {
        JwtTokenService.AuthPrincipal principal = currentPrincipalOrNull();
        if (principal != null && !principal.hasRole("ROLE_ADMIN")) {
            throw new AuthShieldException(
                    403,
                    "Admin Privilege Required",
                    "Chỉ Quản trị viên hệ thống (ROLE_ADMIN) mới được phép truy xuất kho Nhật ký Kiểm toán WORM (SoD-03).",
                    "ADMIN_ROLE_REQUIRED"
            );
        }
        boolean chainValid = verify ? engine.verifyWormChain() : engine.isCachedWormChainValid();
        List<AuthShieldMockerEngine.WormLogEntry> logs = engine.getWormLogs();
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("chain_valid", chainValid);
        resp.put("verified_full_chain", verify);
        resp.put("total_retained", engine.getWormLogCount());
        resp.put("total_entries", logs.size());
        resp.put("entries", logs);
        resp.put("logs", logs);
        return resp;
    }

    private ApiDtos.AuthSessionResponse toSessionResponse(
            AuthShieldMockerEngine.UserAccount acc,
            String activeScope,
            String currentAcr
    ) {
        String signedJwt = jwtTokenService.issueToken(
                acc.userId(),
                acc.username(),
                acc.roles(),
                activeScope,
                currentAcr,
                acc.assignedClasses(),
                acc.homeroomClass(),
                acc.loginPortal(),
                acc.linkedStudentCode()
        );
        String teacherType = acc.roles().contains("ROLE_TEACHER")
                ? ("gv_thinh_giang_01".equals(acc.username()) ? "VISITING" : "REGULAR")
                : null;
        return new ApiDtos.AuthSessionResponse(
                true,
                acc.userId(),
                acc.username(),
                acc.fullName(),
                acc.roles(),
                activeScope,
                currentAcr,
                acc.assignedClasses(),
                acc.homeroomClass(),
                teacherType,
                acc.loginPortal(),
                acc.linkedStudentCode(),
                signedJwt
        );
    }

    private JwtTokenService.AuthPrincipal currentPrincipalOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof JwtTokenService.AuthPrincipal p) {
            return p;
        }
        return null;
    }

    private JwtTokenService.AuthPrincipal requireJwtPrincipal() {
        JwtTokenService.AuthPrincipal p = currentPrincipalOrNull();
        if (p == null) {
            throw new AuthShieldException(401, "Unauthorized", "Yêu cầu Bearer JWT hợp lệ.", "MISSING_BEARER_TOKEN");
        }
        return p;
    }

    private boolean parseExemptFlag(Object raw) {
        if (raw instanceof Boolean b) {
            return b;
        }
        if (raw == null) {
            return false;
        }
        return "true".equalsIgnoreCase(String.valueOf(raw).trim());
    }

    private ResponseEntity<Map<String, Object>> problemEntity(int status, String title, String detail, String errorCode) {
        return ResponseEntity
                .status(status)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(engine.buildProblemDetail(status, title, detail, errorCode));
    }
}
