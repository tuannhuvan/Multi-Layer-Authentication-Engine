package org.example.demomultilayerauthenticationengine.core.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "core_auth_sessions")
public class CoreAuthSessionEntity {

    @Id
    @Column(name = "session_id", length = 64)
    private String sessionId;

    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(name = "username", length = 80)
    private String username;

    @Column(name = "active_scope", length = 32)
    private String activeScope;

    @Column(name = "current_acr", length = 16)
    private String currentAcr;

    @Column(name = "login_portal", length = 32)
    private String loginPortal;

    @Column(name = "status", length = 32)
    private String status; // ACTIVE | REVOKED

    @Column(name = "created_at", length = 64)
    private String createdAt;

    @Column(name = "last_active_at", length = 64)
    private String lastActiveAt;

    public CoreAuthSessionEntity() {}

    public CoreAuthSessionEntity(String sessionId, String userId, String username, String activeScope,
                                 String currentAcr, String loginPortal, String status,
                                 String createdAt, String lastActiveAt) {
        this.sessionId = sessionId;
        this.userId = userId;
        this.username = username;
        this.activeScope = activeScope;
        this.currentAcr = currentAcr;
        this.loginPortal = loginPortal;
        this.status = status;
        this.createdAt = createdAt;
        this.lastActiveAt = lastActiveAt;
    }

    public String getSessionId() { return sessionId; }
    public String getUserId() { return userId; }
    public String getUsername() { return username; }
    public String getActiveScope() { return activeScope; }
    public void setActiveScope(String activeScope) { this.activeScope = activeScope; }
    public String getCurrentAcr() { return currentAcr; }
    public void setCurrentAcr(String currentAcr) { this.currentAcr = currentAcr; }
    public String getLoginPortal() { return loginPortal; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCreatedAt() { return createdAt; }
    public String getLastActiveAt() { return lastActiveAt; }
    public void setLastActiveAt(String lastActiveAt) { this.lastActiveAt = lastActiveAt; }
}
