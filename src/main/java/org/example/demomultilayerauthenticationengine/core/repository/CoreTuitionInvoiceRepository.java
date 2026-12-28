package org.example.demomultilayerauthenticationengine.core.repository;

import org.example.demomultilayerauthenticationengine.core.entity.CoreTuitionInvoiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CoreTuitionInvoiceRepository extends JpaRepository<CoreTuitionInvoiceEntity, String> {
    List<CoreTuitionInvoiceEntity> findByStudentCodeOrderByInvoiceCodeAsc(String studentCode);
    List<CoreTuitionInvoiceEntity> findAllByOrderByInvoiceCodeAsc();
}
