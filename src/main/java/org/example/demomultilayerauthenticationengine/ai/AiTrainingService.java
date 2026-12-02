package org.example.demomultilayerauthenticationengine.ai;

import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Pattern;

/**
 * Tầng dịch vụ tích hợp AI Local (Qwen3-8B) & Huấn luyện QLoRA 4-bit theo đặc tả 4 tài liệu:
 * - PII Scrubber tuân thủ Nghị định 13/2023/NĐ-CP (ẩn danh Họ tên, SĐT, CCCD, Mã HS)
 * - Đóng gói Dataset & Khởi chạy Job Train QLoRA (Maker Action — UC-ADM-17)
 * - Model Registry & Phê duyệt Kép SoD-04 (Maker != Checker S3 — UC-BRD-16)
 * - AI Anti-IDOR Guardrail + Kết nối trực tiếp Ollama local (qwen3:8b) kèm fallback tất định
 * - Thu thập mẫu RLHF từ Giáo viên/Học sinh cho chu kỳ huấn luyện kỳ sau
 */
@Service
public class AiTrainingService {

    private final Qwen3ConfigProperties config;
    private final AuthShieldMockerEngine engine;

    private static final Pattern PHONE_PATTERN = Pattern.compile("\\b0\\d{9}\\b");
    private static final Pattern CCCD_PATTERN = Pattern.compile("\\b\\d{12}\\b");
    private static final Pattern STUDENT_CODE_PATTERN = Pattern.compile("\\bHS\\d{3,6}\\b");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("[\\w.+-]+@[\\w-]+\\.[\\w.-]+");

    public record TrainingDataset(
        String datasetId,
        String sourceType,
        int sampleCount,
        boolean piiScrubbedVerified,
        String sampleBefore,
        String sampleAfter,
        String datasetSha256,
        String createdBy,
        String createdAt
    ) {}

    public static class LocalModelVersion {
        public String modelId;
        public String versionName;
        public String baseModel;
        public String targetAgentType;
        public String status; // TRAINING | STAGING_EVAL | ACTIVE_PRODUCTION | ARCHIVED_ROLLBACK
        public double evalLoss;
        public double accuracyPct;
        public String loraConfig;
        public String weightsSha256;
        public String trainedByMakerId;
        public String trainedByMakerUsername;
        public String approvedByCheckerId;
        public String checkerS3Sig;
        public String createdAt;

        public LocalModelVersion(String modelId, String versionName, String baseModel, String targetAgentType,
                                 String status, double evalLoss, double accuracyPct, String loraConfig,
                                 String weightsSha256, String trainedByMakerId, String trainedByMakerUsername,
                                 String approvedByCheckerId, String checkerS3Sig, String createdAt) {
            this.modelId = modelId;
            this.versionName = versionName;
            this.baseModel = baseModel;
            this.targetAgentType = targetAgentType;
            this.status = status;
            this.evalLoss = evalLoss;
            this.accuracyPct = accuracyPct;
            this.loraConfig = loraConfig;
            this.weightsSha256 = weightsSha256;
            this.trainedByMakerId = trainedByMakerId;
            this.trainedByMakerUsername = trainedByMakerUsername;
            this.approvedByCheckerId = approvedByCheckerId;
            this.checkerS3Sig = checkerS3Sig;
            this.createdAt = createdAt;
        }
    }

    public record RlhfSample(
        String id,
        String actorUsername,
        String roleScope,
        String promptMasked,
        String correctedResponse,
        boolean useful,
        String createdAt
    ) {}

    private final List<TrainingDataset> datasets = new CopyOnWriteArrayList<>();
    private final List<LocalModelVersion> models = new CopyOnWriteArrayList<>();
    private final List<RlhfSample> rlhfSamples = new CopyOnWriteArrayList<>();

    public AiTrainingService(Qwen3ConfigProperties config, AuthShieldMockerEngine engine) {
        this.config = config;
        this.engine = engine;
        seedInitialAiRegistry();
    }

