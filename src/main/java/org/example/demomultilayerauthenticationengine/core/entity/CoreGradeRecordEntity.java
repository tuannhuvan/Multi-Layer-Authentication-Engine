package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_exam_grades")
public class CoreGradeRecordEntity {

    @Id
    @Column(name = "student_code", length = 32)
    private String studentCode;

    @Column(name = "student_id", length = 64)
    private String studentId;

    @Column(name = "class_id", length = 32)
    private String classId;

    @Column(name = "full_name", length = 120)
    private String fullName;

    @Column(name = "tx1")
    private double tx1;

    @Column(name = "tx2")
    private double tx2;

    @Column(name = "exempt_tx2")
    private boolean exemptTx2;

    @Column(name = "midterm")
    private double midterm;

    @Column(name = "final_exam")
    private double finalExam;

    @Column(name = "average_score")
    private double averageScore;

    @Column(name = "academic_rank", length = 32)
    private String academicRank;

    @Column(name = "conduct_grade", length = 32)
    private String conductGrade;

    @Column(name = "attendance_present", length = 64)
    private String attendancePresent;

    @Column(name = "status", length = 32)
    private String status; // DRAFT | LOCKED_S3

    @Column(name = "updated_at", length = 64)
    private String updatedAt;

    public CoreGradeRecordEntity() {}

    public CoreGradeRecordEntity(String studentCode, String studentId, String classId, String fullName,
                                 double tx1, double tx2, boolean exemptTx2, double midterm, double finalExam,
                                 double averageScore, String academicRank, String conductGrade,
                                 String attendancePresent, String status, String updatedAt) {
        this.studentCode = studentCode;
        this.studentId = studentId;
        this.classId = classId;
        this.fullName = fullName;
        this.tx1 = tx1;
        this.tx2 = tx2;
        this.exemptTx2 = exemptTx2;
        this.midterm = midterm;
        this.finalExam = finalExam;
        this.averageScore = averageScore;
        this.academicRank = academicRank;
        this.conductGrade = conductGrade;
        this.attendancePresent = attendancePresent;
        this.status = status;
        this.updatedAt = updatedAt;
    }

    public String getStudentCode() { return studentCode; }
    public String getStudentId() { return studentId; }
    public String getClassId() { return classId; }
    public String getFullName() { return fullName; }
    public double getTx1() { return tx1; }
    public double getTx2() { return tx2; }
    public boolean isExemptTx2() { return exemptTx2; }
    public double getMidterm() { return midterm; }
    public double getFinalExam() { return finalExam; }
    public double getAverageScore() { return averageScore; }
    public String getAcademicRank() { return academicRank; }
    public String getConductGrade() { return conductGrade; }
    public String getAttendancePresent() { return attendancePresent; }
    public String getStatus() { return status; }
    public String getUpdatedAt() { return updatedAt; }
}
