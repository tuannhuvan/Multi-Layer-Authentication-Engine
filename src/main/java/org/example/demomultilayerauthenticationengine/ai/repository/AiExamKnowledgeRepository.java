package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiExamKnowledgeEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiExamKnowledgeRepository extends JpaRepository<AiExamKnowledgeEntity, String> {
    List<AiExamKnowledgeEntity> findAllByOrderByIdAsc();
}
