package org.example.demomultilayerauthenticationengine.ai;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class AiTrainingRestController {

    private final AiTrainingService aiService;

    public AiTrainingRestController(AiTrainingService aiService) {
        this.aiService = aiService;
    }

    @GetMapping("/config")
    public Map<String, Object> getConfig() {
        Map<String, Object> res = new java.util.LinkedHashMap<>();
        res.put("config", aiService.getConfig());
        res.put("ollama_health", aiService.checkOllamaHealth());
        res.put("runtime_status", aiService.getRuntimeStatus());
        res.put("rag_status", aiService.getRagStatus());
        res.put("datasets_count", aiService.getDatasets().size());
        res.put("models", aiService.getModels());
        res.put("benchmarks", aiService.getBenchmarkReports());
        res.put("training_jobs", aiService.getTrainingJobs());
        res.put("dpo_pairs", aiService.getDpoPairs());
        res.put("exam_items", aiService.getExamItems());
        res.put("rlhf_samples_count", aiService.getRlhfSamples().size());
        return res;
    }

    @GetMapping("/exams")
    public Map<String, Object> listExams() {
        var items = aiService.getExamItems();
        int avgUnderstanding = items.isEmpty() ? 0 : (int) Math.round(items.stream().mapToInt(i -> i.understandingScore).average().orElse(0));
        int avgMethod = items.isEmpty() ? 0 : (int) Math.round(items.stream().mapToInt(i -> i.methodScore).average().orElse(0));
        int avgAnswer = items.isEmpty() ? 0 : (int) Math.round(items.stream().mapToInt(i -> i.answerAccuracyScore).average().orElse(0));
        return Map.of(
            "items", items,
            "summary", Map.of(
                "total_exams", items.size(),
                "avg_understanding", avgUnderstanding,
                "avg_method", avgMethod,
                "avg_answer_accuracy", avgAnswer
            )
        );
    }

    @GetMapping("/exam-sets")
    public Map<String, Object> listExamSetsAndQuestions() {
        return Map.of(
            "exam_sets", aiService.getExamSets(),
            "questions", aiService.getExamItems(),
            "db_connected", aiService.isDbEnabled()
        );
    }

    @PostMapping("/exam-sets")
    public AiTrainingService.ExamSetDto createExamSet(@RequestBody Map<String, Object> body) {
        return aiService.createExamSet(
            String.valueOf(body.getOrDefault("title", "Bộ đề mới")),
            String.valueOf(body.getOrDefault("subject", "Toán 12")),
            String.valueOf(body.getOrDefault("size_category", "SMALL_10")),
            ((Number) body.getOrDefault("target_question_count", 10)).intValue(),
            ((Number) body.getOrDefault("duration_minutes", 15)).intValue(),
            String.valueOf(body.getOrDefault("created_by", "hieu_truong_01"))
        );
    }

    @PostMapping("/exams")
    @SuppressWarnings("unchecked")
    public AiTrainingService.ExamKnowledgeItem addExam(@RequestBody Map<String, Object> body) {
        List<String> opts = body.get("options") instanceof List<?> list
            ? list.stream().map(String::valueOf).toList()
            : List.of();
        return aiService.addExamKnowledgeItem(
            String.valueOf(body.getOrDefault("exam_set_id", "SET-TOAN-15P")),
            String.valueOf(body.getOrDefault("subject", "Toán 12")),
            String.valueOf(body.getOrDefault("topic", "Chuyên đề mới")),
            String.valueOf(body.getOrDefault("difficulty", "Vận dụng")),
            String.valueOf(body.getOrDefault("question_type", "ESSAY")),
            opts,
            String.valueOf(body.getOrDefault("problem_statement", "")),
            String.valueOf(body.getOrDefault("solving_hints", "")),
            String.valueOf(body.getOrDefault("solving_method", "")),
            String.valueOf(body.getOrDefault("detailed_solution", "")),
            String.valueOf(body.getOrDefault("final_answer", "")),
            String.valueOf(body.getOrDefault("common_mistake", "")),
            String.valueOf(body.getOrDefault("actor", "admin_root"))
        );
    }

    @PostMapping("/exams/bulk")
    @SuppressWarnings("unchecked")
    public Map<String, Object> addExamsBulk(@RequestBody Map<String, Object> body) {
        String examSetId = String.valueOf(body.getOrDefault("exam_set_id", "SET-TOAN-15P"));
        String subject = String.valueOf(body.getOrDefault("subject", "Toán 12"));
        String actor = String.valueOf(body.getOrDefault("actor", "admin_root"));
        List<Map<String, Object>> items = body.get("items") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        List<AiTrainingService.ExamKnowledgeItem> created = new java.util.ArrayList<>();
        for (Map<String, Object> it : items) {
            List<String> opts = it.get("options") instanceof List<?> ol ? ol.stream().map(String::valueOf).toList() : List.of();
            created.add(aiService.addExamKnowledgeItem(
                examSetId,
                String.valueOf(it.getOrDefault("subject", subject)),
                String.valueOf(it.getOrDefault("topic", subject)),
                String.valueOf(it.getOrDefault("difficulty", "Vận dụng")),
                String.valueOf(it.getOrDefault("question_type", opts.isEmpty() ? "ESSAY" : "MULTIPLE_CHOICE")),
                opts,
                String.valueOf(it.getOrDefault("problem_statement", "")),
                String.valueOf(it.getOrDefault("solving_hints", "")),
                String.valueOf(it.getOrDefault("solving_method", "")),
                String.valueOf(it.getOrDefault("detailed_solution", "")),
                String.valueOf(it.getOrDefault("final_answer", "")),
                String.valueOf(it.getOrDefault("common_mistake", "")),
                actor
            ));
        }
        return Map.of("ok", true, "created_count", created.size(), "items", created);
    }

    @PutMapping("/exams/{examId}")
    public ResponseEntity<Object> updateExam(@PathVariable String examId, @RequestBody Map<String, Object> body) {
        List<String> opts = body.get("options") instanceof List<?> list
            ? list.stream().map(String::valueOf).toList()
            : null;
        var updated = aiService.updateExamKnowledgeItem(
            examId,
            body.containsKey("topic") ? String.valueOf(body.get("topic")) : null,
            body.containsKey("difficulty") ? String.valueOf(body.get("difficulty")) : null,
            body.containsKey("question_type") ? String.valueOf(body.get("question_type")) : null,
            opts,
            body.containsKey("problem_statement") ? String.valueOf(body.get("problem_statement")) : null,
            body.containsKey("solving_hints") ? String.valueOf(body.get("solving_hints")) : null,
            body.containsKey("solving_method") ? String.valueOf(body.get("solving_method")) : null,
            body.containsKey("detailed_solution") ? String.valueOf(body.get("detailed_solution")) : null,
            body.containsKey("final_answer") ? String.valueOf(body.get("final_answer")) : null,
            body.containsKey("common_mistake") ? String.valueOf(body.get("common_mistake")) : null,
            String.valueOf(body.getOrDefault("actor", "admin_root"))
        );
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/exams/{examId}")
    public ResponseEntity<Map<String, Object>> deleteExam(@PathVariable String examId) {
        boolean deleted = aiService.deleteExamItem(examId);
        return deleted ? ResponseEntity.ok(Map.of("ok", true, "deleted_id", examId)) : ResponseEntity.notFound().build();
    }

    @PostMapping("/tutor/interact")
    public Map<String, Object> tutorInteract(@RequestBody Map<String, Object> body) {
        boolean viewedSolutionBeforeCorrect = Boolean.TRUE.equals(body.get("solution_viewed_before_correct"))
            || "true".equalsIgnoreCase(String.valueOf(body.getOrDefault("solution_viewed_before_correct", "false")));
        return aiService.interactWithStudentTutor(
            String.valueOf(body.getOrDefault("prompt", "")),
            String.valueOf(body.getOrDefault("active_exam_id", "")),
            String.valueOf(body.getOrDefault("action", "")),
            String.valueOf(body.getOrDefault("username", "hs_nguyen_an_12a1")),
            String.valueOf(body.getOrDefault("student_code", "HS001")),
            viewedSolutionBeforeCorrect
        );
    }

    @PostMapping("/tutor/teacher-assessment")
    public Map<String, Object> syncTeacherAssessment(@RequestBody Map<String, Object> body) {
        String studentCode = String.valueOf(body.getOrDefault("student_code", "HS001"));
        var rec = aiService.recordTeacherAssessment(
            studentCode,
            String.valueOf(body.getOrDefault("assignment_title", "Bài kiểm tra Giáo viên giao")),
            String.valueOf(body.getOrDefault("subject", "Toán 12")),
            String.valueOf(body.getOrDefault("topic", "Hình học không gian Oxyz")),
            ((Number) body.getOrDefault("correct_count", 0)).intValue(),
            ((Number) body.getOrDefault("wrong_count", 0)).intValue(),
            ((Number) body.getOrDefault("score", 7.0)).doubleValue(),
            String.valueOf(body.getOrDefault("teacher_name", "TS. Nguyễn Văn Minh")),
            String.valueOf(body.getOrDefault("teacher_comment", ""))
        );
        return Map.of("ok", true, "assessment", rec, "student_profile", aiService.getStudentWeaknessProfile(studentCode));
    }

    @GetMapping("/tutor/profile")
    public Map<String, Object> tutorStudentProfile(@RequestParam(defaultValue = "HS001") String studentCode) {
        return aiService.getStudentWeaknessProfile(studentCode);
    }

    @PostMapping("/exams/{examId}/evaluate")
    public ResponseEntity<Object> evaluateExam(@PathVariable String examId) {
        var updated = aiService.reEvaluateExamUnderstanding(examId);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/datasets/scrub")
    public AiTrainingService.TrainingDataset scrubAndPackage(@RequestBody Map<String, String> body) {
        return aiService.packageScrubbedDataset(
            body.getOrDefault("source_type", "RLHF Teacher Corrections"),
            body.getOrDefault("sample_text", ""),
            body.getOrDefault("actor", "admin_root")
        );
    }

    @PostMapping("/train")
    public AiTrainingService.LocalModelVersion trainModel(@RequestBody Map<String, Object> body) {
        return aiService.startQloraTrainingJob(
            String.valueOf(body.getOrDefault("target_agent_type", "ALL_AGENTS")),
            String.valueOf(body.getOrDefault("base_model", "Qwen/Qwen3-8B (qwen3:8b)")),
            ((Number) body.getOrDefault("lora_rank", 16)).intValue(),
            ((Number) body.getOrDefault("epochs", 3)).intValue(),
            String.valueOf(body.getOrDefault("maker_id", "11111111-2222-3333-4444-555555555501")),
            String.valueOf(body.getOrDefault("maker_username", "admin_root"))
        );
    }

    @PostMapping("/models/activate")
    public ResponseEntity<Map<String, Object>> activateModel(
        @RequestHeader(value = "X-Auth-ACR", defaultValue = "S2") String acr,
        @RequestBody Map<String, String> body
    ) {
        Map<String, Object> res = aiService.activateModelWithSoD04(
            body.getOrDefault("model_id", "MOD-QWEN3-V2"),
            body.getOrDefault("checker_id", ""),
            acr
        );
        int status = ((Number) res.getOrDefault("status", 200)).intValue();
        return ResponseEntity.status(status).body(res);
    }

    @PostMapping("/chat")
    public Map<String, Object> chat(@RequestBody Map<String, String> body) {
        return aiService.chatWithQwen3Local(
            body.getOrDefault("prompt", ""),
            body.getOrDefault("scope", "STUDENT"),
            body.getOrDefault("username", "hs_nguyen_an_12a1"),
            body.getOrDefault("student_code", "HS001")
        );
    }

    @PostMapping("/rlhf/feedback")
    public AiTrainingService.RlhfSample saveRlhf(@RequestBody Map<String, Object> body) {
        return aiService.saveRlhfFeedback(
            String.valueOf(body.getOrDefault("username", "gv_kiem_pho_ht_01")),
            String.valueOf(body.getOrDefault("scope", "TEACHER")),
            String.valueOf(body.getOrDefault("prompt", "")),
            String.valueOf(body.getOrDefault("corrected_response", "")),
            Boolean.TRUE.equals(body.get("useful"))
        );
    }

    // === CẢI TIẾN 1: RAG Hybrid Vector Index (BAAI/bge-m3) ===
    @GetMapping("/rag/search")
    public Map<String, Object> ragSearch(@RequestParam String q,
                                         @RequestParam(defaultValue = "ALL") String subject,
                                         @RequestParam(defaultValue = "4") int topK) {
        return Map.of(
            "query", q,
            "status", aiService.getRagStatus(),
            "hits", aiService.searchRag(q, subject, topK)
        );
    }

    @PostMapping("/rag/reindex")
    public Map<String, Object> ragReindex() {
        return aiService.reindexRag();
    }

    // === CẢI TIẾN 2: Async Training Job Queue + Loss Curve + Cancel/Retry ===
    @GetMapping("/training/jobs")
    public Map<String, Object> listTrainingJobs() {
        return Map.of(
            "jobs", aiService.getTrainingJobs(),
            "models", aiService.getModels(),
            "benchmarks", aiService.getBenchmarkReports()
        );
    }

    @PostMapping("/training/jobs")
    public AiTrainingService.TrainingJobDto enqueueTrainingJob(@RequestBody Map<String, Object> body) {
        return aiService.enqueueAsyncTrainingJob(
            String.valueOf(body.getOrDefault("dataset_id", "DS-2026-HK1-001")),
            String.valueOf(body.getOrDefault("target_agent_type", "ALL_AGENTS")),
            String.valueOf(body.getOrDefault("base_model", "Qwen/Qwen3-8B (qwen3:8b)")),
            ((Number) body.getOrDefault("lora_rank", 16)).intValue(),
            ((Number) body.getOrDefault("epochs", 3)).intValue(),
            String.valueOf(body.getOrDefault("maker_id", "11111111-2222-3333-4444-555555555501")),
            String.valueOf(body.getOrDefault("maker_username", "admin_root"))
        );
    }

    @PostMapping("/training/jobs/{jobId}/cancel")
    public ResponseEntity<Object> cancelTrainingJob(@PathVariable String jobId) {
        var job = aiService.cancelTrainingJob(jobId);
        return job == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(job);
    }

    @PostMapping("/training/jobs/{jobId}/retry")
    public ResponseEntity<Object> retryTrainingJob(@PathVariable String jobId, @RequestBody(required = false) Map<String, Object> body) {
        String makerId = body != null ? String.valueOf(body.getOrDefault("maker_id", "11111111-2222-3333-4444-555555555501")) : "11111111-2222-3333-4444-555555555501";
        String makerUsername = body != null ? String.valueOf(body.getOrDefault("maker_username", "admin_root")) : "admin_root";
        var job = aiService.retryTrainingJob(jobId, makerId, makerUsername);
        return job == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(job);
    }

    // === CẢI TIẾN 3: Golden Eval Benchmark & Regression Gate ===
    @PostMapping("/models/{modelId}/benchmark")
    public ResponseEntity<Object> runModelBenchmark(@PathVariable String modelId,
                                                    @RequestBody(required = false) Map<String, Object> body) {
        boolean simReg = body != null && Boolean.TRUE.equals(body.get("simulate_regression"));
        var report = aiService.runGoldenBenchmark(modelId, simReg);
        return report == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(report);
    }

    // === CẢI TIẾN 4: RLHF / DPO Preference Pairs Pipeline ===
    @GetMapping("/dpo/pairs")
    public Map<String, Object> listDpoPairs() {
        return Map.of("pairs", aiService.getDpoPairs(), "count", aiService.getDpoPairs().size());
    }

    @PostMapping("/dpo/pairs")
    public ResponseEntity<Object> addDpoPair(@RequestBody Map<String, String> body) {
        String actorRole = body.getOrDefault("actor_role", "ADMIN").toUpperCase(java.util.Locale.ROOT);
        if (!"ADMIN".equals(actorRole) && !"BOARD".equals(actorRole)) {
            return ResponseEntity.status(403).body(Map.of(
                "ok", false,
                "error_code", "MANAGEMENT_ROLE_REQUIRED",
                "detail", "Chỉ tài khoản có quyền Quản lý (Admin / Ban Giám hiệu) mới được thêm hoặc chỉnh sửa cặp dữ liệu DPO!"
            ));
        }
        return ResponseEntity.ok(aiService.addDpoPair(
            body.getOrDefault("subject", "Toán 12"),
            body.getOrDefault("teacher_name", "Quản lý AI (Admin / BGH)"),
            body.getOrDefault("prompt", ""),
            body.getOrDefault("rejected_ai_response", ""),
            body.getOrDefault("chosen_teacher_response", "")
        ));
    }

    @GetMapping(value = "/dpo/export-jsonl", produces = "application/x-ndjson;charset=UTF-8")
    public String exportDpoJsonl() {
        return aiService.exportDpoJsonl();
    }

    // === CẢI TIẾN 5: Inference Engine Switcher (Ollama / vLLM) & Multimodal Handwriting OCR (Qwen2.5-VL) ===
    @GetMapping("/runtime/engine")
    public Map<String, Object> getRuntimeEngine() {
        return aiService.getRuntimeStatus();
    }

    @PostMapping("/runtime/engine")
    public Map<String, Object> switchRuntimeEngine(@RequestBody Map<String, String> body) {
        return aiService.switchInferenceEngine(
            body.getOrDefault("engine", "ollama"),
            body.getOrDefault("vllm_endpoint", "")
        );
    }

    @PostMapping("/tutor/grade-handwriting")
    public Map<String, Object> gradeHandwriting(@RequestBody Map<String, String> body) {
        return aiService.gradeHandwrittenSolution(
            body.getOrDefault("active_exam_id", ""),
            body.getOrDefault("file_name", "bai-giai-viet-tay.jpg"),
            body.getOrDefault("image_base64", ""),
            body.getOrDefault("student_note", ""),
            body.getOrDefault("username", "hs_nguyen_an_12a1"),
            body.getOrDefault("student_code", "HS001")
        );
    }

    // === KẾT QUẢ HỌC TẬP QUA GIA SƯ AI CHO PHỤ HUYNH, GIÁO VIÊN & PHÓ HIỆU TRƯỞNG ===
    @GetMapping("/tutor/class-overview")
    public Map<String, Object> getClassAiOverview(
        @RequestParam(defaultValue = "TEACHER") String role,
        @RequestParam(required = false) String classes
    ) {
        List<String> classList = (classes != null && !classes.isBlank())
            ? java.util.Arrays.stream(classes.split(",")).map(String::trim).filter(s -> !s.isBlank()).toList()
            : List.of();
        return aiService.getClassAiProgressOverview(classList, role);
    }

    @PostMapping("/tutor/advisor-ask")
    @SuppressWarnings("unchecked")
    public Map<String, Object> askAdvisor(@RequestBody Map<String, Object> body) {
        List<String> allowedClasses = body.get("allowed_classes") instanceof List<?> l
            ? l.stream().map(String::valueOf).toList()
            : List.of();
        return aiService.askAiAdvisorAboutProgress(
            String.valueOf(body.getOrDefault("role", "PARENT")),
            String.valueOf(body.getOrDefault("question", "")),
            String.valueOf(body.getOrDefault("student_code", "HS001")),
            String.valueOf(body.getOrDefault("class_id", "12A1")),
            allowedClasses,
            String.valueOf(body.getOrDefault("username", "ph_nguyen_van_hai"))
        );
    }
}
