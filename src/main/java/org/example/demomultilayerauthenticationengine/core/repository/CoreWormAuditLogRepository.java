package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreWormAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreWormAuditLogRepository extends JpaRepository<CoreWormAuditLogEntity, Integer> {
    List<CoreWormAuditLogEntity> findAllByOrderByIdDesc();
}
