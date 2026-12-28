package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreLmsSubmissionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreLmsSubmissionRepository extends JpaRepository<CoreLmsSubmissionEntity, String> {
    List<CoreLmsSubmissionEntity> findByStudentCodeOrderBySubmittedAtDesc(String studentCode);
    long countByStudentCodeAndAssignmentCode(String studentCode, String assignmentCode);
}
