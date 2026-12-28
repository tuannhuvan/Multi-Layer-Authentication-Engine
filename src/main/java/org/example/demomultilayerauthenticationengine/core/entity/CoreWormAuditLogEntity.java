package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_worm_audit_logs")
public class CoreWormAuditLogEntity {

    @Id
    @Column(name = "id")
    private Integer id;

    @Column(name = "actor_user_id", length = 80)
    private String actorUserId;

    @Column(name = "actor_role", length = 32)
    private String actorRole;

    @Column(name = "acr_level", length = 16)
    private String acrLevel;

    @Column(name = "subsystem_code", length = 32)
    private String subsystemCode;

    @Column(name = "use_case_code", length = 64)
    private String useCaseCode;

    @Column(name = "action_type", length = 80)
    private String actionType;

    @Column(name = "target_table", length = 64)
    private String targetTable;

    @Column(name = "target_record_id", length = 80)
    private String targetRecordId;

    @Column(name = "prev_hmac_hash", length = 128)
    private String prevHmacHash;

    @Column(name = "entry_hmac_hash", length = 128)
    private String entryHmacHash;

    @Column(name = "created_at", length = 64)
    private String createdAt;

    public CoreWormAuditLogEntity() {}

    public CoreWormAuditLogEntity(Integer id, String actorUserId, String actorRole, String acrLevel,
                                  String subsystemCode, String useCaseCode, String actionType,
                                  String targetTable, String targetRecordId, String prevHmacHash,
                                  String entryHmacHash, String createdAt) {
        this.id = id;
        this.actorUserId = actorUserId;
        this.actorRole = actorRole;
        this.acrLevel = acrLevel;
        this.subsystemCode = subsystemCode;
        this.useCaseCode = useCaseCode;
        this.actionType = actionType;
        this.targetTable = targetTable;
        this.targetRecordId = targetRecordId;
        this.prevHmacHash = prevHmacHash;
        this.entryHmacHash = entryHmacHash;
        this.createdAt = createdAt;
    }

    public Integer getId() { return id; }
    public String getActorUserId() { return actorUserId; }
    public String getActorRole() { return actorRole; }
    public String getAcrLevel() { return acrLevel; }
    public String getSubsystemCode() { return subsystemCode; }
    public String getUseCaseCode() { return useCaseCode; }
    public String getActionType() { return actionType; }
    public String getTargetTable() { return targetTable; }
    public String getTargetRecordId() { return targetRecordId; }
    public String getPrevHmacHash() { return prevHmacHash; }
    public String getEntryHmacHash() { return entryHmacHash; }
    public String getCreatedAt() { return createdAt; }
}
