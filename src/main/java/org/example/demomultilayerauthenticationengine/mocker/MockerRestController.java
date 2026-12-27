package org.example.demomultilayerauthenticationengine.mocker;

import org.example.demomultilayerauthenticationengine.core.service.CoreBackendService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
public class MockerRestController {

    private final AuthShieldMockerEngine engine;
    private final CoreBackendService coreService;

    public MockerRestController(AuthShieldMockerEngine engine) {
        this(engine, null);
    }

    @Autowired
    public MockerRestController(AuthShieldMockerEngine engine,
                                @Autowired(required = false) CoreBackendService coreService) {
        this.engine = engine;
        this.coreService = coreService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
            "status", "UP",
            "engine", "AuthShield-LMS Java Contract Mocker V2.1",
            "worm_chain_valid", engine.verifyWormChain(),
            "accounts", engine.getAllAccounts().size()
        );
    }

    @PostMapping("/auth/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String username = body.getOrDefault("username", "");
        String password = body.getOrDefault("password", "");
        if ("wrong_lockout".equals(password)) {
            engine.appendWormLog(username, "ANON", "S0", "PH1_AUTH", "UC-01", "PROGRESSIVE_LOCKOUT_423", "users", username);
            return ResponseEntity.status(HttpStatus.LOCKED).body(
                engine.buildProblemDetail(423, "Account Temporarily Locked (Progressive Lockout)",
                    "Tài khoản '" + username + "' bị khóa tạm 15 phút sau 5 lần nhập sai mật khẩu.", "ACCOUNT_LOCKED_423")
            );
        }
        AuthShieldMockerEngine.UserAccount acc = engine.getAccount(username);
        if (acc == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                engine.buildProblemDetail(401, "Invalid Credentials", "Không tìm thấy tài khoản '" + username + "'.", "INVALID_CREDENTIALS")
            );
        }
        String sessionId = null;
        if (coreService != null) {
            var ses = coreService.createAuthSession(acc);
            sessionId = ses.getSessionId();
            coreService.persistAuditLog(engine.appendWormLog(acc.userId(), acc.defaultScope(), acc.defaultAcr(), "PH1_AUTH", "UC-01", "LOGIN_SUCCESS", "core_auth_sessions", sessionId));
        }
        Map<String, Object> okBody = new LinkedHashMap<>();
        okBody.put("ok", true);
        okBody.put("user", acc);
        if (sessionId != null) okBody.put("session_id", sessionId);
        okBody.put("access_token", "eyJhbGciOiJSUzI1NiJ9." + acc.username() + "." + acc.defaultScope() + "." + acc.defaultAcr());
        return ResponseEntity.ok(okBody);
    }

    @PostMapping("/auth/switch-context")
    public ResponseEntity<Map<String, Object>> switchContext(@RequestBody Map<String, String> body) {
        String username = body.getOrDefault("username", "");
        String target = body.getOrDefault("target_workspace", "");
        AuthShieldMockerEngine.UserAccount acc = engine.getAccount(username);
        if (acc == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                engine.buildProblemDetail(401, "Unknown Account", "Tài khoản không tồn tại.", "UNKNOWN_ACCOUNT")
            );
        }
        String reqRole = "ROLE_" + target;
        if (!acc.roles().contains(reqRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                engine.buildProblemDetail(403, "Workspace Switch Denied (PEP Guard)",
                    "Tài khoản '" + username + "' không sở hữu quyền " + reqRole, "WORKSPACE_ROLE_MISSING")
            );
        }
        engine.appendWormLog(acc.userId(), target, acc.defaultAcr(), "PH1_AUTH", "UC-04", "WORKSPACE_SWITCH", "workspace_switch_logs", username);
        return ResponseEntity.ok(Map.of(
            "ok", true,
            "active_scope", target,
            "access_token", "eyJhbGciOiJSUzI1NiJ9." + username + "." + target + "." + acc.defaultAcr()
        ));
    }

    @PostMapping("/auth/step-up/s3")
    public ResponseEntity<Map<String, Object>> stepUpS3(@RequestBody Map<String, String> body) {
        String username = body.getOrDefault("username", "unknown");
        String targetAcr = body.getOrDefault("target_acr", "S3");
        String method = body.getOrDefault("method", "SOFT_HSM_S3");
        String sig = targetAcr + "-" + method + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        engine.appendWormLog(username, "STEP_UP", targetAcr, "PH1_AUTH", "UC-02", "STEP_UP_" + targetAcr + "_VERIFIED", "step_up_challenges", username);
        return ResponseEntity.ok(Map.of("ok", true, "current_acr", targetAcr, "s3_signature", sig));
    }

    @PutMapping("/v1/classes/{classId}/grades")
    public ResponseEntity<Map<String, Object>> updateGrade(
        @PathVariable String classId,
        @RequestHeader(value = "X-Assigned-Classes", required = false, defaultValue = "12A1,10A1") String assignedClassesHeader,
        @RequestBody Map<String, Object> body
    ) {
        List<String> assigned = Arrays.stream(assignedClassesHeader.split(","))
            .map(String::trim).filter(s -> !s.isEmpty()).toList();
        if (!assigned.contains(classId)) {
            engine.appendWormLog("teacher", "TEACHER", "S2", "PH3_TEACHING", "ANTI_IDOR_BLOCK", "ACCESS_DENIED_403", "exam_grade_sheets", classId);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                engine.buildProblemDetail(403, "Anti-IDOR Data Scope Blocked",
                    "Chặn Anti-IDOR: Giáo viên không được phân công giảng dạy lớp " + classId + "!", "UNIT_SCOPE_FORBIDDEN")
            );
        }
        double tx1 = ((Number) body.getOrDefault("tx1", 8.0)).doubleValue();
        double tx2 = ((Number) body.getOrDefault("tx2", 8.0)).doubleValue();
        boolean exemptTx2 = Boolean.TRUE.equals(body.get("exempt_tx2"));
        double midterm = ((Number) body.getOrDefault("midterm", 8.0)).doubleValue();
        double finalExam = ((Number) body.getOrDefault("final_exam", 8.0)).doubleValue();

        AuthShieldMockerEngine.GradeResult res = AuthShieldMockerEngine.calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);
        String studentCode = String.valueOf(body.getOrDefault("student_code", "HS001"));
        if (coreService != null) {
            coreService.saveOrUpdateGrade(classId, studentCode, tx1, tx2, exemptTx2, midterm, finalExam);
        }
        return ResponseEntity.ok(Map.of(
            "ok", true,
            "class_id", classId,
            "student_code", studentCode,
            "db_persisted", coreService != null,
            "average_score", res.averageScore(),
            "academic_rank", res.academicRank()
        ));
    }

    @PostMapping("/v1/board/appeals/approve")
    public ResponseEntity<Map<String, Object>> approveAppeal(
        @RequestHeader(value = "X-Auth-ACR", required = false, defaultValue = "S2") String acr,
        @RequestBody Map<String, String> body
    ) {
        if (!"S3".equals(acr)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                engine.buildProblemDetail(403, "Step-Up ACR=S3 Required",
                    "Phê duyệt mở khóa sửa điểm bắt buộc phải có chữ ký số ACR=S3.", "STEP_UP_S3_REQUIRED")
            );
        }
        String appealId = body.getOrDefault("appeal_id", "GA-2026-089");
        String checkerId = body.getOrDefault("checker_id", "");
        Optional<AuthShieldMockerEngine.GradeAppeal> opt = engine.getAppeals().stream()
            .filter(a -> a.appealCode.equals(appealId)).findFirst();
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(
                engine.buildProblemDetail(404, "Appeal Not Found", "Không tìm thấy đơn " + appealId, "APPEAL_NOT_FOUND")
            );
        }
        AuthShieldMockerEngine.GradeAppeal appeal = opt.get();
        if (appeal.makerId.equals(checkerId)) {
            engine.appendWormLog(checkerId, "BOARD", "S3", "PH4_EXAM", "SOD_02_BLOCK", "ACCESS_DENIED_403", "grade_appeals", appealId);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                engine.buildProblemDetail(403, "SoD-02 Violation: Maker Cannot Be Checker",
                    "Chặn SoD-02: Người lập đơn phúc khảo (Maker) không được phép tự phê duyệt (Checker)!", "SOD_02_SELF_APPROVAL_BLOCKED")
            );
        }
        appeal.status = "APPROVED";
        appeal.checkerId = checkerId;
        appeal.checkerS3Sig = "SIG-CHECKER-S3-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        var logEntry = engine.appendWormLog(checkerId, "BOARD", "S3", "PH4_EXAM", "UC-BRD-06", "UNLOCK_MAKER_CHECKER_24H", "grade_appeals", appealId);
        if (coreService != null) {
            coreService.persistApprovedAppeal(appeal);
            coreService.persistAuditLog(logEntry);
        }
        return ResponseEntity.ok(Map.of("ok", true, "appeal_code", appealId, "status", "APPROVED", "db_persisted", coreService != null, "checker_s3_sig", appeal.checkerS3Sig));
    }

    @GetMapping("/v1/student/portal")
    public ResponseEntity<Map<String, Object>> studentPortal(
        @RequestParam(defaultValue = "HS001") String studentCode,
        @RequestHeader(value = "X-Student-Code", required = false, defaultValue = "HS001") String tokenStudentCode
    ) {
        if (!tokenStudentCode.equals(studentCode)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                engine.buildProblemDetail(403, "Anti-IDOR Student Scope Blocked",
                    "Chặn Anti-IDOR: Không được phép truy cập hồ sơ của học sinh " + studentCode + "!", "STUDENT_IDOR_FORBIDDEN")
            );
        }
        return ResponseEntity.ok(Map.of("ok", true, "student_code", studentCode, "grades", engine.getStudentGrades()));
    }

    @GetMapping("/v1/admin/worm-logs")
    public Map<String, Object> wormLogs() {
        return Map.of("chain_valid", engine.verifyWormChain(), "logs", engine.getWormLogs());
    }
}
