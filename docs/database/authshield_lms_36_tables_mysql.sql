-- AuthShield-LMS Full 36-Table Physical Schema (MySQL 8.0 / Laragon)
-- Generated directly from Physical Database Design Document (Doc 2)
CREATE DATABASE IF NOT EXISTS `authshield_lms_ai` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `authshield_lms_ai`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL,
  `username` VARCHAR(64) NOT NULL UNIQUE,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `phone_number` VARCHAR(32),
  `vneid_identifier` VARCHAR(64) UNIQUE,
  `password_hash` VARCHAR(512) NOT NULL,
  `must_change_password` TINYINT(1) NOT NULL,
  `totp_secret_enc` LONGBLOB,
  `fido2_public_key` TEXT,
  `hsm_key_alias` VARCHAR(128),
  `account_status` VARCHAR(24) NOT NULL,
  `failed_login_count` INT NOT NULL,
  `locked_until` DATETIME,
  `last_login_at` DATETIME,
  `created_by` CHAR(36),
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `roles` (
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(128) NOT NULL,
  `default_workspace` VARCHAR(32) NOT NULL,
  `min_acr_level` VARCHAR(8) NOT NULL,
  `description` TEXT NOT NULL,
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_roles` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `role_code` VARCHAR(32) NOT NULL,
  `is_primary_role` TINYINT(1) NOT NULL,
  `assigned_by` CHAR(36) NOT NULL,
  `assigned_s3_sig` TEXT NOT NULL,
  `valid_from` DATETIME NOT NULL,
  `valid_until` DATETIME,
  `is_active` TINYINT(1) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auth_sessions` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `access_token_jti` VARCHAR(64) NOT NULL UNIQUE,
  `refresh_token_hash` VARCHAR(128) NOT NULL UNIQUE,
  `granted_roles_json` JSON NOT NULL,
  `active_scope` VARCHAR(32) NOT NULL,
  `current_acr` VARCHAR(8) NOT NULL,
  `step_up_s3_expires_at` DATETIME,
  `channel_type` VARCHAR(24) NOT NULL,
  `client_ip` VARCHAR(255) NOT NULL,
  `user_agent` VARCHAR(512),
  `is_revoked` TINYINT(1) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `workspace_switch_logs` (
  `id` BIGINT AUTO_INCREMENT NOT NULL,
  `session_id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `from_workspace` VARCHAR(32) NOT NULL,
  `to_workspace` VARCHAR(32) NOT NULL,
  `issued_context_token_jti` VARCHAR(64) NOT NULL,
  `switched_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `step_up_challenges` (
  `id` CHAR(36) NOT NULL,
  `session_id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `target_acr` VARCHAR(8) NOT NULL,
  `method` VARCHAR(32) NOT NULL,
  `action_context` VARCHAR(64) NOT NULL,
  `payload_digest_sha256` CHAR(64),
  `otp_or_challenge_hash` VARCHAR(128) NOT NULL,
  `digital_signature_s3` TEXT,
  `status` VARCHAR(20) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `verified_at` DATETIME,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `external_integrations` (
  `id` CHAR(36) NOT NULL,
  `provider_type` VARCHAR(32) NOT NULL,
  `provider_name` VARCHAR(128) NOT NULL,
  `endpoint_url` VARCHAR(512) NOT NULL,
  `client_id` VARCHAR(128) NOT NULL,
  `secret_key_enc` LONGBLOB NOT NULL,
  `is_enabled` TINYINT(1) NOT NULL,
  `updated_by` CHAR(36) NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT AUTO_INCREMENT NOT NULL,
  `actor_user_id` CHAR(36),
  `actor_role` VARCHAR(32) NOT NULL,
  `acr_level` VARCHAR(8) NOT NULL,
  `subsystem_code` VARCHAR(16) NOT NULL,
  `use_case_code` VARCHAR(32) NOT NULL,
  `action_type` VARCHAR(64) NOT NULL,
  `target_table` VARCHAR(64) NOT NULL,
  `target_record_id` VARCHAR(128) NOT NULL,
  `before_state_json` JSON,
  `after_state_json` JSON,
  `digital_signatures_json` JSON,
  `client_ip` VARCHAR(255) NOT NULL,
  `prev_hmac_hash` CHAR(64) NOT NULL,
  `entry_hmac_hash` CHAR(64) NOT NULL UNIQUE,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `academic_years` (
  `id` CHAR(36) NOT NULL,
  `code` VARCHAR(16) NOT NULL UNIQUE,
  `name` VARCHAR(128) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `year_lock_deadline` DATETIME NOT NULL,
  `status` VARCHAR(20) NOT NULL,
  `created_by` CHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `semesters` (
  `id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `semester_no` INT NOT NULL,
  `name` VARCHAR(64) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `grade_entry_deadline` DATETIME NOT NULL,
  `is_locked` TINYINT(1) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `grade_levels` (
  `id` CHAR(36) NOT NULL,
  `code` VARCHAR(16) NOT NULL UNIQUE,
  `name` VARCHAR(64) NOT NULL,
  `level_order` INT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subjects` (
  `id` CHAR(36) NOT NULL,
  `moet_subject_code` VARCHAR(32) NOT NULL UNIQUE,
  `name` VARCHAR(128) NOT NULL,
  `is_graded_numeric` TINYINT(1) NOT NULL,
  `semester_weight_1` DECIMAL(3,1) NOT NULL,
  `semester_weight_2` DECIMAL(3,1) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `grading_policies` (
  `id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `grade_level_id` CHAR(36) NOT NULL,
  `oral_weight` INT NOT NULL,
  `quiz_15m_weight` INT NOT NULL,
  `period_45m_weight` INT NOT NULL,
  `final_exam_weight` INT NOT NULL,
  `min_pass_gpa` DECIMAL(4,2) NOT NULL,
  `late_submission_default_penalty` DECIMAL(5,2) NOT NULL,
  `updated_by` CHAR(36) NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `batch_import_export_jobs` (
  `id` CHAR(36) NOT NULL,
  `job_type` VARCHAR(32) NOT NULL,
  `academic_year_id` CHAR(36),
  `storage_file_uri` VARCHAR(512) NOT NULL,
  `file_sha256` CHAR(64) NOT NULL,
  `total_records` INT NOT NULL,
  `success_records` INT NOT NULL,
  `error_log_json` JSON,
  `executed_by` CHAR(36) NOT NULL,
  `status` VARCHAR(20) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teacher_profiles` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL UNIQUE,
  `teacher_code` VARCHAR(32) NOT NULL UNIQUE,
  `moet_teacher_id` VARCHAR(64) UNIQUE,
  `full_name` VARCHAR(255) NOT NULL,
  `department_name` VARCHAR(128) NOT NULL,
  `teacher_type` VARCHAR(24) NOT NULL,
  `contract_start_date` DATE,
  `contract_end_date` DATE,
  `can_view_internal_council_docs` TINYINT(1) NOT NULL,
  `annual_evaluation_rating` VARCHAR(32),
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_profiles` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL UNIQUE,
  `student_code` VARCHAR(32) NOT NULL UNIQUE,
  `moet_student_id` VARCHAR(64) UNIQUE,
  `full_name` VARCHAR(255) NOT NULL,
  `date_of_birth` DATE NOT NULL,
  `gender` VARCHAR(16) NOT NULL,
  `parent_full_name` VARCHAR(255) NOT NULL,
  `parent_phone_enc` LONGBLOB NOT NULL,
  `address_masked` VARCHAR(512),
  `enrollment_status` VARCHAR(24) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `classes` (
  `id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `grade_level_id` CHAR(36) NOT NULL,
  `class_code` VARCHAR(32) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `homeroom_teacher_id` CHAR(36) NOT NULL,
  `room_number` VARCHAR(32),
  `max_capacity` INT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `class_enrollments` (
  `id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `roll_number` INT NOT NULL,
  `status` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teaching_assignments` (
  `id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `semester_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `subject_id` CHAR(36) NOT NULL,
  `teacher_id` CHAR(36) NOT NULL,
  `day_of_week` INT NOT NULL,
  `period_slot` INT NOT NULL,
  `approval_status` VARCHAR(20) NOT NULL,
  `approved_by` CHAR(36),
  `approved_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `class_logbooks` (
  `id` CHAR(36) NOT NULL,
  `teaching_assignment_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `teacher_id` CHAR(36) NOT NULL,
  `teaching_date` DATE NOT NULL,
  `period_slot` INT NOT NULL,
  `lesson_topic` VARCHAR(255) NOT NULL,
  `teacher_remarks` TEXT NOT NULL,
  `period_rating` VARCHAR(8) NOT NULL,
  `signed_by_teacher_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `period_attendances` (
  `id` CHAR(36) NOT NULL,
  `logbook_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `attendance_status` VARCHAR(20) NOT NULL,
  `note` VARCHAR(255),
  `recorded_by` CHAR(36) NOT NULL,
  `recorded_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_leave_requests` (
  `id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `from_date` DATE NOT NULL,
  `to_date` DATE NOT NULL,
  `reason` TEXT NOT NULL,
  `attachment_uri` VARCHAR(512),
  `homeroom_teacher_id` CHAR(36) NOT NULL,
  `status` VARCHAR(20) NOT NULL,
  `reviewed_at` DATETIME,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `conduct_and_contact_books` (
  `id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `semester_id` CHAR(36) NOT NULL,
  `conduct_grade` VARCHAR(16) NOT NULL,
  `ai_draft_comment` TEXT,
  `homeroom_comment` TEXT NOT NULL,
  `contact_book_pdf_uri` VARCHAR(512),
  `is_sent_to_parent` TINYINT(1) NOT NULL,
  `sent_via_channel` VARCHAR(32),
  `evaluated_by` CHAR(36) NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `exam_grade_sheets` (
  `id` CHAR(36) NOT NULL,
  `semester_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `subject_id` CHAR(36) NOT NULL,
  `assigned_teacher_id` CHAR(36) NOT NULL,
  `sheet_status` VARCHAR(24) NOT NULL,
  `sheet_digest_sha256` CHAR(64),
  `teacher_s3_sig` TEXT,
  `teacher_locked_at` DATETIME,
  `board_approver_id` CHAR(36),
  `board_s3_sig` TEXT,
  `board_signed_at` DATETIME,
  `unlock_window_expires_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `exam_grades` (
  `id` CHAR(36) NOT NULL,
  `grade_sheet_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `oral_scores_json` JSON NOT NULL,
  `quiz_15m_scores_json` JSON NOT NULL,
  `period_45m_scores_json` JSON NOT NULL,
  `final_exam_score` DECIMAL(4,2),
  `semester_average` DECIMAL(4,2),
  `status` VARCHAR(24) NOT NULL,
  `unlock_expires_at` DATETIME,
  `last_modified_by` CHAR(36) NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `grade_appeals` (
  `id` CHAR(36) NOT NULL,
  `appeal_code` VARCHAR(32) NOT NULL UNIQUE,
  `exam_grade_id` CHAR(36) NOT NULL,
  `grade_sheet_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `score_component` VARCHAR(32) NOT NULL,
  `old_score` DECIMAL(4,2) NOT NULL,
  `proposed_new_score` DECIMAL(4,2) NOT NULL,
  `reason` TEXT NOT NULL,
  `evidence_file_uri` VARCHAR(512) NOT NULL,
  `ai_ocr_verification_json` JSON,
  `maker_id` CHAR(36) NOT NULL,
  `maker_s3_sig` TEXT NOT NULL,
  `checker_id` CHAR(36),
  `checker_s3_sig` TEXT,
  `status` VARCHAR(24) NOT NULL,
  `approved_at` DATETIME,
  `unlock_window_hours` INT NOT NULL,
  `worm_audit_id` BIGINT NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `digital_transcripts_diplomas` (
  `id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `document_type` VARCHAR(32) NOT NULL,
  `serial_number` VARCHAR(64) NOT NULL UNIQUE,
  `gpa_year` DECIMAL(4,2) NOT NULL,
  `academic_classification` VARCHAR(32) NOT NULL,
  `conduct_classification` VARCHAR(32) NOT NULL,
  `pdf_storage_uri` VARCHAR(512) NOT NULL,
  `document_sha256` CHAR(64) NOT NULL UNIQUE,
  `principal_signer_id` CHAR(36) NOT NULL,
  `principal_s3_signature` TEXT NOT NULL,
  `moet_sync_status` VARCHAR(24) NOT NULL,
  `worm_audit_id` BIGINT NOT NULL,
  `signed_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `learning_materials` (
  `id` CHAR(36) NOT NULL,
  `class_id` CHAR(36),
  `subject_id` CHAR(36) NOT NULL,
  `uploaded_by_teacher_id` CHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `visibility_scope` VARCHAR(32) NOT NULL,
  `file_storage_uri` VARCHAR(512) NOT NULL,
  `file_sha256` CHAR(64) NOT NULL,
  `mime_type` VARCHAR(64) NOT NULL,
  `is_vector_indexed` TINYINT(1) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `assignments` (
  `id` CHAR(36) NOT NULL,
  `teaching_assignment_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `subject_id` CHAR(36) NOT NULL,
  `teacher_id` CHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `instructions` TEXT NOT NULL,
  `assignment_type` VARCHAR(24) NOT NULL,
  `deadline` DATETIME NOT NULL,
  `late_close_at` DATETIME NOT NULL,
  `max_attempts` INT NOT NULL,
  `penalty_rate` DECIMAL(5,2) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `assignment_submissions` (
  `id` CHAR(36) NOT NULL,
  `assignment_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `attempt_number` INT NOT NULL,
  `file_url` VARCHAR(512) NOT NULL,
  `file_hash` CHAR(64) NOT NULL,
  `submitted_at` DATETIME NOT NULL,
  `is_late` TINYINT(1) NOT NULL,
  `late_minutes` INT NOT NULL,
  `penalty_percent` DECIMAL(5,2) NOT NULL,
  `ai_suggested_score` DECIMAL(4,2),
  `ai_suggested_feedback` TEXT,
  `raw_score` DECIMAL(4,2),
  `final_score` DECIMAL(4,2),
  `teacher_feedback` TEXT,
  `graded_by` CHAR(36),
  `graded_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teacher_student_qa` (
  `id` CHAR(36) NOT NULL,
  `class_id` CHAR(36) NOT NULL,
  `subject_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `teacher_id` CHAR(36),
  `question_title` VARCHAR(255) NOT NULL,
  `question_body` TEXT NOT NULL,
  `ai_tutor_draft_answer` TEXT,
  `answer_body` TEXT,
  `status` VARCHAR(20) NOT NULL,
  `created_at` DATETIME NOT NULL,
  `answered_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tuition_invoices` (
  `id` CHAR(36) NOT NULL,
  `invoice_code` VARCHAR(32) NOT NULL UNIQUE,
  `student_id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `semester_id` CHAR(36) NOT NULL,
  `total_amount` DECIMAL(14,2) NOT NULL,
  `paid_amount` DECIMAL(14,2) NOT NULL,
  `remaining_debt` DECIMAL(14,2) NOT NULL,
  `due_date` DATE NOT NULL,
  `status` VARCHAR(20) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tuition_payments` (
  `id` CHAR(36) NOT NULL,
  `invoice_id` CHAR(36) NOT NULL,
  `student_id` CHAR(36) NOT NULL,
  `payment_gateway` VARCHAR(24) NOT NULL,
  `gateway_tx_ref` VARCHAR(128) NOT NULL UNIQUE,
  `amount_paid` DECIMAL(14,2) NOT NULL,
  `webhook_hmac_sha256` CHAR(64) NOT NULL,
  `e_receipt_number` VARCHAR(64) UNIQUE,
  `e_receipt_pdf_uri` VARCHAR(512),
  `authenticated_session_id` CHAR(36) NOT NULL,
  `payment_status` VARCHAR(20) NOT NULL,
  `paid_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `facility_budget_requests` (
  `id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `department_name` VARCHAR(128) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `estimated_cost` DECIMAL(14,2) NOT NULL,
  `attachment_uri` VARCHAR(512),
  `requested_by` CHAR(36) NOT NULL,
  `approved_by_board_id` CHAR(36),
  `status` VARCHAR(20) NOT NULL,
  `decided_at` DATETIME,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `school_announcements_feedbacks` (
  `id` CHAR(36) NOT NULL,
  `record_type` VARCHAR(24) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `content` TEXT NOT NULL,
  `created_by_user_id` CHAR(36) NOT NULL,
  `assigned_board_leader_id` CHAR(36),
  `resolution_directive` TEXT,
  `status` VARCHAR(20) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `moet_sync_reports` (
  `id` CHAR(36) NOT NULL,
  `academic_year_id` CHAR(36) NOT NULL,
  `semester_id` CHAR(36),
  `report_type` VARCHAR(64) NOT NULL,
  `payload_xml_json_uri` VARCHAR(512) NOT NULL,
  `payload_sha256` CHAR(64) NOT NULL,
  `approved_by_board_id` CHAR(36) NOT NULL,
  `moet_response_code` VARCHAR(64),
  `sync_status` VARCHAR(24) NOT NULL,
  `synced_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_knowledge_chunks` (
  `id` CHAR(36) NOT NULL,
  `source_table` VARCHAR(64) NOT NULL,
  `source_record_id` CHAR(36) NOT NULL,
  `class_id` CHAR(36),
  `subject_id` CHAR(36),
  `visibility_scope` VARCHAR(32) NOT NULL,
  `chunk_text_anonymized` TEXT NOT NULL,
  `embedding_model` VARCHAR(64) NOT NULL,
  `embedding_vector` VARCHAR(1024) NOT NULL,
  `chunk_sha256` CHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_training_datasets` (
  `id` CHAR(36) NOT NULL,
  `dataset_code` VARCHAR(64) NOT NULL UNIQUE,
  `target_agent_type` VARCHAR(32) NOT NULL,
  `source_query_filter_json` JSON NOT NULL,
  `total_samples` INT NOT NULL,
  `pii_scrubbed_verified` TINYINT(1) NOT NULL,
  `minio_dataset_uri` VARCHAR(512) NOT NULL,
  `dataset_sha256` CHAR(64) NOT NULL UNIQUE,
  `created_by` CHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_local_models` (
  `id` CHAR(36) NOT NULL,
  `model_code` VARCHAR(64) NOT NULL UNIQUE,
  `base_model_name` VARCHAR(128) NOT NULL,
  `serving_engine` VARCHAR(32) NOT NULL,
  `target_agent_type` VARCHAR(32) NOT NULL,
  `training_dataset_id` CHAR(36) NOT NULL,
  `hyperparameters_json` JSON NOT NULL,
  `eval_metrics_json` JSON NOT NULL,
  `minio_weights_uri` VARCHAR(512) NOT NULL,
  `weights_sha256` CHAR(64) NOT NULL UNIQUE,
  `model_status` VARCHAR(32) NOT NULL,
  `trained_by_maker_id` CHAR(36) NOT NULL,
  `approved_by_checker_id` CHAR(36),
  `checker_s3_sig` TEXT,
  `worm_audit_id` BIGINT NOT NULL,
  `trained_at` DATETIME NOT NULL,
  `activated_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_agent_interaction_logs` (
  `id` BIGINT AUTO_INCREMENT NOT NULL,
  `session_id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `active_scope` VARCHAR(32) NOT NULL,
  `agent_type` VARCHAR(32) NOT NULL,
  `local_model_id` CHAR(36) NOT NULL,
  `prompt_masked` TEXT NOT NULL,
  `rag_chunk_ids_json` JSON,
  `response_text` TEXT NOT NULL,
  `latency_ms` INT NOT NULL,
  `user_feedback_rating` INT,
  `teacher_corrected_output` TEXT,
  `is_exported_for_training` TINYINT(1) NOT NULL,
  `created_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
