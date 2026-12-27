package org.example.demomultilayerauthenticationengine.ai;

import jakarta.servlet.http.HttpSession;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine.UserAccount;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.Map;

/**
 * Controller chuyên biệt cho các hành động Train AI (Qwen3-8B), Ẩn danh PII và Kích hoạt SoD-04.
 * Tách riêng hoàn toàn để không sửa đổi logic của các màn hình nghiệp vụ cũ.
 */
@Controller
@RequestMapping("/portal/ai")
public class AiWebController {

    private static final String SESSION_USER = "AUTHSHIELD_USER";
    private static final String SESSION_ACR = "AUTHSHIELD_ACR";

    private final AiTrainingService aiService;

    public AiWebController(AiTrainingService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/scrub")
    public String scrubDataset(
        @RequestParam(defaultValue = "Bài nộp LMS & Lời phê chuẩn Giáo viên (RLHF)") String sourceType,
        @RequestParam(required = false) String sampleText,
        HttpSession session,
        RedirectAttributes ra
    ) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        var ds = aiService.packageScrubbedDataset(sourceType, sampleText, acc.username());
        ra.addFlashAttribute("successMsg",
            "UC-ADM-17: Đã đóng gói Dataset " + ds.datasetId() + " & ẩn danh PII (NĐ 13/2023) · SHA-256: " + ds.datasetSha256().substring(0, 16) + "...");
        return "redirect:/portal?screen=SCR-ADM-07&mode=screen";
    }

    @PostMapping("/train")
    public String trainQlora(
        @RequestParam(defaultValue = "ALL_AGENTS") String targetAgentType,
        @RequestParam(defaultValue = "Qwen/Qwen3-8B (qwen3:8b)") String baseModel,
        @RequestParam(defaultValue = "16") int loraRank,
        @RequestParam(defaultValue = "3") int epochs,
        HttpSession session,
        RedirectAttributes ra
    ) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        var model = aiService.startQloraTrainingJob(targetAgentType, baseModel, loraRank, epochs, acc.userId(), acc.username());
        ra.addFlashAttribute("successMsg",
            "UC-ADM-17: Đã hoàn tất Fine-tune QLoRA 4-bit cho " + model.versionName + " (Eval Loss: " + model.evalLoss + "). Chờ Checker độc lập ký S3 kích hoạt (SoD-04)!");
        return "redirect:/portal?screen=SCR-ADM-07&mode=screen";
    }

    @PostMapping("/activate")
    public String activateModel(
        @RequestParam String modelId,
        HttpSession session,
        RedirectAttributes ra
    ) {
        UserAccount acc = (UserAccount) session.getAttribute(SESSION_USER);
        if (acc == null) return "redirect:/login";
        String acr = (String) session.getAttribute(SESSION_ACR);
        Map<String, Object> res = aiService.activateModelWithSoD04(modelId, acc.userId(), acr);
        if (Boolean.TRUE.equals(res.get("ok"))) {
            ra.addFlashAttribute("successMsg",
                "UC-BRD-16 (SoD-04 Verified): Đã ký số S3 và kích hoạt " + modelId + " lên Production (Hot-Reload Ollama Qwen3-8B)!");
        } else {
            ra.addFlashAttribute("errorMsg", "HTTP " + res.get("status") + " · " + res.get("detail"));
        }
        return "redirect:/portal?screen=SCR-ADM-07&mode=screen";
    }
}
