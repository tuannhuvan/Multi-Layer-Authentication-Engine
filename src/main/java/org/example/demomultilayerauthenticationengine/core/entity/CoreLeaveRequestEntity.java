package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_leave_requests")
public class CoreLeaveRequestEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "student_code", length = 32)
    private String studentCode;

    @Column(name = "student_name", length = 120)
    private String studentName;

    @Column(name = "class_id", length = 32)
    private String classId;

    @Column(name = "from_date", length = 32)
    private String fromDate;

    @Column(name = "to_date", length = 32)
    private String toDate;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "status", length = 32)
    private String status; // PENDING | APPROVED | REJECTED

    @Column(name = "reviewed_by", length = 80)
    private String reviewedBy;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public CoreLeaveRequestEntity() {}

    public CoreLeaveRequestEntity(String id, String studentCode, String studentName, String classId,
                                  String fromDate, String toDate, String reason, String status,
                                  String reviewedBy, String createdAt) {
        this.id = id;
        this.studentCode = studentCode;
        this.studentName = studentName;
        this.classId = classId;
        this.fromDate = fromDate;
        this.toDate = toDate;
        this.reason = reason;
        this.status = status;
        this.reviewedBy = reviewedBy;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getStudentCode() { return studentCode; }
    public String getStudentName() { return studentName; }
    public String getClassId() { return classId; }
    public String getFromDate() { return fromDate; }
    public String getToDate() { return toDate; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }
    public String getCreatedAt() { return createdAt; }
}
