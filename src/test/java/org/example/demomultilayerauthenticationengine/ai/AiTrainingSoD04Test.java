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
}
