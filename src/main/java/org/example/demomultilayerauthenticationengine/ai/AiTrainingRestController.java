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
        return Map.of(
            "config", aiService.getConfig(),
            "ollama_health", aiService.checkOllamaHealth(),
            "datasets_count", aiService.getDatasets().size(),
            "models", aiService.getModels(),
            "exam_items", aiService.getExamItems(),
            "rlhf_samples_count", aiService.getRlhfSamples().size()
        );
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

    @PostMapping("/exams")
    @SuppressWarnings("unchecked")
    public AiTrainingService.ExamKnowledgeItem addExam(@RequestBody Map<String, Object> body) {
        List<String> opts = body.get("options") instanceof List<?> list
            ? list.stream().map(String::valueOf).toList()
            : List.of();
        return aiService.addExamKnowledgeItem(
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

    @PostMapping("/tutor/interact")
    public Map<String, Object> tutorInteract(@RequestBody Map<String, String> body) {
        return aiService.interactWithStudentTutor(
            body.getOrDefault("prompt", ""),
            body.getOrDefault("active_exam_id", ""),
            body.getOrDefault("action", ""),
            body.getOrDefault("username", "hs_nguyen_an_12a1"),
            body.getOrDefault("student_code", "HS001")
        );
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
}
