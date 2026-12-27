package org.example.demomultilayerauthenticationengine.core.service;

import jakarta.annotation.PostConstruct;
import org.example.demomultilayerauthenticationengine.core.entity.*;
import org.example.demomultilayerauthenticationengine.core.repository.*;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;

@Service
public class CoreBackendService {

    private final AuthShieldMockerEngine engine;
    private final CoreGradeRecordRepository gradeRepo;
    private final CoreGradeAppealRepository appealRepo;
    private final CoreAttendanceRepository attendanceRepo;
    private final CoreLeaveRequestRepository leaveRepo;
    private final CoreLmsSubmissionRepository submissionRepo;
    private final CoreTuitionInvoiceRepository tuitionRepo;
    private final CoreAuthSessionRepository sessionRepo;
    private final CoreWormAuditLogRepository auditRepo;

    public CoreBackendService(AuthShieldMockerEngine engine,
                              CoreGradeRecordRepository gradeRepo,
                              CoreGradeAppealRepository appealRepo,
                              CoreAttendanceRepository attendanceRepo,
                              CoreLeaveRequestRepository leaveRepo,
                              CoreLmsSubmissionRepository submissionRepo,
                              CoreTuitionInvoiceRepository tuitionRepo,
                              CoreAuthSessionRepository sessionRepo,
                              CoreWormAuditLogRepository auditRepo) {
        this.engine = engine;
        this.gradeRepo = gradeRepo;
        this.appealRepo = appealRepo;
        this.attendanceRepo = attendanceRepo;
        this.leaveRepo = leaveRepo;
        this.submissionRepo = submissionRepo;
        this.tuitionRepo = tuitionRepo;
        this.sessionRepo = sessionRepo;
        this.auditRepo = auditRepo;
    }

    @PostConstruct
    public void seedCoreTablesIfEmpty() {
        String now = Instant.now().toString();

        // Nhóm A: Sổ điểm & Đơn phúc khảo
        if (gradeRepo.count() == 0) {
            for (AuthShieldMockerEngine.StudentGrade g : engine.getStudentGrades()) {
                gradeRepo.save(new CoreGradeRecordEntity(
                    g.studentCode, g.studentId, "12A1", g.fullName,
                    g.tx1, g.tx2, g.exemptTx2, g.midterm, g.finalExam,
                    g.averageScore, g.academicRank, g.conductGrade,
                    g.attendancePresent, g.status, now
                ));
            }
        }
        if (appealRepo.count() == 0) {
            for (AuthShieldMockerEngine.GradeAppeal a : engine.getAppeals()) {
                appealRepo.save(new CoreGradeAppealEntity(
                    a.appealCode, a.gradeSheetId, a.classId, a.studentCode, a.studentName,
                    a.oldScore, a.proposedNewScore, a.reason, a.makerId, a.makerUsername,
                    a.checkerId, a.checkerS3Sig, a.status, a.createdAt
                ));
            }
        }

        // Nhóm B: Điểm danh, Đơn xin nghỉ, Bài tập LMS & Học phí VNPAY
        if (attendanceRepo.count() == 0) {
            attendanceRepo.save(new CoreAttendanceEntity("ATT-2026-001", "12A1", "HS001", "Nguyễn Hải An", "2026-12-22", 1, "PRESENT", "Đúng giờ", "gv_kiem_pho_ht_01", now));
            attendanceRepo.save(new CoreAttendanceEntity("ATT-2026-002", "12A1", "HS002", "Trần Minh Châu", "2026-12-22", 1, "PRESENT", "Đúng giờ", "gv_kiem_pho_ht_01", now));
            attendanceRepo.save(new CoreAttendanceEntity("ATT-2026-003", "12A1", "HS004", "Phạm Hoàng Long", "2026-12-22", 1, "LATE", "Trễ 10 phút", "gv_kiem_pho_ht_01", now));
        }
        if (leaveRepo.count() == 0) {
            leaveRepo.save(new CoreLeaveRequestEntity("LR-2026-001", "HS003", "Lê Quốc Bảo", "12A1", "2026-12-23", "2026-12-23", "Khám sức khỏe định kỳ (có giấy hẹn bệnh viện)", "PENDING", null, now));
        }
        if (submissionRepo.count() == 0) {
            submissionRepo.save(new CoreLmsSubmissionEntity("SUB-2026-001", "ASM-TOAN12-01", "Bài tập Tích phân từng phần — Chương 3", "HS001", "Nguyễn Hải An", 1, 3, false, 9.0, 9.0, sha256("HS001-ASM-TOAN12-01-v1"), now));
        }
        if (tuitionRepo.count() == 0) {
            tuitionRepo.save(new CoreTuitionInvoiceEntity("INV-2026-HK1-HS001", "HS001", "Nguyễn Hải An", "2026-2027 HK1", 1500000L, "UNPAID", null, null, null, null));
            tuitionRepo.save(new CoreTuitionInvoiceEntity("INV-2026-HK1-HS002", "HS002", "Trần Minh Châu", "2026-2027 HK1", 1500000L, "PAID", "VNPAY", "EREC-VNPAY-2026-7701", sha256("INV-2026-HK1-HS002-PAID"), now));
        }

        // Nhóm C: WORM Audit Logs
        if (auditRepo.count() == 0) {
            for (AuthShieldMockerEngine.WormLogEntry log : engine.getWormLogs()) {
                persistAuditLog(log);
            }
        }
    }

