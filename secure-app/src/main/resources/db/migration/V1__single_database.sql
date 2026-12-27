-- Additive installation into a new, explicitly selected staging database only.
CREATE TABLE accounts (
 username VARCHAR(80) PRIMARY KEY, full_name VARCHAR(180) NOT NULL,
 password_hash VARCHAR(100) NOT NULL, enabled BOOLEAN NOT NULL DEFAULT TRUE,
 is_admin BOOLEAN NOT NULL DEFAULT FALSE, default_scope VARCHAR(20) NOT NULL,
 failed_attempts INT NOT NULL DEFAULT 0, locked_until TIMESTAMP NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE account_roles (
 username VARCHAR(80) NOT NULL, role_name VARCHAR(30) NOT NULL,
 PRIMARY KEY(username,role_name), FOREIGN KEY(username) REFERENCES accounts(username)
);
CREATE TABLE classes (class_id VARCHAR(30) PRIMARY KEY, display_name VARCHAR(80) NOT NULL);
CREATE TABLE teaching_assignments (
 username VARCHAR(80) NOT NULL,class_id VARCHAR(30) NOT NULL,
 PRIMARY KEY(username,class_id), FOREIGN KEY(username) REFERENCES accounts(username),
 FOREIGN KEY(class_id) REFERENCES classes(class_id)
);
CREATE TABLE students (
 student_code VARCHAR(30) PRIMARY KEY, full_name VARCHAR(180) NOT NULL,
 class_id VARCHAR(30) NOT NULL, FOREIGN KEY(class_id) REFERENCES classes(class_id), UNIQUE(class_id,student_code)
);
CREATE TABLE student_links (
 username VARCHAR(80) NOT NULL, student_code VARCHAR(30) NOT NULL,
 relationship_type VARCHAR(20) NOT NULL,
 PRIMARY KEY(username,student_code), FOREIGN KEY(username) REFERENCES accounts(username),
 FOREIGN KEY(student_code) REFERENCES students(student_code)
);
CREATE TABLE mfa_credentials (
 username VARCHAR(80) PRIMARY KEY, encrypted_secret VARCHAR(512) NOT NULL,
 period_seconds INT NOT NULL DEFAULT 60 CHECK(period_seconds=60),
 last_used_step BIGINT NOT NULL DEFAULT -1,
 FOREIGN KEY(username) REFERENCES accounts(username)
);
CREATE TABLE grades (
 class_id VARCHAR(30) NOT NULL,student_code VARCHAR(30) NOT NULL,
 tx1 DECIMAL(4,2) NOT NULL CHECK(tx1 BETWEEN 0 AND 10),
 tx2 DECIMAL(4,2) NOT NULL CHECK(tx2 BETWEEN 0 AND 10),
 exempt_tx2 BOOLEAN NOT NULL DEFAULT FALSE,
 midterm DECIMAL(4,2) NOT NULL CHECK(midterm BETWEEN 0 AND 10),
 final_exam DECIMAL(4,2) NOT NULL CHECK(final_exam BETWEEN 0 AND 10),
 average_score DECIMAL(3,1) NOT NULL CHECK(average_score BETWEEN 0 AND 10),
 academic_rank VARCHAR(20) NOT NULL,
 status VARCHAR(24) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','LOCKED_S3','UNLOCKED_FOR_EDIT')),
 version BIGINT NOT NULL DEFAULT 0,
 PRIMARY KEY(class_id,student_code), FOREIGN KEY(class_id) REFERENCES classes(class_id),
 FOREIGN KEY(student_code) REFERENCES students(student_code),
 FOREIGN KEY(class_id,student_code) REFERENCES students(class_id,student_code)
);
CREATE TABLE grade_appeals (
 appeal_code VARCHAR(50) PRIMARY KEY, class_id VARCHAR(30) NOT NULL,
 student_code VARCHAR(30) NOT NULL,maker_username VARCHAR(80) NOT NULL,
 checker_username VARCHAR(80) NULL, reason VARCHAR(2000) NOT NULL,
 status VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, unlock_expires_at TIMESTAMP NULL,
 FOREIGN KEY(class_id,student_code) REFERENCES grades(class_id,student_code),
 FOREIGN KEY(maker_username) REFERENCES accounts(username),
 FOREIGN KEY(checker_username) REFERENCES accounts(username),
 CHECK(checker_username IS NULL OR checker_username <> maker_username)
);
CREATE TABLE audit_events (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,actor VARCHAR(80) NOT NULL,
 action VARCHAR(80) NOT NULL,target VARCHAR(180) NOT NULL,
 occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX audit_events_actor_time ON audit_events(actor,occurred_at);
CREATE TABLE totp_issues (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, admin_username VARCHAR(80) NOT NULL,
 target_username VARCHAR(80) NOT NULL, issued_step BIGINT NOT NULL,
 issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(admin_username) REFERENCES accounts(username),
 FOREIGN KEY(target_username) REFERENCES accounts(username)
);
CREATE INDEX totp_issues_rate ON totp_issues(admin_username,issued_step);
CREATE TABLE SPRING_SESSION (
 PRIMARY_ID CHAR(36) NOT NULL, SESSION_ID CHAR(36) NOT NULL,
 CREATION_TIME BIGINT NOT NULL, LAST_ACCESS_TIME BIGINT NOT NULL,
 MAX_INACTIVE_INTERVAL INT NOT NULL, EXPIRY_TIME BIGINT NOT NULL,
 PRINCIPAL_NAME VARCHAR(100), CONSTRAINT SPRING_SESSION_PK PRIMARY KEY(PRIMARY_ID)
);
CREATE UNIQUE INDEX SPRING_SESSION_IX1 ON SPRING_SESSION(SESSION_ID);
CREATE INDEX SPRING_SESSION_IX2 ON SPRING_SESSION(EXPIRY_TIME);
CREATE INDEX SPRING_SESSION_IX3 ON SPRING_SESSION(PRINCIPAL_NAME);
CREATE TABLE SPRING_SESSION_ATTRIBUTES (
 SESSION_PRIMARY_ID CHAR(36) NOT NULL, ATTRIBUTE_NAME VARCHAR(200) NOT NULL,
 ATTRIBUTE_BYTES BLOB NOT NULL,
 CONSTRAINT SPRING_SESSION_ATTRIBUTES_PK PRIMARY KEY(SESSION_PRIMARY_ID,ATTRIBUTE_NAME),
 CONSTRAINT SPRING_SESSION_ATTRIBUTES_FK FOREIGN KEY(SESSION_PRIMARY_ID)
 REFERENCES SPRING_SESSION(PRIMARY_ID) ON DELETE CASCADE
);
CREATE TABLE login_attempt_windows (
 client_address VARCHAR(80) NOT NULL, window_start BIGINT NOT NULL, attempts INT NOT NULL,
 PRIMARY KEY(client_address,window_start)
);
