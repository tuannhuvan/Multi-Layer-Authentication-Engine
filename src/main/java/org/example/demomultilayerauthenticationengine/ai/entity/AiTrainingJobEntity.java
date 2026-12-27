package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ai_training_jobs")
public class AiTrainingJobEntity {

    @Id
    @Column(name = "job_id", length = 64)
    private String jobId;

    @Column(name = "dataset_id", length = 64)
    private String datasetId;

    @Column(name = "base_model", length = 160)
    private String baseModel;

    @Column(name = "target_agent_type", length = 64)
    private String targetAgentType;

    @Column(name = "lora_rank")
    private int loraRank;

    @Column(name = "total_epochs")
    private int totalEpochs;

    @Column(name = "current_epoch")
    private int currentEpoch;

    @Column(name = "progress_pct")
    private int progressPct;

    @Column(name = "status", length = 32)
    private String status; // QUEUED | RUNNING | COMPLETED | CANCELLED | FAILED

    @Column(name = "loss_curve_json", columnDefinition = "TEXT")
    private String lossCurveJson;

    @Column(name = "resulting_model_id", length = 64)
    private String resultingModelId;

    @Column(name = "created_by", length = 80)
    private String createdBy;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    @Column(name = "updated_at", length = 64)
    private String updatedAt;

    public AiTrainingJobEntity() {}

    public AiTrainingJobEntity(String jobId, String datasetId, String baseModel, String targetAgentType,
                               int loraRank, int totalEpochs, int currentEpoch, int progressPct,
                               String status, String lossCurveJson, String resultingModelId,
                               String createdBy, String createdAt, String updatedAt) {
        this.jobId = jobId;
        this.datasetId = datasetId;
        this.baseModel = baseModel;
        this.targetAgentType = targetAgentType;
        this.loraRank = loraRank;
        this.totalEpochs = totalEpochs;
        this.currentEpoch = currentEpoch;
        this.progressPct = progressPct;
        this.status = status;
        this.lossCurveJson = lossCurveJson;
        this.resultingModelId = resultingModelId;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public String getJobId() { return jobId; }
    public String getDatasetId() { return datasetId; }
    public String getBaseModel() { return baseModel; }
    public String getTargetAgentType() { return targetAgentType; }
    public int getLoraRank() { return loraRank; }
    public int getTotalEpochs() { return totalEpochs; }
    public int getCurrentEpoch() { return currentEpoch; }
    public int getProgressPct() { return progressPct; }
    public String getStatus() { return status; }
    public String getLossCurveJson() { return lossCurveJson; }
    public String getResultingModelId() { return resultingModelId; }
    public String getCreatedBy() { return createdBy; }
    public String getCreatedAt() { return createdAt; }
    public String getUpdatedAt() { return updatedAt; }
}
