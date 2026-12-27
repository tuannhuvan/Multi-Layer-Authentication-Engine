package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreGradeAppealEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreGradeAppealRepository extends JpaRepository<CoreGradeAppealEntity, String> {
    List<CoreGradeAppealEntity> findAllByOrderByCreatedAtDesc();
}
