package org.example.demomultilayerauthenticationengine.ai.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ai_exam_sets")
public class AiExamSetEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "subject", nullable = false, length = 100)
    private String subject;

    @Column(name = "size_category", nullable = false, length = 32)
    private String sizeCategory; // SMALL_10 | LARGE_40

    @Column(name = "target_question_count", nullable = false)
    private int targetQuestionCount;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public AiExamSetEntity() {}

    public AiExamSetEntity(String id, String title, String subject, String sizeCategory,
                           int targetQuestionCount, int durationMinutes,
                           String createdBy, String createdAt) {
        this.id = id;
        this.title = title;
        this.subject = subject;
        this.sizeCategory = sizeCategory;
        this.targetQuestionCount = targetQuestionCount;
        this.durationMinutes = durationMinutes;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getSubject() { return subject; }
    public String getSizeCategory() { return sizeCategory; }
    public int getTargetQuestionCount() { return targetQuestionCount; }
    public int getDurationMinutes() { return durationMinutes; }
    public String getCreatedBy() { return createdBy; }
    public String getCreatedAt() { return createdAt; }
}
