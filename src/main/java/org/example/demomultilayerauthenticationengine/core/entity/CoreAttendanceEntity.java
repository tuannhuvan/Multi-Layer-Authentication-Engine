package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_period_attendances")
public class CoreAttendanceEntity {

    @Id
    @Column(name = "id", length = 64)
    private String id;

    @Column(name = "class_id", length = 32)
    private String classId;

    @Column(name = "student_code", length = 32)
    private String studentCode;

    @Column(name = "student_name", length = 120)
    private String studentName;

    @Column(name = "attendance_date", length = 32)
    private String attendanceDate;

    @Column(name = "period_number")
    private int periodNumber;

    @Column(name = "status", length = 32)
    private String status; // PRESENT | LATE | EXCUSED_ABSENT | UNEXCUSED_ABSENT

    @Column(name = "note", length = 255)
    private String note;

    @Column(name = "recorded_by", length = 80)
    private String recordedBy;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public CoreAttendanceEntity() {}

    public CoreAttendanceEntity(String id, String classId, String studentCode, String studentName,
                                String attendanceDate, int periodNumber, String status, String note,
                                String recordedBy, String createdAt) {
        this.id = id;
        this.classId = classId;
        this.studentCode = studentCode;
        this.studentName = studentName;
        this.attendanceDate = attendanceDate;
        this.periodNumber = periodNumber;
        this.status = status;
        this.note = note;
        this.recordedBy = recordedBy;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getClassId() { return classId; }
    public String getStudentCode() { return studentCode; }
    public String getStudentName() { return studentName; }
    public String getAttendanceDate() { return attendanceDate; }
    public int getPeriodNumber() { return periodNumber; }
    public String getStatus() { return status; }
    public String getNote() { return note; }
    public String getRecordedBy() { return recordedBy; }
    public String getCreatedAt() { return createdAt; }
}
