package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiRlhfFeedbackEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiRlhfFeedbackRepository extends JpaRepository<AiRlhfFeedbackEntity, String> {
    List<AiRlhfFeedbackEntity> findAllByOrderByCreatedAtDesc();
}
