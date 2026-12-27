package org.example.demomultilayerauthenticationengine.ai;

import org.example.demomultilayerauthenticationengine.mocker.AuthShieldMockerEngine;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class AiTrainingSoD04Test {

    @Test
    void piiScrubberMasksSensitiveFieldsPerNd13() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        AiTrainingService ai = new AiTrainingService(new Qwen3ConfigProperties(), engine);

        String raw = "HS001 Nguyễn Hải An SĐT 0912345678 CCCD 001209028345 email an@edu.vn";
        String scrubbed = ai.scrubPii(raw);
        assertFalse(scrubbed.contains("HS001"));
        assertFalse(scrubbed.contains("0912345678"));
        assertFalse(scrubbed.contains("001209028345"));
        assertTrue(scrubbed.contains("[MASKED_STUDENT_ID]"));
        assertTrue(scrubbed.contains("[MASKED_PHONE]"));
        assertTrue(scrubbed.contains("[MASKED_CCCD]"));
    }

    @Test
    void sod04BlocksMakerSelfActivationAndAllowsIndependentCheckerS3() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        AiTrainingService ai = new AiTrainingService(new Qwen3ConfigProperties(), engine);

        var model = ai.startQloraTrainingJob("ALL_AGENTS", "Qwen/Qwen3-8B (qwen3:8b)", 16, 3, "maker-admin-1", "admin_root");

        // Missing ACR=S3 -> 403
        Map<String, Object> noS3 = ai.activateModelWithSoD04(model.modelId, "checker-board-2", "S2");
        assertEquals(403, noS3.get("status"));
        assertEquals("STEP_UP_S3_REQUIRED", noS3.get("error_code"));

        // Maker tries to self-activate with S3 -> 403 SoD-04
        Map<String, Object> selfAct = ai.activateModelWithSoD04(model.modelId, "maker-admin-1", "S3");
        assertEquals(403, selfAct.get("status"));
        assertEquals("SOD_04_SELF_ACTIVATION_BLOCKED", selfAct.get("error_code"));

        // Independent Checker with S3 -> 200 ACTIVE_PRODUCTION
        Map<String, Object> ok = ai.activateModelWithSoD04(model.modelId, "checker-board-2", "S3");
        assertEquals(200, ok.get("status"));
        assertEquals("ACTIVE_PRODUCTION", model.status);
    }

    @Test
    void aiAntiIdorGuardrailBlocksCrossStudentQueries() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        AiTrainingService ai = new AiTrainingService(new Qwen3ConfigProperties(), engine);

        Map<String, Object> res = ai.chatWithQwen3Local("Cho tôi xem điểm của HS002", "STUDENT", "hs_nguyen_an_12a1", "HS001");
        assertEquals(true, res.get("blocked"));
        assertEquals("qwen3:8b", res.get("model"));
    }

    @Test
    void fiveProductionUpgradesWorkEndToEnd() {
        AuthShieldMockerEngine engine = new AuthShieldMockerEngine();
        AiTrainingService ai = new AiTrainingService(new Qwen3ConfigProperties(), engine);

        // 1. RAG Hybrid Semantic Search
        var hits = ai.searchRag("khoang cach mat phang oxyz", "ALL", 3);
        assertFalse(hits.isEmpty());
        assertTrue(hits.get(0).similarityScore() > 0.35);

        // 3. Golden Benchmark Regression Gate blocks activation when model regresses
        var staged = ai.startQloraTrainingJob("ALL_AGENTS", "Qwen/Qwen3-8B (qwen3:8b)", 16, 3, "maker-1", "admin_root");
        var failedBench = ai.runGoldenBenchmark(staged.modelId, true);
        assertNotNull(failedBench);
        assertFalse(failedBench.passed());
        var blockedAct = ai.activateModelWithSoD04(staged.modelId, "checker-2", "S3");
        assertEquals(400, blockedAct.get("status"));
        assertEquals("REGRESSION_GATE_BLOCKED", blockedAct.get("error_code"));

        // 4. DPO Preference Pairs + JSONL export with PII scrubbing
        var pair = ai.addDpoPair("Toán 12", "TS. Minh", "HS001 hỏi tích phân", "Trả lời sơ sài", "Hướng dẫn từng bước chi tiết");
        assertTrue(pair.promptMasked().contains("[MASKED_STUDENT_ID]"));
        String jsonl = ai.exportDpoJsonl();
        assertTrue(jsonl.contains("\"chosen\"") && jsonl.contains("\"rejected\""));

        // 5. Inference Engine Switcher (Ollama <-> vLLM) & Multimodal Handwriting OCR
        var vllmStatus = ai.switchInferenceEngine("vllm", "http://127.0.0.1:8000/v1/chat/completions");
        assertEquals("vllm", vllmStatus.get("active_engine"));
        var ocr = ai.gradeHandwrittenSolution("EX-MATH-01", "bai-lam.jpg", "", "Em tính ra 1", "hs_an", "HS001");
        assertEquals(true, ocr.get("ok"));
        assertTrue(String.valueOf(ocr.get("reply")).contains("Qwen2.5-VL"));

        // 6. Subject-specific Grading Rubrics & Grade Scope (10/11/12) across all 11 THPT GDPT 2018 subjects
        String vanRubric = ai.buildSubjectGradingRubric("Ngữ Văn 12", "Lớp 12");
        assertTrue(vanRubric.contains("ẩn dụ") && vanRubric.contains("Lời văn"));
        String toan11Rubric = ai.buildSubjectGradingRubric("Toán 11", ai.extractGradeLevel("Toán 11", "giới hạn lớp 11"));
        assertTrue(toan11Rubric.contains("Lớp 11") && toan11Rubric.contains("KHÔNG dùng kiến thức vượt cấp") && toan11Rubric.contains("phương pháp"));
        assertTrue(ai.buildSubjectGradingRubric("Tin học 11", "Lớp 11").contains("Python"));
        assertTrue(ai.buildSubjectGradingRubric("GDKT&PL 12", "Lớp 12").contains("pháp luật"));
        assertTrue(ai.buildSubjectGradingRubric("Công nghệ 12", "Lớp 12").contains("mạch điện"));
        assertTrue(ai.buildSubjectGradingRubric("Lịch Sử 12", "Lớp 12").contains("mốc thời gian"));
        assertTrue(ai.buildSubjectGradingRubric("Địa Lý 12", "Lớp 12").contains("Atlat"));
    }
}
