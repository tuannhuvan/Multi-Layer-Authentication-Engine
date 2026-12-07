package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiStudentAttemptEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiStudentAttemptRepository extends JpaRepository<AiStudentAttemptEntity, String> {
    List<AiStudentAttemptEntity> findByStudentCodeOrderByCreatedAtDesc(String studentCode);
}
