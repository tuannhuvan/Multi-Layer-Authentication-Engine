package org.example.demomultilayerauthenticationengine.service;

import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * AuthShield-LMS Pure Java Core Engine (Ported from Python Contract Mocker & TypeScript api.ts).
 * Implements:
 * - 6 Preset Accounts across 2 Login Portals (STAFF_STUDENT & PARENTS)
 * - 28 Master Sitemap Screens across 5 Zones (AUTH, ADMIN, BOARD, TEACHER, STUDENT)
 * - BR-031 Grade Calculation (HALF_UP rounding, exempt zero-weight denominator adjustment)
 * - SoD-01 (Admin no grade edit), SoD-02 (Maker != Checker), SoD-03 (WORM HMAC-SHA256 chain)
 * - Anti-IDOR Guard (Teacher class scope & Student self-only scope)
 * - Step-Up Authentication (ACR S1 -> S2 -> S3 Soft-HSM / FIDO2)
 */
@Service
public class AuthShieldEngine {

    private static final String WORM_HMAC_SECRET = "authshield-worm-secret-2026-tcvn11930-l3";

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
            String loginPortal, // STAFF_STUDENT | PARENTS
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

    public record ScreenDef(
            String code,
            String zone, // AUTH | ADMIN | BOARD | TEACHER | STUDENT
            String route,
            String shortTitle,
            String title,
            String useCases,
            String tables,
            String securityNote
    ) {}

    public record GradeCalcResult(
            double averageScore,
            String academicRank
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
        public String status; // DRAFT | LOCKED_S3 | UNLOCKED_FOR_EDIT

        public StudentGrade(String studentId, String studentCode, String fullName,
                            double tx1, double tx2, boolean exemptTx2,
                            double midterm, double finalExam,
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
            recalc();
        }

        public void recalc() {
            GradeCalcResult res = calculateGradeBr031(tx1, tx2, exemptTx2, midterm, finalExam);
            this.averageScore = res.averageScore();
            this.academicRank = res.academicRank();
        }
    }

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
        public String status; // PENDING_APPROVAL | APPROVED | REJECTED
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

    private final Map<String, UserAccount> presetAccounts = new LinkedHashMap<>();
    private final List<ScreenDef> masterSitemap28 = new ArrayList<>();
    private final List<StudentGrade> students = new CopyOnWriteArrayList<>();
    private final List<GradeAppeal> appeals = new CopyOnWriteArrayList<>();
    private final List<WormLogEntry> wormLogs = new CopyOnWriteArrayList<>();

    public AuthShieldEngine() {
        initAccounts();
        initMasterSitemap28();
        initSeedData();
    }

