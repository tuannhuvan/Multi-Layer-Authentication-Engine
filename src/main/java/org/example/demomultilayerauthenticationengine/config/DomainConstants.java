package org.example.demomultilayerauthenticationengine.config;

import java.math.BigDecimal;
import java.util.List;

/**
 * CLEAN-07: Centralized Domain, Security & Academic Constants for AuthShield-LMS Backend.
 * Eliminates scattered hardcoded literals across controllers and domain services.
 */
public final class DomainConstants {

    private DomainConstants() {}

    // Formula & Academic Context
    public static final String FORMULA_VERSION_BR031 = "BR-031-SPEC-003";
    public static final String ACTIVE_ACADEMIC_YEAR = "2026-2027";
    public static final String ACTIVE_SEMESTER = "HK1";
    public static final String DEFAULT_CLASS_ID = "12A1";
    public static final String DEFAULT_STUDENT_CODE = "HS001";
    public static final String DEFAULT_APPEAL_CODE = "GA-2026-089";

    // Grade Bounds & Maker-Checker Window
    public static final BigDecimal MIN_SCORE = BigDecimal.ZERO;
    public static final BigDecimal MAX_SCORE = new BigDecimal("10.0");
    public static final int UNLOCK_WINDOW_HOURS = 24;
    public static final int MAX_ASSIGNMENT_ATTEMPTS = 3;

    // Roles & Portals
    public static final String ROLE_ADMIN = "ROLE_ADMIN";
    public static final String ROLE_BOARD = "ROLE_BOARD";
    public static final String ROLE_TEACHER = "ROLE_TEACHER";
    public static final String ROLE_STUDENT = "ROLE_STUDENT";
    public static final String ROLE_PARENT = "ROLE_PARENT";

    public static final String PORTAL_STAFF_STUDENT = "STAFF_STUDENT";
    public static final String PORTAL_PARENTS = "PARENTS";

    // Authentication Context Reference (ACR) Levels
    public static final String ACR_S1 = "S1";
    public static final String ACR_S2 = "S2";
    public static final String ACR_S3 = "S3";

    // Grade Sheet & Appeal States
    public static final String STATUS_DRAFT = "DRAFT";
    public static final String STATUS_LOCKED_S3 = "LOCKED_S3";
    public static final String STATUS_UNLOCKED_FOR_EDIT = "UNLOCKED_FOR_EDIT";
    public static final String APPEAL_PENDING = "PENDING_APPROVAL";
    public static final String APPEAL_APPROVED = "APPROVED";
    public static final String APPEAL_COMPLETED = "COMPLETED_EDIT";
    public static final String APPEAL_EXPIRED = "EXPIRED_WINDOW";

    // Standardized Error Codes (Synchronized 1:1 with Frontend & OpenAPI)
    public static final String ERR_ACCOUNT_LOCKED = "ACCOUNT_PROGRESSIVE_LOCKED";
    public static final String ERR_SOD01_ADMIN_ISOLATION = "SOD_01_ADMIN_ISOLATION";
    public static final String ERR_SOD02_MAKER_EQUALS_CHECKER = "SOD_02_MAKER_EQUALS_CHECKER";
    public static final String ERR_UNIT_SCOPE_FORBIDDEN = "UNIT_SCOPE_FORBIDDEN";
    public static final String ERR_STUDENT_IDOR_FORBIDDEN = "STUDENT_IDOR_FORBIDDEN";
    public static final String ERR_STEP_UP_S2_REQUIRED = "STEP_UP_S2_REQUIRED";
    public static final String ERR_STEP_UP_S3_REQUIRED = "STEP_UP_S3_REQUIRED";
    public static final String ERR_GRADE_LOCKED_S3 = "GRADE_SHEET_LOCKED_S3";
    public static final String ERR_INVALID_SCORE_RANGE = "INVALID_SCORE_RANGE";
    public static final String ERR_APPEAL_ALREADY_PROCESSED = "APPEAL_ALREADY_PROCESSED";
    public static final String ERR_PARENT_ACTION_FORBIDDEN = "PARENT_PORTAL_ACTION_FORBIDDEN";

    // Whitelisted Local Dev Origins
    public static final List<String> ALLOWED_CORS_ORIGINS = List.of(
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:8080",
            "http://127.0.0.1:8080"
    );
}
