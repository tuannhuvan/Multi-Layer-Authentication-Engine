package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreGradeRecordEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreGradeRecordRepository extends JpaRepository<CoreGradeRecordEntity, String> {
    List<CoreGradeRecordEntity> findAllByOrderByStudentCodeAsc();
    List<CoreGradeRecordEntity> findByClassIdOrderByStudentCodeAsc(String classId);
}
