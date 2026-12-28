package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_grade_appeals")
public class CoreGradeAppealEntity {

    @Id
    @Column(name = "appeal_code", length = 64)
    private String appealCode;

    @Column(name = "grade_sheet_id", length = 64)
    private String gradeSheetId;

    @Column(name = "class_id", length = 32)
    private String classId;

    @Column(name = "student_code", length = 32)
    private String studentCode;

    @Column(name = "student_name", length = 120)
    private String studentName;

    @Column(name = "old_score")
    private double oldScore;

    @Column(name = "proposed_new_score")
    private double proposedNewScore;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "maker_id", length = 64)
    private String makerId;

    @Column(name = "maker_username", length = 80)
    private String makerUsername;

    @Column(name = "checker_id", length = 64)
    private String checkerId;

    @Column(name = "checker_s3_sig", length = 120)
    private String checkerS3Sig;

    @Column(name = "status", length = 32)
    private String status; // PENDING_APPROVAL | APPROVED | REJECTED

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public CoreGradeAppealEntity() {}

    public CoreGradeAppealEntity(String appealCode, String gradeSheetId, String classId, String studentCode,
                                 String studentName, double oldScore, double proposedNewScore, String reason,
                                 String makerId, String makerUsername, String checkerId, String checkerS3Sig,
                                 String status, String createdAt) {
        this.appealCode = appealCode;
        this.gradeSheetId = gradeSheetId;
        this.classId = classId;
        this.studentCode = studentCode;
        this.studentName = studentName;
        this.oldScore = oldScore;
        this.proposedNewScore = proposedNewScore;
        this.reason = reason;
        this.makerId = makerId;
        this.makerUsername = makerUsername;
        this.checkerId = checkerId;
        this.checkerS3Sig = checkerS3Sig;
        this.status = status;
        this.createdAt = createdAt;
    }

    public String getAppealCode() { return appealCode; }
    public String getGradeSheetId() { return gradeSheetId; }
    public String getClassId() { return classId; }
    public String getStudentCode() { return studentCode; }
    public String getStudentName() { return studentName; }
    public double getOldScore() { return oldScore; }
    public double getProposedNewScore() { return proposedNewScore; }
    public String getReason() { return reason; }
    public String getMakerId() { return makerId; }
    public String getMakerUsername() { return makerUsername; }
    public String getCheckerId() { return checkerId; }
    public String getCheckerS3Sig() { return checkerS3Sig; }
    public String getStatus() { return status; }
    public String getCreatedAt() { return createdAt; }
}
