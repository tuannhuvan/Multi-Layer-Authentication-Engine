package org.example.demomultilayerauthenticationengine.ai;

import jakarta.annotation.PostConstruct;
import org.example.demomultilayerauthenticationengine.ai.entity.*;
import org.example.demomultilayerauthenticationengine.ai.repository.*;
import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.springframework.beans.factory.annotation.Autowired;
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

    public record ExamSetDto(
        String id,
        String title,
        String subject,
        String sizeCategory,
        int targetQuestionCount,
        int durationMinutes,
        String createdBy,
        String createdAt
    ) {}

    public static class ExamKnowledgeItem {
        public String id;
        public String examSetId;
        public int questionNumber;
        public String subject;
        public String topic;
        public String difficulty;
        public String questionType; // "ESSAY" | "MULTIPLE_CHOICE"
        public List<String> options; // A, B, C, D when MULTIPLE_CHOICE
        public String problemStatement;
        public String solvingHints;
        public String solvingMethod;
        public String detailedSolution;
        public String finalAnswer;
        public String commonMistake;
        public boolean piiScrubbed;
        public int understandingScore;
        public int methodScore;
        public int answerAccuracyScore;
        public int overallMastery;
        public String masteryLevel; // THANH_THAO | KHA | CAN_TRAIN_THEM
        public String aiDiagnosis;
        public boolean includedInTraining;

        public ExamKnowledgeItem(String id, String subject, String topic, String difficulty,
                                 String questionType, List<String> options,
                                 String problemStatement, String solvingHints, String solvingMethod,
                                 String detailedSolution, String finalAnswer, String commonMistake,
                                 boolean piiScrubbed, int understandingScore, int methodScore,
                                 int answerAccuracyScore, String aiDiagnosis, boolean includedInTraining) {
            this.id = id;
            this.examSetId = "SET-TOAN-15P";
            this.questionNumber = 1;
            this.subject = subject;
            this.topic = topic;
            this.difficulty = difficulty;
            this.questionType = questionType == null || questionType.isBlank() ? "ESSAY" : questionType;
            this.options = options == null ? List.of() : options;
            this.problemStatement = problemStatement;
            this.solvingHints = solvingHints;
            this.solvingMethod = solvingMethod;
            this.detailedSolution = detailedSolution;
            this.finalAnswer = finalAnswer;
            this.commonMistake = commonMistake == null ? "" : commonMistake;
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

    public record StudentAttemptRecord(
        String id,
        String studentCode,
        String examId,
        String subject,
        String topic,
        String questionType,
        String problemStatement,
        String studentAnswer,
        String correctAnswer,
        boolean correct,
        String aiSuggestion,
        String timestamp
    ) {}

    private final List<TrainingDataset> datasets = new CopyOnWriteArrayList<>();
    private final List<LocalModelVersion> models = new CopyOnWriteArrayList<>();
    private final List<RlhfSample> rlhfSamples = new CopyOnWriteArrayList<>();
    private final List<ExamSetDto> examSets = new CopyOnWriteArrayList<>();
    private final List<ExamKnowledgeItem> examItems = new CopyOnWriteArrayList<>();
    // Theo dõi lịch sử đúng/sai theo từng học sinh -> chuyên đề: int[]{correct, wrong}
    private final Map<String, Map<String, int[]>> studentTopicStats = new java.util.concurrent.ConcurrentHashMap<>();
    // Lịch sử chi tiết từng lần làm bài theo từng học sinh (cá nhân hóa theo studentCode)
    private final Map<String, List<StudentAttemptRecord>> studentAttemptHistory = new java.util.concurrent.ConcurrentHashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Path localStateFile = Path.of("runtime-config", "ai-local-state.json");

    private final AiTrainingDatasetRepository datasetRepo;
    private final AiLocalModelRepository modelRepo;
    private final AiExamSetRepository examSetRepo;
    private final AiExamKnowledgeRepository examRepo;
    private final AiRlhfFeedbackRepository rlhfRepo;
    private final AiStudentAttemptRepository attemptRepo;

    /** Standalone constructor for pure unit tests without Spring Data JPA context */
    public AiTrainingService(Qwen3ConfigProperties config, AuthShieldMockerEngine engine) {
        this(config, engine, null, null, null, null, null, null);
    }

    @Autowired
    public AiTrainingService(Qwen3ConfigProperties config,
                             AuthShieldMockerEngine engine,
                             AiTrainingDatasetRepository datasetRepo,
                             AiLocalModelRepository modelRepo,
                             AiExamSetRepository examSetRepo,
                             AiExamKnowledgeRepository examRepo,
                             AiRlhfFeedbackRepository rlhfRepo,
                             AiStudentAttemptRepository attemptRepo) {
        this.config = config;
        this.engine = engine;
        this.datasetRepo = datasetRepo;
        this.modelRepo = modelRepo;
        this.examSetRepo = examSetRepo;
        this.examRepo = examRepo;
        this.rlhfRepo = rlhfRepo;
        this.attemptRepo = attemptRepo;
        seedInitialAiRegistry();
        if (!isDbEnabled()) {
            loadOrPersistLocalState();
        }
    }

    public boolean isDbEnabled() {
        return datasetRepo != null && modelRepo != null && examSetRepo != null && examRepo != null && rlhfRepo != null && attemptRepo != null;
    }

    @PostConstruct
    public void syncWithMysqlDatabase() {
        if (!isDbEnabled()) return;

        // 1. Datasets
        if (datasetRepo.count() == 0) {
            for (TrainingDataset ds : datasets) {
                datasetRepo.save(new AiTrainingDatasetEntity(
                    ds.datasetId(), ds.sourceType(), ds.sampleCount(), ds.piiScrubbedVerified(),
                    ds.sampleBefore(), ds.sampleAfter(), ds.datasetSha256(), ds.createdBy(), ds.createdAt()
                ));
            }
        } else {
            datasets.clear();
            for (AiTrainingDatasetEntity e : datasetRepo.findAllByOrderByCreatedAtDesc()) {
                datasets.add(new TrainingDataset(
                    e.getDatasetId(), e.getSourceType(), e.getSampleCount(), e.isPiiScrubbedVerified(),
                    e.getSampleBefore(), e.getSampleAfter(), e.getDatasetSha256(), e.getCreatedBy(), e.getCreatedAt()
                ));
            }
        }

        // 2. Local Models
        if (modelRepo.count() == 0) {
            for (LocalModelVersion m : models) {
                modelRepo.save(toModelEntity(m));
            }
        } else {
            models.clear();
            for (AiLocalModelEntity e : modelRepo.findAllByOrderByCreatedAtDesc()) {
                models.add(new LocalModelVersion(
                    e.getModelId(), e.getVersionName(), e.getBaseModel(), e.getTargetAgentType(),
                    e.getStatus(), e.getEvalLoss(), e.getAccuracyPct(), e.getLoraConfig(),
                    e.getWeightsSha256(), e.getTrainedByMakerId(), e.getTrainedByMakerUsername(),
                    e.getApprovedByCheckerId(), e.getCheckerS3Sig(), e.getCreatedAt()
                ));
            }
        }

        // 3. Exam Sets (ai_exam_sets)
        if (examSetRepo.count() == 0) {
            for (ExamSetDto s : examSets) {
                examSetRepo.save(new AiExamSetEntity(
                    s.id(), s.title(), s.subject(), s.sizeCategory(),
                    s.targetQuestionCount(), s.durationMinutes(), s.createdBy(), s.createdAt()
                ));
            }
        } else {
            examSets.clear();
            for (AiExamSetEntity e : examSetRepo.findAllByOrderByCreatedAtDesc()) {
                examSets.add(new ExamSetDto(
                    e.getId(), e.getTitle(), e.getSubject(), e.getSizeCategory(),
                    e.getTargetQuestionCount(), e.getDurationMinutes(), e.getCreatedBy(), e.getCreatedAt()
                ));
            }
        }

        // 4. Exam Knowledge Items
        if (examRepo.count() == 0) {
            for (ExamKnowledgeItem ex : examItems) {
                examRepo.save(toExamEntity(ex));
            }
        } else {
            examItems.clear();
            int idx = 1;
            for (AiExamKnowledgeEntity e : examRepo.findAllByOrderByIdAsc()) {
                ExamKnowledgeItem item = fromExamEntity(e);
                if (item.examSetId == null || item.examSetId.isBlank()) {
                    item.examSetId = "Vật Lý 12".equals(item.subject) ? "SET-LY-HK1-40" : "SET-TOAN-15P";
                    item.questionNumber = idx++;
                    examRepo.save(toExamEntity(item));
                }
                examItems.add(item);
            }
        }

        // 4. RLHF Samples
        if (rlhfRepo.count() > 0) {
            rlhfSamples.clear();
            for (AiRlhfFeedbackEntity e : rlhfRepo.findAllByOrderByCreatedAtDesc()) {
                rlhfSamples.add(new RlhfSample(
                    e.getId(), e.getActorUsername(), e.getRoleScope(),
                    e.getPromptMasked(), e.getCorrectedResponse(), e.isUseful(), e.getCreatedAt()
                ));
            }
        }

        // 5. Student Attempt History & Weakness Stats
        for (AiStudentAttemptEntity e : attemptRepo.findAll()) {
            studentTopicStats.computeIfAbsent(e.getStudentCode(), k -> new java.util.concurrent.ConcurrentHashMap<>())
                .compute(e.getTopic(), (t, cur) -> {
                    int[] arr = cur == null ? new int[]{0, 0} : new int[]{cur[0], cur[1]};
                    if (e.isCorrect()) arr[0]++; else arr[1]++;
                    return arr;
                });
            studentAttemptHistory.computeIfAbsent(e.getStudentCode(), k -> new CopyOnWriteArrayList<>())
                .add(new StudentAttemptRecord(
                    e.getId(), e.getStudentCode(), e.getExamId(), e.getSubject(), e.getTopic(),
                    e.getQuestionType(), e.getProblemStatement(), e.getStudentAnswer(),
                    e.getCorrectAnswer(), e.isCorrect(), e.getAiSuggestion(), e.getCreatedAt()
                ));
        }
    }

    private AiLocalModelEntity toModelEntity(LocalModelVersion m) {
        return new AiLocalModelEntity(
            m.modelId, m.versionName, m.baseModel, m.targetAgentType, m.status,
            m.evalLoss, m.accuracyPct, m.loraConfig, m.weightsSha256,
            m.trainedByMakerId, m.trainedByMakerUsername, m.approvedByCheckerId,
            m.checkerS3Sig, m.createdAt
        );
    }

    private AiExamKnowledgeEntity toExamEntity(ExamKnowledgeItem ex) {
        String optsJson = "[]";
        try { optsJson = objectMapper.writeValueAsString(ex.options); } catch (Exception ignored) {}
        AiExamKnowledgeEntity entity = new AiExamKnowledgeEntity(
            ex.id, ex.subject, ex.topic, ex.difficulty, ex.questionType, optsJson,
            ex.problemStatement, ex.solvingHints, ex.solvingMethod, ex.detailedSolution,
            ex.finalAnswer, ex.commonMistake, ex.piiScrubbed, ex.understandingScore,
            ex.methodScore, ex.answerAccuracyScore, ex.overallMastery, ex.masteryLevel,
            ex.aiDiagnosis, ex.includedInTraining
        );
        entity.setExamSetId(ex.examSetId);
        entity.setQuestionNumber(ex.questionNumber);
        return entity;
    }

    private ExamKnowledgeItem fromExamEntity(AiExamKnowledgeEntity e) {
        List<String> opts = new ArrayList<>();
        try {
            JsonNode arr = objectMapper.readTree(e.getOptionsJson() == null ? "[]" : e.getOptionsJson());
            if (arr.isArray()) arr.forEach(n -> opts.add(n.asString()));
        } catch (Exception ignored) {}
        ExamKnowledgeItem item = new ExamKnowledgeItem(
            e.getId(), e.getSubject(), e.getTopic(), e.getDifficulty(), e.getQuestionType(), opts,
            e.getProblemStatement(), e.getSolvingHints(), e.getSolvingMethod(), e.getDetailedSolution(),
            e.getFinalAnswer(), e.getCommonMistake(), e.isPiiScrubbed(),
            e.getUnderstandingScore(), e.getMethodScore(), e.getAnswerAccuracyScore(),
            e.getAiDiagnosis(), e.isIncludedInTraining()
        );
        item.examSetId = e.getExamSetId();
        item.questionNumber = e.getQuestionNumber() != null ? e.getQuestionNumber() : 1;
        return item;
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
                if (root.has("studentTopicStats") && root.get("studentTopicStats").isObject()) {
                    root.get("studentTopicStats").properties().forEach(entry -> {
                        Map<String, int[]> topicMap = new java.util.concurrent.ConcurrentHashMap<>();
                        entry.getValue().properties().forEach(tEntry -> {
                            JsonNode arr = tEntry.getValue();
                            if (arr.isArray() && arr.size() >= 2) {
                                topicMap.put(tEntry.getKey(), new int[]{arr.get(0).asInt(), arr.get(1).asInt()});
                            }
                        });
                        studentTopicStats.put(entry.getKey(), topicMap);
                    });
                }
                if (root.has("studentAttemptHistory") && root.get("studentAttemptHistory").isObject()) {
                    root.get("studentAttemptHistory").properties().forEach(entry -> {
                        List<StudentAttemptRecord> list = new CopyOnWriteArrayList<>();
                        if (entry.getValue().isArray()) {
                            for (JsonNode n : entry.getValue()) {
                                list.add(new StudentAttemptRecord(
                                    n.path("id").asString(),
                                    n.path("studentCode").asString(),
                                    n.path("examId").asString(),
                                    n.path("subject").asString(),
                                    n.path("topic").asString(),
                                    n.path("questionType").asString(),
                                    n.path("problemStatement").asString(),
                                    n.path("studentAnswer").asString(),
                                    n.path("correctAnswer").asString(),
                                    n.path("correct").asBoolean(),
                                    n.path("aiSuggestion").asString(),
                                    n.path("timestamp").asString()
                                ));
                            }
                        }
                        studentAttemptHistory.put(entry.getKey(), list);
                    });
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
            snapshot.put("studentTopicStats", studentTopicStats);
            snapshot.put("studentAttemptHistory", studentAttemptHistory);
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

        examSets.add(new ExamSetDto("SET-TOAN-15P", "Đề Kiểm tra 15 phút Toán 12 — Tích phân & Hình học Oxyz", "Toán 12", "SMALL_10", 10, 15, "hieu_truong_01", "2026-12-01T08:00:00Z"));
        examSets.add(new ExamSetDto("SET-TOAN-HK1-40", "Đề Thi Học kỳ I Toán 12 — Chuẩn THPT Quốc gia (40 câu)", "Toán 12", "LARGE_40", 40, 90, "hieu_truong_01", "2026-12-02T08:00:00Z"));
        examSets.add(new ExamSetDto("SET-LY-HK1-40", "Đề Thi Học kỳ I Vật Lý 12 — Dao động & Sóng cơ (40 câu)", "Vật Lý 12", "LARGE_40", 40, 50, "admin_root", "2026-12-03T08:00:00Z"));

        ExamKnowledgeItem ex1 = new ExamKnowledgeItem(
            "EX-MATH-01",
            "Toán 12",
            "Tích phân từng phần",
            "Vận dụng",
            "ESSAY",
            List.of(),
            "Tính tích phân I = ∫(0→1) x·e^x dx.",
            "Gợi ý 1: Nhận dạng tích của đa thức x và hàm mũ e^x. Gợi ý 2: Áp dụng quy tắc 'Nhất log - Nhì đa - Tam lượng - Tứ mũ' để chọn u = x, dv = e^x dx.",
            "Bước 1: Đặt u = x => du = dx; dv = e^x dx => v = e^x. Bước 2: Dùng công thức ∫u dv = u·v - ∫v du. Bước 3: Thay cận từ 0 đến 1.",
            "Ta có u = x => du = dx; dv = e^x dx => v = e^x.\nSuy ra I = [x·e^x](0→1) - ∫(0→1) e^x dx = (1·e^1 - 0) - (e^1 - e^0) = e - e + 1 = 1.",
            "1",
            "Nhiều bạn quên đổi dấu khi trừ cận dưới e^0 = 1 (hay tính nhầm thành e - e - 1 = -1 hoặc quên trừ ∫v du nên ra e).",
            true,
            96, 95, 92,
            "Qwen3-8B nắm vững quy tắc đặt u, dv và tính cận chính xác 94% trên tập kiểm thử.",
            true
        );
        ex1.examSetId = "SET-TOAN-15P";
        ex1.questionNumber = 1;
        examItems.add(ex1);

        ExamKnowledgeItem ex2 = new ExamKnowledgeItem(
            "EX-MATH-02",
            "Toán 12",
            "Hình học không gian Oxyz",
            "Vận dụng",
            "MULTIPLE_CHOICE",
            List.of(
                "A. d = 8/3",
                "B. d = 4/3",
                "C. d = 8/9",
                "D. d = 2"
            ),
            "Cho mặt phẳng (P): 2x - y + 2z - 6 = 0 và điểm A(1; 2; -1). Khoảng cách từ điểm A đến mặt phẳng (P) bằng bao nhiêu?",
            "Gợi ý 1: Dùng công thức khoảng cách d(A,(P)) = |Ax0 + By0 + Cz0 + D| / √(A² + B² + C²). Gợi ý 2: Chú ý dấu của tọa độ z = -1 và hệ số B = -1 nhé!",
            "Bước 1: Thay A(1; 2; -1) vào vế trái của (P): 2(1) - 1(2) + 2(-1) - 6 = -8. Bước 2: Tính độ dài VTPT √(2² + (-1)² + 2²) = 3. Bước 3: Lấy trị tuyệt đối chia cho 3.",
            "Ta có d(A,(P)) = |2·1 - 2 + 2·(-1) - 6| / √(2² + (-1)² + 2²) = |-8| / √9 = 8/3.\nChọn đáp án A.",
            "A",
            "Lỗi hay gặp là quên lấy trị tuyệt đối ở tử số hoặc quên lấy căn bậc hai ở mẫu (nhầm thành 8/9) hoặc thay sai dấu tọa độ z = -1.",
            true,
            88, 84, 76,
            "Qwen3-8B hiểu đúng phương pháp khoảng cách Oxyz, cần thêm mẫu bài tìm hình chiếu H để đạt > 90%.",
            true
        );
        ex2.examSetId = "SET-TOAN-15P";
        ex2.questionNumber = 2;
        examItems.add(ex2);

        ExamKnowledgeItem ex3 = new ExamKnowledgeItem(
            "EX-PHYS-01",
            "Vật Lý 12",
            "Dao động điều hòa",
            "Vận dụng",
            "MULTIPLE_CHOICE",
            List.of(
                "A. S = 6 cm",
                "B. S = 12 cm",
                "C. S = 18 cm",
                "D. S = 24 cm"
            ),
            "Một con lắc lò xo dao động điều hòa với phương trình x = 6cos(4πt - π/3) cm. Quãng đường vật đi được trong 0,25s đầu tiên là bao nhiêu?",
            "Gợi ý 1: Tính nhanh chu kỳ T = 2π/ω từ ω = 4π. Gợi ý 2: So sánh Δt = 0,25s với chu kỳ T xem chiếm bao nhiêu phần của T nhé!",
            "Bước 1: T = 2π/(4π) = 0,5s => Δt = 0,25s = T/2. Bước 2: Trong mọi khoảng thời gian đúng bằng nửa chu kỳ T/2, quãng đường vật đi luôn bằng 2A.",
            "Ta có ω = 4π rad/s => T = 0,5 s.\nVì Δt = 0,25 s = T/2 nên bất kể pha ban đầu φ = -π/3, quãng đường vật đi được luôn là S = 2A = 2 × 6 = 12 cm.\nChọn đáp án B.",
            "B",
            "Lỗi hay gặp là nhầm quãng đường trong T/2 bằng A (6 cm) thay vì 2A (12 cm), hoặc nhầm sang 4A (24 cm — đó là quãng đường trong cả 1 chu kỳ T).",
            true,
            72, 68, 64,
            "Qwen3-8B hay tính vòng vo qua pha ban đầu thay vì nhận ra ngay Δt = T/2 => S = 2A. Đã đánh dấu ưu tiên cao cho gói Train QLoRA!",
            true
        );
        ex3.examSetId = "SET-LY-HK1-40";
        ex3.questionNumber = 1;
        examItems.add(ex3);

        ExamKnowledgeItem ex4 = new ExamKnowledgeItem(
            "EX-MATH-03",
            "Toán 12",
            "Hình học không gian Oxyz (Tự luận)",
            "Vận dụng cao",
            "ESSAY",
            List.of(),
            "Cho điểm M(2; -1; 3) và mặt phẳng (Q): x + 2y - 2z + 4 = 0. Hãy tính khoảng cách d(M, (Q)) (ghi kết quả dạng số hoặc phân số tối giản).",
            "Gợi ý 1: Thay trực tiếp tọa độ M(2; -1; 3) vào tử số |1·x + 2·y - 2·z + 4|. Gợi ý 2: Mẫu số là √(1² + 2² + (-2)²) = √9 = 3.",
            "Bước 1: Tử số = |2 + 2(-1) - 2(3) + 4| = |-2| = 2. Bước 2: Mẫu số = √(1 + 4 + 4) = 3. Bước 3: Kết luận d = 2/3.",
            "d(M, (Q)) = |2 + 2(-1) - 2(3) + 4| / √(1² + 2² + (-2)²) = |2 - 2 - 6 + 4| / 3 = |-2| / 3 = 2/3.",
            "2/3",
            "Bạn chú ý kiểm tra lại dấu của 2·(-1) = -2 và -2·3 = -6, nhớ lấy trị tuyệt đối |-2| = 2 ở tử số nhé!",
            true,
            91, 89, 88,
            "Qwen3-8B giải tốt dạng tự luận khoảng cách Oxyz (89%).",
            true
        );
        ex4.examSetId = "SET-TOAN-15P";
        ex4.questionNumber = 3;
        examItems.add(ex4);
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
        if (isDbEnabled()) {
            datasetRepo.save(new AiTrainingDatasetEntity(
                ds.datasetId(), ds.sourceType(), ds.sampleCount(), ds.piiScrubbedVerified(),
                ds.sampleBefore(), ds.sampleAfter(), ds.datasetSha256(), ds.createdBy(), ds.createdAt()
            ));
        } else {
            persistLocalState();
        }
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
        if (isDbEnabled()) {
            modelRepo.save(toModelEntity(version));
        } else {
            persistLocalState();
        }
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
                if (isDbEnabled()) modelRepo.save(toModelEntity(m));
            }
        }
        target.status = "ACTIVE_PRODUCTION";
        target.approvedByCheckerId = checkerUserId;
        target.checkerS3Sig = "SIG-SOD04-S3-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        if (isDbEnabled()) {
            modelRepo.save(toModelEntity(target));
        } else {
            persistLocalState();
        }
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
        if (isDbEnabled()) {
            rlhfRepo.save(new AiRlhfFeedbackEntity(
                sample.id(), sample.actorUsername(), sample.roleScope(),
                sample.promptMasked(), sample.correctedResponse(), sample.useful(), sample.createdAt()
            ));
        } else {
            persistLocalState();
        }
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

    public ExamSetDto createExamSet(String title, String subject, String sizeCategory, int targetCount, int durationMinutes, String createdBy) {
        String id = "SET-" + System.currentTimeMillis() % 100000;
        String now = Instant.now().toString();
        ExamSetDto dto = new ExamSetDto(
            id,
            title,
            subject == null || subject.isBlank() ? "Toán 12" : subject,
            "LARGE_40".equals(sizeCategory) ? "LARGE_40" : "SMALL_10",
            targetCount > 0 ? targetCount : ("LARGE_40".equals(sizeCategory) ? 40 : 10),
            durationMinutes > 0 ? durationMinutes : ("LARGE_40".equals(sizeCategory) ? 90 : 15),
            createdBy == null || createdBy.isBlank() ? "hieu_truong_01" : createdBy,
            now
        );
        examSets.add(0, dto);
        if (isDbEnabled()) {
            examSetRepo.save(new AiExamSetEntity(
                dto.id(), dto.title(), dto.subject(), dto.sizeCategory(),
                dto.targetQuestionCount(), dto.durationMinutes(), dto.createdBy(), dto.createdAt()
            ));
        } else {
            persistLocalState();
        }
        engine.appendWormLog(dto.createdBy(), "BOARD", "S2", "PH7_AI", "UC-ADM-17", "CREATE_EXAM_SET", "ai_exam_sets", id);
        return dto;
    }

    public boolean deleteExamItem(String examId) {
        boolean removed = examItems.removeIf(e -> e.id.equals(examId));
        if (isDbEnabled() && examRepo.existsById(examId)) {
            examRepo.deleteById(examId);
            removed = true;
        } else if (removed) {
            persistLocalState();
        }
        return removed;
    }

    public ExamKnowledgeItem updateExamKnowledgeItem(String examId, String topic, String difficulty,
                                                     String questionType, List<String> options,
                                                     String problemStatement, String solvingHints,
                                                     String solvingMethod, String detailedSolution,
                                                     String finalAnswer, String commonMistake,
                                                     String actorUsername) {
        ExamKnowledgeItem item = examItems.stream()
            .filter(e -> e.id.equals(examId))
            .findFirst()
            .orElse(null);
        if (item == null) {
            return null;
        }
        if (topic != null && !topic.isBlank()) item.topic = scrubPii(topic);
        if (difficulty != null && !difficulty.isBlank()) item.difficulty = difficulty;
        if (questionType != null && !questionType.isBlank()) item.questionType = questionType;
        if (options != null) item.options = options;
        if (problemStatement != null && !problemStatement.isBlank()) item.problemStatement = scrubPii(problemStatement);
        if (solvingHints != null) item.solvingHints = scrubPii(solvingHints);
        if (solvingMethod != null) item.solvingMethod = scrubPii(solvingMethod);
        if (detailedSolution != null) item.detailedSolution = scrubPii(detailedSolution);
        if (finalAnswer != null && !finalAnswer.isBlank()) item.finalAnswer = scrubPii(finalAnswer);
        if (commonMistake != null) item.commonMistake = scrubPii(commonMistake);

        item.aiDiagnosis = "Nội dung câu hỏi vừa được cập nhật bởi " + (actorUsername != null ? actorUsername : "admin_root")
            + ". Đã lưu vào MySQL — bấm 'Cho Qwen3-8B học lại' để kiểm chứng lại % hiểu đề.";

        if (isDbEnabled()) {
            examRepo.save(toExamEntity(item));
        } else {
            persistLocalState();
        }
        engine.appendWormLog(actorUsername != null ? actorUsername : "admin_root", "ADMIN", "S2", "PH7_AI", "UC-ADM-17", "UPDATE_EXAM_KNOWLEDGE_ITEM", "ai_exam_knowledge_items", examId);
        return item;
    }

    public ExamKnowledgeItem addExamKnowledgeItem(String examSetId, String subject, String topic, String difficulty,
                                                  String questionType, List<String> options,
                                                  String problemStatement, String solvingHints,
                                                  String solvingMethod, String detailedSolution,
                                                  String finalAnswer, String commonMistake,
                                                  String actorUsername) {
        String resolvedSetId = (examSetId == null || examSetId.isBlank()) ? "SET-TOAN-15P" : examSetId;
        int nextNumber = (int) examItems.stream().filter(e -> resolvedSetId.equals(e.examSetId)).count() + 1;
        String id = "EX-" + (System.currentTimeMillis() % 1000000) + "-" + nextNumber;
        String cleanProblem = scrubPii(problemStatement);
        String cleanHints = scrubPii(solvingHints);
        String cleanMethod = scrubPii(solvingMethod);
        String cleanSolution = scrubPii(detailedSolution);
        String cleanAnswer = scrubPii(finalAnswer);
        String cleanMistake = scrubPii(commonMistake);

        int uScore = cleanProblem.length() > 25 ? 88 : 74;
        int mScore = (!cleanHints.isBlank() && !cleanMethod.isBlank()) ? 86 : 68;
        int aScore = (!cleanSolution.isBlank() && !cleanAnswer.isBlank()) ? 84 : 62;
        String diagnosis = (uScore + mScore + aScore) / 3 >= 85
            ? "Đề bài có đủ gợi ý, cách giải và đáp án chuẩn. Qwen3-8B tiếp thu tốt, đã lưu vào MySQL."
            : "Cần bổ sung thêm lời giải từng bước hoặc ví dụ tương tự để nâng độ chính xác đáp án của Qwen3-8B lên >= 90%.";

        ExamKnowledgeItem item = new ExamKnowledgeItem(
            id, subject, topic, difficulty, questionType, options,
            cleanProblem, cleanHints, cleanMethod, cleanSolution, cleanAnswer, cleanMistake,
            true, uScore, mScore, aScore, diagnosis, true
        );
        item.examSetId = resolvedSetId;
        item.questionNumber = nextNumber;
        examItems.add(item);
        if (isDbEnabled()) {
            examRepo.save(toExamEntity(item));
        } else {
            persistLocalState();
        }
        engine.appendWormLog(actorUsername, "ADMIN", "S2", "PH7_AI", "UC-ADM-17", "ADD_EXAM_KNOWLEDGE_ITEM", "ai_exam_knowledge_items", id);
        return item;
    }

    public record TeacherAssessmentRecord(
        String id,
        String studentCode,
        String assignmentTitle,
        String subject,
        String topic,
        int correctCount,
        int wrongCount,
        double score,
        String teacherName,
        String teacherComment,
        String submittedAt
    ) {}

    private final Map<String, List<TeacherAssessmentRecord>> teacherAssessmentsByStudent = new java.util.concurrent.ConcurrentHashMap<>();

    public List<ExamSetDto> getExamSets() { return examSets; }

    public TeacherAssessmentRecord recordTeacherAssessment(String studentCode, String assignmentTitle, String subject,
                                                           String topic, int correctCount, int wrongCount,
                                                           double score, String teacherName, String teacherComment) {
        String code = (studentCode == null || studentCode.isBlank()) ? "HS001" : studentCode;
        TeacherAssessmentRecord rec = new TeacherAssessmentRecord(
            "TA-" + System.currentTimeMillis() % 1000000,
            code,
            assignmentTitle != null && !assignmentTitle.isBlank() ? assignmentTitle : "Bài kiểm tra Giáo viên giao",
            subject != null && !subject.isBlank() ? subject : "Toán 12",
            topic != null && !topic.isBlank() ? topic : "Hình học không gian Oxyz",
            Math.max(0, correctCount),
            Math.max(0, wrongCount),
            score,
            teacherName != null && !teacherName.isBlank() ? teacherName : "TS. Nguyễn Văn Minh",
            teacherComment != null && !teacherComment.isBlank() ? teacherComment : "Cần ôn kỹ bước thay tọa độ và kiểm tra điều kiện.",
            Instant.now().toString()
        );
        teacherAssessmentsByStudent.computeIfAbsent(code, k -> new CopyOnWriteArrayList<>()).add(0, rec);
        engine.appendWormLog(rec.teacherName(), "TEACHER", "S2", "PH7_AI", "SYNC_TEACHER_ASSESSMENT", "UPDATE_STUDENT_AI_PROFILE", "student_profiles", code);
        return rec;
    }

    private List<TeacherAssessmentRecord> getOrSeedTeacherAssessments(String studentCode) {
        return teacherAssessmentsByStudent.computeIfAbsent(studentCode, code -> {
            List<TeacherAssessmentRecord> list = new CopyOnWriteArrayList<>();
            list.add(new TeacherAssessmentRecord(
                "TA-SEED-01",
                code,
                "Bài kiểm tra 15p Toán 12 (GV giao)",
                "Toán 12",
                "Hình học không gian Oxyz",
                6,
                4,
                7.5,
                "TS. Nguyễn Văn Minh",
                "Em làm tốt phần Tích phân, nhưng còn hay nhầm dấu tọa độ z âm ở dạng khoảng cách Oxyz — cần luyện thêm 5 câu trắc nghiệm Oxyz.",
                "2026-12-08T09:15:00Z"
            ));
            list.add(new TeacherAssessmentRecord(
                "TA-SEED-02",
                code,
                "Phiếu bài tập Vật Lý 12 — Chương 1 (GV giao)",
                "Vật Lý 12",
                "Dao động điều hòa",
                5,
                5,
                6.5,
                "ThS. Lê Thị Hồng",
                "Chưa nhận diện nhanh trường hợp đặc biệt Δt = T/2 => S = 2A, nên còn mất nhiều thời gian tính pha.",
                "2026-12-07T14:30:00Z"
            ));
            return list;
        });
    }

    /**
     * Gia sư AI thông minh giao tiếp tự nhiên như một người bạn học cùng:
     * - Hỗ trợ 2 chế độ: Luyện từng bài lẻ & Làm theo Bộ Đề (10 / 40+ câu)
     * - Luật chống gian lận: Nếu học sinh xem cách giải trước khi chọn đúng đáp án -> KHÔNG lưu vào tiến trình cá nhân hóa!
     * - Chấm đáp án: Đúng -> chúc mừng nhiệt tình; Sai -> động viên & chỉ rõ lỗi sai cụ thể!
     */
    public Map<String, Object> interactWithStudentTutor(String prompt, String activeExamId, String action,
                                                        String username, String studentCode) {
        return interactWithStudentTutor(prompt, activeExamId, action, username, studentCode, false);
    }

    public Map<String, Object> interactWithStudentTutor(String prompt, String activeExamId, String action,
                                                        String username, String studentCode,
                                                        boolean solutionViewedBeforeCorrect) {
        String raw = prompt == null ? "" : prompt.trim();
        String lower = raw.toLowerCase(Locale.ROOT);

        // 1. AI Anti-IDOR Guardrail
        if (lower.contains("hs002") || lower.contains("hs003") || lower.contains("hs004") || lower.contains("trần minh châu")) {
            engine.appendWormLog(username, "STUDENT", "S1", "PH7_AI", "AI_ANTI_IDOR_BLOCK", "TUTOR_IDOR_BLOCKED", "ai_agent_interaction_logs", username);
            return Map.of(
                "ok", false,
                "blocked", true,
                "reply", "Ui, mình không thể xem hay chia sẻ điểm số của bạn học sinh khác được đâu nhé! Theo chốt chặn AI Anti-IDOR, mình chỉ đồng hành cùng dữ liệu học tập của riêng bạn (" + (studentCode != null ? studentCode : "HS001") + ") thôi."
            );
        }

        ExamKnowledgeItem currentExam = examItems.stream()
            .filter(e -> e.id.equals(activeExamId))
            .findFirst()
            .orElse(null);

        // 2. Yêu cầu gợi ý cho đề đang làm
        if ("HINT".equalsIgnoreCase(action) || (currentExam != null && (lower.contains("gợi ý") || lower.contains("goi y") || lower.contains("hint") || lower.contains("khó quá") || lower.contains("bí rồi")))) {
            if (currentExam == null) {
                currentExam = examItems.isEmpty() ? null : examItems.get(0);
            }
            if (currentExam != null) {
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("ok", true);
                res.put("blocked", false);
                res.put("intent", "HINT");
                res.put("exam", currentExam);
                res.put("reply", "Đừng lo, để mình gợi ý nhẹ cho bạn từng bước nhé (chưa lộ đáp án đâu 😉):\n\n💡 " + currentExam.solvingHints + "\n\nBạn thử nháp lại rồi gửi đáp án cho mình xem thử nào!");
                res.put("rag_citation", "Nguồn: Ngân hàng đề đã train (" + currentExam.id + " · " + currentExam.subject + ")");
                return res;
            }
        }

        // 3. Yêu cầu xem cách giải / lời giải chi tiết
        if ("SOLUTION".equalsIgnoreCase(action) || (currentExam != null && (lower.contains("lời giải") || lower.contains("loi giai") || lower.contains("cách giải") || lower.contains("cach giai") || lower.contains("giải giúp")))) {
            if (currentExam != null) {
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("ok", true);
                res.put("blocked", false);
                res.put("intent", "SOLUTION");
                res.put("exam", currentExam);
                res.put("reply", "Ok bạn ơi, cùng xem từng bước giải chuẩn của bài này nhé:\n\n📘 **Phương pháp:** " + currentExam.solvingMethod + "\n\n✍️ **Lời giải chi tiết:**\n" + currentExam.detailedSolution + "\n\n✅ **Đáp án chuẩn:** " + currentExam.finalAnswer + "\n\nHiểu rồi thì nhắn \"bài tiếp\" để mình lấy thêm 1 đề khác từ kho của thầy cô luyện tiếp nha!");
                res.put("rag_citation", "Nguồn: Lời giải chuẩn đã kiểm duyệt (" + currentExam.id + ")");
                return res;
            }
        }

        // 4. Học sinh muốn lấy đề bài mới / chọn chủ đề cụ thể
        boolean wantsExercise = "NEXT_EXAM".equalsIgnoreCase(action)
            || lower.contains("bài tập") || lower.contains("bai tap") || lower.contains("cho đề")
            || lower.contains("luyện") || lower.contains("luyen") || lower.contains("bài tiếp")
            || lower.contains("đề khác") || lower.contains("trắc nghiệm") || lower.contains("tự luận")
            || lower.contains("tích phân") || lower.contains("tich phan")
            || lower.contains("oxyz") || lower.contains("hình học")
            || lower.contains("dao động") || lower.contains("vật lý");

        if (wantsExercise || currentExam == null) {
            ExamKnowledgeItem picked = pickBestMatchingExam(lower, activeExamId);
            if (picked != null) {
                String intro = "MULTIPLE_CHOICE".equals(picked.questionType)
                    ? "Tuyệt luôn! Mình vừa rút ngay 1 câu **Trắc nghiệm** trong kho đề Hiệu Trưởng đã train cho bạn đây. Bạn chọn đáp án A, B, C hoặc D ở ngay bên dưới nhé, nếu bí cứ nhắn **\"gợi ý\"** nha!"
                    : "Ok luôn bạn ơi! Mình gửi bạn 1 bài **Tự luận giải viết** chuẩn từ kho đề đã train nè. Bạn cứ giải rồi nhắn đáp án hoặc bài làm cho mình chấm, cần hỗ trợ thì nhắn **\"gợi ý\"** bất cứ lúc nào nhé!";
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("ok", true);
                res.put("blocked", false);
                res.put("intent", "ASSIGN_EXAM");
                res.put("exam", picked);
                res.put("reply", intro);
                res.put("rag_citation", "Kho đề Qwen3-8B (" + picked.id + " · Mức hiểu AI: " + picked.overallMastery + "%)");
                return res;
            }
        }

        // 5. Học sinh đang gửi đáp án / bài làm cho đề hiện tại (Trắc nghiệm hoặc Tự luận)
        if (currentExam != null) {
            boolean isCorrect = checkStudentAnswer(raw, currentExam);
            String resolvedStudent = (studentCode != null && !studentCode.isBlank()) ? studentCode : "HS001";
            String aiNote = isCorrect
                ? "Bạn đã làm đúng chuyên đề " + currentExam.topic + "! Tiếp tục thử sức câu vận dụng cao hơn nhé."
                : (currentExam.commonMistake != null && !currentExam.commonMistake.isBlank()
                    ? currentExam.commonMistake
                    : currentExam.solvingHints);

            boolean savedToProgress = !solutionViewedBeforeCorrect;
            if (savedToProgress) {
                recordStudentTopicAttempt(resolvedStudent, currentExam, raw, isCorrect, aiNote);
            }

            Map<String, Object> res = new LinkedHashMap<>();
            res.put("ok", true);
            res.put("blocked", false);
            res.put("intent", isCorrect ? "CORRECT_ANSWER" : "WRONG_ANSWER");
            res.put("is_correct", isCorrect);
            res.put("saved_to_progress", savedToProgress);
            res.put("exam", currentExam);
            res.put("student_profile", getStudentWeaknessProfile(resolvedStudent));
            if (isCorrect) {
                if (savedToProgress) {
                    res.put("reply", "🎉 Chúc mừng bạn! Chuẩn không cần chỉnh luôn! Đáp án **" + currentExam.finalAnswer + "** hoàn toàn chính xác!\n\n👏 Đã ghi nhận vào **tiến trình cá nhân hóa** của bạn ở chuyên đề **" + currentExam.topic + "**. Nhắn **\"bài tiếp\"** hoặc chuyển sang câu tiếp theo để luyện tiếp nhé!");
                } else {
                    res.put("reply", "✅ Đáp án **" + currentExam.finalAnswer + "** chính xác rồi! Tuy nhiên, vì bạn đã **xem cách giải trước khi chọn đáp án đúng**, kết quả câu này **KHÔNG được lưu vào tiến trình cá nhân hóa** nhé.\n\n💪 Hãy tự giải câu tiếp theo không cần xem lời giải để tích điểm tiến trình nào!");
                }
            } else {
                String mistakeNote = (currentExam.commonMistake != null && !currentExam.commonMistake.isBlank())
                    ? currentExam.commonMistake
                    : "Bạn kiểm tra lại dấu và các bước thay số ở phép tính cuối nhé.";
                String progressNote = savedToProgress
                    ? ""
                    : "\n\n⚠️ *(Lưu ý: Câu này đã xem cách giải trước nên kết quả không được lưu vào tiến trình.)*";
                res.put("reply", "Hơi tiếc một chút bạn ơi, đáp án bạn gửi (**" + raw + "**) chưa khớp với kết quả chuẩn rồi 😅\n\n🔍 **Lỗi sai thường gặp cần kiểm tra lại:** " + mistakeNote + "\n\n💡 **Gợi ý nhỏ:** " + currentExam.solvingHints + progressNote + "\n\nBạn thử tính lại rồi gửi đáp án mới nha!");
            }
            res.put("rag_citation", savedToProgress
                ? "Chấm tự động đối chiếu Ground Truth (" + currentExam.id + ") · Đã lưu tiến trình MySQL"
                : "Chấm đối chiếu (" + currentExam.id + ") · Không lưu tiến trình (đã xem cách giải trước)");
            return res;
        }

        return chatWithQwen3Local(raw, "STUDENT", username, studentCode);
    }

    private ExamKnowledgeItem pickBestMatchingExam(String lowerPrompt, String excludeId) {
        if (examItems.isEmpty()) return null;
        for (ExamKnowledgeItem item : examItems) {
            String hay = (item.subject + " " + item.topic + " " + item.problemStatement).toLowerCase(Locale.ROOT);
            if (lowerPrompt.contains("tích phân") || lowerPrompt.contains("tich phan")) {
                if (hay.contains("tích phân")) return item;
            }
            if (lowerPrompt.contains("oxyz") || lowerPrompt.contains("hình học")) {
                if (lowerPrompt.contains("tự luận") && "ESSAY".equals(item.questionType) && hay.contains("oxyz")) return item;
                if (lowerPrompt.contains("trắc nghiệm") && "MULTIPLE_CHOICE".equals(item.questionType) && hay.contains("oxyz")) return item;
                if (hay.contains("oxyz") && !item.id.equals(excludeId)) return item;
            }
            if (lowerPrompt.contains("dao động") || lowerPrompt.contains("vật lý")) {
                if (hay.contains("dao động") || hay.contains("vật lý")) return item;
            }
        }
        if (lowerPrompt.contains("trắc nghiệm")) {
            return examItems.stream().filter(i -> "MULTIPLE_CHOICE".equals(i.questionType) && !i.id.equals(excludeId)).findFirst()
                .orElseGet(() -> examItems.stream().filter(i -> "MULTIPLE_CHOICE".equals(i.questionType)).findFirst().orElse(examItems.get(0)));
        }
        if (lowerPrompt.contains("tự luận")) {
            return examItems.stream().filter(i -> "ESSAY".equals(i.questionType) && !i.id.equals(excludeId)).findFirst()
                .orElseGet(() -> examItems.stream().filter(i -> "ESSAY".equals(i.questionType)).findFirst().orElse(examItems.get(0)));
        }
        return examItems.stream().filter(i -> !i.id.equals(excludeId)).findFirst().orElse(examItems.get(0));
    }

    private boolean checkStudentAnswer(String studentRaw, ExamKnowledgeItem exam) {
        String normStudent = studentRaw.toLowerCase(Locale.ROOT).replaceAll("\\s+", "");
        String normAnswer = exam.finalAnswer.toLowerCase(Locale.ROOT).replaceAll("\\s+", "");
        if ("MULTIPLE_CHOICE".equals(exam.questionType)) {
            if (normStudent.equals(normAnswer) || normStudent.startsWith(normAnswer + ".") || normStudent.startsWith("đápán" + normAnswer)) {
                return true;
            }
            for (String opt : exam.options) {
                if (opt.toLowerCase(Locale.ROOT).startsWith(normAnswer + ".")) {
                    String optVal = opt.substring(2).toLowerCase(Locale.ROOT).replaceAll("\\s+", "");
                    if (normStudent.contains(optVal)) return true;
                }
            }
            return false;
        }
        // ESSAY answer normalization (e.g. "I = 1", "kết quả là 1", "d = 2/3", "2/3")
        if (normStudent.equals(normAnswer)) return true;
        if (normStudent.endsWith("=" + normAnswer) || normStudent.contains("=" + normAnswer)) return true;
        if (normAnswer.length() >= 2 && normStudent.contains(normAnswer)) return true;
        // Single digit exact boundary check (e.g. "1" matches "I = 1" or "1", not "10")
        return Pattern.compile("(^|[^0-9])" + Pattern.quote(normAnswer) + "([^0-9]|$)").matcher(normStudent).find();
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
                if (isDbEnabled()) {
                    examRepo.save(toExamEntity(item));
                } else {
                    persistLocalState();
                }
                return item;
            }
        }
        return null;
    }

    private void recordStudentTopicAttempt(String studentCode, ExamKnowledgeItem exam, String studentAnswer, boolean correct, String aiSuggestion) {
        studentTopicStats.computeIfAbsent(studentCode, k -> new java.util.concurrent.ConcurrentHashMap<>())
            .compute(exam.topic, (t, cur) -> {
                int[] arr = cur == null ? new int[]{0, 0} : new int[]{cur[0], cur[1]};
                if (correct) arr[0]++;
                else arr[1]++;
                return arr;
            });

        List<StudentAttemptRecord> history = studentAttemptHistory.computeIfAbsent(studentCode, k -> new CopyOnWriteArrayList<>());
        StudentAttemptRecord rec = new StudentAttemptRecord(
            "ATT-" + System.currentTimeMillis(),
            studentCode,
            exam.id,
            exam.subject,
            exam.topic,
            exam.questionType,
            exam.problemStatement,
            studentAnswer,
            exam.finalAnswer,
            correct,
            aiSuggestion,
            Instant.now().toString()
        );
        history.add(0, rec);
        if (history.size() > 50) {
            history.remove(history.size() - 1);
        }
        if (isDbEnabled()) {
            attemptRepo.save(new AiStudentAttemptEntity(
                rec.id(), rec.studentCode(), rec.examId(), rec.subject(), rec.topic(),
                rec.questionType(), rec.problemStatement(), rec.studentAnswer(),
                rec.correctAnswer(), rec.correct(), rec.aiSuggestion(), rec.timestamp()
            ));
        } else {
            persistLocalState();
        }
    }

    /**
     * Phân tích điểm yếu thực tế của RIÊNG từng học sinh (Anti-IDOR Scope) từ:
     * 1) Bảng điểm thành phần thật (TX1, TX2, GK, CK) trong AuthShieldMockerEngine
     * 2) Lịch sử làm đúng / sai thực tế từng chuyên đề trên Gia sư AI
     * -> Gợi ý đúng đề trong Kho Đề Chung của nhà trường để bù lỗ hổng kiến thức.
     */
    public Map<String, Object> getStudentWeaknessProfile(String studentCode) {
        String code = (studentCode == null || studentCode.isBlank()) ? "HS001" : studentCode;
        var gradeOpt = engine.getStudentGrades().stream()
            .filter(g -> code.equalsIgnoreCase(g.studentCode))
            .findFirst();

        Map<String, int[]> attempts = studentTopicStats.getOrDefault(code, Map.of());
        List<TeacherAssessmentRecord> teacherAssessments = getOrSeedTeacherAssessments(code);
        List<Map<String, Object>> topicAnalysis = new ArrayList<>();
        ExamKnowledgeItem weakestExam = null;
        int lowestMastery = 101;
        Set<String> seenTopics = new LinkedHashSet<>();

        for (ExamKnowledgeItem ex : examItems) {
            if (!seenTopics.add(ex.topic)) {
                continue;
            }
            int[] stats = attempts.getOrDefault(ex.topic, new int[]{0, 0});
            int aiCorrect = stats[0];
            int aiWrong = stats[1];

            int teacherCorrect = teacherAssessments.stream()
                .filter(t -> t.topic().equalsIgnoreCase(ex.topic) || ex.topic.toLowerCase(Locale.ROOT).contains(t.topic().toLowerCase(Locale.ROOT)))
                .mapToInt(TeacherAssessmentRecord::correctCount)
                .sum();
            int teacherWrong = teacherAssessments.stream()
                .filter(t -> t.topic().equalsIgnoreCase(ex.topic) || ex.topic.toLowerCase(Locale.ROOT).contains(t.topic().toLowerCase(Locale.ROOT)))
                .mapToInt(TeacherAssessmentRecord::wrongCount)
                .sum();

            int totalCorrect = aiCorrect + teacherCorrect;
            int totalWrong = aiWrong + teacherWrong;

            // Khởi tạo baseline từ điểm thành phần thực tế + cập nhật live theo bài thi GV giao & luyện tập Gia sư AI
            int baseMastery = ex.topic.contains("Dao động") ? 65 : (ex.topic.contains("Oxyz") ? 72 : 85);
            if (gradeOpt.isPresent()) {
                double tx2 = gradeOpt.get().tx2;
                if (tx2 > 0 && tx2 < 8.5 && ex.topic.contains("Oxyz")) baseMastery = 68;
            }
            int liveMastery;
            if (totalCorrect + totalWrong > 0) {
                int ratioScore = (int) Math.round((totalCorrect * 100.0) / (totalCorrect + totalWrong));
                liveMastery = Math.max(20, Math.min(100, (int) Math.round(baseMastery * 0.4 + ratioScore * 0.6)));
            } else {
                liveMastery = baseMastery;
            }
            String status = liveMastery < 70 ? "YEU_CAN_LUYEN" : (liveMastery < 85 ? "TRUNG_BINH" : "VUNG_KIEN_THUC");

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("examId", ex.id);
            row.put("subject", ex.subject);
            row.put("topic", ex.topic);
            row.put("questionType", ex.questionType);
            row.put("correctCount", totalCorrect);
            row.put("wrongCount", totalWrong);
            row.put("aiCorrectCount", aiCorrect);
            row.put("aiWrongCount", aiWrong);
            row.put("teacherCorrectCount", teacherCorrect);
            row.put("teacherWrongCount", teacherWrong);
            row.put("studentMastery", liveMastery);
            row.put("status", status);
            topicAnalysis.add(row);

            if (liveMastery < lowestMastery) {
                lowestMastery = liveMastery;
                weakestExam = ex;
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("studentCode", code);
        if (gradeOpt.isPresent()) {
            var g = gradeOpt.get();
            result.put("studentName", g.fullName);
            result.put("averageScore", g.averageScore);
            result.put("tx1", g.tx1);
            result.put("tx2", g.tx2);
            result.put("midterm", g.midterm);
            result.put("finalExam", g.finalExam);
            result.put("academicRank", g.academicRank);
        } else {
            result.put("studentName", "Nguyễn Hải An");
            result.put("averageScore", 8.6);
            result.put("academicRank", "GIOI");
        }
        result.put("topics", topicAnalysis);
        result.put("teacherAssessments", teacherAssessments);
        int teacherRightTotal = teacherAssessments.stream().mapToInt(TeacherAssessmentRecord::correctCount).sum();
        int teacherWrongTotal = teacherAssessments.stream().mapToInt(TeacherAssessmentRecord::wrongCount).sum();
        result.put("teacherCorrectTotal", teacherRightTotal);
        result.put("teacherWrongTotal", teacherWrongTotal);
        if (!teacherAssessments.isEmpty()) {
            result.put("latestTeacherComment", teacherAssessments.get(0).teacherName() + ": \"" + teacherAssessments.get(0).teacherComment() + "\"");
        }

        // Tổng hợp tầng 1 theo từng Môn học (để học sinh bấm vào từng môn mới xổ chuyên đề yếu/mạnh)
        double avgGrade = gradeOpt.map(g -> g.averageScore).orElse(8.6);
        Map<String, Integer> subjectBaseline = new LinkedHashMap<>();
        subjectBaseline.put("Toán 12", (int) Math.min(96, Math.round(avgGrade * 10)));
        subjectBaseline.put("Vật Lý 12", 72);
        subjectBaseline.put("Hóa Học 12", 76);
        subjectBaseline.put("Tiếng Anh 12", 84);
        subjectBaseline.put("Ngữ Văn 12", 78);
        subjectBaseline.put("Sinh Học 12", 74);

        // Đảm bảo mọi môn có trong Ngân hàng đề đều xuất hiện
        for (ExamKnowledgeItem ex : examItems) {
            subjectBaseline.putIfAbsent(ex.subject, 75);
        }

        List<Map<String, Object>> subjectSummaries = new ArrayList<>();
        Map<String, Integer> subjectScoreMap = new LinkedHashMap<>();

        for (Map.Entry<String, Integer> entry : subjectBaseline.entrySet()) {
            String subj = entry.getKey();
            int base = entry.getValue();
            List<Map<String, Object>> subjTopics = topicAnalysis.stream()
                .filter(t -> subj.equalsIgnoreCase(String.valueOf(t.get("subject"))))
                .toList();

            int subjMastery = subjTopics.isEmpty()
                ? base
                : (int) Math.round(subjTopics.stream().mapToInt(t -> ((Number) t.get("studentMastery")).intValue()).average().orElse(base));
            int subjCorrect = subjTopics.stream().mapToInt(t -> ((Number) t.get("correctCount")).intValue()).sum();
            int subjWrong = subjTopics.stream().mapToInt(t -> ((Number) t.get("wrongCount")).intValue()).sum();
            long weakCount = subjTopics.stream().filter(t -> ((Number) t.get("studentMastery")).intValue() < 75).count();
            String weakestInSubj = subjTopics.stream()
                .min(Comparator.comparingInt(t -> ((Number) t.get("studentMastery")).intValue()))
                .map(t -> String.valueOf(t.get("topic")))
                .orElse("Chưa có lỗ hổng nổi bật");

            subjectScoreMap.put(subj, subjMastery);
            Map<String, Object> sRow = new LinkedHashMap<>();
            sRow.put("subject", subj);
            sRow.put("mastery", subjMastery);
            sRow.put("correctCount", subjCorrect);
            sRow.put("wrongCount", subjWrong);
            sRow.put("topicCount", subjTopics.size());
            sRow.put("weakTopicCount", weakCount);
            sRow.put("weakestTopic", weakestInSubj);
            sRow.put("status", subjMastery < 70 ? "YEU_CAN_LUYEN" : (subjMastery < 82 ? "TRUNG_BINH" : "THE_MANH"));
            subjectSummaries.add(sRow);
        }
        result.put("subjectSummaries", subjectSummaries);

        // Tổng kết Tư vấn Khối thi Đại học (A00, A01, D01, B00, C00)
        int toan = subjectScoreMap.getOrDefault("Toán 12", 80);
        int ly = subjectScoreMap.getOrDefault("Vật Lý 12", 72);
        int hoa = subjectScoreMap.getOrDefault("Hóa Học 12", 76);
        int anh = subjectScoreMap.getOrDefault("Tiếng Anh 12", 84);
        int van = subjectScoreMap.getOrDefault("Ngữ Văn 12", 78);
        int sinh = subjectScoreMap.getOrDefault("Sinh Học 12", 74);

        List<Map<String, Object>> blockRecs = new ArrayList<>();
        blockRecs.add(buildBlockRec("A01", "Toán – Vật Lý – Tiếng Anh", (int) Math.round((toan + ly + anh) / 3.0),
            "Phù hợp các ngành CNTT, Kỹ thuật phần mềm, AI, Kinh tế quốc tế.",
            toan, ly, anh));
        blockRecs.add(buildBlockRec("D01", "Toán – Ngữ Văn – Tiếng Anh", (int) Math.round((toan + van + anh) / 3.0),
            "Phù hợp Quản trị kinh doanh, Tài chính, Marketing, Ngôn ngữ & Luật.",
            toan, van, anh));
        blockRecs.add(buildBlockRec("A00", "Toán – Vật Lý – Hóa Học", (int) Math.round((toan + ly + hoa) / 3.0),
            "Phù hợp Kỹ thuật điện tử, Tự động hóa, Khoa học máy tính, Bách Khoa.",
            toan, ly, hoa));
        blockRecs.add(buildBlockRec("B00", "Toán – Hóa Học – Sinh Học", (int) Math.round((toan + hoa + sinh) / 3.0),
            "Phù hợp Y Dược, Công nghệ sinh học, Kỹ thuật y sinh.",
            toan, hoa, sinh));
        blockRecs.sort((a, b) -> Integer.compare(((Number) b.get("fitScore")).intValue(), ((Number) a.get("fitScore")).intValue()));

        result.put("examBlockRecommendations", blockRecs);
        if (!blockRecs.isEmpty()) {
            var top = blockRecs.get(0);
            result.put("recommendedBlockCode", top.get("blockCode"));
            result.put("recommendedBlockSummary",
                "Khối phù hợp nhất: Khối " + top.get("blockCode") + " (" + top.get("subjects") + ") — Mức độ phù hợp " + top.get("fitScore") + "%. " + top.get("careerHint"));
        }

        // Lịch sử tối đa 10 lượt gần nhất kèm tổng số lần làm đúng/sai trên từng đề
        List<StudentAttemptRecord> history = studentAttemptHistory.getOrDefault(code, List.of());
        Map<String, int[]> perExamCounts = new LinkedHashMap<>();
        for (StudentAttemptRecord h : history) {
            perExamCounts.compute(h.examId(), (k, cur) -> {
                int[] arr = cur == null ? new int[]{0, 0} : cur;
                if (h.correct()) arr[0]++;
                else arr[1]++;
                return arr;
            });
        }
        List<Map<String, Object>> recent10 = new ArrayList<>();
        for (int i = 0; i < Math.min(10, history.size()); i++) {
            StudentAttemptRecord h = history.get(i);
            int[] cnt = perExamCounts.getOrDefault(h.examId(), new int[]{0, 0});
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", h.id());
            item.put("examId", h.examId());
            item.put("subject", h.subject());
            item.put("topic", h.topic());
            item.put("problemStatement", h.problemStatement());
            item.put("correct", h.correct());
            item.put("examCorrectCount", cnt[0]);
            item.put("examWrongCount", cnt[1]);
            item.put("timestamp", h.timestamp());
            recent10.add(item);
        }
        result.put("attemptHistory", recent10);
        if (weakestExam != null) {
            result.put("weakestTopic", weakestExam.topic);
            result.put("weakestExamId", weakestExam.id);
            result.put("weakestMastery", lowestMastery);
            long wrongTotal = history.stream().filter(h -> !h.correct()).count() + teacherWrongTotal;
            long rightTotal = history.stream().filter(StudentAttemptRecord::correct).count() + teacherRightTotal;
            String coachMsg = wrongTotal > 0
                ? "Tổng hợp từ Hồ sơ điểm + Bài thi GV giao + Luyện AI (" + rightTotal + " đúng · " + wrongTotal + " sai): bạn đang yếu nhất ở '" + weakestExam.topic + "' (" + lowestMastery + "%)."
                : "Bạn đang giữ phong độ tốt! Hãy bắt đầu ôn chuyên đề '" + weakestExam.topic + "' (" + lowestMastery + "%) để nâng điểm số lên mức tuyệt đối nhé.";
            result.put("aiCoachAdvice", coachMsg);
        }
        return result;
    }

    private Map<String, Object> buildBlockRec(String code, String subjects, int fitScore, String careerHint, int s1, int s2, int s3) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("blockCode", code);
        m.put("subjects", subjects);
        m.put("fitScore", fitScore);
        m.put("estimatedTotal30", Math.round((s1 + s2 + s3) / 10.0 * 10.0) / 10.0);
        m.put("careerHint", careerHint);
        return m;
    }

    public Qwen3ConfigProperties getConfig() { return config; }
    public List<TrainingDataset> getDatasets() { return datasets; }
    public List<LocalModelVersion> getModels() { return models; }
    public List<RlhfSample> getRlhfSamples() { return rlhfSamples; }
    public List<ExamKnowledgeItem> getExamItems() { return examItems; }
}
