package org.example.demomultilayerauthenticationengine.workflow;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * JUnit 5 Negative Gate Tests (Java port of tools/workflow_controller/test_negative_gates.py).
 */
class NegativeGatesTest {

    @Test
    void sensitivePathsAutoElevateToHighRisk() {
        var risk = WorkflowController.evaluateRiskLevel(
            WorkflowController.RiskLevel.NORMAL,
            List.of("backend/authenticator-service/TokenService.java")
        );
        assertEquals(WorkflowController.RiskLevel.HIGH, risk);
    }

    @Test
    void authorCannotSelfReview() {
        WorkflowController ctrl = new WorkflowController();
        var state = new WorkflowController.StoryState("US-012", "be-dev-agent", WorkflowController.RiskLevel.HIGH, "sha1");
        assertThrows(SecurityException.class, () -> ctrl.recordReview(state, "be-dev-agent", true));
    }

    @Test
    void reviewCeilingEscalatesWhenExceeded() {
        WorkflowController ctrl = new WorkflowController();
        var state = new WorkflowController.StoryState("US-099", "be-dev-agent", WorkflowController.RiskLevel.NORMAL, "sha1");
        for (int i = 0; i < 4; i++) {
            ctrl.recordReview(state, "sec-reviewer", false);
        }
        assertThrows(IllegalStateException.class, () -> ctrl.recordReview(state, "sec-reviewer", false));
        assertEquals(WorkflowController.GateStatus.ESCALATED, state.gateStatus);
    }

    @Test
    void baselineModificationMarksGateStale() {
        WorkflowController ctrl = new WorkflowController();
        String initialSpec = "BR-031 v1.0";
        var state = new WorkflowController.StoryState("US-012", "be-dev-agent", WorkflowController.RiskLevel.HIGH, WorkflowController.sha256(initialSpec));
        ctrl.recordReview(state, "sec-reviewer", true);
        assertEquals(WorkflowController.GateStatus.PASS, state.gateStatus);

        ctrl.checkBaselineIntegrity(state, "BR-031 v1.1 modified");
        assertEquals(WorkflowController.GateStatus.STALE, state.gateStatus);
    }
}
