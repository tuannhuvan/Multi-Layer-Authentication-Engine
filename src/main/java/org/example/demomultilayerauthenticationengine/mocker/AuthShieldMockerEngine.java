package org.example.demomultilayerauthenticationengine.mocker;

import org.example.demomultilayerauthenticationengine.dto.ApiDtos;
import org.example.demomultilayerauthenticationengine.exception.AuthShieldException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.ReentrantLock;
import java.util.concurrent.locks.ReentrantReadWriteLock;

/**
 * CLEAN-02 / SEC-03 / SEC-05 / SEC-07 / SEC-08 / PERF-01 / PERF-02:
 * Core Domain Service for AuthShield-LMS:
 * - BCrypt password & HSM PIN verification + Real Progressive Lockout state machine (HTTP 423)
 * - Separated ROLE_PARENT & portal guard for Parent Portal actions
 * - ND-13/2023/ND-CP PII Masking for identity numbers, phones & addresses
 * - O(1) Bounded ArrayDeque WORM Ring-Buffer (max 10,000 entries + anchor hash + rate-limited anon failures)
 * - Canonical JSON WORM HMAC-SHA256 signing including createdAt & subsystemCode (immune to '|' delimiter injection)
 * - O(1) cached chain integrity flag for fast /api/health checks
 */
@Service
public class AuthShieldMockerEngine {

    private static final String DEFAULT_WORM_SECRET = "AuthShield-LMS-TCVN-11930-Level3-WORM-Secret-Key";
    private static final int DEFAULT_MAX_WORM_ENTRIES = 10_000;
    private static final int LOCKOUT_THRESHOLD = 5;
    private static final long ANON_AUDIT_COOLDOWN_MS = 2_000L;

    private final byte[] wormHmacKeyBytes;
    private final int maxWormEntries;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(8);

    private final String defaultPasswordHash;
    private final String defaultHsmPinHash;
    private static final Set<String> VALID_DEMO_OTPS = Set.of("123456", "682419", "886622");

    public record UserAccount(
            String userId,
            String username,
            String fullName,
            String code,
            List<String> roles,
            String defaultScope,
            String defaultAcr,
            List<String> assignedClasses,
            String homeroomClass,
            String loginPortal, // "STAFF_STUDENT" | "PARENTS"
            String linkedStudentCode,
            String dob,
            String gender,
            String address,
            String telephone,
            String identityNumber,
            String dateIssue,
            String placeIssue,
            String program,
            List<String> badges
    ) {
        public String maskedIdentityNumber() {
            return ApiDtos.maskIdentityNumber(identityNumber);
        }

        public String maskedTelephone() {
            return ApiDtos.maskPhone(telephone);
        }

        public String maskedAddress() {
            return ApiDtos.maskAddress(address);
        }

        public boolean isParentPortal() {
            return "PARENTS".equalsIgnoreCase(loginPortal) || roles.contains("ROLE_PARENT");
        }
    }

    private static final class AccountAuthState {
        final String passwordHash;
        final String hsmPinHash;
        int failedAttempts = 0;
        int lockoutStage = 0;
        Instant lockedUntil = null;

        AccountAuthState(String passwordHash, String hsmPinHash) {
            this.passwordHash = passwordHash;
            this.hsmPinHash = hsmPinHash;
        }
    }

    public record ScreenMeta(
            String code,
            String zone,
            String shortTitle,
            String title,
            String route,
            String useCases,
            String tables,
            String securityNote
    ) {}

    public static class StudentGrade {
        private final String studentId;
        private final String studentCode;
        private final String fullName;
        private double tx1;
        private double tx2;
        private boolean exemptTx2;
        private double midterm;
        private double finalExam;
        private double averageScore;
        private String academicRank;
        private final String conductGrade;
        private final String attendancePresent;
        private String status;
        private Instant unlockExpiresAt;

        public StudentGrade(String studentId, String studentCode, String fullName,
                            double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam,
                            String conductGrade, String attendancePresent, String status) {
            this.studentId = studentId;
            this.studentCode = studentCode;
            this.fullName = fullName;
            this.tx1 = tx1;
            this.tx2 = tx2;
            this.exemptTx2 = exemptTx2;
            this.midterm = midterm;
            this.finalExam = finalExam;
            this.conductGrade = conductGrade;
            this.attendancePresent = attendancePresent;
            this.status = status;
            recalculate();
        }

        public synchronized void recalculate() {
            GradeResult res = calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);
            this.averageScore = res.averageScore();
            this.academicRank = res.academicRank();
        }

        public synchronized void applyScores(double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam) {
            this.tx1 = tx1;
            this.tx2 = exemptTx2 ? 0.0 : tx2;
            this.exemptTx2 = exemptTx2;
            this.midterm = midterm;
            this.finalExam = finalExam;
            recalculate();
        }

        public synchronized void updateStatus(String newStatus, Instant expiresAt) {
            this.status = newStatus;
            this.unlockExpiresAt = expiresAt;
        }

