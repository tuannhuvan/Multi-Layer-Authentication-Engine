package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreAttendanceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreAttendanceRepository extends JpaRepository<CoreAttendanceEntity, String> {
    List<CoreAttendanceEntity> findByClassIdOrderByCreatedAtDesc(String classId);
    List<CoreAttendanceEntity> findByStudentCodeOrderByCreatedAtDesc(String studentCode);
    List<CoreAttendanceEntity> findAllByOrderByCreatedAtDesc();
}
