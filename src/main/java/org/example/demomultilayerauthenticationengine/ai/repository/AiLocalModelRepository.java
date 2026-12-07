package org.example.demomultilayerauthenticationengine.ai.repository;

import org.example.demomultilayerauthenticationengine.ai.entity.AiLocalModelEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AiLocalModelRepository extends JpaRepository<AiLocalModelEntity, String> {
    List<AiLocalModelEntity> findAllByOrderByCreatedAtDesc();
}