    // === NHÓM A: SỔ ĐIỂM, KHÓA SỔ S3 & PHÚC KHẢO SoD-02 ===
    public List<CoreGradeRecordEntity> listGrades(String classId) {
        if (classId != null && !classId.isBlank() && !"ALL".equalsIgnoreCase(classId)) {
            return gradeRepo.findByClassIdOrderByStudentCodeAsc(classId);
        }
        return gradeRepo.findAllByOrderByStudentCodeAsc();
    }

    public CoreGradeRecordEntity saveOrUpdateGrade(String classId, String studentCode, double tx1, double tx2,
                                                   boolean exemptTx2, double midterm, double finalExam) {
        var calc = AuthShieldMockerEngine.calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);
        Optional<CoreGradeRecordEntity> existing = gradeRepo.findById(studentCode);
        String studentId = existing.map(CoreGradeRecordEntity::getStudentId).orElse("STU-" + studentCode);
        String fullName = existing.map(CoreGradeRecordEntity::getFullName).orElse("Học sinh " + studentCode);
        String conduct = existing.map(CoreGradeRecordEntity::getConductGrade).orElse("TỐT");
        String att = existing.map(CoreGradeRecordEntity::getAttendancePresent).orElse("44/45 tiết");
        String status = existing.map(CoreGradeRecordEntity::getStatus).orElse("DRAFT");

