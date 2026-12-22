-- Additive V3 tables; the previously applied V1 and V2 migrations are never rewritten.
ALTER TABLE accounts ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
CREATE TABLE account_change_events (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 actor VARCHAR(80) NOT NULL, target_username VARCHAR(80) NOT NULL,
 previous_state TEXT NOT NULL, next_state TEXT NOT NULL,
 occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(actor) REFERENCES accounts(username),
 FOREIGN KEY(target_username) REFERENCES accounts(username)
);
CREATE TABLE signature_challenges (
 id VARCHAR(36) PRIMARY KEY, username VARCHAR(80) NOT NULL,
 action VARCHAR(40) NOT NULL, target_id VARCHAR(80) NOT NULL,
 payload_hash CHAR(64) NOT NULL, payload_json MEDIUMTEXT NOT NULL,
 target_version BIGINT NOT NULL,
 expires_at TIMESTAMP NOT NULL, consumed BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(username) REFERENCES accounts(username)
);
CREATE INDEX signature_challenges_owner ON signature_challenges(username,created_at);
CREATE TABLE signature_records (
 id VARCHAR(36) PRIMARY KEY, challenge_id VARCHAR(36) NOT NULL UNIQUE,
 username VARCHAR(80) NOT NULL, action VARCHAR(40) NOT NULL, target_id VARCHAR(80) NOT NULL,
 payload_json MEDIUMTEXT NOT NULL, payload_hash CHAR(64) NOT NULL,
 signature_base64 TEXT NOT NULL, certificate_base64 TEXT NOT NULL,
 certificate_fingerprint CHAR(64) NOT NULL, algorithm VARCHAR(40) NOT NULL,
 provider_assurance VARCHAR(80) NOT NULL,
 signed_at TIMESTAMP NOT NULL,
 FOREIGN KEY(challenge_id) REFERENCES signature_challenges(id),
 FOREIGN KEY(username) REFERENCES accounts(username)
);
CREATE INDEX signature_records_target ON signature_records(action,target_id,signed_at);
ALTER TABLE lms_grade_sheets ADD CONSTRAINT lms_sheet_signature_fk FOREIGN KEY(signature_id) REFERENCES signature_records(id);
ALTER TABLE lms_appeals ADD CONSTRAINT lms_appeal_signature_fk FOREIGN KEY(signature_id) REFERENCES signature_records(id);
ALTER TABLE lms_timetable ADD CONSTRAINT lms_timetable_signature_fk FOREIGN KEY(signature_id) REFERENCES signature_records(id);