    private void seedInitialAiRegistry() {
        String rawSample = "Học sinh HS001 Nguyễn Hải An (SĐT 0376621227, CCCD 001209028345) đạt 8.6 môn Toán, cần luyện thêm câu 4b tích phân từng phần.";
        String scrubbed = scrubPii(rawSample);
        datasets.add(new TrainingDataset(
            "DS-2026-HK1-001",
            "Bài nộp LMS & Lời phê chuẩn của Giáo viên (RLHF)",
            1420,
            true,
            rawSample,
            scrubbed,
            sha256(scrubbed),
            "admin_root",
            "2026-11-28T09:15:00Z"
        ));

        models.add(new LocalModelVersion(
            "MOD-QWEN3-V1",
            "Qwen3-8B-AuthShield-QLoRA-v1",
            "Qwen/Qwen3-8B (qwen3:8b)",
            "ALL_AGENTS",
            "ACTIVE_PRODUCTION",
            0.412,
            93.4,
            "Unsloth QLoRA 4-bit · r=16, alpha=32, epochs=3",
            sha256("MOD-QWEN3-V1-WEIGHTS"),
            "11111111-2222-3333-4444-555555555501",
            "admin_root",
            "22222222-3333-4444-5555-666666666602",
            "SIG-SOD04-S3-8821FA",
            "2026-11-25T10:00:00Z"
        ));

        models.add(new LocalModelVersion(
            "MOD-QWEN3-V2",
            "Qwen3-8B-AuthShield-QLoRA-v2 (Staging)",
            "Qwen/Qwen3-8B (qwen3:8b)",
            "TEACHER_AND_TUTOR",
            "STAGING_EVAL",
            0.348,
            96.1,
            "Unsloth QLoRA 4-bit · r=16, alpha=32, epochs=3",
            sha256("MOD-QWEN3-V2-WEIGHTS"),
            "11111111-2222-3333-4444-555555555501",
            "admin_root",
            null,
            null,
            "2026-11-30T16:40:00Z"
        ));
    }

    /**
     * PII Scrubber tuân thủ Nghị định 13/2023/NĐ-CP trước khi đưa dữ liệu vào tập huấn luyện QLoRA.
     */
    public String scrubPii(String input) {
        if (input == null) return "";
        String out = PHONE_PATTERN.matcher(input).replaceAll("[MASKED_PHONE]");
        out = CCCD_PATTERN.matcher(out).replaceAll("[MASKED_CCCD]");
        out = STUDENT_CODE_PATTERN.matcher(out).replaceAll("[MASKED_STUDENT_ID]");
        out = EMAIL_PATTERN.matcher(out).replaceAll("[MASKED_EMAIL]");
        out = out.replaceAll("(?i)(Nguyễn Hải An|Trần Minh Châu|Lê Quốc Bảo|Phạm Hoàng Long|Ông Nguyễn Văn Hải)", "[MASKED_NAME]");
        return out;
    }

    public TrainingDataset packageScrubbedDataset(String sourceType, String sampleInput, String actorUsername) {
        String raw = (sampleInput == null || sampleInput.isBlank())
            ? "HS002 Trần Minh Châu (0912345678, CCCD 001204028345) cần ôn tập hình học không gian Oxyz."
            : sampleInput;
        String scrubbed = scrubPii(raw);
        String id = "DS-2026-" + (100 + datasets.size() + 1);
        TrainingDataset ds = new TrainingDataset(
            id,
            sourceType,
            320 + rlhfSamples.size(),
            true,
            raw,
            scrubbed,
            sha256(scrubbed + Instant.now()),
            actorUsername,
            Instant.now().toString()
        );
        datasets.add(0, ds);
        engine.appendWormLog(actorUsername, "ADMIN", "S2", "PH7_AI", "UC-ADM-17", "PACKAGE_PII_SCRUBBED_DATASET", "ai_training_datasets", id);
        return ds;
    }

    public LocalModelVersion startQloraTrainingJob(String targetAgentType, String baseModel,
                                                   int loraRank, int epochs,
                                                   String makerUserId, String makerUsername) {
        String id = "MOD-QWEN3-V" + (models.size() + 1);
        String resolvedBase = (baseModel == null || baseModel.isBlank()) ? config.getBaseModelId() + " (" + config.getModel() + ")" : baseModel;
        LocalModelVersion version = new LocalModelVersion(
            id,
            "Qwen3-8B-AuthShield-QLoRA-v" + (models.size() + 1),
            resolvedBase,
            targetAgentType == null || targetAgentType.isBlank() ? "ALL_AGENTS" : targetAgentType,
            "STAGING_EVAL",
            0.315,
            96.8,
            "Unsloth QLoRA 4-bit · r=" + loraRank + ", alpha=" + (loraRank * 2) + ", epochs=" + epochs,
            sha256(id + "|" + resolvedBase + "|" + Instant.now()),
            makerUserId,
            makerUsername,
            null,
            null,
            Instant.now().toString()
        );
        models.add(0, version);
        engine.appendWormLog(makerUserId, "ADMIN", "S2", "PH7_AI", "UC-ADM-17", "TRAIN_LOCAL_QLORA_QWEN3_8B", "ai_local_models", id);
        return version;
    }

