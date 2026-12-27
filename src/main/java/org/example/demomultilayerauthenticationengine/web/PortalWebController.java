package org.example.demomultilayerauthenticationengine.web;

import jakarta.servlet.http.HttpSession;
import org.example.demomultilayerauthenticationengine.ai.AiTrainingService;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine.*;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.*;

@Controller
public class PortalWebController {

    private static final String SESSION_USER = "AUTHSHIELD_USER";
    private static final String SESSION_SCOPE = "AUTHSHIELD_SCOPE";
    private static final String SESSION_ACR = "AUTHSHIELD_ACR";

    private final AuthShieldMockerEngine engine;
    private final AiTrainingService aiService;

    public PortalWebController(AuthShieldMockerEngine engine, AiTrainingService aiService) {
        this.engine = engine;
        this.aiService = aiService;
    }

    @GetMapping("/")
    public String root(HttpSession session) {
        return session.getAttribute(SESSION_USER) == null ? "redirect:/login" : "redirect:/portal";
    }

    @GetMapping("/login")
    public String loginPage(@RequestParam(defaultValue = "STAFF_STUDENT") String portal, Model model) {
        model.addAttribute("portal", portal);
        model.addAttribute("staffAccounts", engine.getAllAccounts().values().stream()
            .filter(a -> "STAFF_STUDENT".equals(a.loginPortal())).toList());
        return "login";
    }

    @PostMapping("/login")
    public String doLogin(
        @RequestParam(defaultValue = "STAFF_STUDENT") String portal,
        @RequestParam(required = false) String username,
        @RequestParam(required = false) String phone,
        HttpSession session,
        RedirectAttributes ra
    ) {
        String targetUser = "PARENTS".equals(portal)
            ? "ph_nguyen_van_hai"
            : (username == null || username.isBlank() ? "gv_kiem_pho_ht_01" : username.trim());

        UserAccount acc = engine.getAccount(targetUser);
        if (acc == null) {
            ra.addFlashAttribute("errorMsg", "Tài khoản '" + targetUser + "' không tồn tại trong hệ thống.");
            return "redirect:/login?portal=" + portal;
        }

        session.setAttribute(SESSION_USER, acc);
        session.setAttribute(SESSION_SCOPE, acc.defaultScope());
        session.setAttribute(SESSION_ACR, acc.defaultAcr());

        engine.appendWormLog(acc.userId(), acc.defaultScope(), acc.defaultAcr(), "PH1_AUTH", "UC-01", "LOGIN_SSO_JAVA", "users", acc.username());
        ra.addFlashAttribute("successMsg", "Đăng nhập thành công: " + acc.fullName() + " (" + acc.defaultScope() + ")");
        return "redirect:/portal";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login";
    }

    @GetMapping("/portal")
    public String portal(
        @RequestParam(required = false) String screen,
        @RequestParam(required = false, defaultValue = "auto") String mode,
        HttpSession session,
        Model model
    ) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";

        String activeScope = (String) session.getAttribute(SESSION_SCOPE);
        String currentAcr = (String) session.getAttribute(SESSION_ACR);
        boolean isParent = "PARENTS".equals(acc.loginPortal());
        boolean canSeeDashboard = "BOARD".equals(activeScope) || "ADMIN".equals(activeScope);

        List<ScreenMeta> workspaceScreens = engine.getAllowedWorkspaceScreens(acc, activeScope);
        List<ScreenMeta> selfScreens = engine.getSelfServiceScreens();

        String activeScreenCode = screen;
        boolean showDashboard = "dashboard".equals(mode) && canSeeDashboard;
        if (activeScreenCode == null || activeScreenCode.isBlank()) {
            if ("BOARD".equals(activeScope) && !"screen".equals(mode)) {
                showDashboard = true;
                activeScreenCode = "SCR-BRD-01";
            } else {
                activeScreenCode = workspaceScreens.isEmpty() ? "SCR-AUTH-03" : workspaceScreens.get(0).code();
            }
        }

