package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiExamSetEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiExamSetRepository extends JpaRepository<AiExamSetEntity, String> {
    List<AiExamSetEntity> findAllByOrderByCreatedAtDesc();
}
