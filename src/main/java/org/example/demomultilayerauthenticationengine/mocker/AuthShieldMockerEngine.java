package org.example.demomultilayerauthenticationengine.mocker;

import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class AuthShieldMockerEngine {

    private static final String WORM_HMAC_SECRET = "authshield-lms-worm-hmac-v2.1-dev-secret";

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
    ) {}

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
        public String studentId;
        public String studentCode;
        public String fullName;
        public double tx1;
        public double tx2;
        public boolean exemptTx2;
        public double midterm;
        public double finalExam;
        public double averageScore;
        public String academicRank;
        public String conductGrade;
        public String attendancePresent;
        public String status;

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

        public void recalculate() {
            GradeResult res = calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);
            this.averageScore = res.averageScore();
            this.academicRank = res.academicRank();
        }
    }

    public record GradeResult(double averageScore, String academicRank) {}

    public static class GradeAppeal {
        public String appealCode;
        public String gradeSheetId;
        public String classId;
        public String studentCode;
        public String studentName;
        public double oldScore;
        public double proposedNewScore;
        public String reason;
        public String makerId;
        public String makerUsername;
        public String checkerId;
        public String checkerS3Sig;
        public String status;
        public String createdAt;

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
    private final List<ScreenMeta> sitemap28 = new ArrayList<>();
    private final List<StudentGrade> studentGrades = new CopyOnWriteArrayList<>();
    private final List<GradeAppeal> appeals = new CopyOnWriteArrayList<>();
    private final List<WormLogEntry> wormLogs = new CopyOnWriteArrayList<>();
    private final AtomicInteger wormSeq = new AtomicInteger(0);
    private volatile boolean sheetLockedS3 = false;
    private volatile boolean tuitionPaid = false;

    public AuthShieldMockerEngine() {
        initAccounts();
        initSitemap28();
        initData();
    }

    private void initAccounts() {
        accounts.put("gv_kiem_pho_ht_01", new UserAccount(
            "8f14e45f-ceea-467a-a830-15b3a7490101",
            "gv_kiem_pho_ht_01",
            "TS. Nguyễn Văn Minh (Phó HT kiêm GV Toán)",
            "GV-BGH-01",
            List.of("ROLE_BOARD", "ROLE_TEACHER"),
            "TEACHER", "S2",
            List.of("12A1", "10A1"), "12A1",
            "STAFF_STUDENT", null,
            "12/08/1982", "Male",
            "Tầng 8, Tòa nhà Học vụ, Cầu Giấy, Thành phố Hà Nội",
            "0988112233", "001082044519", "12/04/2021",
            "Cục cảnh sát quản lý hành chính về trật tự xã hội",
            "Phó Hiệu Trưởng kiêm GV Bộ môn Toán (12A1, 10A1)",
            List.of("DualRole", "HD", "ACR-S2")
        ));

        accounts.put("hieu_truong_01", new UserAccount(
            "22222222-3333-4444-5555-666666666602",
            "hieu_truong_01",
            "NGƯT. Trần Thị Thu Hà (Hiệu Trưởng)",
            "BGH-001",
            List.of("ROLE_BOARD"),
            "BOARD", "S2",
            List.of(), null,
            "STAFF_STUDENT", null,
            "19/04/1975", "Female",
            "Số 12 Lý Thường Kiệt, Hoàn Kiếm, Thành phố Hà Nội",
            "0904556677", "001175009911", "08/03/2021",
            "Cục cảnh sát quản lý hành chính về trật tự xã hội",
            "Hiệu Trưởng · Chủ tịch Hội đồng Khoa học & Ký số S3",
            List.of("Board", "HD", "Checker")
        ));

        accounts.put("gv_thinh_giang_01", new UserAccount(
            "33333333-4444-5555-6666-777777777703",
            "gv_thinh_giang_01",
            "ThS. Phạm Quốc Tuấn (GV Bộ môn Vật Lý)",
            "GV-LY-08",
            List.of("ROLE_TEACHER"),
            "TEACHER", "S2",
            List.of("11A2"), null,
            "STAFF_STUDENT", null,
            "05/11/1988", "Male",
            "Số 18 Hoàng Quốc Việt, Cầu Giấy, Thành phố Hà Nội",
            "0977334455", "001088031209", "20/05/2021",
            "Cục cảnh sát quản lý hành chính về trật tự xã hội",
            "Giáo viên Bộ môn Vật Lý · Lớp 11A2",
            List.of("Teacher", "HD", "HK1-2026")
        ));

        accounts.put("hs_nguyen_an_12a1", new UserAccount(
            "44444444-5555-6666-7777-888888888804",
            "hs_nguyen_an_12a1",
            "Nguyễn Hải An (Học sinh Lớp 12A1)",
            "HS001",
            List.of("ROLE_STUDENT"),
            "STUDENT", "S1",
            List.of("12A1"), null,
            "STAFF_STUDENT", "HS001",
            "14/09/2009", "Male",
            "Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội",
            "0376621227", "001209028345", "10/05/2024",
            "Cục cảnh sát quản lý hành chính về trật tự xã hội",
            "Lớp 12A1 · Ban Khoa học Tự nhiên",
            List.of("NoKhoa", "HD", "Term 4")
        ));

        accounts.put("ph_nguyen_van_hai", new UserAccount(
            "55555555-6666-7777-8888-999999999905",
            "ph_nguyen_van_hai",
            "Ông Nguyễn Văn Hải (Phụ huynh HS Nguyễn Hải An - 12A1)",
            "PH001",
            List.of("ROLE_STUDENT"),
            "STUDENT", "S2",
            List.of("12A1"), null,
            "PARENTS", "HS001",
            "22/03/1979", "Male",
            "Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội",
            "0912345678", "001079019822", "18/06/2021",
            "Cục cảnh sát quản lý hành chính về trật tự xã hội",
            "Phụ huynh HS Nguyễn Hải An (HS001 · Lớp 12A1)",
            List.of("Parents", "HD", "HK1-2026")
        ));

        accounts.put("admin_root", new UserAccount(
            "11111111-2222-3333-4444-555555555501",
            "admin_root",
            "Kỹ sư Lê Hoàng Nam (Quản trị viên Hệ thống)",
            "ADM-001",
            List.of("ROLE_ADMIN"),
            "ADMIN", "S2",
            List.of(), null,
            "STAFF_STUDENT", null,
            "27/02/1990", "Male",
            "Trung tâm Dữ liệu & An toàn Thông tin, Nam Từ Liêm, Hà Nội",
            "0966889900", "001090051122", "14/07/2021",
            "Cục cảnh sát quản lý hành chính về trật tự xã hội",
            "Quản trị Hệ thống & Kiểm toán WORM (SoD-01/03)",
            List.of("Admin", "HD", "SoD-01")
        ));
    }

    private void initSitemap28() {
        // AUTH (4)
        sitemap28.add(new ScreenMeta("SCR-AUTH-01", "AUTH", "Đăng nhập SSO & VNeID", "Cổng Đăng nhập Tập trung OIDC PKCE & VNeID", "/login", "UC-01", "users", "Progressive Lockout 423"));
        sitemap28.add(new ScreenMeta("SCR-AUTH-02", "AUTH", "Thử thách Step-Up S2/S3", "Xác thực nâng cấp ACR S2/S3 (Soft-HSM / FIDO2)", "/auth/step-up", "UC-02", "step_up_challenges", "Step-Up ACR S3"));
        sitemap28.add(new ScreenMeta("SCR-AUTH-03", "AUTH", "Thiết bị & Phiên đăng nhập", "Quản lý Thiết bị Tin cậy & Thu hồi Phiên", "/account/devices", "UC-05", "user_sessions", "Zero Trust Session Revocation"));
        sitemap28.add(new ScreenMeta("SCR-AUTH-04", "AUTH", "Tự phục vụ & Đổi mật khẩu", "Cổng Tự phục vụ Tài khoản & Liên kết VNeID", "/account/self-service", "UC-06", "users", "Step-Up S2 Required"));

        // ADMIN (6)
        sitemap28.add(new ScreenMeta("SCR-ADM-01", "ADMIN", "Năm học & Mốc khóa sổ", "Quản trị Năm học, Học kỳ & Mốc Khóa sổ điểm", "/admin/academic-years", "UC-ADM-01", "academic_years", "SoD-01: Cấm sửa điểm"));
        sitemap28.add(new ScreenMeta("SCR-ADM-02", "ADMIN", "Khối lớp, Môn & Biểu điểm", "Cấu hình Khối lớp, Môn học & Trọng số BR-031", "/admin/curriculum", "UC-ADM-02..03", "subjects,grade_rules", "SoD-01 Enforced"));
        sitemap28.add(new ScreenMeta("SCR-ADM-03", "ADMIN", "Hồ sơ Nhân sự & Kiêm nhiệm", "Quản trị Nhân sự & Gán Vai trò Kiêm nhiệm", "/admin/staff", "UC-ADM-04..08", "users,user_roles", "No-Role-Duplication"));
        sitemap28.add(new ScreenMeta("SCR-ADM-04", "ADMIN", "Hồ sơ Học sinh & Phụ huynh", "Quản trị Hồ sơ Học sinh & Liên kết Phụ huynh", "/admin/students", "UC-ADM-09..10", "student_profiles", "ND-13/2023/ND-CP PII Mask"));
        sitemap28.add(new ScreenMeta("SCR-ADM-05", "ADMIN", "Phân quyền RBAC/ABAC", "Ma trận Phân quyền RBAC/ABAC & Chính sách PEP", "/admin/policies", "UC-ADM-11..12", "access_policies", "Step-Up S3 Required"));
        sitemap28.add(new ScreenMeta("SCR-ADM-06", "ADMIN", "Nhật ký WORM & Ngoại vi", "Tra cứu Nhật ký Kiểm toán Bất biến WORM & Cổng Ngoại vi", "/admin/audit", "UC-ADM-13..16", "audit_logs", "SoD-03 Read-Only HMAC Chain"));
        sitemap28.add(new ScreenMeta("SCR-ADM-07", "ADMIN", "Train AI Qwen3-8B & PII", "Trung Tâm Đóng Gói Dataset Ẩn Danh PII & Huấn Luyện Qwen3-8B Local (QLoRA)", "/admin/ai-model-training", "UC-23, UC-ADM-17..18, UC-BRD-16", "ai_training_datasets,ai_local_models", "NĐ 13/2023 PII Scrub + SoD-04 S3"));

        // BOARD (6)
        sitemap28.add(new ScreenMeta("SCR-BRD-01", "BOARD", "Dashboard Điều hành", "Bảng điều hành Ban Giám hiệu & KPI Toàn trường", "/board/dashboard", "UC-BRD-01", "kpi_snapshots", "Board Scope Only"));
        sitemap28.add(new ScreenMeta("SCR-BRD-02", "BOARD", "Hồ sơ HS & Đánh giá GV", "Giám sát Học lực Học sinh & Đánh giá Giảng dạy", "/board/overview", "UC-BRD-02..03", "student_profiles", "Read-Only Audit"));
        sitemap28.add(new ScreenMeta("SCR-BRD-03", "BOARD", "Duyệt TKB (S3) & Dự trù", "Phê duyệt Thời khóa biểu & Phân công Chuyên môn", "/board/schedule-approval", "UC-BRD-04..05", "schedules", "Step-Up S3 Required"));
        sitemap28.add(new ScreenMeta("SCR-BRD-04", "BOARD", "Duyệt Mở khóa Điểm (Checker)", "Phê duyệt Đơn Phúc khảo & Mở khóa Sửa điểm 24h", "/board/appeals", "UC-BRD-06", "grade_appeals", "SoD-02 Maker != Checker & S3"));
        sitemap28.add(new ScreenMeta("SCR-BRD-05", "BOARD", "Ký số Học bạ & Văn bằng", "Ký số S3 Học bạ Điện tử & Văn bằng Cuối năm", "/board/transcripts", "UC-BRD-07..08", "transcripts", "HSM S3 Signature"));
        sitemap28.add(new ScreenMeta("SCR-BRD-06", "BOARD", "Học phí, Thông báo & MOET", "Báo cáo Tài chính VNPAY & Đồng bộ Bộ GD&ĐT (MOET)", "/board/finance-moet", "UC-BRD-09..10", "tuition_payments", "HMAC-SHA256 Verified"));

        // TEACHER (6)
        sitemap28.add(new ScreenMeta("SCR-TCH-01", "TEACHER", "Lịch dạy & Điểm danh", "Lịch giảng dạy, Điểm danh tiết học & Sổ đầu bài", "/teacher/attendance", "UC-TCH-01..03", "attendance_logs", "Anti-IDOR Class Scope"));
        sitemap28.add(new ScreenMeta("SCR-TCH-02", "TEACHER", "Sổ điểm Bộ môn & Ký khóa S3", "Nhập điểm TX/GK/CK, Tính BR-031 & Ký khóa S3", "/teacher/grades", "UC-TCH-04..07", "exam_grade_sheets", "BR-031 HALF_UP + S3 Lock"));
        sitemap28.add(new ScreenMeta("SCR-TCH-03", "TEACHER", "Đơn xin Sửa điểm (Maker)", "Lập Đơn Phúc khảo / Đề nghị Mở khóa Điểm (Maker)", "/teacher/appeals", "UC-TCH-08", "grade_appeals", "SoD-02 Maker Role"));
        sitemap28.add(new ScreenMeta("SCR-TCH-04", "TEACHER", "Học liệu & Chấm bài tập", "Đăng Học liệu số, Giao bài & Chấm điểm LMS", "/teacher/lms", "UC-TCH-09..10", "assignments", "SHA-256 Submission Hash"));
        sitemap28.add(new ScreenMeta("SCR-TCH-05", "TEACHER", "Không gian GV Chủ nhiệm", "Quản lý Lớp Chủ nhiệm, Hạnh kiểm & Duyệt đơn nghỉ", "/teacher/homeroom", "UC-TCH-11..12", "homeroom_records", "Homeroom Class Guard"));
        sitemap28.add(new ScreenMeta("SCR-TCH-06", "TEACHER", "Sổ liên lạc & Hỏi đáp Q&A", "Trao đổi với Phụ huynh & Giải đáp Học sinh", "/teacher/messages", "UC-TCH-13", "messages", "Audit Logged"));

        // STUDENT (6)
        sitemap28.add(new ScreenMeta("SCR-STU-01", "STUDENT", "Hồ sơ & Thời khóa biểu", "Cổng Học sinh/Phụ huynh: Hồ sơ & Thời khóa biểu", "/student/home", "UC-STU-01..02", "student_profiles", "Anti-IDOR Student Scope"));
        sitemap28.add(new ScreenMeta("SCR-STU-02", "STUDENT", "Bảng điểm & Hạnh kiểm", "Tra cứu Bảng điểm Chi tiết, Xếp loại & Hạnh kiểm", "/student/grades", "UC-STU-03..04", "exam_grade_sheets", "Read-Only Verified"));
        sitemap28.add(new ScreenMeta("SCR-STU-03", "STUDENT", "Điểm danh & Đơn xin nghỉ", "Theo dõi Chuyên cần & Gửi Đơn xin nghỉ phép", "/student/attendance", "UC-STU-05..06", "attendance_logs", "Parent/Student Scope"));
        sitemap28.add(new ScreenMeta("SCR-STU-04", "STUDENT", "Học liệu & Nộp bài tập", "Tải Học liệu & Nộp bài tập LMS (Tối đa 3 lượt)", "/student/assignments", "UC-STU-07..08", "submissions", "Max 3 Attempts Guard"));
        sitemap28.add(new ScreenMeta("SCR-STU-05", "STUDENT", "Kiểm tra Online & Hỏi đáp", "Làm bài Kiểm tra Trực tuyến & Hỏi đáp Q&A", "/student/quizzes", "UC-STU-09..10", "quiz_attempts", "Student Only"));
        sitemap28.add(new ScreenMeta("SCR-STU-06", "STUDENT", "Học phí VNPAY & Biên lai", "Tra cứu Công nợ Học phí, Thanh toán VNPAY & Biên lai", "/student/tuition", "UC-STU-11..12", "tuition_payments", "Webhook HMAC-SHA256"));
        sitemap28.add(new ScreenMeta("SCR-STU-07", "STUDENT", "Gia sư AI Qwen3-8B 24/7", "Không Gian Gia Sư AI Cá Nhân Hóa 24/7 & Lộ Trình Ôn Tập (Qwen3-8B Local)", "/student/ai-tutor", "UC-26, UC-STU-14", "ai_knowledge_chunks,ai_agent_interaction_logs", "AI Anti-IDOR Guardrail + RAG bge-m3"));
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
            "PENDING_APPROVAL", "2026-11-23T14:20:00+07:00"
        ));

        appendWormLog("11111111-2222-3333-4444-555555555501", "ADMIN", "S3", "PH1_AUTH", "UC-ADM-08", "ASSIGN_DUAL_ROLE", "user_roles", "gv_kiem_pho_ht_01");
        appendWormLog("8f14e45f-ceea-467a-a830-15b3a7490101", "TEACHER", "S2", "PH4_EXAM", "UC-TCH-08", "CREATE_APPEAL_MAKER", "grade_appeals", "GA-2026-089");
    }

    /**
     * BR-031: Tính điểm trung bình môn với làm tròn HALF_UP (1 chữ số thập phân)
     * và hỗ trợ miễn cột điểm (zero-weight denominator reduction).
     */
    public static GradeResult calculateGradeBr031(double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam) {
        double numerator = tx1 + (exemptTx2 ? 0.0 : tx2) + (midterm * 2.0) + (finalExam * 3.0);
        double denominator = 1.0 + (exemptTx2 ? 0.0 : 1.0) + 2.0 + 3.0;
        BigDecimal avg = BigDecimal.valueOf(numerator)
            .divide(BigDecimal.valueOf(denominator), 1, RoundingMode.HALF_UP);
        double score = avg.doubleValue();

        String rank;
        if (score >= 8.0) {
            rank = "GIOI";
        } else if (score >= 6.5) {
            rank = "KHA";
        } else if (score >= 5.0) {
            rank = "TRUNG_BINH";
        } else {
            rank = "YEU";
        }
        return new GradeResult(score, rank);
    }

    public synchronized WormLogEntry appendWormLog(String actorUserId, String actorRole, String acrLevel,
                                                   String subsystemCode, String useCaseCode,
                                                   String actionType, String targetTable, String targetRecordId) {
        int id = wormSeq.incrementAndGet();
        String prevHash = wormLogs.isEmpty()
            ? "0".repeat(64)
            : wormLogs.get(0).entryHmacHash();
        String now = Instant.now().toString();
        String payload = id + "|" + actorUserId + "|" + actorRole + "|" + acrLevel + "|"
            + useCaseCode + "|" + actionType + "|" + targetTable + "|" + targetRecordId + "|" + prevHash;
        String entryHash = computeHmacSha256(payload);

        WormLogEntry entry = new WormLogEntry(
            id, actorUserId, actorRole, acrLevel, subsystemCode, useCaseCode,
            actionType, targetTable, targetRecordId, prevHash, entryHash, now
        );
        wormLogs.add(0, entry);
        return entry;
    }

    public static String computeHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(WORM_HMAC_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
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

    public boolean verifyWormChain() {
        List<WormLogEntry> chronological = new ArrayList<>(wormLogs);
        Collections.reverse(chronological);
        String expectedPrev = "0".repeat(64);
        for (WormLogEntry entry : chronological) {
            if (!expectedPrev.equals(entry.prevHmacHash())) {
                return false;
            }
            String payload = entry.id() + "|" + entry.actorUserId() + "|" + entry.actorRole() + "|" + entry.acrLevel() + "|"
                + entry.useCaseCode() + "|" + entry.actionType() + "|" + entry.targetTable() + "|" + entry.targetRecordId() + "|" + entry.prevHmacHash();
            String recomputed = computeHmacSha256(payload);
            if (!recomputed.equals(entry.entryHmacHash())) {
                return false;
            }
            expectedPrev = entry.entryHmacHash();
        }
        return true;
    }

    public List<ScreenMeta> getAllowedWorkspaceScreens(UserAccount account, String activeScope) {
        if ("STUDENT".equals(activeScope) && "PARENTS".equals(account.loginPortal())) {
            Set<String> parentAllowed = Set.of("SCR-STU-01", "SCR-STU-02", "SCR-STU-03", "SCR-STU-06");
            return sitemap28.stream().filter(s -> parentAllowed.contains(s.code())).toList();
        }
        if ("TEACHER".equals(activeScope) && account.homeroomClass() == null) {
            return sitemap28.stream()
                .filter(s -> "TEACHER".equals(s.zone()) && !"SCR-TCH-05".equals(s.code()))
                .toList();
        }
        if ("BOARD".equals(activeScope)) {
            return sitemap28.stream()
                .filter(s -> "BOARD".equals(s.zone()) || "SCR-ADM-07".equals(s.code()))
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
        map.put("traceId", "tr-" + UUID.randomUUID().toString().substring(0, 12));
        return map;
    }

    public Map<String, UserAccount> getAllAccounts() { return Collections.unmodifiableMap(accounts); }
    public UserAccount getAccount(String username) { return accounts.get(username); }
    public List<ScreenMeta> getSitemap28() { return Collections.unmodifiableList(sitemap28); }
    public List<StudentGrade> getStudentGrades() { return studentGrades; }
    public List<GradeAppeal> getAppeals() { return appeals; }
    public List<WormLogEntry> getWormLogs() { return wormLogs; }
    public boolean isSheetLockedS3() { return sheetLockedS3; }
    public void setSheetLockedS3(boolean locked) { this.sheetLockedS3 = locked; }
    public boolean isTuitionPaid() { return tuitionPaid; }
    public void setTuitionPaid(boolean paid) { this.tuitionPaid = paid; }
}
