package org.example.demomultilayerauthenticationengine.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.example.demomultilayerauthenticationengine.exception.AuthShieldException;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine.ScreenMeta;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine.UserAccount;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.List;

/**
 * SEC-02 / SEC-03 / SEC-05 / SEC-06 / CLEAN-02:
 * Thin SSR Web Controller with real credential/PIN verification, Session Fixation protection (changeSessionId),
 * CSRF-protected @PostMapping("/logout"), and scoped student data loading.
 */
@Controller
public class PortalWebController {

    private static final String SESSION_USER = "AUTHSHIELD_USER";
    private static final String SESSION_SCOPE = "AUTHSHIELD_SCOPE";
    private static final String SESSION_ACR = "AUTHSHIELD_ACR";

    private final AuthShieldMockerEngine engine;

    public PortalWebController(AuthShieldMockerEngine engine) {
        this.engine = engine;
    }

    @GetMapping("/")
    public String root(HttpSession session) {
        return session.getAttribute(SESSION_USER) == null ? "redirect:/login" : "redirect:/portal";
    }

    @GetMapping("/login")
    public String loginPage(@RequestParam(defaultValue = "STAFF_STUDENT") String portal, Model model) {
        model.addAttribute("portal", portal);
        model.addAttribute("staffAccounts", engine.getAllAccounts().values().stream()
                .filter(a -> !a.isParentPortal()).toList());
        return "login";
    }

    @PostMapping("/login")
    public String doLogin(
            @RequestParam(defaultValue = "STAFF_STUDENT") String portal,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String password,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String otp,
            HttpServletRequest request,
            RedirectAttributes ra
    ) {
        try {
            UserAccount acc = "PARENTS".equalsIgnoreCase(portal)
                    ? engine.authenticateParentOtp(phone, otp)
                    : engine.authenticateStaffOrStudent(username, password);

            // SEC-02: Rotate session ID immediately after authentication to prevent Session Fixation
            HttpSession session = request.getSession(true);
            request.changeSessionId();
            session.setAttribute(SESSION_USER, acc);
            session.setAttribute(SESSION_SCOPE, acc.defaultScope());
            session.setAttribute(SESSION_ACR, acc.defaultAcr());

            ra.addFlashAttribute("successMsg", "Đăng nhập thành công: " + acc.fullName() + " (" + acc.defaultScope() + ")");
            return "redirect:/portal";
        } catch (AuthShieldException ex) {
            ra.addFlashAttribute("errorMsg", ex.getMessage());
            return "redirect:/login?portal=" + portal;
        }
    }

    @PostMapping("/logout")
    public String logout(HttpSession session) {
        if (session != null) {
            session.invalidate();
        }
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
        if (acc == null) {
            return "redirect:/login";
        }

        String activeScope = (String) session.getAttribute(SESSION_SCOPE);
        String currentAcr = (String) session.getAttribute(SESSION_ACR);
        boolean isParent = acc.isParentPortal();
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

        // SEC-06: Scope model attributes strictly according to activeScope (never push full class grades or WORM logs to Students/Parents)
        if ("STUDENT".equals(activeScope)) {
            String ownCode = acc.linkedStudentCode() != null ? acc.linkedStudentCode() : acc.code();
            model.addAttribute("grades", engine.getStudentGradesForStudent(ownCode));
            model.addAttribute("appeals", List.of());
            model.addAttribute("wormLogs", List.of());
        } else {
            model.addAttribute("grades", engine.getStudentGrades());
            model.addAttribute("appeals", engine.getAppeals());
            model.addAttribute("wormLogs", "ADMIN".equals(activeScope) ? engine.getWormLogs() : List.of());
        }
        // PERF-02: Read O(1) cached integrity flag on SSR page load
        model.addAttribute("wormChainValid", engine.isCachedWormChainValid());
        model.addAttribute("sheetLockedS3", engine.isSheetLockedS3());
        model.addAttribute("tuitionPaid", engine.isTuitionPaid());
        return "portal";
    }

