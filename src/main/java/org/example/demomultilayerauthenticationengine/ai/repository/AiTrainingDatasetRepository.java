package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiTrainingDatasetEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiTrainingDatasetRepository extends JpaRepository<AiTrainingDatasetEntity, String> {
    List<AiTrainingDatasetEntity> findAllByOrderByCreatedAtDesc();
}
