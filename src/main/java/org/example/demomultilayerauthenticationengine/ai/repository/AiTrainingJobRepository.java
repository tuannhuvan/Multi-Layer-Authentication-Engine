package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiTrainingJobEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiTrainingJobRepository extends JpaRepository<AiTrainingJobEntity, String> {
    List<AiTrainingJobEntity> findAllByOrderByCreatedAtDesc();
}