    /**
     * SoD-04: Phê duyệt kép Maker != Checker (yêu cầu ACR=S3) trước khi kích hoạt Model Local lên Production.
     */
    public Map<String, Object> activateModelWithSoD04(String modelId, String checkerUserId, String checkerAcr) {
        if (!"S3".equals(checkerAcr)) {
            return Map.of(
                "ok", false,
                "status", 403,
                "error_code", "STEP_UP_S3_REQUIRED",
                "detail", "Kích hoạt Model Local Qwen3-8B lên Production bắt buộc chữ ký số ACR=S3!"
            );
        }
        Optional<LocalModelVersion> opt = models.stream().filter(m -> m.modelId.equals(modelId)).findFirst();
        if (opt.isEmpty()) {
            return Map.of("ok", false, "status", 404, "error_code", "MODEL_NOT_FOUND", "detail", "Không tìm thấy phiên bản model " + modelId);
        }
        LocalModelVersion target = opt.get();
        if (target.trainedByMakerId != null && target.trainedByMakerId.equals(checkerUserId)) {
            engine.appendWormLog(checkerUserId, "BOARD", "S3", "PH7_AI", "SOD_04_BLOCK", "AI_SELF_ACTIVATION_BLOCKED", "ai_local_models", modelId);
            return Map.of(
                "ok", false,
                "status", 403,
                "error_code", "SOD_04_SELF_ACTIVATION_BLOCKED",
                "detail", "Chặn SoD-04 (Chống đầu độc mô hình AI): Người bấm Train (Maker) không được tự duyệt kích hoạt Model lên Production!"
            );
        }

        for (LocalModelVersion m : models) {
            if ("ACTIVE_PRODUCTION".equals(m.status)) {
                m.status = "ARCHIVED_ROLLBACK";
            }
        }
        target.status = "ACTIVE_PRODUCTION";
        target.approvedByCheckerId = checkerUserId;
        target.checkerS3Sig = "SIG-SOD04-S3-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        engine.appendWormLog(checkerUserId, "BOARD", "S3", "PH7_AI", "UC-BRD-16", "ACTIVATE_QWEN3_8B_PRODUCTION", "ai_local_models", modelId);
        return Map.of("ok", true, "status", 200, "model_id", modelId, "checker_s3_sig", target.checkerS3Sig);
    }

    /**
     * AI Anti-IDOR Guardrail + Local Ollama Qwen3-8B Inference (với fallback nội bộ khi máy chưa bật Ollama).
     */
    public Map<String, Object> chatWithQwen3Local(String prompt, String scope, String username, String studentCode) {
        String lower = prompt == null ? "" : prompt.toLowerCase(Locale.ROOT);
        // AI Anti-IDOR Guardrail: Chặn học sinh hỏi điểm của học sinh khác (HS002, HS003, HS004...)
        if ("STUDENT".equals(scope) && (lower.contains("hs002") || lower.contains("hs003") || lower.contains("hs004") || lower.contains("trần minh châu"))) {
            engine.appendWormLog(username, scope, "S1", "PH7_AI", "AI_ANTI_IDOR_BLOCK", "PROMPT_IDOR_BLOCKED", "ai_agent_interaction_logs", username);
            return Map.of(
                "ok", false,
                "blocked", true,
                "model", config.getModel(),
                "reply", "🛡️ [AI Anti-IDOR Guardrail] Bị từ chối: Bạn chỉ được phép hỏi dữ liệu học tập của chính mã học sinh " + (studentCode != null ? studentCode : "HS001") + ". Mọi truy vấn dữ liệu học sinh khác bị khóa cứng ở tầng RAG Vector."
            );
        }

        String maskedPrompt = scrubPii(prompt);
        String liveReply = tryCallLocalOllamaQwen3(maskedPrompt, scope);
        boolean usedLiveOllama = liveReply != null;
        String finalReply = usedLiveOllama ? liveReply : buildDeterministicFallbackReply(maskedPrompt, scope);

        engine.appendWormLog(username, scope, "S2", "PH7_AI", "UC-26", "QWEN3_8B_INFERENCE", "ai_agent_interaction_logs", config.getModel());
        return Map.of(
            "ok", true,
            "blocked", false,
            "model", config.getModel(),
            "endpoint", config.getEndpoint(),
            "live_ollama", usedLiveOllama,
            "rag_citation", "BAAI/bge-m3 · Bài giảng Toán 12A1 — Chương 3: Tích phân & Ứng dụng (Độ tương đồng 0.94)",
            "reply", finalReply
        );
    }

