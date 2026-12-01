package org.example.demomultilayerauthenticationengine.workflow;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/**
 * AI-Agent V2.1 Deterministic Workflow Controller (Java port of tools/workflow_controller/controller.py).
 * Thực thi các nguyên tắc:
 * - Đường dẫn nhạy cảm tự động nâng risk_level = HIGH (§11)
 * - Trần vòng review (§8): NORMAL (2/4), MEDIUM (4/6), HIGH (5/9)
 * - Cấm agent viết tự duyệt (§1.2)
 * - Đổi SHA-256 baseline tự động chuyển trạng thái gate sang STALE
 */
public class WorkflowController {

    public enum RiskLevel {
        NORMAL(2, 4),
        MEDIUM(4, 6),
        HIGH(5, 9);

        public final int baseLimit;
        public final int maxLimit;

        RiskLevel(int baseLimit, int maxLimit) {
            this.baseLimit = baseLimit;
            this.maxLimit = maxLimit;
        }
    }

    public enum GateStatus { PENDING, PASS, FAIL, STALE, ESCALATED }

    private static final List<String> HIGH_RISK_PATH_MARKERS = List.of(
        "backend/authenticator-service/",
        "backend/api-gateway/",
        "/security/",
        "backend/database/",
        "/db/migration/",
        "/grades/"
    );

    public static class StoryState {
        public final String storyId;
        public final String authorAgent;
        public RiskLevel riskLevel;
        public String baselineSha256;
        public GateStatus gateStatus = GateStatus.PENDING;
        public int reviewRounds = 0;

        public StoryState(String storyId, String authorAgent, RiskLevel riskLevel, String baselineSha256) {
            this.storyId = storyId;
            this.authorAgent = authorAgent;
            this.riskLevel = riskLevel;
            this.baselineSha256 = baselineSha256;
        }
    }

    public static RiskLevel evaluateRiskLevel(RiskLevel declared, List<String> changedPaths) {
        for (String path : changedPaths) {
            String norm = path.replace('\\', '/');
            for (String marker : HIGH_RISK_PATH_MARKERS) {
                if (norm.contains(marker)) {
                    return RiskLevel.HIGH;
                }
            }
        }
        return declared;
    }

    public static String sha256(String content) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(content.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public void recordReview(StoryState state, String reviewerAgent, boolean passed) {
        if (state.authorAgent.equals(reviewerAgent)) {
            throw new SecurityException("Self-review forbidden: author '" + state.authorAgent + "' cannot approve own work.");
        }
        state.reviewRounds++;
        if (state.reviewRounds > state.riskLevel.maxLimit) {
            state.gateStatus = GateStatus.ESCALATED;
            throw new IllegalStateException("Review ceiling exceeded (" + state.reviewRounds + " > " + state.riskLevel.maxLimit + "). Escalated to Human Owner.");
        }
        state.gateStatus = passed ? GateStatus.PASS : GateStatus.FAIL;
    }

    public void checkBaselineIntegrity(StoryState state, String currentBaselineContent) {
        String currentSha = sha256(currentBaselineContent);
        if (!currentSha.equals(state.baselineSha256) && state.gateStatus == GateStatus.PASS) {
            state.gateStatus = GateStatus.STALE;
        }
    }
}