    @GetMapping("/portal/profile")
    public String profile(HttpSession session, Model model) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) {
            return "redirect:/login";
        }

        String activeScope = (String) session.getAttribute(SESSION_SCOPE);
        String currentAcr = (String) session.getAttribute(SESSION_ACR);
        boolean isParent = acc.isParentPortal();
        boolean canSeeDashboard = "BOARD".equals(activeScope) || "ADMIN".equals(activeScope);

        populateCommonModel(model, acc, activeScope, currentAcr, isParent, canSeeDashboard,
                engine.getAllowedWorkspaceScreens(acc, activeScope), engine.getSelfServiceScreens());
        model.addAttribute("displayName", acc.fullName().split("\\(")[0].trim());
        return "profile";
    }

    @PostMapping("/portal/switch-workspace")
    public String switchWorkspace(@RequestParam String targetScope, HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) {
            return "redirect:/login";
        }
        try {
            engine.validateWorkspaceSwitch(acc.username(), targetScope);
            String resolved = targetScope.trim().toUpperCase();
            session.setAttribute(SESSION_SCOPE, resolved);
            ra.addFlashAttribute("successMsg", "UC-04: Đã chuyển góc làm việc sang " + resolved + ". Menu đã tự động lọc lại.");
        } catch (AuthShieldException ex) {
            ra.addFlashAttribute("errorMsg", ex.getMessage());
        }
        return "redirect:/portal";
    }

    @PostMapping("/portal/step-up-s3")
    public String stepUpS3(
            @RequestParam(required = false) String pin,
            HttpServletRequest request,
            HttpSession session,
            RedirectAttributes ra
    ) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) {
            return "redirect:/login";
        }
        try {
            String activeScope = (String) session.getAttribute(SESSION_SCOPE);
            engine.verifyStepUpAndSign(acc.username(), activeScope, "S3", "SOFT_HSM_S3", pin, "SSR_STEP_UP_S3");
            request.changeSessionId();
            session.setAttribute(SESSION_ACR, "S3");
            ra.addFlashAttribute("successMsg", "UC-02: Đã xác thực mã PIN Soft-HSM và nâng cấp phiên lên ACR=S3.");
        } catch (AuthShieldException ex) {
            ra.addFlashAttribute("errorMsg", ex.getMessage());
        }
        return "redirect:/portal";
    }

    @PostMapping("/portal/grades/lock-s3")
    public String lockGradesS3(HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) {
            return "redirect:/login";
        }
        try {
            engine.lockGradeSheetS3(
                    acc.userId(),
                    (String) session.getAttribute(SESSION_SCOPE),
                    (String) session.getAttribute(SESSION_ACR),
                    "12A1"
            );
            ra.addFlashAttribute("successMsg", "UC-TCH-07: Đã ký số S3 khóa cứng bảng điểm Lớp 12A1.");
        } catch (AuthShieldException ex) {
            ra.addFlashAttribute("errorMsg", ex.getMessage());
        }
        return "redirect:/portal?screen=SCR-TCH-02";
    }

    @PostMapping("/portal/appeals/approve")
    public String approveAppeal(@RequestParam String appealCode, HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) {
            return "redirect:/login";
        }
        try {
            engine.approveGradeAppealChecker(appealCode, acc.userId(), (String) session.getAttribute(SESSION_ACR));
            ra.addFlashAttribute("successMsg", "UC-BRD-06: Đã phê duyệt đơn " + appealCode + " & mở khóa 24h cho học sinh tương ứng (SoD-02 Verified).");
        } catch (AuthShieldException ex) {
            ra.addFlashAttribute("errorMsg", ex.getMessage());
        }
        return "redirect:/portal?screen=SCR-BRD-04";
    }

    @PostMapping("/portal/tuition/pay")
    public String payTuition(HttpSession session, RedirectAttributes ra) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) {
            return "redirect:/login";
        }
        engine.setTuitionPaid(true);
        engine.appendWormLog(acc.userId(), (String) session.getAttribute(SESSION_SCOPE), (String) session.getAttribute(SESSION_ACR), "PH5_LMS_FIN", "UC-STU-12", "TUITION_PAYMENT_VNPAY", "tuition_payments", "INV-2026-HK1-HS001");
        ra.addFlashAttribute("successMsg", "SCR-STU-06: Thanh toán học phí 1,500,000 VNĐ qua VNPAY thành công! Biên lai: EREC-VNPAY-2026-8812.");
        return "redirect:/portal?screen=SCR-STU-06";
    }

    private void populateCommonModel(
            Model model,
            UserAccount acc,
            String activeScope,
            String currentAcr,
            boolean isParent,
            boolean canSeeDashboard,
            List<ScreenMeta> workspaceScreens,
            List<ScreenMeta> selfScreens
    ) {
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
