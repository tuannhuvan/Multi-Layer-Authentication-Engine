package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ai_training_datasets")
public class AiTrainingDatasetEntity {

    @Id
    @Column(name = "dataset_id", length = 64)
    private String datasetId;

    @Column(name = "source_type", nullable = false, length = 255)
    private String sourceType;

    @Column(name = "sample_count", nullable = false)
    private int sampleCount;

    @Column(name = "pii_scrubbed_verified", nullable = false)
    private boolean piiScrubbedVerified;

    @Column(name = "sample_before", columnDefinition = "TEXT")
    private String sampleBefore;

    @Column(name = "sample_after", columnDefinition = "TEXT")
    private String sampleAfter;

    @Column(name = "dataset_sha256", length = 128)
    private String datasetSha256;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public AiTrainingDatasetEntity() {}

    public AiTrainingDatasetEntity(String datasetId, String sourceType, int sampleCount,
                                   boolean piiScrubbedVerified, String sampleBefore,
                                   String sampleAfter, String datasetSha256,
                                   String createdBy, String createdAt) {
        this.datasetId = datasetId;
        this.sourceType = sourceType;
        this.sampleCount = sampleCount;
        this.piiScrubbedVerified = piiScrubbedVerified;
        this.sampleBefore = sampleBefore;
        this.sampleAfter = sampleAfter;
        this.datasetSha256 = datasetSha256;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public String getDatasetId() { return datasetId; }
    public String getSourceType() { return sourceType; }
    public int getSampleCount() { return sampleCount; }
    public boolean isPiiScrubbedVerified() { return piiScrubbedVerified; }
    public String getSampleBefore() { return sampleBefore; }
    public String getSampleAfter() { return sampleAfter; }
    public String getDatasetSha256() { return datasetSha256; }
    public String getCreatedBy() { return createdBy; }
    public String getCreatedAt() { return createdAt; }
}