        public String getStudentId() { return studentId; }
        public String getStudentCode() { return studentCode; }
        public String getFullName() { return fullName; }
        public synchronized double getTx1() { return tx1; }
        public synchronized double getTx2() { return tx2; }
        public synchronized boolean isExemptTx2() { return exemptTx2; }
        public synchronized double getMidterm() { return midterm; }
        public synchronized double getFinalExam() { return finalExam; }
        public synchronized double getAverageScore() { return averageScore; }
        public synchronized String getAcademicRank() { return academicRank; }
        public String getConductGrade() { return conductGrade; }
        public String getAttendancePresent() { return attendancePresent; }
        public synchronized String getStatus() { return status; }
        public synchronized Instant getUnlockExpiresAt() { return unlockExpiresAt; }
    }

    public record GradeResult(double averageScore, String academicRank) {}

    public static class GradeAppeal {
        private final String appealCode;
        private final String gradeSheetId;
        private final String classId;
        private final String studentCode;
        private final String studentName;
        private final double oldScore;
        private final double proposedNewScore;
        private final String reason;
        private final String makerId;
        private final String makerUsername;
        private String checkerId;
        private String checkerS3Sig;
        private String status;
        private final String createdAt;
        private Instant approvedAt;
        private Instant unlockExpiresAt;

        public GradeAppeal(String appealCode, String gradeSheetId, String classId,
                           String studentCode, String studentName, double oldScore,
                           double proposedNewScore, String reason, String makerId,
                           String makerUsername, String status, String createdAt) {
            this.appealCode = appealCode;
            this.gradeSheetId = gradeSheetId;
            this.classId = classId;
            this.studentCode = studentCode;
            this.studentName = studentName;
            this.oldScore = oldScore;
            this.proposedNewScore = proposedNewScore;
            this.reason = reason;
            this.makerId = makerId;
            this.makerUsername = makerUsername;
            this.status = status;
            this.createdAt = createdAt;
        }

        public synchronized void markApproved(String checkerId, String checkerS3Sig, Instant approvedAt, Instant unlockExpiresAt) {
            this.status = "APPROVED";
            this.checkerId = checkerId;
            this.checkerS3Sig = checkerS3Sig;
            this.approvedAt = approvedAt;
            this.unlockExpiresAt = unlockExpiresAt;
        }

        public synchronized void markStatus(String newStatus) {
            this.status = newStatus;
        }

        public String getAppealCode() { return appealCode; }
        public String getGradeSheetId() { return gradeSheetId; }
        public String getClassId() { return classId; }
        public String getStudentCode() { return studentCode; }
        public String getStudentName() { return studentName; }
        public double getOldScore() { return oldScore; }
        public double getProposedNewScore() { return proposedNewScore; }
        public String getReason() { return reason; }
        public String getMakerId() { return makerId; }
        public String getMakerUsername() { return makerUsername; }
        public synchronized String getCheckerId() { return checkerId; }
        public synchronized String getCheckerS3Sig() { return checkerS3Sig; }
        public synchronized String getStatus() { return status; }
        public String getCreatedAt() { return createdAt; }
        public synchronized Instant getApprovedAt() { return approvedAt; }
        public synchronized Instant getUnlockExpiresAt() { return unlockExpiresAt; }
    }

    public record WormLogEntry(
            int id,
            String actorUserId,
            String actorRole,
            String acrLevel,
            String subsystemCode,
            String useCaseCode,
            String actionType,
            String targetTable,
            String targetRecordId,
            String prevHmacHash,
            String entryHmacHash,
            String createdAt
    ) {}

    private final Map<String, UserAccount> accounts = new LinkedHashMap<>();
    private final Map<String, AccountAuthState> authStates = new ConcurrentHashMap<>();
    private final Map<String, Long> anonAuditRateTracker = new ConcurrentHashMap<>();
    private final List<ScreenMeta> sitemap28 = new ArrayList<>();
    private final List<StudentGrade> studentGrades = new CopyOnWriteArrayList<>();
    private final List<GradeAppeal> appeals = new CopyOnWriteArrayList<>();
    private final AtomicInteger assignmentAttempts = new AtomicInteger(1);

    // PERF-01 & PERF-02: O(1) Bounded Ring-Buffer + ReadWriteLock + Cached Integrity Status
    private final Deque<WormLogEntry> wormRingBuffer = new ArrayDeque<>();
    private final ReentrantReadWriteLock wormLock = new ReentrantReadWriteLock();
    private final ReentrantLock domainLock = new ReentrantLock();
    private final AtomicInteger wormSeq = new AtomicInteger(0);
    private String wormAnchorPrevHash = "0".repeat(64);
    private volatile boolean cachedWormChainValid = true;

    private volatile boolean sheetLockedS3 = false;
    private volatile boolean tuitionPaid = false;

    public AuthShieldMockerEngine() {
        this(DEFAULT_WORM_SECRET, DEFAULT_MAX_WORM_ENTRIES);
    }

    @Autowired
    public AuthShieldMockerEngine(
            @Value("${authshield.worm.hmac-secret:" + DEFAULT_WORM_SECRET + "}") String wormSecret,
            @Value("${authshield.worm.max-entries:" + DEFAULT_MAX_WORM_ENTRIES + "}") int maxEntries
    ) {
        String effectiveSecret = (wormSecret == null || wormSecret.isBlank()) ? DEFAULT_WORM_SECRET : wormSecret.trim();
        this.wormHmacKeyBytes = effectiveSecret.getBytes(StandardCharsets.UTF_8);
        this.maxWormEntries = Math.max(16, maxEntries);
        this.defaultPasswordHash = passwordEncoder.encode("AuthShield@2026");
        this.defaultHsmPinHash = passwordEncoder.encode("888888");
        initAccounts();
        initSitemap28();
        initData();
    }

    private void initAccounts() {
        registerAccount(new UserAccount(
                "8f14e45f-ceea-467a-a830-15b3a7490101",
                "gv_kiem_pho_ht_01",
                "TS. Nguyễn Văn Minh (Phó HT kiêm GV Toán)",
                "GV-BGH-01",
                List.of("ROLE_BOARD", "ROLE_TEACHER"),
                "TEACHER", "S2",
                List.of("12A1", "10A1"), "12A1",
                "STAFF_STUDENT", null,
                "12/08/1982", "Nam",
                "Tầng 8, Tòa nhà Học vụ, Cầu Giấy, Thành phố Hà Nội",
                "0988112233", "001082044519", "12/04/2021",
                "Cục Cảnh sát QLHC về TTXH",
                "Phó Hiệu Trưởng kiêm GV Bộ môn Toán (12A1, 10A1)",
                List.of("Kiêm nhiệm", "Biên chế", "ACR-S2")
        ));

        registerAccount(new UserAccount(
                "22222222-3333-4444-5555-666666666602",
                "hieu_truong_01",
                "NGƯT. Trần Thị Thu Hà (Hiệu Trưởng)",
                "BGH-001",
                List.of("ROLE_BOARD"),
                "BOARD", "S2",
                List.of(), null,
                "STAFF_STUDENT", null,
                "19/04/1975", "Nữ",
                "Số 12 Lý Thường Kiệt, Hoàn Kiếm, Thành phố Hà Nội",
                "0904556677", "001175009911", "08/03/2021",
                "Cục Cảnh sát QLHC về TTXH",
                "Hiệu Trưởng · Chủ tịch Hội đồng Khoa học & Ký số S3",
                List.of("Ban Giám hiệu", "Checker", "Ký số S3")
        ));

        registerAccount(new UserAccount(
                "33333333-4444-5555-6666-777777777703",
                "gv_thinh_giang_01",
                "ThS. Phạm Thu Hương (GV Thỉnh giảng Tiếng Anh)",
                "GV-TA-08",
                List.of("ROLE_TEACHER"),
                "TEACHER", "S2",
                List.of("12A1"), null,
                "STAFF_STUDENT", null,
                "05/11/1988", "Nữ",
                "Số 18 Hoàng Quốc Việt, Cầu Giấy, Thành phố Hà Nội",
                "0977334455", "001088031209", "20/05/2021",
                "Cục Cảnh sát QLHC về TTXH",
                "Giáo viên Thỉnh giảng Tiếng Anh · Lớp 12A1",
                List.of("Thỉnh giảng", "Hợp đồng", "HK1-2026")
        ));

        registerAccount(new UserAccount(
                "44444444-5555-6666-7777-888888888804",
                "hs_nguyen_an_12a1",
                "Nguyễn Hải An (Học sinh Lớp 12A1)",
                "HS001",
                List.of("ROLE_STUDENT"),
                "STUDENT", "S1",
                List.of("12A1"), "12A1",
                "STAFF_STUDENT", "HS001",
                "14/09/2009", "Nam",
                "Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội",
                "0376621227", "001209028345", "10/05/2024",
                "Cục Cảnh sát QLHC về TTXH",
                "Lớp 12A1 · Ban Khoa học Tự nhiên",
                List.of("Đang học", "Chính quy", "Học kỳ I")
        ));

        // SEC-07: Explicitly separate ROLE_PARENT from ROLE_STUDENT at domain/token layer
        registerAccount(new UserAccount(
                "55555555-6666-7777-8888-999999999905",
                "ph_nguyen_van_hai",
                "Ông Nguyễn Văn Hải (Phụ huynh HS Nguyễn Hải An - 12A1)",
                "PH001",
                List.of("ROLE_PARENT"),
                "STUDENT", "S2",
                List.of("12A1"), "12A1",
                "PARENTS", "HS001",
                "22/03/1979", "Nam",
                "Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội",
                "0912345678", "001079019822", "18/06/2021",
                "Cục Cảnh sát QLHC về TTXH",
                "Phụ huynh HS Nguyễn Hải An (HS001 · Lớp 12A1)",
                List.of("Phụ huynh", "Giám hộ", "HK1-2026")
        ));

        registerAccount(new UserAccount(
                "11111111-2222-3333-4444-555555555501",
                "admin_root",
                "Kỹ sư Lê Hoàng Nam (Quản trị viên Hệ thống)",
                "ADM-001",
                List.of("ROLE_ADMIN"),
                "ADMIN", "S2",
                List.of(), null,
                "STAFF_STUDENT", null,
                "27/02/1990", "Nam",
                "Trung tâm Dữ liệu & An toàn Thông tin, Nam Từ Liêm, Hà Nội",
                "0966889900", "001090051122", "14/07/2021",
                "Cục Cảnh sát QLHC về TTXH",
                "Quản trị Hệ thống & Kiểm toán WORM (SoD-01/03)",
                List.of("Admin", "Kỹ thuật", "SoD-01")
        ));
    }

    private void registerAccount(UserAccount account) {
        accounts.put(account.username(), account);
        authStates.put(account.username(), new AccountAuthState(defaultPasswordHash, defaultHsmPinHash));
    }

    private void initSitemap28() {
        // AUTH (4) — Synchronized 1:1 with frontend MASTER_SITEMAP_28
        sitemap28.add(new ScreenMeta("SCR-AUTH-01", "AUTH", "Đăng nhập SSO & VNeID", "Cổng Đăng nhập Tập trung OIDC PKCE & VNeID", "/auth/login", "UC-01", "users, auth_sessions", "Progressive Lockout 423"));
        sitemap28.add(new ScreenMeta("SCR-AUTH-02", "AUTH", "Xác thực MFA S2 & Switcher", "Xác thực Đa yếu tố MFA S2 & Chọn Góc làm việc", "/auth/mfa-challenge", "UC-02, UC-04", "step_up_challenges, auth_sessions", "Step-Up ACR S2"));
        sitemap28.add(new ScreenMeta("SCR-AUTH-03", "AUTH", "Tự phục vụ & Chứng thư số", "Cổng Tự phục vụ, Đổi mật khẩu & Thiết lập MFA/HSM", "/auth/self-service", "UC-03, UC-ADM-07", "users", "Step-Up S2 Required"));
        sitemap28.add(new ScreenMeta("SCR-AUTH-04", "AUTH", "Thiết bị & Lịch sử Switcher", "Quản lý Thiết bị Tin cậy, Thu hồi Phiên & Lịch sử Switcher", "/auth/sessions", "UC-03, UC-04", "auth_sessions, workspace_switch_logs", "Zero Trust Session Revocation"));

        // ADMIN (6)
        sitemap28.add(new ScreenMeta("SCR-ADM-01", "ADMIN", "Năm học & Mốc khóa sổ", "Quản trị Năm học, Học kỳ & Mốc Khóa sổ điểm", "/admin/academic-years", "UC-ADM-01", "academic_years", "SoD-01: Cấm sửa điểm"));
        sitemap28.add(new ScreenMeta("SCR-ADM-02", "ADMIN", "Khối lớp, Môn & Biểu điểm", "Cấu hình Khối lớp, Môn học & Trọng số BR-031", "/admin/curriculum-grading", "UC-ADM-02..03", "subjects,grade_rules", "SoD-01 Enforced"));
        sitemap28.add(new ScreenMeta("SCR-ADM-03", "ADMIN", "Tài khoản & Gán Role (S3)", "Quản trị Nhân sự & Gán Vai trò Kiêm nhiệm", "/admin/users-roles", "UC-ADM-05..08", "users,user_roles", "No-Role-Duplication"));
        sitemap28.add(new ScreenMeta("SCR-ADM-04", "ADMIN", "Nhập/Xuất Excel & Xếp lớp", "Quản trị Hồ sơ Học sinh & Liên kết Phụ huynh", "/admin/batch-operations", "UC-ADM-09..10", "student_profiles", "ND-13/2023/ND-CP PII Mask"));
        sitemap28.add(new ScreenMeta("SCR-ADM-05", "ADMIN", "Sao lưu & Phục hồi CSDL", "Quản lý Sao lưu, Phục hồi CSDL & Hạ tầng", "/admin/backups", "UC-ADM-11", "batch_import_export_jobs", "Step-Up S3 Required"));
        sitemap28.add(new ScreenMeta("SCR-ADM-06", "ADMIN", "Nhật ký WORM & Ngoại vi", "Tra cứu Nhật ký Kiểm toán Bất biến WORM & Cổng Ngoại vi", "/admin/audit-and-integrations", "UC-ADM-13..16", "audit_logs", "SoD-03 Read-Only HMAC Chain"));

        // BOARD (6)
        sitemap28.add(new ScreenMeta("SCR-BRD-01", "BOARD", "Dashboard Điều hành", "Bảng điều hành Ban Giám hiệu & KPI Toàn trường", "/board/dashboard", "UC-BRD-01", "kpi_snapshots", "Board Scope Only"));
        sitemap28.add(new ScreenMeta("SCR-BRD-02", "BOARD", "Hồ sơ HS & Đánh giá GV", "Giám sát Học lực Học sinh & Đánh giá Giảng dạy", "/board/profiles-directory", "UC-BRD-04, UC-BRD-09", "student_profiles", "Read-Only Audit"));
        sitemap28.add(new ScreenMeta("SCR-BRD-03", "BOARD", "Duyệt TKB (S3) & Dự trù CSVC", "Phê duyệt Thời khóa biểu & Phân công Chuyên môn", "/board/approvals-schedule-budget", "UC-BRD-05, UC-BRD-10", "teaching_assignments", "Step-Up S3 Required"));
        sitemap28.add(new ScreenMeta("SCR-BRD-04", "BOARD", "Duyệt Mở khóa Điểm (Checker)", "Phê duyệt Đơn Phúc khảo & Mở khóa Sửa điểm 24h", "/board/grade-appeals", "UC-BRD-06", "grade_appeals", "SoD-02 Maker != Checker & S3"));
        sitemap28.add(new ScreenMeta("SCR-BRD-05", "BOARD", "Ký số Học bạ & Văn bằng (S3)", "Ký số S3 Học bạ Điện tử & Văn bằng Cuối năm", "/board/digital-signatures", "UC-BRD-07..08", "digital_transcripts_diplomas", "HSM S3 Signature"));
        sitemap28.add(new ScreenMeta("SCR-BRD-06", "BOARD", "Học phí, Thông báo & MOET", "Báo cáo Tài chính VNPAY & Đồng bộ Bộ GD&ĐT (MOET)", "/board/governance-and-moet", "UC-BRD-11..14", "tuition_invoices", "HMAC-SHA256 Verified"));

        // TEACHER (6)
        sitemap28.add(new ScreenMeta("SCR-TCH-01", "TEACHER", "Lịch dạy, Điểm danh & Sổ đầu bài", "Lịch giảng dạy, Điểm danh tiết học & Sổ đầu bài", "/teacher/schedule-and-logbook", "UC-TCH-01, UC-TCH-03", "period_attendances", "Anti-IDOR Class Scope"));
        sitemap28.add(new ScreenMeta("SCR-TCH-02", "TEACHER", "Sổ điểm Bộ môn & Ký khóa S3", "Nhập điểm TX/GK/CK, Tính BR-031 & Ký khóa S3", "/teacher/gradebook", "UC-TCH-02, UC-TCH-07", "exam_grade_sheets", "BR-031 HALF_UP + S3 Lock"));
        sitemap28.add(new ScreenMeta("SCR-TCH-03", "TEACHER", "Đơn xin Sửa điểm (Maker)", "Lập Đơn Phúc khảo / Đề nghị Mở khóa Điểm (Maker)", "/teacher/grade-appeals", "UC-TCH-08", "grade_appeals", "SoD-02 Maker Role"));
        sitemap28.add(new ScreenMeta("SCR-TCH-04", "TEACHER", "Học liệu, Giao & Chấm bài LMS", "Đăng Học liệu số, Giao bài & Chấm điểm LMS", "/teacher/lms-assignments", "UC-TCH-04..06", "assignments", "SHA-256 Submission Hash"));
        sitemap28.add(new ScreenMeta("SCR-TCH-05", "TEACHER", "Không gian GV Chủ nhiệm", "Quản lý Lớp Chủ nhiệm, Hạnh kiểm & Duyệt đơn nghỉ", "/teacher/homeroom", "UC-TCH-11..14", "homeroom_records", "Homeroom Class Guard"));
        sitemap28.add(new ScreenMeta("SCR-TCH-06", "TEACHER", "Sổ liên lạc & Hỏi đáp Q&A", "Trao đổi với Phụ huynh & Giải đáp Học sinh", "/teacher/contact-books-and-qa", "UC-TCH-15", "conduct_And_contact_books", "Audit Logged"));

        // STUDENT (6)
        sitemap28.add(new ScreenMeta("SCR-STU-01", "STUDENT", "Dashboard, Hồ sơ & TKB", "Cổng Học sinh/Phụ huynh: Hồ sơ & Thời khóa biểu", "/student/dashboard", "UC-STU-01..02", "student_profiles", "Anti-IDOR Student Scope"));
        sitemap28.add(new ScreenMeta("SCR-STU-02", "STUDENT", "Bảng điểm & Hạnh kiểm", "Tra cứu Bảng điểm Chi tiết, Xếp loại & Hạnh kiểm", "/student/grades-and-conduct", "UC-STU-03, UC-STU-05", "exam_grades", "Read-Only Verified"));
        sitemap28.add(new ScreenMeta("SCR-STU-03", "STUDENT", "Điểm danh & Đơn xin nghỉ", "Theo dõi Chuyên cần & Gửi Đơn xin nghỉ phép", "/student/attendance-and-leave", "UC-STU-04, UC-STU-10", "period_attendances", "Parent/Student Scope"));
        sitemap28.add(new ScreenMeta("SCR-STU-04", "STUDENT", "Học liệu & Nộp bài tập", "Tải Học liệu & Nộp bài tập LMS (Tối đa 3 lượt)", "/student/lms-homework", "UC-STU-06..07", "assignment_submissions", "Max 3 Attempts Guard"));
        sitemap28.add(new ScreenMeta("SCR-STU-05", "STUDENT", "Kiểm tra Online & Hỏi đáp", "Làm bài Kiểm tra Trực tuyến & Hỏi đáp Q&A", "/student/quizzes-and-qa", "UC-STU-08..09", "assignments", "Student Only"));
        sitemap28.add(new ScreenMeta("SCR-STU-06", "STUDENT", "Học phí VNPAY & Biên lai", "Tra cứu Công nợ Học phí, Thanh toán VNPAY & Biên lai", "/student/tuition-payments", "UC-STU-11..13", "tuition_invoices", "Webhook HMAC-SHA256"));
    }

    private void initData() {
        studentGrades.add(new StudentGrade("44444444-5555-6666-7777-888888888804", "HS001", "Nguyễn Hải An", 8.5, 8.0, false, 8.5, 9.0, "TỐT", "44/45 tiết", "DRAFT"));
        studentGrades.add(new StudentGrade("44444444-5555-6666-7777-888888888805", "HS002", "Trần Minh Châu", 7.5, 7.0, false, 6.5, 6.5, "TỐT", "45/45 tiết", "LOCKED_S3"));
        studentGrades.add(new StudentGrade("44444444-5555-6666-7777-888888888806", "HS003", "Lê Quốc Bảo", 8.0, 0.0, true, 8.0, 8.0, "KHÁ", "43/45 tiết", "DRAFT"));
        studentGrades.add(new StudentGrade("44444444-5555-6666-7777-888888888807", "HS004", "Phạm Hoàng Long", 4.5, 4.0, false, 4.5, 4.5, "ĐẠT", "40/45 tiết", "DRAFT"));

        appeals.add(new GradeAppeal(
                "GA-2026-089", "GS-2026-HK1-12A1-MATH", "12A1", "HS002", "Trần Minh Châu",
                6.5, 8.0, "Chấm sót câu 4b hình học không gian (có biên bản chấm phúc khảo đính kèm)",
                "8f14e45f-ceea-467a-a830-15b3a7490101", "gv_kiem_pho_ht_01",
                "PENDING_APPROVAL", "2026-11-23T07:20:00Z"
        ));

        appendWormLog("11111111-2222-3333-4444-555555555501", "ADMIN", "S3", "PH1_AUTH", "UC-ADM-08", "ASSIGN_DUAL_ROLE", "user_roles", "gv_kiem_pho_ht_01");
        appendWormLog("8f14e45f-ceea-467a-a830-15b3a7490101", "TEACHER", "S2", "PH4_EXAM", "UC-TCH-08", "CREATE_APPEAL_MAKER", "grade_appeals", "GA-2026-089");
    }

    // =========================================================================
    // SEC-03: AUTHENTICATION, PROGRESSIVE LOCKOUT (423) & STEP-UP S3 PIN VERIFY
    // =========================================================================

    public UserAccount authenticateStaffOrStudent(String rawUsername, String rawPassword) {
        if (rawUsername == null || rawUsername.isBlank()) {
            throw new AuthShieldException(401, "Invalid Credentials", "Vui lòng nhập tên đăng nhập SSO.", "INVALID_CREDENTIALS");
        }
        String username = rawUsername.trim();
        UserAccount acc = accounts.get(username);
        if (acc == null || acc.isParentPortal()) {
            recordAnonFailureAudit(username, "UNKNOWN_OR_WRONG_PORTAL");
            throw new AuthShieldException(401, "Invalid Credentials", "Tài khoản hoặc mật khẩu SSO không chính xác.", "INVALID_CREDENTIALS");
        }

        AccountAuthState state = authStates.get(username);
        synchronized (state) {
            Instant now = Instant.now();
            if (state.lockedUntil != null) {
                if (now.isBefore(state.lockedUntil)) {
                    long retrySec = Math.max(1L, Duration.between(now, state.lockedUntil).getSeconds());
                    throw new AuthShieldException(
                            423,
                            "Account Temporarily Locked (Progressive Lockout)",
                            "Tài khoản '" + username + "' đang bị khóa lũy tiến. Vui lòng thử lại sau " + retrySec + " giây.",
                            "ACCOUNT_PROGRESSIVE_LOCKED",
                            Map.of("retry_after_seconds", retrySec, "failed_login_count", state.failedAttempts)
                    );
                }
                // Lockout window expired -> clear lock
                state.lockedUntil = null;
                state.failedAttempts = 0;
            }

            boolean forceDemoLockout = "wrong_lockout".equals(rawPassword);
            boolean passwordMatched = !forceDemoLockout
                    && rawPassword != null
                    && !rawPassword.isBlank()
                    && passwordEncoder.matches(rawPassword, state.passwordHash);

            if (!passwordMatched) {
                state.failedAttempts = forceDemoLockout ? Math.max(LOCKOUT_THRESHOLD, state.failedAttempts + 1) : state.failedAttempts + 1;
                if (state.failedAttempts >= LOCKOUT_THRESHOLD) {
                    state.lockoutStage = Math.min(state.lockoutStage + 1, 4);
                    long lockMinutes = switch (state.lockoutStage) {
                        case 1 -> 5L;
                        case 2 -> 15L;
                        case 3 -> 60L;
                        default -> 1440L;
                    };
                    if (forceDemoLockout && state.lockoutStage == 1) {
                        lockMinutes = 15L;
                    }
                    state.lockedUntil = now.plus(Duration.ofMinutes(lockMinutes));
                    long retrySec = lockMinutes * 60L;
                    recordAnonFailureAudit(username, "PROGRESSIVE_LOCKOUT_423");
                    throw new AuthShieldException(
                            423,
                            "Account Temporarily Locked (Progressive Lockout)",
                            "Tài khoản '" + username + "' bị khóa lũy tiến " + lockMinutes + " phút do nhập sai mật khẩu vượt ngưỡng (" + state.failedAttempts + " lần).",
                            "ACCOUNT_PROGRESSIVE_LOCKED",
                            Map.of("retry_after_seconds", retrySec, "failed_login_count", state.failedAttempts)
                    );
                }

                recordAnonFailureAudit(username, "AUTH_PASSWORD_MISMATCH");
                throw new AuthShieldException(
                        401,
                        "Invalid Credentials",
                        "Mật khẩu xác thực không chính xác (Lần sai " + state.failedAttempts + "/" + LOCKOUT_THRESHOLD + ").",
                        "INVALID_CREDENTIALS",
                        Map.of("failed_login_count", state.failedAttempts)
                );
            }

            state.failedAttempts = 0;
            state.lockoutStage = 0;
            state.lockedUntil = null;
        }

        appendWormLog(acc.userId(), acc.defaultScope(), acc.defaultAcr(), "PH1_AUTH", "UC-01", "LOGIN_SSO_VERIFIED", "users", acc.username());
        return acc;
    }

    public UserAccount authenticateParentOtp(String rawPhone, String rawOtp) {
        if (rawPhone == null || rawPhone.isBlank() || rawOtp == null || rawOtp.isBlank()) {
            throw new AuthShieldException(401, "Invalid Parent Credentials", "Vui lòng nhập đầy đủ Số điện thoại Phụ huynh và mã OTP 6 chữ số.", "INVALID_PARENT_OTP");
        }
        String phone = rawPhone.trim();
        String otp = rawOtp.trim();
        UserAccount parent = accounts.values().stream()
                .filter(a -> a.isParentPortal() && phone.equals(a.telephone()))
                .findFirst()
                .orElse(null);
        if (parent == null || !VALID_DEMO_OTPS.contains(otp)) {
            recordAnonFailureAudit(phone, "PARENT_OTP_FAILED");
            throw new AuthShieldException(401, "Invalid Parent Credentials", "Số điện thoại chưa đăng ký hoặc mã xác thực OTP không hợp lệ.", "INVALID_PARENT_OTP");
        }
        appendWormLog(parent.userId(), parent.defaultScope(), parent.defaultAcr(), "PH1_AUTH", "UC-01", "LOGIN_PARENT_OTP_VERIFIED", "users", parent.username());
        return parent;
    }

    public UserAccount validateWorkspaceSwitch(String username, String targetWorkspace) {
        UserAccount acc = accounts.get(username);
        if (acc == null) {
            throw new AuthShieldException(401, "Unknown Account", "Tài khoản không tồn tại.", "UNKNOWN_ACCOUNT");
        }
        if (targetWorkspace == null || targetWorkspace.isBlank()) {
            throw new AuthShieldException(400, "Missing Target Workspace", "Thiếu thông tin góc làm việc cần chuyển.", "INVALID_WORKSPACE_TARGET");
        }
        String target = targetWorkspace.trim().toUpperCase(Locale.ROOT);
        boolean allowed = acc.roles().contains("ROLE_" + target)
                || ("STUDENT".equals(target) && acc.isParentPortal());
        if (!allowed) {
            appendWormLog(acc.userId(), target, acc.defaultAcr(), "PH1_AUTH", "UC-04", "WORKSPACE_SWITCH_DENIED_403", "workspace_switch_logs", username);
            throw new AuthShieldException(
                    403,
                    "Workspace Switch Denied (PEP Guard)",
                    "Tài khoản '" + username + "' không sở hữu quyền ROLE_" + target + " để chuyển sang góc " + target + ".",
                    "WORKSPACE_ROLE_MISSING"
            );
        }
        appendWormLog(acc.userId(), target, acc.defaultAcr(), "PH1_AUTH", "UC-04", "WORKSPACE_SWITCH", "workspace_switch_logs", username);
        return acc;
    }

    public String verifyStepUpAndSign(String username, String activeScope, String targetAcrRaw, String methodRaw, String pinOrOtpRaw, String actionContext) {
        UserAccount acc = accounts.get(username);
        if (acc == null) {
            throw new AuthShieldException(401, "Unknown Account", "Phiên người dùng không hợp lệ.", "UNKNOWN_ACCOUNT");
        }
        String targetAcr = (targetAcrRaw == null || targetAcrRaw.isBlank()) ? "S3" : targetAcrRaw.trim().toUpperCase(Locale.ROOT);
        if (!"S2".equals(targetAcr) && !"S3".equals(targetAcr)) {
            throw new AuthShieldException(400, "Invalid Target ACR", "Cấp độ xác thực nâng cấp chỉ hỗ trợ S2 hoặc S3.", "INVALID_ACR_LEVEL");
        }
        String method = (methodRaw == null || methodRaw.isBlank()) ? "SOFT_HSM_S3" : methodRaw.trim().toUpperCase(Locale.ROOT);
        String credential = pinOrOtpRaw == null ? "" : pinOrOtpRaw.trim();
        if (credential.isEmpty()) {
            throw new AuthShieldException(403, "Step-Up Verification Failed", "Mã PIN chứng thư số hoặc mã OTP không được để trống.", "STEP_UP_PIN_INVALID");
        }

        AccountAuthState state = authStates.get(username);
        boolean verified;
        if ("S2".equals(targetAcr)) {
            verified = VALID_DEMO_OTPS.contains(credential) || passwordEncoder.matches(credential, state.hsmPinHash);
        } else if ("FIDO2_PKI_S3".equals(method)) {
            verified = passwordEncoder.matches(credential, state.hsmPinHash) || "FIDO2_TOUCH_OK".equals(credential);
        } else {
            verified = passwordEncoder.matches(credential, state.hsmPinHash);
        }

        if (!verified) {
            appendWormLog(acc.userId(), activeScope, "S1", "PH1_AUTH", "UC-02", "STEP_UP_DENIED_403", "step_up_challenges", username);
            throw new AuthShieldException(
                    403,
                    "Step-Up Cryptographic PIN Invalid",
                    "Mã PIN Chứng thư số Soft-HSM / OTP không chính xác. Từ chối nâng cấp lên ACR=" + targetAcr + ".",
                    "STEP_UP_PIN_INVALID"
            );
        }

        String contextTag = (actionContext == null || actionContext.isBlank()) ? "STEP_UP" : actionContext.trim();
        String digest = computeHmacSha256(username + "|" + targetAcr + "|" + method + "|" + contextTag + "|" + Instant.now()).substring(0, 12).toUpperCase(Locale.ROOT);
        String signature = targetAcr + "-" + method + "-" + digest;
        appendWormLog(acc.userId(), activeScope, targetAcr, "PH1_AUTH", "UC-02", "STEP_UP_" + targetAcr + "_VERIFIED", "step_up_challenges", username);
        return signature;
    }

    private void recordAnonFailureAudit(String identifier, String actionType) {
        String safeKey = identifier == null ? "anon" : identifier.substring(0, Math.min(identifier.length(), 48));
        long nowMs = System.currentTimeMillis();
        Long lastMs = anonAuditRateTracker.get(safeKey);
        if (lastMs != null && (nowMs - lastMs) < ANON_AUDIT_COOLDOWN_MS && !"PROGRESSIVE_LOCKOUT_423".equals(actionType)) {
            return; // PERF-01: Rate-limit anonymous brute-force log flooding
        }
        if (anonAuditRateTracker.size() > 2_048) {
            anonAuditRateTracker.clear();
        }
        anonAuditRateTracker.put(safeKey, nowMs);
        appendWormLog(safeKey, "ANON", "S0", "PH1_AUTH", "UC-01", actionType, "users", safeKey);
    }

    // =========================================================================
    // SEC-05: MASKED USER PROFILE (ND-13/2023/ND-CP)
    // =========================================================================

    public ApiDtos.MaskedUserProfileResponse getMaskedProfile(String username, String activeScope, String currentAcr) {
        UserAccount acc = accounts.get(username);
        if (acc == null) {
            throw new AuthShieldException(404, "Profile Not Found", "Không tìm thấy hồ sơ người dùng.", "USER_NOT_FOUND");
        }
        return new ApiDtos.MaskedUserProfileResponse(
                acc.userId(),
                acc.username(),
                acc.fullName(),
                acc.code(),
                acc.roles(),
                activeScope,
                currentAcr,
                acc.loginPortal(),
                acc.linkedStudentCode(),
                acc.dob(),
                acc.gender(),
                acc.maskedAddress(),
                acc.maskedTelephone(),
                acc.maskedIdentityNumber(),
                acc.dateIssue(),
                acc.placeIssue(),
                acc.program(),
                "AuthShield-LMS Hà Nội",
                acc.badges()
        );
    }

    // =========================================================================
    // BR-031 GRADE CALCULATION & DOMAIN OPERATIONS
    // =========================================================================

    /**
     * LOGIC-01 & LOGIC-03: Pure BigDecimal BR-031 Grade Calculation with component minScore rank enforcement
     * and dynamic component weight-sum zero-division guard.
     */
    public static GradeResult calculateGradeBr031(double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam) {
        return calculateGradeBr031(
                BigDecimal.valueOf(tx1),
                BigDecimal.valueOf(tx2),
                exemptTx2,
                BigDecimal.valueOf(midterm),
                BigDecimal.valueOf(finalExam)
        );
    }

    public static GradeResult calculateGradeBr031(
            BigDecimal bdTx1,
            BigDecimal bdTx2,
            boolean exemptTx2,
            BigDecimal bdMid,
            BigDecimal bdFin
    ) {
        int weightSum = 1 + (exemptTx2 ? 0 : 1) + 2 + 3;
        if (weightSum <= 0) {
            throw new AuthShieldException(
                    400,
                    "Invalid Weight Sum",
                    "Tổng trọng số các cột điểm không miễn trừ phải lớn hơn 0.",
                    "INVALID_WEIGHT_SUM"
            );
        }

        BigDecimal total = bdTx1
                .add(bdMid.multiply(BigDecimal.valueOf(2)))
                .add(bdFin.multiply(BigDecimal.valueOf(3)));
        BigDecimal minComponent = bdTx1.min(bdMid).min(bdFin);

        if (!exemptTx2) {
            total = total.add(bdTx2);
            minComponent = minComponent.min(bdTx2);
        }

        BigDecimal avg = total.divide(BigDecimal.valueOf(weightSum), 1, RoundingMode.HALF_UP);

        String rank;
        if (avg.compareTo(new BigDecimal("8.0")) >= 0 && minComponent.compareTo(new BigDecimal("6.5")) >= 0) {
            rank = "GIOI";
        } else if (avg.compareTo(new BigDecimal("6.5")) >= 0 && minComponent.compareTo(new BigDecimal("5.0")) >= 0) {
            rank = "KHA";
        } else if (avg.compareTo(new BigDecimal("5.0")) >= 0 && minComponent.compareTo(new BigDecimal("3.5")) >= 0) {
            rank = "TRUNG_BINH";
        } else {
            rank = "YEU";
        }
        return new GradeResult(avg.doubleValue(), rank);
    }

    public static BigDecimal validateScoreDecimal(Object rawVal, String fieldName, BigDecimal defaultValue) {
        if (rawVal == null) {
            if (defaultValue != null) {
                return defaultValue;
            }
            throw new AuthShieldException(400, "Missing Score", "Thiếu giá trị điểm '" + fieldName + "'.", "INVALID_SCORE_RANGE");
        }
        BigDecimal bd;
        try {
            String str = String.valueOf(rawVal).trim();
            if (str.isEmpty() || "NaN".equalsIgnoreCase(str) || str.contains("Infinity")) {
                throw new NumberFormatException("Non-finite score");
            }
            bd = new BigDecimal(str);
        } catch (NumberFormatException ex) {
            throw new AuthShieldException(
                    400,
                    "Invalid Score Format",
                    "Điểm '" + fieldName + "' không phải định dạng số thập phân hợp lệ.",
                    "INVALID_SCORE_RANGE"
            );
        }
        if (bd.compareTo(BigDecimal.ZERO) < 0 || bd.compareTo(BigDecimal.TEN) > 0) {
            throw new AuthShieldException(
                    400,
                    "Score Out Of Range",
                    "Điểm '" + fieldName + "' (" + bd + ") bắt buộc nằm trong miền hợp lệ [0.0, 10.0].",
                    "INVALID_SCORE_RANGE"
            );
        }
        return bd;
    }

    /**
     * LOGIC-02 / LOGIC-04 / LOGIC-05 / LOGIC-06:
     * Enforces all 5 guards atomically under domainLock, enforces 24h unlockExpiresAt expiration,
     * and persists updated scores into the student grade repository.
     */
    public Map<String, Object> updateStudentGradeAtomically(
            String actorId,
            String activeScope,
            String currentAcr,
            List<String> assignedClasses,
            String classId,
            String studentCode,
            BigDecimal tx1,
            BigDecimal tx2,
            boolean exemptTx2,
            BigDecimal midterm,
            BigDecimal finalExam
    ) {
        // Guard 1: SoD-01 Admin Grade Isolation
        if ("ADMIN".equalsIgnoreCase(activeScope)) {
            appendWormLog(actorId, "ADMIN", currentAcr, "PH4_EXAM", "SOD_01_BLOCK", "ACCESS_DENIED_403", "exam_grade_sheets", classId);
            throw new AuthShieldException(
                    403,
                    "SoD-01 Admin Grade Isolation",
                    "SOD_01_VIOLATION: Quản trị viên hệ thống (ADMIN) bị cách ly hoàn toàn khỏi dữ liệu điểm số!",
                    "SOD_01_ADMIN_ISOLATION"
            );
        }

        // Guard 2: Step-Up ACR >= S2
        if (!"S2".equals(currentAcr) && !"S3".equals(currentAcr)) {
            throw new AuthShieldException(
                    403,
                    "Step-Up ACR>=S2 Required",
                    "Cập nhật điểm lớp học bắt buộc xác thực tối thiểu mức ACR=S2.",
                    "STEP_UP_S2_REQUIRED"
            );
        }

        // Guard 3: Anti-IDOR Unit / Class Scope
        if (assignedClasses == null || !assignedClasses.contains(classId)) {
            appendWormLog(actorId, "TEACHER", currentAcr, "PH3_TEACHING", "ANTI_IDOR_BLOCK", "ACCESS_DENIED_403", "exam_grade_sheets", classId);
            throw new AuthShieldException(
                    403,
                    "Anti-IDOR Data Scope Blocked",
                    "Chặn Anti-IDOR: Giáo viên không được phân công giảng dạy lớp " + classId + "!",
                    "UNIT_SCOPE_FORBIDDEN"
            );
        }

        domainLock.lock();
        try {
            Instant now = Instant.now();
            StudentGrade targetStudent = studentGrades.stream()
                    .filter(s -> s.getStudentCode().equals(studentCode))
                    .findFirst()
                    .orElse(null);

            // Guard 4: S3 Hard-Lock & 24h Maker-Checker Window Expiration Check
            if (targetStudent != null) {
                String rowStatus = targetStudent.getStatus();
                Instant expiresAt = targetStudent.getUnlockExpiresAt();
                if ("UNLOCKED_FOR_EDIT".equals(rowStatus) && expiresAt != null && now.isAfter(expiresAt)) {
                    // Window expired -> automatically re-lock row and mark appeal EXPIRED_WINDOW
                    targetStudent.updateStatus("LOCKED_S3", null);
                    for (GradeAppeal a : appeals) {
                        if (a.getStudentCode().equals(studentCode) && "APPROVED".equals(a.getStatus())) {
                            a.markStatus("EXPIRED_WINDOW");
                        }
                    }
                    rowStatus = "LOCKED_S3";
                }

                boolean rowLocked = "LOCKED_S3".equals(rowStatus)
                        || (sheetLockedS3 && !"UNLOCKED_FOR_EDIT".equals(rowStatus));
                if (rowLocked) {
                    appendWormLog(actorId, "TEACHER", currentAcr, "PH4_EXAM", "S3_LOCK_GUARD", "EDIT_LOCKED_GRADE_DENIED_403", "exam_grade_sheets", studentCode);
                    throw new AuthShieldException(
                            403,
                            "Grade Sheet Locked by S3 Signature",
                            "Điểm của học sinh '" + studentCode + "' đã khóa cứng S3 (hoặc đã hết hạn cửa sổ mở khóa 24 giờ). Vui lòng lập đơn phúc khảo Maker-Checker!",
                            "GRADE_SHEET_LOCKED_S3"
                    );
                }
            } else if (sheetLockedS3) {
                throw new AuthShieldException(
                        403,
                        "Grade Sheet Locked by S3 Signature",
                        "Bảng điểm lớp " + classId + " đã ký khóa cứng S3.",
                        "GRADE_SHEET_LOCKED_S3"
                );
            }

            // Guard 5: Calculate BR-031 on BigDecimal, Persist State & Append WORM Log
            GradeResult res = calculateGradeBr031(tx1, exemptTx2 ? BigDecimal.ZERO : tx2, exemptTx2, midterm, finalExam);
            if (targetStudent != null) {
                targetStudent.applyScores(
                        tx1.doubleValue(),
                        exemptTx2 ? 0.0 : tx2.doubleValue(),
                        exemptTx2,
                        midterm.doubleValue(),
                        finalExam.doubleValue()
                );
            }

            appendWormLog(actorId, activeScope, currentAcr, "PH4_EXAM", "UC-TCH-02", "UPDATE_STUDENT_GRADE", "exam_grades", classId + ":" + studentCode);

            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("ok", true);
            resp.put("student_code", studentCode);
            resp.put("class_id", classId);
            resp.put("average_score", res.averageScore());
            resp.put("academic_rank", res.academicRank());
            resp.put("formula_version", "BR-031-SPEC-003");
            return resp;
        } finally {
            domainLock.unlock();
        }
    }

    /**
     * Package-private test helper to simulate 24h expiration in JUnit tests without Thread.sleep.
     */
    public void forceExpireStudentUnlockWindowForTest(String studentCode) {
        domainLock.lock();
        try {
            Instant past = Instant.now().minus(Duration.ofHours(25));
            for (StudentGrade s : studentGrades) {
                if (s.getStudentCode().equals(studentCode)) {
                    s.updateStatus("UNLOCKED_FOR_EDIT", past);
                }
            }
        } finally {
            domainLock.unlock();
        }
    }

    public void lockGradeSheetS3(String actorUserId, String activeScope, String currentAcr, String classId) {
        if (!"S3".equals(currentAcr)) {
            throw new AuthShieldException(
                    403,
                    "Step-Up ACR=S3 Required",
                    "Vui lòng nâng cấp phiên lên ACR=S3 (Soft-HSM / FIDO2) trước khi ký khóa cứng bảng điểm!",
                    "STEP_UP_S3_REQUIRED"
            );
        }
        domainLock.lock();
        try {
            this.sheetLockedS3 = true;
            for (StudentGrade g : studentGrades) {
                g.updateStatus("LOCKED_S3", null);
            }
            for (GradeAppeal a : appeals) {
                if ("APPROVED".equals(a.getStatus())) {
                    a.markStatus("COMPLETED_EDIT");
                }
            }
            appendWormLog(actorUserId, activeScope, "S3", "PH4_EXAM", "UC-TCH-07", "LOCK_GRADE_SHEET_S3", "exam_grade_sheets", "GS-2026-HK1-" + classId + "-MATH");
        } finally {
            domainLock.unlock();
        }
    }

    public GradeAppeal approveGradeAppealChecker(String appealCode, String checkerUserId, String currentAcr) {
        if (!"S3".equals(currentAcr)) {
            throw new AuthShieldException(
                    403,
                    "Step-Up ACR=S3 Required",
                    "Phê duyệt mở khóa sửa điểm bắt buộc phải có chữ ký số ACR=S3.",
                    "STEP_UP_S3_REQUIRED"
            );
        }
        domainLock.lock();
        try {
            GradeAppeal appeal = appeals.stream()
                    .filter(a -> a.getAppealCode().equals(appealCode))
                    .findFirst()
                    .orElseThrow(() -> new AuthShieldException(404, "Appeal Not Found", "Không tìm thấy đơn phúc khảo " + appealCode, "APPEAL_NOT_FOUND"));

            if (appeal.getMakerId().equals(checkerUserId)) {
                appendWormLog(checkerUserId, "BOARD", "S3", "PH4_EXAM", "SOD_02_BLOCK", "ACCESS_DENIED_403", "grade_appeals", appealCode);
                throw new AuthShieldException(
                        403,
                        "SoD-02 Violation: Maker Cannot Be Checker",
                        "Chặn SoD-02: Người lập đơn phúc khảo (Maker) không được phép tự phê duyệt (Checker)!",
                        "SOD_02_SELF_APPROVAL_BLOCKED"
                );
            }

            if (!"PENDING_APPROVAL".equals(appeal.getStatus())) {
                throw new AuthShieldException(
                        409,
                        "Appeal Already Processed",
                        "Đơn phúc khảo '" + appealCode + "' đã được xử lý trước đó (trạng thái: " + appeal.getStatus() + ").",
                        "APPEAL_ALREADY_PROCESSED"
                );
            }

            Instant now = Instant.now();
            Instant expiresAt = now.plus(Duration.ofHours(24));
            String checkerSig = "SIG-CHECKER-S3-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
            appeal.markApproved(checkerUserId, checkerSig, now, expiresAt);

            // LOGIC-05: Unlock ONLY the targeted student row for 24h, do NOT unlock the entire class sheet
            for (StudentGrade stu : studentGrades) {
                if (stu.getStudentCode().equals(appeal.getStudentCode())) {
                    stu.updateStatus("UNLOCKED_FOR_EDIT", expiresAt);
                }
            }

            appendWormLog(checkerUserId, "BOARD", "S3", "PH4_EXAM", "UC-BRD-06", "UNLOCK_MAKER_CHECKER_24H", "grade_appeals", appealCode);
            return appeal;
        } finally {
            domainLock.unlock();
        }
    }

    public Map<String, Object> submitStudentAssignment(String actorUserId, boolean isParentPortal, String assignmentId, String fileName) {
        // SEC-07: Block Parents Portal from submitting student assignments
        if (isParentPortal) {
            appendWormLog(actorUserId, "PARENTS", "S2", "PH5_LMS_FIN", "UC-STU-07", "PARENT_SUBMIT_BLOCKED_403", "assignment_submissions", assignmentId);
            throw new AuthShieldException(
                    403,
                    "Parent Portal Action Forbidden",
                    "Tài khoản Cổng Phụ huynh chỉ có quyền tra cứu học vụ và thanh toán học phí, không được phép nộp bài tập hoặc làm bài kiểm tra thay Học sinh!",
                    "PARENT_PORTAL_ACTION_FORBIDDEN"
            );
        }
        int maxAttempts = 3;
        int current = assignmentAttempts.get();
        if (current >= maxAttempts) {
            throw new AuthShieldException(
                    400,
                    "Max Attempts Exceeded",
                    "Đã hết số lượt nộp bài cho phép (" + current + "/" + maxAttempts + " lượt)!",
                    "MAX_ATTEMPTS_EXCEEDED"
            );
        }
        int used = assignmentAttempts.incrementAndGet();
        String safeFile = (fileName == null || fileName.isBlank()) ? "NguyenHaiAn_12A1_Assignment_v" + used + ".pdf" : fileName.trim();
        String sha256 = computeHmacSha256(safeFile + "|" + Instant.now());
        appendWormLog(actorUserId, "STUDENT", "S1", "PH5_LMS_FIN", "UC-STU-07", "SUBMIT_ASSIGNMENT_SHA256", "assignment_submissions", assignmentId);
        return Map.of(
                "ok", true,
                "assignment_id", assignmentId,
                "attempt_number", used,
                "max_attempts", maxAttempts,
                "file_name", safeFile,
                "sha256_digest", sha256,
                "is_late", true,
                "penalty_percent", 10.0,
                "final_score", 8.1
        );
    }

    // =========================================================================
    // SEC-08, PERF-01 & PERF-02: CANONICAL WORM HMAC CHAIN & O(1) RING-BUFFER
    // =========================================================================

    private static String jsonEscape(String raw) {
        if (raw == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder(raw.length() + 8);
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> sb.append(c);
            }
        }
        return sb.toString();
    }

    public static String buildCanonicalWormPayload(
            int id,
            String createdAt,
            String actorUserId,
            String actorRole,
            String acrLevel,
            String subsystemCode,
            String useCaseCode,
            String actionType,
            String targetTable,
            String targetRecordId,
            String prevHmacHash
    ) {
        return "{\"id\":" + id
                + ",\"created_at\":\"" + jsonEscape(createdAt)
                + "\",\"actor_user_id\":\"" + jsonEscape(actorUserId)
                + "\",\"actor_role\":\"" + jsonEscape(actorRole)
                + "\",\"acr_level\":\"" + jsonEscape(acrLevel)
                + "\",\"subsystem_code\":\"" + jsonEscape(subsystemCode)
                + "\",\"use_case_code\":\"" + jsonEscape(useCaseCode)
                + "\",\"action_type\":\"" + jsonEscape(actionType)
                + "\",\"target_table\":\"" + jsonEscape(targetTable)
                + "\",\"target_record_id\":\"" + jsonEscape(targetRecordId)
                + "\",\"prev_hmac_hash\":\"" + jsonEscape(prevHmacHash)
                + "\"}";
    }

    public String computeHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(wormHmacKeyBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("HMAC-SHA256 unavailable", e);
        }
    }

    public WormLogEntry appendWormLog(
            String actorUserId,
            String actorRole,
            String acrLevel,
            String subsystemCode,
            String useCaseCode,
            String actionType,
            String targetTable,
            String targetRecordId
    ) {
        wormLock.writeLock().lock();
        try {
            int id = wormSeq.incrementAndGet();
            String prevHash = wormRingBuffer.isEmpty()
                    ? wormAnchorPrevHash
                    : wormRingBuffer.peekLast().entryHmacHash();
            String now = Instant.now().toString();
            String canonicalPayload = buildCanonicalWormPayload(
                    id, now, actorUserId, actorRole, acrLevel,
                    subsystemCode, useCaseCode, actionType, targetTable, targetRecordId, prevHash
            );
            String entryHash = computeHmacSha256(canonicalPayload);

            WormLogEntry entry = new WormLogEntry(
                    id, actorUserId, actorRole, acrLevel, subsystemCode, useCaseCode,
                    actionType, targetTable, targetRecordId, prevHash, entryHash, now
            );

            if (wormRingBuffer.size() >= maxWormEntries) {
                WormLogEntry evicted = wormRingBuffer.pollFirst();
                if (evicted != null) {
                    wormAnchorPrevHash = evicted.entryHmacHash();
                }
            }
            wormRingBuffer.addLast(entry);
            return entry;
        } finally {
            wormLock.writeLock().unlock();
        }
    }

    /**
     * Full cryptographic chain verification across all retained blocks from anchor hash.
     */
    public boolean verifyWormChain() {
        List<WormLogEntry> snapshot;
        String expectedPrev;
        wormLock.readLock().lock();
        try {
            snapshot = new ArrayList<>(wormRingBuffer);
            expectedPrev = wormAnchorPrevHash;
        } finally {
            wormLock.readLock().unlock();
        }

        for (WormLogEntry entry : snapshot) {
            if (!expectedPrev.equals(entry.prevHmacHash())) {
                cachedWormChainValid = false;
                return false;
            }
            String canonicalPayload = buildCanonicalWormPayload(
                    entry.id(), entry.createdAt(), entry.actorUserId(), entry.actorRole(), entry.acrLevel(),
                    entry.subsystemCode(), entry.useCaseCode(), entry.actionType(),
                    entry.targetTable(), entry.targetRecordId(), entry.prevHmacHash()
            );
            String recomputed = computeHmacSha256(canonicalPayload);
            if (!recomputed.equals(entry.entryHmacHash())) {
                cachedWormChainValid = false;
                return false;
            }
            expectedPrev = entry.entryHmacHash();
        }
        cachedWormChainValid = true;
        return true;
    }

    /**
     * PERF-02: O(1) cached integrity check for high-frequency /api/health & SSR page loads.
     */
    public boolean isCachedWormChainValid() {
        return cachedWormChainValid;
    }

    /**
     * Package-private test hook to simulate database tampering on WORM entries for negative security tests.
     */
    public void replaceWormEntryForTamperTest(int id, WormLogEntry tamperedEntry) {
        wormLock.writeLock().lock();
        try {
            List<WormLogEntry> list = new ArrayList<>(wormRingBuffer);
            wormRingBuffer.clear();
            for (WormLogEntry item : list) {
                wormRingBuffer.addLast(item.id() == id ? tamperedEntry : item);
            }
        } finally {
            wormLock.writeLock().unlock();
        }
    }

    public List<ScreenMeta> getAllowedWorkspaceScreens(UserAccount account, String activeScope) {
        if ("STUDENT".equals(activeScope) && account.isParentPortal()) {
            Set<String> parentAllowed = Set.of("SCR-STU-01", "SCR-STU-02", "SCR-STU-03", "SCR-STU-06");
            return sitemap28.stream().filter(s -> parentAllowed.contains(s.code())).toList();
        }
        if ("TEACHER".equals(activeScope) && account.homeroomClass() == null) {
            return sitemap28.stream()
                    .filter(s -> "TEACHER".equals(s.zone()) && !"SCR-TCH-05".equals(s.code()))
                    .toList();
        }
        return sitemap28.stream().filter(s -> activeScope.equals(s.zone())).toList();
    }

    public List<ScreenMeta> getSelfServiceScreens() {
        return sitemap28.stream()
                .filter(s -> "SCR-AUTH-03".equals(s.code()) || "SCR-AUTH-04".equals(s.code()))
                .toList();
    }

    public Map<String, Object> buildProblemDetail(int status, String title, String detail, String errorCode) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("type", "https://authshield.edu.vn/errors/" + errorCode.toLowerCase(Locale.ROOT));
        map.put("title", title);
        map.put("status", status);
        map.put("detail", detail);
        map.put("error_code", errorCode);
        map.put("traceId", AuthShieldException.newTraceId());
        return map;
    }

    public Map<String, UserAccount> getAllAccounts() {
        return Collections.unmodifiableMap(accounts);
    }

    public UserAccount getAccount(String username) {
        return accounts.get(username);
    }

    public List<ScreenMeta> getSitemap28() {
        return Collections.unmodifiableList(sitemap28);
    }

    public List<StudentGrade> getStudentGrades() {
        return Collections.unmodifiableList(studentGrades);
    }

    public List<StudentGrade> getStudentGradesForStudent(String studentCode) {
        return studentGrades.stream()
                .filter(g -> g.getStudentCode().equals(studentCode))
                .toList();
    }

    public List<GradeAppeal> getAppeals() {
        return Collections.unmodifiableList(appeals);
    }

    /**
     * Returns WORM entries in reverse chronological order (newest first) for Admin UI display.
     */
    public List<WormLogEntry> getWormLogs() {
        wormLock.readLock().lock();
        try {
            List<WormLogEntry> list = new ArrayList<>(wormRingBuffer);
            Collections.reverse(list);
            return Collections.unmodifiableList(list);
        } finally {
            wormLock.readLock().unlock();
        }
    }

    public int getWormLogCount() {
        wormLock.readLock().lock();
        try {
            return wormRingBuffer.size();
        } finally {
            wormLock.readLock().unlock();
        }
    }

    public boolean isSheetLockedS3() { return sheetLockedS3; }
    public void setSheetLockedS3(boolean locked) { this.sheetLockedS3 = locked; }
    public boolean isTuitionPaid() { return tuitionPaid; }
    public void setTuitionPaid(boolean paid) { this.tuitionPaid = paid; }
}