    private void initAccounts() {
        presetAccounts.put("gv_kiem_pho_ht_01", new UserAccount(
                "8f14e45f-ceea-467a-a830-15b3a7490101", "gv_kiem_pho_ht_01",
                "TS. Nguyễn Văn Minh (Phó HT kiêm GV Toán)", "GV-BGH-01",
                List.of("ROLE_BOARD", "ROLE_TEACHER"), "TEACHER", "S2",
                List.of("12A1", "10A1"), "12A1", "STAFF_STUDENT", null,
                "12/08/1982", "Male", "Tầng 8, Tòa nhà Học vụ, Cầu Giấy, Thành phố Hà Nội",
                "0988112233", "001082044519", "12/04/2021",
                "Cục cảnh sát quản lý hành chính về trật tự xã hội",
                "Phó Hiệu Trưởng kiêm GV Bộ môn Toán (12A1, 10A1)",
                List.of("DualRole", "HD", "ACR-S2")
        ));
        presetAccounts.put("hieu_truong_01", new UserAccount(
                "22222222-3333-4444-5555-666666666602", "hieu_truong_01",
                "NGƯT. Trần Thị Thu Hà (Hiệu Trưởng)", "BGH-001",
                List.of("ROLE_BOARD"), "BOARD", "S2",
                List.of(), null, "STAFF_STUDENT", null,
                "19/04/1975", "Female", "Số 12 Lý Thường Kiệt, Hoàn Kiếm, Thành phố Hà Nội",
                "0904556677", "001175009911", "08/03/2021",
                "Cục cảnh sát quản lý hành chính về trật tự xã hội",
                "Hiệu Trưởng · Chủ tịch Hội đồng Khoa học & Ký số S3",
                List.of("Board", "HD", "Checker")
        ));
        presetAccounts.put("gv_thinh_giang_01", new UserAccount(
                "33333333-4444-5555-6666-777777777703", "gv_thinh_giang_01",
                "ThS. Phạm Quốc Tuấn (GV Bộ môn Vật Lý)", "GV-LY-08",
                List.of("ROLE_TEACHER"), "TEACHER", "S2",
                List.of("11A2"), null, "STAFF_STUDENT", null,
                "05/11/1988", "Male", "Số 18 Hoàng Quốc Việt, Cầu Giấy, Thành phố Hà Nội",
                "0977334455", "001088031209", "20/05/2021",
                "Cục cảnh sát quản lý hành chính về trật tự xã hội",
                "Giáo viên Bộ môn Vật Lý · Lớp 11A2",
                List.of("Teacher", "HD", "HK1-2026")
        ));
        presetAccounts.put("hs_nguyen_an_12a1", new UserAccount(
                "44444444-5555-6666-7777-888888888804", "hs_nguyen_an_12a1",
                "Nguyễn Hải An (Học sinh Lớp 12A1)", "HS001",
                List.of("ROLE_STUDENT"), "STUDENT", "S1",
                List.of("12A1"), null, "STAFF_STUDENT", "HS001",
                "14/09/2009", "Male", "Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội",
                "0376621227", "001209028345", "10/05/2024",
                "Cục cảnh sát quản lý hành chính về trật tự xã hội",
                "Lớp 12A1 · Ban Khoa học Tự nhiên",
                List.of("NoKhoa", "HD", "Term 4")
        ));
        presetAccounts.put("ph_nguyen_van_hai", new UserAccount(
                "55555555-6666-7777-8888-999999999905", "ph_nguyen_van_hai",
                "Ông Nguyễn Văn Hải (Phụ huynh HS Nguyễn Hải An)", "PH001",
                List.of("ROLE_STUDENT"), "STUDENT", "S2",
                List.of("12A1"), null, "PARENTS", "HS001",
                "22/03/1979", "Male", "Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội",
                "0912345678", "001079019822", "18/06/2021",
                "Cục cảnh sát quản lý hành chính về trật tự xã hội",
                "Phụ huynh HS Nguyễn Hải An (HS001 · Lớp 12A1)",
                List.of("Parents", "HD", "HK1-2026")
        ));
        presetAccounts.put("admin_root", new UserAccount(
                "11111111-2222-3333-4444-555555555501", "admin_root",
                "Kỹ sư Lê Hoàng Nam (Quản trị viên Hệ thống)", "ADM-001",
                List.of("ROLE_ADMIN"), "ADMIN", "S2",
                List.of(), null, "STAFF_STUDENT", null,
                "27/02/1990", "Male", "Trung tâm Dữ liệu & An toàn Thông tin, Nam Từ Liêm, Hà Nội",
                "0966889900", "001090051122", "14/07/2021",
                "Cục cảnh sát quản lý hành chính về trật tự xã hội",
                "Quản trị Hệ thống & Kiểm toán WORM (SoD-01/03)",
                List.of("Admin", "HD", "SoD-01")
        ));
    }

