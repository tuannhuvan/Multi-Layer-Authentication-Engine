package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_lms_submissions")
public class CoreLmsSubmissionEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "assignment_code", length = 64)
    private String assignmentCode;

    @Column(name = "assignment_title", length = 200)
    private String assignmentTitle;

    @Column(name = "student_code", length = 32)
    private String studentCode;

    @Column(name = "student_name", length = 120)
    private String studentName;

    @Column(name = "attempt_number")
    private int attemptNumber;

    @Column(name = "max_attempts")
    private int maxAttempts;

    @Column(name = "is_late")
    private boolean late;

    @Column(name = "raw_score")
    private double rawScore;

    @Column(name = "final_score")
    private double finalScore;

    @Column(name = "file_sha256", length = 128)
    private String fileSha256;

    @Column(name = "submitted_at", length = 64)
    private String submittedAt;

    public CoreLmsSubmissionEntity() {}

    public CoreLmsSubmissionEntity(String id, String assignmentCode, String assignmentTitle,
                                   String studentCode, String studentName, int attemptNumber,
                                   int maxAttempts, boolean late, double rawScore, double finalScore,
                                   String fileSha256, String submittedAt) {
        this.id = id;
        this.assignmentCode = assignmentCode;
        this.assignmentTitle = assignmentTitle;
        this.studentCode = studentCode;
        this.studentName = studentName;
        this.attemptNumber = attemptNumber;
        this.maxAttempts = maxAttempts;
        this.late = late;
        this.rawScore = rawScore;
        this.finalScore = finalScore;
        this.fileSha256 = fileSha256;
        this.submittedAt = submittedAt;
    }

    public String getId() { return id; }
    public String getAssignmentCode() { return assignmentCode; }
    public String getAssignmentTitle() { return assignmentTitle; }
    public String getStudentCode() { return studentCode; }
    public String getStudentName() { return studentName; }
    public int getAttemptNumber() { return attemptNumber; }
    public int getMaxAttempts() { return maxAttempts; }
    public boolean isLate() { return late; }
    public double getRawScore() { return rawScore; }
    public double getFinalScore() { return finalScore; }
    public String getFileSha256() { return fileSha256; }
    public String getSubmittedAt() { return submittedAt; }
}
