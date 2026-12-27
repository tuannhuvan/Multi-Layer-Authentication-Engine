package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreLeaveRequestEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreLeaveRequestRepository extends JpaRepository<CoreLeaveRequestEntity, String> {
    List<CoreLeaveRequestEntity> findByStudentCodeOrderByCreatedAtDesc(String studentCode);
    List<CoreLeaveRequestEntity> findAllByOrderByCreatedAtDesc();
}