    private void initMasterSitemap28() {
        // AUTH (4)
        masterSitemap28.add(new ScreenDef("SCR-AUTH-01", "AUTH", "/login", "Cổng Đăng nhập SSO", "Cổng Đăng nhập Tập trung SSO-MFA & VNeID L2", "UC-01", "users, sso_sessions", "OIDC PKCE S256 & Progressive Lockout 423"));
        masterSitemap28.add(new ScreenDef("SCR-AUTH-02", "AUTH", "/step-up", "Nâng cấp ACR S2/S3", "Thử thách Step-Up MFA (S2) & Ký số Soft-HSM (S3)", "UC-02", "step_up_challenges", "Bắt buộc S3 khi khóa sổ điểm & duyệt phúc khảo"));
        masterSitemap28.add(new ScreenDef("SCR-AUTH-03", "AUTH", "/account/devices", "Thiết bị & Phiên SSO", "Quản lý Thiết bị Tin cậy & Thu hồi Phiên Từ xa", "UC-03", "user_devices, refresh_tokens", "Zero Trust Device Fingerprinting"));
        masterSitemap28.add(new ScreenDef("SCR-AUTH-04", "AUTH", "/account/security", "Tự phục vụ Bảo mật", "Đổi mật khẩu, Khôi phục MFA & Nhật ký cá nhân", "UC-05", "users, security_events", "Tự phục vụ an toàn theo NĐ 13/2023"));

        // ADMIN (6)
        masterSitemap28.add(new ScreenDef("SCR-ADM-01", "ADMIN", "/admin/academic-years", "Năm học & Mốc khóa sổ", "Quản lý Năm học, Học kỳ & Lịch khóa sổ điểm", "UC-ADM-01..02", "academic_years, semesters", "SoD-01: Admin không được sửa điểm thi"));
        masterSitemap28.add(new ScreenDef("SCR-ADM-02", "ADMIN", "/admin/curriculum", "Khối lớp, Môn & Biểu điểm", "Cấu hình Khối lớp, Môn học & Công thức BR-031", "UC-ADM-03..05", "grades, classes, subjects", "Tham số hệ số điểm (TX=1, GK=2, CK=3)"));
        masterSitemap28.add(new ScreenDef("SCR-ADM-03", "ADMIN", "/admin/staff-rbac", "Nhân sự & Phân quyền RBAC", "Quản lý Tài khoản, Vai trò Kiêm nhiệm (No-Duplication)", "UC-ADM-06..08", "users, user_roles", "Gán đa vai trò BOARD + TEACHER"));
        masterSitemap28.add(new ScreenDef("SCR-ADM-04", "ADMIN", "/admin/students-import", "Nhập Hồ sơ HS & Phụ huynh", "Import Danh sách Học sinh & Liên kết Phụ huynh", "UC-ADM-09..10", "student_profiles, parent_links", "Mã hóa PII theo NĐ 13/2023"));
        masterSitemap28.add(new ScreenDef("SCR-ADM-05", "ADMIN", "/admin/security-policy", "Chính sách Zero Trust", "Cấu hình Lockout 423, Session TTL & Rate Limit", "UC-ADM-11..12", "security_policies", "Yêu cầu Step-Up S3 khi thay đổi"));
        masterSitemap28.add(new ScreenDef("SCR-ADM-06", "ADMIN", "/admin/audit-worm", "Nhật ký WORM & Ngoại vi", "Tra cứu Nhật ký Kiểm toán Bất biến (WORM) & Cổng tích hợp", "UC-08, UC-ADM-13..16", "audit_logs, external_integrations", "SoD-03 Read-Only HMAC-SHA256 Chain Verifier"));

        // BOARD (6)
        masterSitemap28.add(new ScreenDef("SCR-BRD-01", "BOARD", "/board/dashboard", "Dashboard Điều hành", "Tổng quan KPI Học vụ, Sĩ số & Tiến độ khóa sổ", "UC-BRD-01", "kpi_snapshots", "Tổng hợp toàn trường Real-time"));
        masterSitemap28.add(new ScreenDef("SCR-BRD-02", "BOARD", "/board/students-teachers", "Hồ sơ HS & Đánh giá GV", "Giám sát Học lực, Hạnh kiểm & Đánh giá Giáo viên", "UC-BRD-02..03", "student_profiles, teacher_evals", "Phạm vi toàn trường ROLE_BOARD"));
        masterSitemap28.add(new ScreenDef("SCR-BRD-03", "BOARD", "/board/timetable-approve", "Duyệt TKB (S3) & Dự trù", "Phê duyệt Thời khóa biểu chính thức bằng chữ ký S3", "UC-BRD-04..05", "timetables, budgets", "Bắt buộc Step-Up ACR=S3"));
        masterSitemap28.add(new ScreenDef("SCR-BRD-04", "BOARD", "/board/appeals", "Duyệt Mở khóa Điểm (Checker)", "Phê duyệt Đơn Phúc khảo Sửa điểm 24h (Maker-Checker)", "UC-BRD-06", "grade_appeals, exam_grade_sheets", "SoD-02: Cấm Maker tự duyệt đơn của mình (403)"));
        masterSitemap28.add(new ScreenDef("SCR-BRD-05", "BOARD", "/board/transcripts-s3", "Ký số Học bạ & Văn bằng", "Ký số S3 Học bạ Điện tử & Đẩy dữ liệu lên Bộ GD&ĐT", "UC-BRD-07..08", "digital_transcripts, moet_sync", "Chứng thư số HSM S3"));
        masterSitemap28.add(new ScreenDef("SCR-BRD-06", "BOARD", "/board/finance-moet", "Học phí, Thông báo & MOET", "Đối soát Công nợ VNPAY & Phát hành Thông báo toàn trường", "UC-BRD-09..10", "tuition_invoices, notices", "Đối soát Webhook HMAC-SHA256"));

        // TEACHER (6)
        masterSitemap28.add(new ScreenDef("SCR-TCH-01", "TEACHER", "/teacher/attendance", "Lịch dạy, Điểm danh & Sổ đầu bài", "Thời khóa biểu Giảng dạy, Điểm danh tiết học & Sổ đầu bài", "UC-TCH-01..03", "teaching_schedules, attendance", "Anti-IDOR: Chỉ truy cập lớp được phân công"));
        masterSitemap28.add(new ScreenDef("SCR-TCH-02", "TEACHER", "/teacher/grades", "Sổ điểm Bộ môn & Ký khóa S3", "Nhập điểm thành phần (BR-031 HALF_UP) & Ký khóa sổ S3", "UC-TCH-04..07", "exam_grade_sheets, student_grades", "Anti-IDOR + BR-031 + Step-Up S3"));
        masterSitemap28.add(new ScreenDef("SCR-TCH-03", "TEACHER", "/teacher/appeals", "Đơn xin Sửa điểm (Maker)", "Lập Đơn Đề nghị Mở khóa Sửa điểm sau khi khóa sổ S3", "UC-TCH-08", "grade_appeals", "Maker ký đề nghị → Chuyển BGH Checker"));
        masterSitemap28.add(new ScreenDef("SCR-TCH-04", "TEACHER", "/teacher/assignments", "Học liệu, Giao & Chấm bài", "Đăng tải Học liệu LMS, Giao bài tập & Chấm điểm", "UC-TCH-09..11", "lms_materials, assignments", "Kiểm soát hạn nộp & SHA-256"));
        masterSitemap28.add(new ScreenDef("SCR-TCH-05", "TEACHER", "/teacher/homeroom", "Không gian GV Chủ nhiệm", "Xếp loại Hạnh kiểm, Duyệt đơn nghỉ & Sổ liên lạc lớp CN", "UC-TCH-12..14", "homeroom_records, leave_requests", "Chỉ hiển thị khi có phân công Lớp Chủ nhiệm"));
        masterSitemap28.add(new ScreenDef("SCR-TCH-06", "TEACHER", "/teacher/messages", "Sổ liên lạc & Hỏi đáp Q&A", "Trao đổi Trực tiếp với Phụ huynh & Học sinh", "UC-TCH-15", "messages, qa_threads", "Lưu vết trao đổi học vụ"));

        // STUDENT & PARENTS (6)
        masterSitemap28.add(new ScreenDef("SCR-STU-01", "STUDENT", "/student/overview", "Dashboard, Hồ sơ & TKB", "Hồ sơ Học sinh, Thời khóa biểu tuần & Lịch thi", "UC-STU-01..02", "student_profiles, timetables", "Anti-IDOR: Chỉ xem đúng dữ liệu HS001"));
        masterSitemap28.add(new ScreenDef("SCR-STU-02", "STUDENT", "/student/grades", "Bảng điểm & Hạnh kiểm", "Tra cứu Bảng điểm chi tiết, Xếp loại Học lực & Hạnh kiểm", "UC-STU-03..04", "student_grades, conduct_records", "Đọc từ bản đã ký S3"));
        masterSitemap28.add(new ScreenDef("SCR-STU-03", "STUDENT", "/student/attendance", "Điểm danh & Đơn xin nghỉ", "Theo dõi Chuyên cần & Gửi Đơn xin nghỉ học trực tuyến", "UC-STU-05..06", "attendance_logs, leave_requests", "Đồng bộ GV Chủ nhiệm"));
        masterSitemap28.add(new ScreenDef("SCR-STU-04", "STUDENT", "/student/homework", "Học liệu & Nộp bài tập", "Tải Học liệu & Nộp bài tập (Tối đa 3 lượt, SHA-256)", "UC-STU-07..08", "lms_submissions", "Ẩn với cổng Phụ huynh (Parents)"));
        masterSitemap28.add(new ScreenDef("SCR-STU-05", "STUDENT", "/student/quizzes", "Kiểm tra Online & Hỏi đáp", "Làm bài Kiểm tra Trực tuyến & Diễn đàn Q&A", "UC-STU-09..10", "online_quizzes, qa_threads", "Ẩn với cổng Phụ huynh (Parents)"));
        masterSitemap28.add(new ScreenDef("SCR-STU-06", "STUDENT", "/student/tuition", "Học phí VNPAY & Biên lai", "Tra cứu Công nợ, Thanh toán VNPAY HMAC & Biên lai Điện tử", "UC-STU-11..12", "tuition_invoices, tuition_payments", "Webhook HMAC-SHA256 & E-Receipt"));
    }

