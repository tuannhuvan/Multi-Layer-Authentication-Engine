package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ai_local_models")
public class AiLocalModelEntity {

    @Id
    @Column(name = "model_id", length = 64)
    private String modelId;

    @Column(name = "version_name", nullable = false, length = 255)
    private String versionName;

    @Column(name = "base_model", nullable = false, length = 160)
    private String baseModel;

    @Column(name = "target_agent_type", length = 80)
    private String targetAgentType;

    @Column(name = "status", nullable = false, length = 40)
    private String status;

    @Column(name = "eval_loss")
    private double evalLoss;

    @Column(name = "accuracy_pct")
    private double accuracyPct;

    @Column(name = "lora_config", length = 255)
    private String loraConfig;

    @Column(name = "weights_sha256", length = 128)
    private String weightsSha256;

    @Column(name = "trained_by_maker_id", length = 100)
    private String trainedByMakerId;

    @Column(name = "trained_by_maker_username", length = 100)
    private String trainedByMakerUsername;

    @Column(name = "approved_by_checker_id", length = 100)
    private String approvedByCheckerId;

    @Column(name = "checker_s3_sig", length = 128)
    private String checkerS3Sig;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public AiLocalModelEntity() {}

    public AiLocalModelEntity(String modelId, String versionName, String baseModel, String targetAgentType,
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

    public String getModelId() { return modelId; }
    public String getVersionName() { return versionName; }
    public String getBaseModel() { return baseModel; }
    public String getTargetAgentType() { return targetAgentType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public double getEvalLoss() { return evalLoss; }
    public double getAccuracyPct() { return accuracyPct; }
    public String getLoraConfig() { return loraConfig; }
    public String getWeightsSha256() { return weightsSha256; }
    public String getTrainedByMakerId() { return trainedByMakerId; }
    public String getTrainedByMakerUsername() { return trainedByMakerUsername; }
    public String getApprovedByCheckerId() { return approvedByCheckerId; }
    public void setApprovedByCheckerId(String approvedByCheckerId) { this.approvedByCheckerId = approvedByCheckerId; }
    public String getCheckerS3Sig() { return checkerS3Sig; }
    public void setCheckerS3Sig(String checkerS3Sig) { this.checkerS3Sig = checkerS3Sig; }
    public String getCreatedAt() { return createdAt; }
}