        CoreGradeRecordEntity saved = gradeRepo.save(new CoreGradeRecordEntity(
            studentCode, studentId, classId, fullName,
            tx1, tx2, exemptTx2, midterm, finalExam,
            calc.averageScore(), calc.academicRank(), conduct, att, status, Instant.now().toString()
        ));
        // Đồng bộ về in-memory engine để AI Tutor thấy điểm mới nhất ngay lập tức
        engine.getStudentGrades().stream()
            .filter(g -> g.studentCode.equalsIgnoreCase(studentCode))
            .findFirst()
            .ifPresent(g -> {
                g.tx1 = tx1;
                g.tx2 = tx2;
                g.exemptTx2 = exemptTx2;
                g.midterm = midterm;
                g.finalExam = finalExam;
                g.recalculate();
            });
        return saved;
    }

    public List<CoreGradeRecordEntity> lockClassGradesS3(String classId, String actorUsername) {
        List<CoreGradeRecordEntity> list = gradeRepo.findByClassIdOrderByStudentCodeAsc(classId);
        List<CoreGradeRecordEntity> updated = new ArrayList<>();
        String now = Instant.now().toString();
        for (CoreGradeRecordEntity g : list) {
            updated.add(gradeRepo.save(new CoreGradeRecordEntity(
                g.getStudentCode(), g.getStudentId(), g.getClassId(), g.getFullName(),
                g.getTx1(), g.getTx2(), g.isExemptTx2(), g.getMidterm(), g.getFinalExam(),
                g.getAverageScore(), g.getAcademicRank(), g.getConductGrade(),
                g.getAttendancePresent(), "LOCKED_S3", now
            )));
        }
        persistAuditLog(engine.appendWormLog(actorUsername, "TEACHER", "S3", "PH4_EXAM", "UC-TCH-06", "LOCK_GRADE_SHEET_S3", "core_exam_grades", classId));
        return updated;
    }

    public List<CoreGradeAppealEntity> listAppeals() {
        return appealRepo.findAllByOrderByCreatedAtDesc();
    }

    public CoreGradeAppealEntity createAppeal(String classId, String studentCode, String studentName,
                                              double oldScore, double proposedNewScore, String reason,
                                              String makerId, String makerUsername) {
        String code = "GA-2026-" + (System.currentTimeMillis() % 10000);
        String now = Instant.now().toString();
        CoreGradeAppealEntity entity = appealRepo.save(new CoreGradeAppealEntity(
            code, "GS-2026-HK1-" + classId, classId, studentCode, studentName,
            oldScore, proposedNewScore, reason, makerId, makerUsername,
            null, null, "PENDING_APPROVAL", now
        ));
        engine.getAppeals().add(0, new AuthShieldMockerEngine.GradeAppeal(
            code, entity.getGradeSheetId(), classId, studentCode, studentName,
            oldScore, proposedNewScore, reason, makerId, makerUsername, "PENDING_APPROVAL", now
        ));
        persistAuditLog(engine.appendWormLog(makerId, "TEACHER", "S2", "PH4_EXAM", "UC-TCH-08", "CREATE_APPEAL_MAKER", "core_grade_appeals", code));
        return entity;
    }

    public void persistApprovedAppeal(AuthShieldMockerEngine.GradeAppeal appeal) {
        appealRepo.save(new CoreGradeAppealEntity(
            appeal.appealCode, appeal.gradeSheetId, appeal.classId, appeal.studentCode, appeal.studentName,
            appeal.oldScore, appeal.proposedNewScore, appeal.reason, appeal.makerId, appeal.makerUsername,
            appeal.checkerId, appeal.checkerS3Sig, appeal.status, appeal.createdAt
        ));
    }

    // === NHÓM B: ĐIỂM DANH, ĐƠN XIN NGHỈ, BÀI TẬP LMS & HỌC PHÍ VNPAY ===
    public List<CoreAttendanceEntity> listAttendance(String classId, String studentCode) {
        if (studentCode != null && !studentCode.isBlank()) {
            return attendanceRepo.findByStudentCodeOrderByCreatedAtDesc(studentCode);
        }
        if (classId != null && !classId.isBlank() && !"ALL".equalsIgnoreCase(classId)) {
            return attendanceRepo.findByClassIdOrderByCreatedAtDesc(classId);
        }
        return attendanceRepo.findAllByOrderByCreatedAtDesc();
    }

    public CoreAttendanceEntity recordAttendance(String classId, String studentCode, String studentName,
                                                 String date, int period, String status, String note, String actor) {
        String id = "ATT-" + (System.currentTimeMillis() % 1000000);
        return attendanceRepo.save(new CoreAttendanceEntity(
            id, classId, studentCode, studentName, date, period, status, note, actor, Instant.now().toString()
        ));
    }

    public List<CoreLeaveRequestEntity> listLeaveRequests(String studentCode) {
        if (studentCode != null && !studentCode.isBlank()) {
            return leaveRepo.findByStudentCodeOrderByCreatedAtDesc(studentCode);
        }
        return leaveRepo.findAllByOrderByCreatedAtDesc();
    }

    public CoreLeaveRequestEntity createLeaveRequest(String studentCode, String studentName, String classId,
                                                     String fromDate, String toDate, String reason) {
        String id = "LR-" + (System.currentTimeMillis() % 1000000);
        return leaveRepo.save(new CoreLeaveRequestEntity(
            id, studentCode, studentName, classId, fromDate, toDate, reason, "PENDING", null, Instant.now().toString()
        ));
    }

    public CoreLeaveRequestEntity reviewLeaveRequest(String id, String status, String reviewer) {
        CoreLeaveRequestEntity req = leaveRepo.findById(id).orElse(null);
        if (req == null) return null;
        req.setStatus("APPROVED".equalsIgnoreCase(status) ? "APPROVED" : "REJECTED");
        req.setReviewedBy(reviewer);
        return leaveRepo.save(req);
    }

    public List<CoreLmsSubmissionEntity> listSubmissions(String studentCode) {
        return submissionRepo.findByStudentCodeOrderBySubmittedAtDesc(
            studentCode == null || studentCode.isBlank() ? "HS001" : studentCode
        );
    }

    public Map<String, Object> submitLmsAssignment(String assignmentCode, String assignmentTitle,
                                                   String studentCode, String studentName,
                                                   boolean isLate, double rawScore) {
        int maxAttempts = 3;
        long used = submissionRepo.countByStudentCodeAndAssignmentCode(studentCode, assignmentCode);
        if (used >= maxAttempts) {
            return Map.of(
                "ok", false,
                "status", 400,
                "error_code", "MAX_ATTEMPTS_EXCEEDED",
                "detail", "Đã hết số lượt nộp bài cho phép (" + maxAttempts + "/" + maxAttempts + " lượt)!"
            );
        }
        int nextAttempt = (int) used + 1;
        double finalScore = isLate ? Math.round(rawScore * 0.9 * 10.0) / 10.0 : rawScore;
        String id = "SUB-" + (System.currentTimeMillis() % 1000000);
        String hash = sha256(studentCode + ":" + assignmentCode + ":" + nextAttempt + ":" + Instant.now());
        CoreLmsSubmissionEntity saved = submissionRepo.save(new CoreLmsSubmissionEntity(
            id, assignmentCode, assignmentTitle, studentCode, studentName,
            nextAttempt, maxAttempts, isLate, rawScore, finalScore, hash, Instant.now().toString()
        ));
        return Map.of("ok", true, "status", 200, "submission", saved);
    }

    public List<CoreTuitionInvoiceEntity> listTuitionInvoices(String studentCode) {
        if (studentCode != null && !studentCode.isBlank() && !"ALL".equalsIgnoreCase(studentCode)) {
            return tuitionRepo.findByStudentCodeOrderByInvoiceCodeAsc(studentCode);
        }
        return tuitionRepo.findAllByOrderByInvoiceCodeAsc();
    }

    public Map<String, Object> payTuitionInvoice(String invoiceCode, String paymentMethod, String acrLevel, String actor) {
        if (!"S2".equals(acrLevel) && !"S3".equals(acrLevel)) {
            return Map.of(
                "ok", false,
                "status", 403,
                "error_code", "STEP_UP_S2_REQUIRED",
                "detail", "Thanh toán học phí VNPAY/MoMo bắt buộc Step-Up ACR >= S2!"
            );
        }
        CoreTuitionInvoiceEntity inv = tuitionRepo.findById(invoiceCode).orElse(null);
        if (inv == null) {
            return Map.of("ok", false, "status", 404, "error_code", "INVOICE_NOT_FOUND", "detail", "Không tìm thấy hóa đơn " + invoiceCode);
        }
        String receipt = "EREC-" + (paymentMethod != null ? paymentMethod.toUpperCase(Locale.ROOT) : "VNPAY")
            + "-2026-" + (1000 + (System.currentTimeMillis() % 9000));
        String hmac = sha256(invoiceCode + "|" + inv.getAmountVnd() + "|" + receipt);
        inv.setStatus("PAID");
        inv.setPaymentMethod(paymentMethod != null ? paymentMethod : "VNPAY");
        inv.setEReceiptCode(receipt);
        inv.setHmacSignature(hmac);
        inv.setPaidAt(Instant.now().toString());
        CoreTuitionInvoiceEntity saved = tuitionRepo.save(inv);
        persistAuditLog(engine.appendWormLog(actor, "STUDENT", acrLevel, "PH5_LMS_FIN", "UC-STU-12", "TUITION_PAYMENT_VNPAY_HMAC", "core_tuition_invoices", invoiceCode));
        return Map.of("ok", true, "status", 200, "invoice", saved);
    }

    // === NHÓM C: AUTH SESSIONS & WORM AUDIT LOGS ===
    public CoreAuthSessionEntity createAuthSession(AuthShieldMockerEngine.UserAccount acc) {
        String sid = "SES-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        String now = Instant.now().toString();
        return sessionRepo.save(new CoreAuthSessionEntity(
            sid, acc.userId(), acc.username(), acc.defaultScope(), acc.defaultAcr(),
            acc.loginPortal(), "ACTIVE", now, now
        ));
    }

    public List<CoreAuthSessionEntity> listSessions(String username) {
        if (username != null && !username.isBlank()) {
            return sessionRepo.findByUsernameOrderByCreatedAtDesc(username);
        }
        return sessionRepo.findAllByOrderByCreatedAtDesc();
    }

    public CoreAuthSessionEntity revokeSession(String sessionId) {
        CoreAuthSessionEntity s = sessionRepo.findById(sessionId).orElse(null);
        if (s == null) return null;
        s.setStatus("REVOKED");
        s.setLastActiveAt(Instant.now().toString());
        return sessionRepo.save(s);
    }

    public void persistAuditLog(AuthShieldMockerEngine.WormLogEntry log) {
        if (log == null) return;
        auditRepo.save(new CoreWormAuditLogEntity(
            log.id(), log.actorUserId(), log.actorRole(), log.acrLevel(),
            log.subsystemCode(), log.useCaseCode(), log.actionType(),
            log.targetTable(), log.targetRecordId(), log.prevHmacHash(),
            log.entryHmacHash(), log.createdAt()
        ));
    }

    public List<CoreWormAuditLogEntity> listAuditLogs() {
        return auditRepo.findAllByOrderByIdDesc();
    }

    private static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] raw = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return "sha256-error";
        }
    }
}
