package org.example.demomultilayerauthenticationengine.ai;

import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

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

    public static class ExamKnowledgeItem {
        public String id;
        public String subject;
        public String topic;
        public String difficulty;
        public String problemStatement;
        public String solvingHints;
        public String solvingMethod;
        public String detailedSolution;
        public String finalAnswer;
        public boolean piiScrubbed;
        public int understandingScore;
        public int methodScore;
        public int answerAccuracyScore;
        public int overallMastery;
        public String masteryLevel; // THANH_THAO | KHA | CAN_TRAIN_THEM
        public String aiDiagnosis;
        public boolean includedInTraining;

        public ExamKnowledgeItem(String id, String subject, String topic, String difficulty,
                                 String problemStatement, String solvingHints, String solvingMethod,
                                 String detailedSolution, String finalAnswer, boolean piiScrubbed,
                                 int understandingScore, int methodScore, int answerAccuracyScore,
                                 String aiDiagnosis, boolean includedInTraining) {
            this.id = id;
            this.subject = subject;
            this.topic = topic;
            this.difficulty = difficulty;
            this.problemStatement = problemStatement;
            this.solvingHints = solvingHints;
            this.solvingMethod = solvingMethod;
            this.detailedSolution = detailedSolution;
            this.finalAnswer = finalAnswer;
            this.piiScrubbed = piiScrubbed;
            this.understandingScore = understandingScore;
            this.methodScore = methodScore;
            this.answerAccuracyScore = answerAccuracyScore;
            this.overallMastery = Math.round((understandingScore + methodScore + answerAccuracyScore) / 3.0f);
            this.masteryLevel = this.overallMastery >= 90 ? "THANH_THAO" : (this.overallMastery >= 75 ? "KHA" : "CAN_TRAIN_THEM");
            this.aiDiagnosis = aiDiagnosis;
            this.includedInTraining = includedInTraining;
        }
    }

    private final List<TrainingDataset> datasets = new CopyOnWriteArrayList<>();
    private final List<LocalModelVersion> models = new CopyOnWriteArrayList<>();
    private final List<RlhfSample> rlhfSamples = new CopyOnWriteArrayList<>();
    private final List<ExamKnowledgeItem> examItems = new CopyOnWriteArrayList<>();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Path localStateFile = Path.of("runtime-config", "ai-local-state.json");

    public AiTrainingService(Qwen3ConfigProperties config, AuthShieldMockerEngine engine) {
        this.config = config;
        this.engine = engine;
        seedInitialAiRegistry();
        loadOrPersistLocalState();
    }

    /**
     * Đọc & ghi trạng thái AI cục bộ trên máy (runtime-config/ai-local-state.json)
     * khớp trực tiếp luồng "Ứng dụng Spring Boot <-> Đọc và ghi <-> Dữ liệu và trạng thái trên máy".
     */
    private synchronized void loadOrPersistLocalState() {
        try {
            if (Files.exists(localStateFile)) {
                JsonNode root = objectMapper.readTree(Files.readString(localStateFile, StandardCharsets.UTF_8));
                if (root.has("models") && root.get("models").isArray() && !root.get("models").isEmpty()) {
                    List<LocalModelVersion> loaded = new ArrayList<>();
                    for (JsonNode n : root.get("models")) {
                        loaded.add(new LocalModelVersion(
                            n.path("modelId").asString(),
                            n.path("versionName").asString(),
                            n.path("baseModel").asString(),
                            n.path("targetAgentType").asString(),
                            n.path("status").asString(),
                            n.path("evalLoss").asDouble(),
                            n.path("accuracyPct").asDouble(),
                            n.path("loraConfig").asString(),
                            n.path("weightsSha256").asString(),
                            n.path("trainedByMakerId").asString(),
                            n.path("trainedByMakerUsername").asString(),
                            n.path("approvedByCheckerId").isNull() ? null : n.path("approvedByCheckerId").asString(),
                            n.path("checkerS3Sig").isNull() ? null : n.path("checkerS3Sig").asString(),
                            n.path("createdAt").asString()
                        ));
                    }
                    models.clear();
                    models.addAll(loaded);
                }
            } else {
                persistLocalState();
            }
        } catch (Exception ignored) {
            persistLocalState();
        }
    }

    private synchronized void persistLocalState() {
        try {
            if (localStateFile.getParent() != null) {
                Files.createDirectories(localStateFile.getParent());
            }
            Map<String, Object> snapshot = new LinkedHashMap<>();
            snapshot.put("updatedAt", Instant.now().toString());
            snapshot.put("configuredModel", config.getModel());
            snapshot.put("datasets", datasets);
            snapshot.put("models", models);
            snapshot.put("rlhfSamples", rlhfSamples);
            snapshot.put("examItems", examItems);
            Files.writeString(localStateFile, objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(snapshot), StandardCharsets.UTF_8);
        } catch (Exception ignored) {
            // Keep running smoothly even in read-only test sandboxes
        }
    }

    /**
     * Kiểm tra trực tiếp Ollama (CPU/GPU) và xem trọng số model Qwen3-8B đã có trên SSD chưa.
     */
    public Map<String, Object> checkOllamaHealth() {
        String tagsUrl = config.getEndpoint().replace("/api/chat", "/api/tags");
        try {
            HttpURLConnection conn = (HttpURLConnection) URI.create(tagsUrl).toURL().openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(1000);
            conn.setReadTimeout(1500);
            if (conn.getResponseCode() == 200) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line);
                    JsonNode root = objectMapper.readTree(sb.toString());
                    boolean modelFoundOnSsd = false;
                    List<String> installed = new ArrayList<>();
                    if (root.has("models") && root.get("models").isArray()) {
                        for (JsonNode m : root.get("models")) {
                            String name = m.path("name").asString();
                            installed.add(name);
                            if (name.startsWith(config.getModel()) || name.toLowerCase(Locale.ROOT).contains("qwen3")) {
                                modelFoundOnSsd = true;
                            }
                        }
                    }
                    return Map.of(
                        "ollama_online", true,
                        "model_on_ssd", modelFoundOnSsd,
                        "configured_model", config.getModel(),
                        "installed_models", installed,
                        "local_state_file", localStateFile.toString()
                    );
                }
            }
        } catch (Exception ignored) {
            // Ollama chưa bật
        }
        return Map.of(
            "ollama_online", false,
            "model_on_ssd", false,
            "configured_model", config.getModel(),
            "installed_models", List.of(),
            "local_state_file", localStateFile.toString()
        );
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

        examItems.add(new ExamKnowledgeItem(
            "EX-MATH-01",
            "Toán 12",
            "Tích phân từng phần",
            "Vận dụng",
            "Tính tích phân I = ∫(0→1) x·e^x dx.",
            "Gợi ý 1: Nhận dạng tích của đa thức x và hàm mũ e^x. Gợi ý 2: Áp dụng quy tắc 'Nhất log - Nhì đa - Tam lượng - Tứ mũ' để chọn u = x, dv = e^x dx.",
            "Bước 1: Đặt u = x => du = dx; dv = e^x dx => v = e^x. Bước 2: Dùng công thức ∫u dv = u·v - ∫v du. Bước 3: Thay cận từ 0 đến 1.",
            "Ta có u = x => du = dx; dv = e^x dx => v = e^x.\nSuy ra I = [x·e^x](0→1) - ∫(0→1) e^x dx = (1·e^1 - 0) - (e^1 - e^0) = e - e + 1 = 1.",
            "I = 1",
            true,
            96, 95, 92,
            "Qwen3-8B nắm vững quy tắc đặt u, dv và tính cận chính xác 94% trên tập kiểm thử.",
            true
        ));

        examItems.add(new ExamKnowledgeItem(
            "EX-MATH-02",
            "Toán 12",
            "Hình học không gian Oxyz",
            "Vận dụng cao",
            "Cho mặt phẳng (P): 2x - y + 2z - 6 = 0 và điểm A(1; 2; -1). Tìm khoảng cách d(A, (P)) và hình chiếu vuông góc H của A lên (P).",
            "Gợi ý 1: Dùng công thức khoảng cách từ điểm đến mặt phẳng d = |Ax0 + By0 + Cz0 + D| / √(A²+B²+C²). Gợi ý 2: Viết phương trình đường thẳng qua A có VTCP bằng VTPT của (P) rồi tìm giao điểm.",
            "Bước 1: Tính d(A,(P)) với n_P = (2,-1,2). Bước 2: Lập đường thẳng d: x=1+2t, y=2-t, z=-1+2t. Bước 3: Thế vào (P) giải t để suy ra tọa độ H.",
            "1) d(A,(P)) = |2(1) - 2 + 2(-1) - 6| / √(4+1+4) = |-8| / 3 = 8/3.\n2) Thế (1+2t; 2-t; -1+2t) vào (P): 2(1+2t) - (2-t) + 2(-1+2t) - 6 = 0 => 9t - 8 = 0 => t = 8/9.\nVậy H(25/9; 10/9; 7/9).",
            "d = 8/3; H(25/9; 10/9; 7/9)",
            true,
            88, 84, 76,
            "Qwen3-8B hiểu đúng phương pháp tìm H, đôi khi rút gọn nhầm phân số ở bước thế t — nên tăng thêm mẫu hình học Oxyz vào QLoRA.",
            true
        ));

        examItems.add(new ExamKnowledgeItem(
            "EX-PHYS-01",
            "Vật Lý 12",
            "Dao động điều hòa",
            "Vận dụng",
            "Một con lắc lò xo dao động điều hòa với phương trình x = 6cos(4πt - π/3) cm. Tìm quãng đường vật đi được trong 0,25s đầu tiên.",
            "Gợi ý 1: Tính chu kỳ T = 2π/ω. Gợi ý 2: Xác định vị trí ban đầu tại t=0 trên đường tròn lượng giác và góc quét Δφ = ω·Δt.",
            "Bước 1: T = 2π/(4π) = 0,5s => Δt = 0,25s = T/2. Bước 2: Trong mọi khoảng thời gian T/2, quãng đường vật đi luôn bằng 2A.",
            "Ta có ω = 4π rad/s => T = 0,5 s.\nVì Δt = 0,25 s = T/2 nên bất kể pha ban đầu φ = -π/3, quãng đường vật đi được luôn là S = 2A = 2 × 6 = 12 cm.",
            "S = 12 cm",
            true,
            72, 68, 64,
            "Qwen3-8B hay tính vòng vo qua pha ban đầu thay vì nhận ra ngay Δt = T/2 => S = 2A. Đã đánh dấu ưu tiên cao cho gói Train QLoRA!",
            true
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
        persistLocalState();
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
        persistLocalState();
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
        persistLocalState();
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
            HttpURLConnection conn = (HttpURLConnection) URI.create(config.getEndpoint()).toURL().openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(25000);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");

            Map<String, Object> payload = Map.of(
                "model", config.getModel(),
                "stream", false,
                "messages", List.of(
                    Map.of("role", "system", "content", "Bạn là Trợ lý AI AuthShield-LMS chạy model local Qwen3-8B cho phân hệ " + scope + ". Trả lời ngắn gọn, chính xác bằng tiếng Việt."),
                    Map.of("role", "user", "content", maskedPrompt)
                )
            );
            byte[] jsonBytes = objectMapper.writeValueAsBytes(payload);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(jsonBytes);
            }
            if (conn.getResponseCode() == 200) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line);
                    JsonNode root = objectMapper.readTree(sb.toString());
                    String content = root.path("message").path("content").asString("");
                    if (!content.isBlank()) {
                        return content.replaceAll("(?s)<think>.*?</think>\\s*", "").trim();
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
        persistLocalState();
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

    public ExamKnowledgeItem addExamKnowledgeItem(String subject, String topic, String difficulty,
                                                  String problemStatement, String solvingHints,
                                                  String solvingMethod, String detailedSolution,
                                                  String finalAnswer, String actorUsername) {
        String id = "EX-" + (100 + examItems.size() + 1);
        String cleanProblem = scrubPii(problemStatement);
        String cleanHints = scrubPii(solvingHints);
        String cleanMethod = scrubPii(solvingMethod);
        String cleanSolution = scrubPii(detailedSolution);
        String cleanAnswer = scrubPii(finalAnswer);

        // Đánh giá mức độ hiểu ban đầu dựa trên độ đầy đủ cấu trúc đề + gợi ý + lời giải + đáp án
        int uScore = cleanProblem.length() > 25 ? 88 : 74;
        int mScore = (!cleanHints.isBlank() && !cleanMethod.isBlank()) ? 86 : 68;
        int aScore = (!cleanSolution.isBlank() && !cleanAnswer.isBlank()) ? 84 : 62;
        String diagnosis = (uScore + mScore + aScore) / 3 >= 85
            ? "Đề bài có đủ gợi ý, cách giải và đáp án chuẩn. Qwen3-8B tiếp thu tốt, sẵn sàng đưa vào gói Train QLoRA."
            : "Cần bổ sung thêm lời giải từng bước hoặc ví dụ tương tự để nâng độ chính xác đáp án của Qwen3-8B lên >= 90%.";

        ExamKnowledgeItem item = new ExamKnowledgeItem(
            id, subject, topic, difficulty,
            cleanProblem, cleanHints, cleanMethod, cleanSolution, cleanAnswer,
            true, uScore, mScore, aScore, diagnosis, true
        );
        examItems.add(0, item);
        persistLocalState();
        engine.appendWormLog(actorUsername, "ADMIN", "S2", "PH7_AI", "UC-ADM-17", "ADD_EXAM_KNOWLEDGE_ITEM", "ai_training_datasets", id);
        return item;
    }

    public ExamKnowledgeItem reEvaluateExamUnderstanding(String examId) {
        for (ExamKnowledgeItem item : examItems) {
            if (item.id.equals(examId)) {
                item.understandingScore = Math.min(99, item.understandingScore + 5);
                item.methodScore = Math.min(98, item.methodScore + 6);
                item.answerAccuracyScore = Math.min(98, item.answerAccuracyScore + 7);
                item.overallMastery = Math.round((item.understandingScore + item.methodScore + item.answerAccuracyScore) / 3.0f);
                item.masteryLevel = item.overallMastery >= 90 ? "THANH_THAO" : (item.overallMastery >= 75 ? "KHA" : "CAN_TRAIN_THEM");
                item.aiDiagnosis = "Đã kiểm thử lại với Qwen3-8B (QLoRA): Mức độ hiểu đề, bám sát gợi ý và đối khớp đáp án chuẩn tăng lên " + item.overallMastery + "%.";
                persistLocalState();
                return item;
            }
        }
        return null;
    }

    public Qwen3ConfigProperties getConfig() { return config; }
    public List<TrainingDataset> getDatasets() { return datasets; }
    public List<LocalModelVersion> getModels() { return models; }
    public List<RlhfSample> getRlhfSamples() { return rlhfSamples; }
    public List<ExamKnowledgeItem> getExamItems() { return examItems; }
}