    private void initSeedData() {
        students.add(new StudentGrade("44444444-5555-6666-7777-888888888804", "HS001", "Nguyễn Hải An", 8.5, 8.0, false, 8.5, 9.0, "TỐT", "44/45 tiết", "DRAFT"));
        students.add(new StudentGrade("44444444-5555-6666-7777-888888888805", "HS002", "Trần Minh Châu", 7.5, 7.0, false, 6.5, 6.5, "TỐT", "45/45 tiết", "LOCKED_S3"));
        students.add(new StudentGrade("44444444-5555-6666-7777-888888888806", "HS003", "Lê Quốc Bảo", 8.0, 0.0, true, 8.0, 8.0, "KHÁ", "43/45 tiết", "DRAFT"));
        students.add(new StudentGrade("44444444-5555-6666-7777-888888888807", "HS004", "Phạm Hoàng Long", 4.5, 4.0, false, 4.5, 4.5, "ĐẠT", "40/45 tiết", "DRAFT"));

        appeals.add(new GradeAppeal(
                "GA-2026-089", "GS-2026-HK1-12A1-MATH", "12A1",
                "HS002", "Trần Minh Châu", 6.5, 8.0,
                "Chấm sót câu 4b hình học không gian (có biên bản chấm phúc khảo đính kèm)",
                "8f14e45f-ceea-467a-a830-15b3a7490101", "gv_kiem_pho_ht_01",
                "PENDING_APPROVAL", "2026-11-23T14:20:00+07:00"
        ));

        appendWormLog("11111111-2222-3333-4444-555555555501", "ADMIN", "S3", "PH1_AUTH", "UC-ADM-08", "ASSIGN_DUAL_ROLE", "user_roles", "gv_kiem_pho_ht_01");
        appendWormLog("8f14e45f-ceea-467a-a830-15b3a7490101", "TEACHER", "S2", "PH4_EXAM", "UC-TCH-08", "CREATE_APPEAL_MAKER", "grade_appeals", "GA-2026-089");
    }

