package org.example.demomultilayerauthenticationengine.core.controller;

import org.example.demomultilayerauthenticationengine.core.entity.*;
import org.example.demomultilayerauthenticationengine.core.service.CoreBackendService;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/core")
public class CoreBackendRestController {

    private final CoreBackendService coreService;
    private final AuthShieldMockerEngine engine;

    public CoreBackendRestController(CoreBackendService coreService, AuthShieldMockerEngine engine) {
        this.coreService = coreService;
        this.engine = engine;
    }

    // === NHÓM A: SỔ ĐIỂM, KHÓA SỔ S3 & PHÚC KHẢO ===
    @GetMapping("/grades")
    public Map<String, Object> listGrades(@RequestParam(defaultValue = "ALL") String classId) {
        List<CoreGradeRecordEntity> items = coreService.listGrades(classId);
        return Map.of("ok", true, "db_persisted", true, "count", items.size(), "items", items);
    }

    @PostMapping("/grades/{classId}/lock-s3")
    public ResponseEntity<Map<String, Object>> lockGradesS3(
        @PathVariable String classId,
        @RequestHeader(value = "X-Auth-ACR", defaultValue = "S2") String acr,
        @RequestBody(required = false) Map<String, String> body
    ) {
        if (!"S3".equals(acr)) {
            return ResponseEntity.status(403).body(Map.of(
                "ok", false, "error_code", "STEP_UP_S3_REQUIRED",
                "detail", "Khóa sổ điểm bộ môn bắt buộc chữ ký số ACR=S3!"
            ));
        }
        String actor = body != null ? body.getOrDefault("actor", "gv_kiem_pho_ht_01") : "gv_kiem_pho_ht_01";
        var updated = coreService.lockClassGradesS3(classId, actor);
        return ResponseEntity.ok(Map.of("ok", true, "class_id", classId, "locked_count", updated.size(), "items", updated));
    }

    @GetMapping("/appeals")
    public Map<String, Object> listAppeals() {
        var items = coreService.listAppeals();
        return Map.of("ok", true, "count", items.size(), "items", items);
    }

    @PostMapping("/appeals")
    public CoreGradeAppealEntity createAppeal(@RequestBody Map<String, Object> body) {
        return coreService.createAppeal(
            String.valueOf(body.getOrDefault("class_id", "12A1")),
            String.valueOf(body.getOrDefault("student_code", "HS002")),
            String.valueOf(body.getOrDefault("student_name", "Trần Minh Châu")),
            ((Number) body.getOrDefault("old_score", 6.5)).doubleValue(),
            ((Number) body.getOrDefault("proposed_new_score", 8.0)).doubleValue(),
            String.valueOf(body.getOrDefault("reason", "Đề nghị phúc khảo bài thi")),
            String.valueOf(body.getOrDefault("maker_id", "8f14e45f-ceea-467a-a830-15b3a7490101")),
            String.valueOf(body.getOrDefault("maker_username", "gv_kiem_pho_ht_01"))
        );
    }

    // === NHÓM B: ĐIỂM DANH, ĐƠN XIN NGHỈ, BÀI TẬP LMS & HỌC PHÍ VNPAY ===
    @GetMapping("/attendance")
    public Map<String, Object> listAttendance(@RequestParam(required = false) String classId,
                                              @RequestParam(required = false) String studentCode) {
        var items = coreService.listAttendance(classId, studentCode);
        return Map.of("ok", true, "count", items.size(), "items", items);
    }

    @PostMapping("/attendance")
    public CoreAttendanceEntity recordAttendance(@RequestBody Map<String, Object> body) {
        return coreService.recordAttendance(
            String.valueOf(body.getOrDefault("class_id", "12A1")),
            String.valueOf(body.getOrDefault("student_code", "HS001")),
            String.valueOf(body.getOrDefault("student_name", "Nguyễn Hải An")),
            String.valueOf(body.getOrDefault("attendance_date", "2026-12-28")),
            ((Number) body.getOrDefault("period_number", 1)).intValue(),
            String.valueOf(body.getOrDefault("status", "PRESENT")),
            String.valueOf(body.getOrDefault("note", "")),
            String.valueOf(body.getOrDefault("recorded_by", "gv_kiem_pho_ht_01"))
        );
    }

