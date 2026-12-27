package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ai_rlhf_feedback_logs")
public class AiRlhfFeedbackEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "actor_username", length = 100)
    private String actorUsername;

    @Column(name = "role_scope", length = 40)
    private String roleScope;

    @Column(name = "prompt_masked", columnDefinition = "TEXT")
    private String promptMasked;

    @Column(name = "corrected_response", columnDefinition = "TEXT")
    private String correctedResponse;

    @Column(name = "useful", nullable = false)
    private boolean useful;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public AiRlhfFeedbackEntity() {}

    public AiRlhfFeedbackEntity(String id, String actorUsername, String roleScope,
                                String promptMasked, String correctedResponse,
                                boolean useful, String createdAt) {
        this.id = id;
        this.actorUsername = actorUsername;
        this.roleScope = roleScope;
        this.promptMasked = promptMasked;
        this.correctedResponse = correctedResponse;
        this.useful = useful;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getActorUsername() { return actorUsername; }
    public String getRoleScope() { return roleScope; }
    public String getPromptMasked() { return promptMasked; }
    public String getCorrectedResponse() { return correctedResponse; }
    public boolean isUseful() { return useful; }
    public String getCreatedAt() { return createdAt; }
}
