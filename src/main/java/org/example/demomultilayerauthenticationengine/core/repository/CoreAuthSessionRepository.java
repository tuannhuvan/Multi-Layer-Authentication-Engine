package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreAuthSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreAuthSessionRepository extends JpaRepository<CoreAuthSessionEntity, String> {
    List<CoreAuthSessionEntity> findByUsernameOrderByCreatedAtDesc(String username);
    List<CoreAuthSessionEntity> findAllByOrderByCreatedAtDesc();
}