    @GetMapping("/leave-requests")
    public Map<String, Object> listLeaveRequests(@RequestParam(required = false) String studentCode) {
        var items = coreService.listLeaveRequests(studentCode);
        return Map.of("ok", true, "count", items.size(), "items", items);
    }

    @PostMapping("/leave-requests")
    public CoreLeaveRequestEntity createLeaveRequest(@RequestBody Map<String, String> body) {
        return coreService.createLeaveRequest(
            body.getOrDefault("student_code", "HS001"),
            body.getOrDefault("student_name", "Nguyễn Hải An"),
            body.getOrDefault("class_id", "12A1"),
            body.getOrDefault("from_date", "2026-12-29"),
            body.getOrDefault("to_date", "2026-12-29"),
            body.getOrDefault("reason", "Xin nghỉ phép có lý do")
        );
    }

    @PostMapping("/leave-requests/{id}/review")
    public ResponseEntity<Object> reviewLeaveRequest(@PathVariable String id, @RequestBody Map<String, String> body) {
        var updated = coreService.reviewLeaveRequest(
            id,
            body.getOrDefault("status", "APPROVED"),
            body.getOrDefault("reviewer", "gv_kiem_pho_ht_01")
        );
        return updated == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(updated);
    }

    @GetMapping("/lms/submissions")
    public Map<String, Object> listSubmissions(@RequestParam(defaultValue = "HS001") String studentCode) {
        var items = coreService.listSubmissions(studentCode);
        return Map.of("ok", true, "count", items.size(), "items", items);
    }

    @PostMapping("/lms/submissions")
    public ResponseEntity<Map<String, Object>> submitLms(@RequestBody Map<String, Object> body) {
        Map<String, Object> res = coreService.submitLmsAssignment(
            String.valueOf(body.getOrDefault("assignment_code", "ASM-TOAN12-01")),
            String.valueOf(body.getOrDefault("assignment_title", "Bài tập Tích phân từng phần")),
            String.valueOf(body.getOrDefault("student_code", "HS001")),
            String.valueOf(body.getOrDefault("student_name", "Nguyễn Hải An")),
            Boolean.TRUE.equals(body.get("is_late")),
            ((Number) body.getOrDefault("raw_score", 9.0)).doubleValue()
        );
        int status = ((Number) res.getOrDefault("status", 200)).intValue();
        return ResponseEntity.status(status).body(res);
    }

    @GetMapping("/tuition")
    public Map<String, Object> listTuition(@RequestParam(defaultValue = "ALL") String studentCode) {
        var items = coreService.listTuitionInvoices(studentCode);
        return Map.of("ok", true, "count", items.size(), "items", items);
    }

    @PostMapping("/tuition/{invoiceCode}/pay")
    public ResponseEntity<Map<String, Object>> payTuition(
        @PathVariable String invoiceCode,
        @RequestHeader(value = "X-Auth-ACR", defaultValue = "S1") String acr,
        @RequestBody(required = false) Map<String, String> body
    ) {
        String method = body != null ? body.getOrDefault("payment_method", "VNPAY") : "VNPAY";
        String actor = body != null ? body.getOrDefault("actor", "hs_nguyen_an_12a1") : "hs_nguyen_an_12a1";
        Map<String, Object> res = coreService.payTuitionInvoice(invoiceCode, method, acr, actor);
        int status = ((Number) res.getOrDefault("status", 200)).intValue();
        return ResponseEntity.status(status).body(res);
    }

    // === NHÓM C: AUTH SESSIONS & WORM AUDIT LOGS ===
    @GetMapping("/sessions")
    public Map<String, Object> listSessions(@RequestParam(required = false) String username) {
        var items = coreService.listSessions(username);
        return Map.of("ok", true, "count", items.size(), "items", items);
    }

    @PostMapping("/sessions/{sessionId}/revoke")
    public ResponseEntity<Object> revokeSession(@PathVariable String sessionId) {
        var updated = coreService.revokeSession(sessionId);
        return updated == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(updated);
    }

    @GetMapping("/audit-logs")
    public Map<String, Object> listAuditLogs() {
        var items = coreService.listAuditLogs();
        return Map.of("ok", true, "worm_chain_valid", engine.verifyWormChain(), "count", items.size(), "items", items);
    }
}