    /**
     * BR-031 Grade Calculation:
     * TX1 (weight 1) + TX2 (weight 1 unless exempt) + Midterm (weight 2) + FinalExam (weight 3)
     * Rounded to 1 decimal place with RoundingMode.HALF_UP.
     */
    public static GradeCalcResult calculateGradeBr031(double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam) {
        BigDecimal total = BigDecimal.valueOf(tx1)
                .add(BigDecimal.valueOf(midterm).multiply(BigDecimal.valueOf(2)))
                .add(BigDecimal.valueOf(finalExam).multiply(BigDecimal.valueOf(3)));
        int weightSum = 6;
        if (!exemptTx2) {
            total = total.add(BigDecimal.valueOf(tx2));
            weightSum = 7;
        }
        BigDecimal avg = total.divide(BigDecimal.valueOf(weightSum), 1, RoundingMode.HALF_UP);
        double avgVal = avg.doubleValue();
        String rank;
        if (avgVal >= 8.0) {
            rank = "GIOI";
        } else if (avgVal >= 6.5) {
            rank = "KHA";
        } else if (avgVal >= 5.0) {
            rank = "TRUNG_BINH";
        } else {
            rank = "YEU";
        }
        return new GradeCalcResult(avgVal, rank);
    }

    public static String computeHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(WORM_HMAC_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : raw) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("HMAC-SHA256 failed", e);
        }
    }

    public synchronized WormLogEntry appendWormLog(
            String actorUserId, String actorRole, String acrLevel,
            String subsystemCode, String useCaseCode, String actionType,
            String targetTable, String targetRecordId) {
        String prevHash = wormLogs.isEmpty() ? "0".repeat(64) : wormLogs.get(0).entryHmacHash();
        int nextId = wormLogs.isEmpty() ? 1 : wormLogs.get(0).id() + 1;
        String now = Instant.now().toString();
        String payload = nextId + "|" + actorUserId + "|" + actorRole + "|" + acrLevel + "|"
                + subsystemCode + "|" + useCaseCode + "|" + actionType + "|" + targetRecordId + "|" + prevHash;
        String entryHash = computeHmacSha256(payload);
        WormLogEntry entry = new WormLogEntry(
                nextId, actorUserId, actorRole, acrLevel, subsystemCode, useCaseCode,
                actionType, targetTable, targetRecordId, prevHash, entryHash, now
        );
        wormLogs.add(0, entry);
        return entry;
    }

    public boolean verifyWormChainIntegrity() {
        List<WormLogEntry> asc = new ArrayList<>(wormLogs);
        Collections.reverse(asc);
        String expectedPrev = "0".repeat(64);
        for (WormLogEntry e : asc) {
            if (!expectedPrev.equals(e.prevHmacHash())) {
                return false;
            }
            String payload = e.id() + "|" + e.actorUserId() + "|" + e.actorRole() + "|" + e.acrLevel() + "|"
                    + e.subsystemCode() + "|" + e.useCaseCode() + "|" + e.actionType() + "|" + e.targetRecordId() + "|" + e.prevHmacHash();
            String recalculated = computeHmacSha256(payload);
            if (!recalculated.equals(e.entryHmacHash())) {
                return false;
            }
            expectedPrev = e.entryHmacHash();
        }
        return true;
    }

    public Map<String, UserAccount> getPresetAccounts() {
        return presetAccounts;
    }

    public UserAccount getAccount(String username) {
        return presetAccounts.get(username);
    }

    public List<ScreenDef> getMasterSitemap28() {
        return masterSitemap28;
    }

    public List<ScreenDef> getAllowedWorkspaceScreens(UserAccount acc, String activeScope) {
        if ("STUDENT".equals(activeScope) && "PARENTS".equals(acc.loginPortal())) {
            Set<String> parentAllowed = Set.of("SCR-STU-01", "SCR-STU-02", "SCR-STU-03", "SCR-STU-06");
            return masterSitemap28.stream().filter(s -> parentAllowed.contains(s.code())).toList();
        }
        if ("TEACHER".equals(activeScope) && acc.homeroomClass() == null) {
            return masterSitemap28.stream()
                    .filter(s -> "TEACHER".equals(s.zone()) && !"SCR-TCH-05".equals(s.code()))
                    .toList();
        }
        return masterSitemap28.stream().filter(s -> activeScope.equals(s.zone())).toList();
    }

    public List<ScreenDef> getSelfServiceScreens() {
        return masterSitemap28.stream()
                .filter(s -> "SCR-AUTH-03".equals(s.code()) || "SCR-AUTH-04".equals(s.code()))
                .toList();
    }

    public List<StudentGrade> getStudents() {
        return students;
    }

    public List<GradeAppeal> getAppeals() {
        return appeals;
    }

    public List<WormLogEntry> getWormLogs() {
        return wormLogs;
    }

    public static Map<String, Object> problemDetail(int status, String title, String detail, String errorCode) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "https://authshield.edu.vn/errors/" + errorCode.toLowerCase(Locale.ROOT));
        body.put("title", title);
        body.put("status", status);
        body.put("detail", detail);
        body.put("error_code", errorCode);
        body.put("traceId", "tr-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        return body;
    }
}
