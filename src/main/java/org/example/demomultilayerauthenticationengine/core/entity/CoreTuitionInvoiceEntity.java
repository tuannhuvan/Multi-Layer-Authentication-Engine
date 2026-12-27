package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_tuition_invoices")
public class CoreTuitionInvoiceEntity {

    @Id
    @Column(name = "invoice_code", length = 64)
    private String invoiceCode;

    @Column(name = "student_code", length = 32)
    private String studentCode;

    @Column(name = "student_name", length = 120)
    private String studentName;

    @Column(name = "semester", length = 64)
    private String semester;

    @Column(name = "amount_vnd")
    private long amountVnd;

    @Column(name = "status", length = 32)
    private String status; // UNPAID | PAID

    @Column(name = "payment_method", length = 64)
    private String paymentMethod;

    @Column(name = "e_receipt_code", length = 64)
    private String eReceiptCode;

    @Column(name = "hmac_signature", length = 128)
    private String hmacSignature;

    @Column(name = "paid_at", length = 64)
    private String paidAt;

    public CoreTuitionInvoiceEntity() {}

    public CoreTuitionInvoiceEntity(String invoiceCode, String studentCode, String studentName,
                                    String semester, long amountVnd, String status,
                                    String paymentMethod, String eReceiptCode, String hmacSignature,
                                    String paidAt) {
        this.invoiceCode = invoiceCode;
        this.studentCode = studentCode;
        this.studentName = studentName;
        this.semester = semester;
        this.amountVnd = amountVnd;
        this.status = status;
        this.paymentMethod = paymentMethod;
        this.eReceiptCode = eReceiptCode;
        this.hmacSignature = hmacSignature;
        this.paidAt = paidAt;
    }

    public String getInvoiceCode() { return invoiceCode; }
    public String getStudentCode() { return studentCode; }
    public String getStudentName() { return studentName; }
    public String getSemester() { return semester; }
    public long getAmountVnd() { return amountVnd; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getEReceiptCode() { return eReceiptCode; }
    public void setEReceiptCode(String eReceiptCode) { this.eReceiptCode = eReceiptCode; }
    public String getHmacSignature() { return hmacSignature; }
    public void setHmacSignature(String hmacSignature) { this.hmacSignature = hmacSignature; }
    public String getPaidAt() { return paidAt; }
    public void setPaidAt(String paidAt) { this.paidAt = paidAt; }
}