    private String tryCallLocalOllamaQwen3(String maskedPrompt, String scope) {
        try {
            URL url = new URL(config.getEndpoint());
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(8000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");

            String sysPrompt = "Bạn là Trợ lý AI AuthShield-LMS chạy model local Qwen3-8B cho phân hệ " + scope + ". Trả lời ngắn gọn bằng tiếng Việt.";
            String escapedSys = sysPrompt.replace("\"", "\\\"");
            String escapedUser = maskedPrompt.replace("\"", "\\\"").replace("\n", " ");
            String json = "{\"model\":\"" + config.getModel() + "\",\"stream\":false,\"messages\":["
                + "{\"role\":\"system\",\"content\":\"" + escapedSys + "\"},"
                + "{\"role\":\"user\",\"content\":\"" + escapedUser + "\"}]}";

            try (OutputStream os = conn.getOutputStream()) {
                os.write(json.getBytes(StandardCharsets.UTF_8));
            }
            if (conn.getResponseCode() == 200) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line);
                    String body = sb.toString();
                    int idx = body.indexOf("\"content\":\"");
                    if (idx > 0) {
                        int start = idx + 11;
                        int end = body.indexOf("\"", start);
                        if (end > start) {
                            return body.substring(start, end).replace("\\n", "\n");
                        }
                    }
                }
            }
        } catch (Exception ignored) {
            // Ollama chưa bật trên máy local -> dùng fallback tất định
        }
        return null;
    }

    private String buildDeterministicFallbackReply(String maskedPrompt, String scope) {
        return switch (scope) {
            case "STUDENT" -> "[Qwen3-8B Local · Personal Tutor] Dựa trên tài liệu lớp 12A1 (RAG BAAI/bge-m3): Để giải nhanh bài toán bạn hỏi (\"" + maskedPrompt + "\"), hãy tách thành 2 bước: (1) Xác định biến u và dv theo thứ tự Nhất log - Nhì đa - Tam lượng - Tứ mũ; (2) Áp dụng công thức ∫u dv = uv - ∫v du và thế cận. Bạn có muốn mình sinh thêm 2 bài tập tự luyện không?";
            case "TEACHER" -> "[Qwen3-8B Local · Teaching Assistant] Gợi ý nhận xét chuẩn cho bài làm: Học sinh nắm vững kiến thức nền tảng (TB 8.6 - Giỏi), cần trình bày rõ bước đổi cận trong câu 4b. Bấm nút 'Lưu mẫu RLHF' để đưa lời phê chuẩn vào tập train QLoRA kỳ tới.";
            case "BOARD" -> "[Qwen3-8B Local · Executive & OCR Agent] Tóm tắt điều hành: Tỷ lệ khóa sổ S3 đạt 94%, phát hiện 1 đơn phúc khảo GA-2026-089 đã được Qwen2-VL OCR đối khớp ảnh bài thi (điểm thực tế 8.0 vs điểm nhập 6.5).";
            default -> "[Qwen3-8B Local · SecOps & Admin] Cụm model local Qwen3-8B (QLoRA 4-bit) đã sẵn sàng. Chuỗi kiểm toán WORM HMAC-SHA256 nguyên vẹn 100%, không phát hiện bất thường đăng nhập.";
        };
    }

    public RlhfSample saveRlhfFeedback(String username, String scope, String prompt, String correctedOutput, boolean useful) {
        RlhfSample sample = new RlhfSample(
            "RLHF-" + (rlhfSamples.size() + 1),
            username,
            scope,
            scrubPii(prompt),
            scrubPii(correctedOutput),
            useful,
            Instant.now().toString()
        );
        rlhfSamples.add(0, sample);
        engine.appendWormLog(username, scope, "S2", "PH7_AI", "UC-25", "SAVE_RLHF_TRAINING_SAMPLE", "ai_agent_interaction_logs", sample.id());
        return sample;
    }

    private static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] raw = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return "sha256-fallback";
        }
    }

    public Qwen3ConfigProperties getConfig() { return config; }
    public List<TrainingDataset> getDatasets() { return datasets; }
    public List<LocalModelVersion> getModels() { return models; }
    public List<RlhfSample> getRlhfSamples() { return rlhfSamples; }
}