        // Strict RBAC screen check
        String finalCode = activeScreenCode;
        boolean allowed = workspaceScreens.stream().anyMatch(s -> s.code().equals(finalCode))
            || selfScreens.stream().anyMatch(s -> s.code().equals(finalCode));
        if (!allowed) {
            activeScreenCode = workspaceScreens.get(0).code();
            model.addAttribute("errorMsg", "403 RBAC Guard: Tài khoản không có quyền truy cập màn hình " + finalCode);
        }

        String resolvedCode = activeScreenCode;
        ScreenMeta currentScreen = engine.getSitemap28().stream()
            .filter(s -> s.code().equals(resolvedCode))
            .findFirst().orElse(workspaceScreens.get(0));

        populateCommonModel(model, acc, activeScope, currentAcr, isParent, canSeeDashboard, workspaceScreens, selfScreens);
        model.addAttribute("showDashboard", showDashboard);
        model.addAttribute("activeScreen", currentScreen);
        model.addAttribute("grades", engine.getStudentGrades());
        model.addAttribute("appeals", engine.getAppeals());
        model.addAttribute("wormLogs", engine.getWormLogs());
        model.addAttribute("wormChainValid", engine.verifyWormChain());
        model.addAttribute("sheetLockedS3", engine.isSheetLockedS3());
        model.addAttribute("tuitionPaid", engine.isTuitionPaid());
        model.addAttribute("aiConfig", aiService.getConfig());
        model.addAttribute("aiDatasets", aiService.getDatasets());
        model.addAttribute("aiModels", aiService.getModels());
        model.addAttribute("aiRlhfSamples", aiService.getRlhfSamples());
        return "portal";
    }

    @GetMapping("/portal/profile")
    public String profile(HttpSession session, Model model) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";

        String activeScope = (String) session.getAttribute(SESSION_SCOPE);
        String currentAcr = (String) session.getAttribute(SESSION_ACR);
        boolean isParent = "PARENTS".equals(acc.loginPortal());
        boolean canSeeDashboard = "BOARD".equals(activeScope) || "ADMIN".equals(activeScope);

        populateCommonModel(model, acc, activeScope, currentAcr, isParent, canSeeDashboard,
            engine.getAllowedWorkspaceScreens(acc, activeScope), engine.getSelfServiceScreens());
        model.addAttribute("displayName", acc.fullName().split("\\(")[0].trim());
        return "profile";
    }

    @PostMapping("/portal/switch-workspace")
    public String switchWorkspace(@RequestParam String targetScope, HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        if (!acc.roles().contains("ROLE_" + targetScope)) {
            ra.addFlashAttribute("errorMsg", "403 PEP Guard: Không có quyền chuyển sang " + targetScope);
            return "redirect:/portal";
        }
        session.setAttribute(SESSION_SCOPE, targetScope);
        engine.appendWormLog(acc.userId(), targetScope, (String) session.getAttribute(SESSION_ACR), "PH1_AUTH", "UC-04", "WORKSPACE_SWITCH", "workspace_switch_logs", acc.username());
        ra.addFlashAttribute("successMsg", "UC-04: Đã chuyển góc làm việc sang " + targetScope + ". Menu đã tự động lọc lại.");
        return "redirect:/portal";
    }

    @PostMapping("/portal/step-up-s3")
    public String stepUpS3(@RequestParam(defaultValue = "888888") String pin, HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        session.setAttribute(SESSION_ACR, "S3");
        engine.appendWormLog(acc.userId(), (String) session.getAttribute(SESSION_SCOPE), "S3", "PH1_AUTH", "UC-02", "STEP_UP_S3_VERIFIED", "step_up_challenges", acc.username());
        ra.addFlashAttribute("successMsg", "UC-02: Đã nâng cấp phiên lên ACR=S3 (Soft-HSM PIN đã xác thực).");
        return "redirect:/portal";
    }

    @PostMapping("/portal/grades/lock-s3")
    public String lockGradesS3(HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        if (!"S3".equals(session.getAttribute(SESSION_ACR))) {
            ra.addFlashAttribute("errorMsg", "403 Step-Up Required: Vui lòng nâng cấp ACR=S3 trước khi ký khóa bảng điểm!");
            return "redirect:/portal?screen=SCR-TCH-02";
        }
        engine.setSheetLockedS3(true);
        engine.getStudentGrades().forEach(g -> g.status = "LOCKED_S3");
        engine.appendWormLog(acc.userId(), "TEACHER", "S3", "PH4_EXAM", "UC-TCH-07", "LOCK_GRADE_SHEET_S3", "exam_grade_sheets", "GS-2026-HK1-12A1-MATH");
        ra.addFlashAttribute("successMsg", "UC-TCH-07: Đã ký số S3 khóa cứng bảng điểm Lớp 12A1.");
        return "redirect:/portal?screen=SCR-TCH-02";
    }

    @PostMapping("/portal/appeals/approve")
    public String approveAppeal(@RequestParam String appealCode, HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        if (!"S3".equals(session.getAttribute(SESSION_ACR))) {
            ra.addFlashAttribute("errorMsg", "403 Step-Up S3 Required: Phê duyệt đơn phúc khảo yêu cầu chữ ký số S3.");
            return "redirect:/portal?screen=SCR-BRD-04";
        }
        for (GradeAppeal a : engine.getAppeals()) {
            if (a.appealCode.equals(appealCode)) {
                if (a.makerId.equals(acc.userId())) {
                    engine.appendWormLog(acc.userId(), "BOARD", "S3", "PH4_EXAM", "SOD_02_BLOCK", "ACCESS_DENIED_403", "grade_appeals", appealCode);
                    ra.addFlashAttribute("errorMsg", "403 SoD-02 Violation: Người lập đơn (Maker) không được phép tự phê duyệt (Checker)!");
                    return "redirect:/portal?screen=SCR-BRD-04";
                }
                a.status = "APPROVED";
                a.checkerId = acc.userId();
                a.checkerS3Sig = "SIG-CHECKER-S3-JAVA";
                engine.setSheetLockedS3(false);
                engine.appendWormLog(acc.userId(), "BOARD", "S3", "PH4_EXAM", "UC-BRD-06", "UNLOCK_MAKER_CHECKER_24H", "grade_appeals", appealCode);
                ra.addFlashAttribute("successMsg", "UC-BRD-06: Đã phê duyệt đơn " + appealCode + " & mở khóa 24h (SoD-02 Verified).");
            }
        }
        return "redirect:/portal?screen=SCR-BRD-04";
    }

    @PostMapping("/portal/tuition/pay")
    public String payTuition(HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        engine.setTuitionPaid(true);
        engine.appendWormLog(acc.userId(), (String) session.getAttribute(SESSION_SCOPE), (String) session.getAttribute(SESSION_ACR), "PH5_LMS_FIN", "UC-STU-12", "TUITION_PAYMENT_VNPAY", "tuition_payments", "INV-2026-HK1-HS001");
        ra.addFlashAttribute("successMsg", "SCR-STU-06: Thanh toán học phí 1,500,000 VNĐ qua VNPAY thành công! Biên lai: EREC-VNPAY-2026-8812.");
        return "redirect:/portal?screen=SCR-STU-06";
    }

    private void populateCommonModel(Model model, UserAccount acc, String activeScope, String currentAcr,
                                     boolean isParent, boolean canSeeDashboard,
                                     List<ScreenMeta> workspaceScreens, List<ScreenMeta> selfScreens) {
        String roleLabel = switch (activeScope) {
            case "ADMIN" -> "Quản trị & WORM";
            case "BOARD" -> "Ban Giám hiệu";
            case "TEACHER" -> "Giáo viên";
            default -> isParent ? "Phụ huynh" : "Học sinh";
        };
        model.addAttribute("user", acc);
        model.addAttribute("activeScope", activeScope);
        model.addAttribute("currentAcr", currentAcr);
        model.addAttribute("isParent", isParent);
        model.addAttribute("canSeeDashboard", canSeeDashboard);
        model.addAttribute("roleLabel", roleLabel);
        model.addAttribute("workspaceScreens", workspaceScreens);
        model.addAttribute("selfScreens", selfScreens);
        model.addAttribute("isDualRole", acc.roles().size() >= 2);
    }
}
