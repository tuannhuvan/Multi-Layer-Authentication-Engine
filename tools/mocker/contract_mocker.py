#!/usr/bin/env python3
"""
AuthShield-LMS Contract-First Mocker & Full 28-Screen / 6-Subsystem Reference Engine (V2.1)
Aligned 1:1 with:
1. Web UI/UX & Screen Specification (28 Screens across 5 Zones: SCR-AUTH-01..04, SCR-ADM-01..06, SCR-BRD-01..06, SCR-TCH-01..06, SCR-STU-01..06)
2. Physical Database Design (32 Tables across auth_db, school_db, worm_audit_db)
3. OpenAPI Contract `api/openapi.yaml` (API-002) & Business Rule `BR-031` (SPEC-003)
"""
import argparse
import csv
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import hmac
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import sys
from urllib.parse import parse_qs, urlparse
import uuid

REPO_ROOT = Path(__file__).resolve().parents[2]
WORM_HMAC_SECRET = b"AuthShield-LMS-TCVN-11930-Level3-WORM-Secret-Key"
MAX_CONTENT_LENGTH = 1_048_576  # 1 MB body limit (SEC-09)
ALLOWED_CORS_ORIGINS = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def round_half_up_1dp(value: Decimal) -> float:
    return float(value.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def classify_rank(avg_score: float, component_scores: list[float]) -> str:
    min_score = min(component_scores) if component_scores else 0.0
    if avg_score >= 8.0 and min_score >= 6.5:
        return "GIOI"
    if avg_score >= 6.5 and min_score >= 5.0:
        return "KHA"
    if avg_score >= 5.0 and min_score >= 3.5:
        return "TRUNG_BINH"
    return "YEU"


def calculate_grade(payload: dict) -> dict:
    """BR-031-01, BR-031-02, BR-031-04 deterministic grade calculation."""
    tx1 = Decimal(str(payload["tx1"]))
    tx2 = Decimal(str(payload.get("tx2", 0.0)))
    exempt_tx2 = bool(payload.get("exempt_tx2", False))
    midterm = Decimal(str(payload["midterm"]))
    final_exam = Decimal(str(payload["final_exam"]))

    if exempt_tx2:
        total = tx1 + (Decimal("2") * midterm) + (Decimal("3") * final_exam)
        denominator = Decimal("6")
        components = [float(tx1), float(midterm), float(final_exam)]
    else:
        total = tx1 + tx2 + (Decimal("2") * midterm) + (Decimal("3") * final_exam)
        denominator = Decimal("7")
        components = [float(tx1), float(tx2), float(midterm), float(final_exam)]

    avg = round_half_up_1dp(total / denominator)
    rank = classify_rank(avg, components)
    return {
        "student_code": payload["student_code"],
        "class_id": payload["class_id"],
        "average_score": avg,
        "academic_rank": rank,
        "formula_version": "BR-031-SPEC-003",
    }


def make_problem_detail(status: int, title: str, detail: str, error_code: str) -> dict:
    return {
        "type": f"https://authshield.edu.vn/errors/{error_code.lower()}",
        "title": title,
        "status": status,
        "detail": detail,
        "error_code": error_code,
        "traceId": f"tr-{uuid.uuid4().hex[:12]}",
    }


def verify_unit_scope_and_acr(target_class: str, assigned_classes_header: str, acr_header: str) -> tuple[bool, dict | None]:
    """BR-031-03: Anti-IDOR unit scope check and ACR >= S2 check."""
    assigned = [c.strip() for c in (assigned_classes_header or "").split(",") if c.strip()]
    if acr_header not in ("S2", "S3"):
        return False, make_problem_detail(
            403,
            "Forbidden",
            f"Updating grades requires ACR >= S2 (current: {acr_header}).",
            "STEP_UP_S2_REQUIRED",
        )
    if target_class not in assigned:
        return False, make_problem_detail(
            403,
            "Forbidden",
            f"Anti-IDOR violation: Teacher is not assigned to unit/class '{target_class}'.",
            "UNIT_SCOPE_FORBIDDEN",
        )
    return True, None


def sign_approval_s3(approval_id: str, acr_header: str) -> tuple[int, dict]:
    """BR-031-03: Maker-Checker approval requires ACR == S3 digital signature."""
    if acr_header != "S3":
        return 403, make_problem_detail(
            403,
            "Forbidden",
            f"Maker-Checker approval requires digital signature ACR=S3 (current: {acr_header}).",
            "STEP_UP_S3_REQUIRED",
        )
    return 200, {
        "approval_id": approval_id,
        "status": "APPROVED",
        "acr_verified": "S3",
        "signed_at": utc_now(),
    }


# ==============================================================================
# IN-MEMORY STATE STORE FOR ALL 28 WEB SCREENS & 32 DATABASE TABLES
# ==============================================================================
class MockDatabase:
    def __init__(self):
        self.worm_logs: list[dict] = []

        # Zone 0 & SCR-ADM-03: Users & Roles
        self.users = {
            "gv_kiem_pho_ht_01": {
                "user_id": "8f14e45f-ceea-467a-a830-15b3a7490101",
                "username": "gv_kiem_pho_ht_01",
                "full_name": "TS. Nguyễn Văn Minh (Phó HT kiêm GV Toán)",
                "email": "minh.nv@authshield.edu.vn",
                "phone_number": "098***456",
                "vneid_identifier": "VNEID-001085019283",
                "roles": ["ROLE_BOARD", "ROLE_TEACHER"],
                "primary_role": "ROLE_TEACHER",
                "active_scope": "TEACHER",
                "current_acr": "S2",
                "assigned_classes": ["12A1", "10A1"],
                "homeroom_class": "12A1",
                "teacher_type": "REGULAR",
                "contract_start_date": "2020-09-01",
                "contract_end_date": None,
                "can_view_internal_council_docs": True,
                "must_change_password": False,
                "hsm_key_alias": "HSM-PKI-MINHNV-2026",
                "failed_login_count": 0,
                "locked_until": None,
                "account_status": "ACTIVE",
            },
            "admin_root": {
                "user_id": "11111111-2222-3333-4444-555555555501",
                "username": "admin_root",
                "full_name": "Kỹ sư Lê Hoàng Nam (Quản trị viên Hệ thống)",
                "email": "admin@authshield.edu.vn",
                "phone_number": "091***889",
                "vneid_identifier": "VNEID-001090001122",
                "roles": ["ROLE_ADMIN"],
                "primary_role": "ROLE_ADMIN",
                "active_scope": "ADMIN",
                "current_acr": "S2",
                "assigned_classes": [],
                "homeroom_class": None,
                "teacher_type": None,
                "contract_start_date": None,
                "contract_end_date": None,
                "can_view_internal_council_docs": True,
                "must_change_password": False,
                "hsm_key_alias": "HSM-PKI-ADMIN-ROOT",
                "failed_login_count": 0,
                "locked_until": None,
                "account_status": "ACTIVE",
            },
            "hieu_truong_01": {
                "user_id": "22222222-3333-4444-5555-666666666602",
                "username": "hieu_truong_01",
                "full_name": "NGƯT. Trần Thị Thu Hà (Hiệu Trưởng - Checker S3)",
                "email": "hieutruong@authshield.edu.vn",
                "phone_number": "090***111",
                "vneid_identifier": "VNEID-001075009988",
                "roles": ["ROLE_BOARD"],
                "primary_role": "ROLE_BOARD",
                "active_scope": "BOARD",
                "current_acr": "S2",
                "assigned_classes": [],
                "homeroom_class": None,
                "teacher_type": None,
                "contract_start_date": None,
                "contract_end_date": None,
                "can_view_internal_council_docs": True,
                "must_change_password": False,
                "hsm_key_alias": "HSM-PKI-PRINCIPAL-S3",
                "failed_login_count": 0,
                "locked_until": None,
                "account_status": "ACTIVE",
            },
            "gv_thinh_giang_01": {
                "user_id": "33333333-4444-5555-6666-777777777703",
                "username": "gv_thinh_giang_01",
                "full_name": "ThS. Phạm Thu Hương (GV Thỉnh giảng Tiếng Anh)",
                "email": "huong.pt@visiting.edu.vn",
                "phone_number": "097***234",
                "vneid_identifier": "VNEID-001092004455",
                "roles": ["ROLE_TEACHER"],
                "primary_role": "ROLE_TEACHER",
                "active_scope": "TEACHER",
                "current_acr": "S2",
                "assigned_classes": ["12A1"],
                "homeroom_class": None,
                "teacher_type": "VISITING",
                "contract_start_date": "2026-09-01",
                "contract_end_date": "2027-05-30",
                "can_view_internal_council_docs": False,
                "must_change_password": True,
                "hsm_key_alias": "HSM-PKI-VISITING-01",
                "failed_login_count": 3,
                "locked_until": None,
                "account_status": "ACTIVE",
            },
            "hs_nguyen_an_12a1": {
                "user_id": "44444444-5555-6666-7777-888888888804",
                "username": "hs_nguyen_an_12a1",
                "student_code": "HS001",
                "full_name": "Nguyễn Hải An (Học sinh lớp 12A1)",
                "email": "an.nh.12a1@student.authshield.edu.vn",
                "phone_number": "093***789",
                "vneid_identifier": "VNEID-001208007766",
                "roles": ["ROLE_STUDENT"],
                "primary_role": "ROLE_STUDENT",
                "active_scope": "STUDENT",
                "current_acr": "S1",
                "assigned_classes": ["12A1"],
                "homeroom_class": "12A1",
                "teacher_type": None,
                "contract_start_date": None,
                "contract_end_date": None,
                "can_view_internal_council_docs": False,
                "must_change_password": False,
                "hsm_key_alias": None,
                "failed_login_count": 0,
                "locked_until": None,
                "account_status": "ACTIVE",
            },
            "ph_nguyen_van_hai": {
                "user_id": "55555555-6666-7777-8888-999999999905",
                "username": "ph_nguyen_van_hai",
                "student_code": "HS001",
                "full_name": "Ông Nguyễn Văn Hải (Phụ huynh HS Nguyễn Hải An - 12A1)",
                "email": "hai.nv.parent@gmail.com",
                "phone_number": "0912345678",
                "vneid_identifier": "VNEID-001078005544",
                "roles": ["ROLE_PARENT"],
                "primary_role": "ROLE_PARENT",
                "active_scope": "STUDENT",
                "current_acr": "S2",
                "assigned_classes": ["12A1"],
                "homeroom_class": "12A1",
                "teacher_type": None,
                "contract_start_date": None,
                "contract_end_date": None,
                "can_view_internal_council_docs": False,
                "must_change_password": False,
                "hsm_key_alias": None,
                "failed_login_count": 0,
                "locked_until": None,
                "account_status": "ACTIVE",
                "login_portal": "PARENTS",
            },
        }

        # SCR-AUTH-04: Active Sessions & Workspace Switch Logs
        self.auth_sessions = [
            {
                "session_id": "SES-WEB-9981",
                "username": "gv_kiem_pho_ht_01",
                "channel_type": "WEB_PORTAL",
                "device_label": "Chrome 130 · Windows 11 Pro",
                "client_ip": "10.24.18.105",
                "active_scope": "TEACHER",
                "current_acr": "S2",
                "is_revoked": False,
                "created_at": "2026-11-25T07:30:00+07:00",
            },
            {
                "session_id": "SES-MOB-4412",
                "username": "gv_kiem_pho_ht_01",
                "channel_type": "MOBILE_APP",
                "device_label": "Flutter Android App · Pixel 8 Pro",
                "client_ip": "10.24.19.44",
                "active_scope": "BOARD",
                "current_acr": "S3",
                "is_revoked": False,
                "created_at": "2026-11-25T08:15:00+07:00",
            },
        ]

        self.workspace_switch_logs = [
            {
                "id": 101,
                "session_id": "SES-WEB-9981",
                "username": "gv_kiem_pho_ht_01",
                "from_workspace": "BOARD",
                "to_workspace": "TEACHER",
                "issued_context_token_jti": "ctx-jwt-99281-ab12",
                "switched_at": "2026-11-25T08:45:12+07:00",
            }
        ]

        # SCR-ADM-01: Academic Years & Semesters
        self.academic_years = [
            {
                "id": "AY-2026-2027",
                "code": "2026-2027",
                "name": "Năm học 2026 - 2027",
                "semester": "Học kỳ I",
                "semester_no": 1,
                "start_date": "2026-09-05",
                "end_date": "2027-01-15",
                "grade_entry_deadline": "2026-12-20T23:59:59+07:00",
                "is_locked": False,
                "status": "ACTIVE",
            },
            {
                "id": "AY-2026-2027-HK2",
                "code": "2026-2027",
                "name": "Năm học 2026 - 2027",
                "semester": "Học kỳ II",
                "semester_no": 2,
                "start_date": "2027-01-18",
                "end_date": "2027-05-25",
                "grade_entry_deadline": "2027-05-20T23:59:59+07:00",
                "is_locked": False,
                "status": "UPCOMING",
            },
            {
                "id": "AY-2025-2026",
                "code": "2025-2026",
                "name": "Năm học 2025 - 2026",
                "semester": "Cả năm",
                "semester_no": 2,
                "start_date": "2025-09-05",
                "end_date": "2026-05-25",
                "grade_entry_deadline": "2026-05-20T23:59:59+07:00",
                "is_locked": True,
                "status": "ARCHIVED_LOCKED",
            },
        ]

        # SCR-ADM-02: Classes, Subjects & Grading Policy
        self.classes = [
            {"class_code": "12A1", "grade_level": "K12", "room_number": "P.301", "max_capacity": 45, "current_size": 45, "homeroom_teacher": "TS. Nguyễn Văn Minh"},
            {"class_code": "12A2", "grade_level": "K12", "room_number": "P.302", "max_capacity": 45, "current_size": 44, "homeroom_teacher": "ThS. Lê Thị Lan"},
            {"class_code": "11A1", "grade_level": "K11", "room_number": "P.201", "max_capacity": 45, "current_size": 45, "homeroom_teacher": "ThS. Hoàng Văn Sơn"},
            {"class_code": "10A1", "grade_level": "K10", "room_number": "P.101", "max_capacity": 45, "current_size": 45, "homeroom_teacher": "Chưa gán GVCN"},
        ]

        self.subjects = [
            {"moet_subject_code": "MOET-TOAN", "name": "Toán học", "is_graded_numeric": True, "semester_weight_1": 1.0, "semester_weight_2": 2.0},
            {"moet_subject_code": "MOET-VAN", "name": "Ngữ văn", "is_graded_numeric": True, "semester_weight_1": 1.0, "semester_weight_2": 2.0},
            {"moet_subject_code": "MOET-ANH", "name": "Tiếng Anh", "is_graded_numeric": True, "semester_weight_1": 1.0, "semester_weight_2": 2.0},
            {"moet_subject_code": "MOET-GDTC", "name": "Giáo dục thể chất", "is_graded_numeric": False, "semester_weight_1": 1.0, "semester_weight_2": 1.0},
        ]

        self.grading_policy = {
            "oral_weight": 1,
            "quiz_15m_weight": 1,
            "period_45m_weight": 2,
            "final_exam_weight": 3,
            "min_pass_gpa": 5.0,
            "late_submission_default_penalty": 10.0,
        }

        # SCR-ADM-04 & SCR-ADM-05: Batch Jobs & Backups
        self.batch_jobs = [
            {
                "id": "JOB-IMP-2026-01",
                "job_type": "IMPORT_STUDENTS",
                "storage_file_uri": "s3://authshield-batch/imports/DS_HocSinh_K10_2026.xlsx",
                "file_sha256": "8a9b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a01",
                "total_records": 450,
                "success_records": 450,
                "status": "COMPLETED",
                "executed_by": "admin_root",
                "created_at": "2026-09-01T09:00:00+07:00",
            },
            {
                "id": "JOB-PROM-2026-02",
                "job_type": "CLASS_PROMOTION",
                "storage_file_uri": "s3://authshield-batch/promotions/LuanChuyen_2025_2026.json",
                "file_sha256": "2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a018a9b1c2d3e4f5a6b7c8d9e0f1a",
                "total_records": 790,
                "success_records": 788,
                "status": "COMPLETED",
                "executed_by": "admin_root",
                "created_at": "2026-08-25T15:30:00+07:00",
            },
            {
                "id": "JOB-BAK-2026-03",
                "job_type": "DB_BACKUP",
                "db_target": "auth_db + school_db + worm_audit_db",
                "storage_file_uri": "s3://authshield-dr-vault/backups/full_backup_20261125.dump.enc",
                "file_sha256": "7f6e5d4c3b2a190817263544536271809a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d",
                "size_mb": 428.5,
                "total_records": 125400,
                "success_records": 125400,
                "status": "COMPLETED",
                "executed_by": "SYSTEM_CRON_DAILY",
                "created_at": "2026-11-25T02:00:00+07:00",
            },
        ]

        # SCR-TCH-02 & SCR-BRD-05: Grade Sheets
        self.grade_sheets = {
            "12A1": {
                "sheet_id": "GS-2026-HK1-12A1-MATH",
                "class_id": "12A1",
                "subject_code": "MATH",
                "subject_name": "Toán học",
                "assigned_teacher": "gv_kiem_pho_ht_01",
                "sheet_status": "DRAFT",
                "teacher_s3_sig": None,
                "board_s3_sig": None,
                "unlock_window_expires_at": None,
                "students": [
                    {
                        "student_id": "44444444-5555-6666-7777-888888888804",
                        "student_code": "HS001",
                        "full_name": "Nguyễn Hải An",
                        "tx1": 8.5,
                        "tx2": 8.0,
                        "exempt_tx2": False,
                        "midterm": 8.5,
                        "final_exam": 9.0,
                        "average_score": 8.6,
                        "academic_rank": "GIOI",
                        "conduct_grade": "TỐT",
                        "attendance_present": "44/45 tiết",
                        "status": "DRAFT",
                    },
                    {
                        "student_id": "44444444-5555-6666-7777-888888888805",
                        "student_code": "HS002",
                        "full_name": "Trần Minh Châu",
                        "tx1": 7.5,
                        "tx2": 7.0,
                        "exempt_tx2": False,
                        "midterm": 6.5,
                        "final_exam": 6.5,
                        "average_score": 6.7,
                        "academic_rank": "KHA",
                        "conduct_grade": "TỐT",
                        "attendance_present": "45/45 tiết",
                        "status": "LOCKED_S3",
                    },
                    {
                        "student_id": "44444444-5555-6666-7777-888888888806",
                        "student_code": "HS003",
                        "full_name": "Lê Quốc Bảo",
                        "tx1": 8.0,
                        "tx2": 0.0,
                        "exempt_tx2": True,
                        "midterm": 8.0,
                        "final_exam": 8.0,
                        "average_score": 8.0,
                        "academic_rank": "GIOI",
                        "conduct_grade": "KHÁ",
                        "attendance_present": "43/45 tiết",
                        "status": "DRAFT",
                    },
                    {
                        "student_id": "44444444-5555-6666-7777-888888888807",
                        "student_code": "HS004",
                        "full_name": "Phạm Hoàng Long",
                        "tx1": 4.5,
                        "tx2": 4.0,
                        "exempt_tx2": False,
                        "midterm": 4.5,
                        "final_exam": 4.5,
                        "average_score": 4.4,
                        "academic_rank": "YEU",
                        "conduct_grade": "ĐẠT",
                        "attendance_present": "40/45 tiết",
                        "status": "DRAFT",
                    },
                ],
            },
            "12A2": {
                "sheet_id": "GS-2026-HK1-12A2-MATH",
                "class_id": "12A2",
                "subject_code": "MATH",
                "subject_name": "Toán học",
                "assigned_teacher": "gv_toan_12a2",
                "sheet_status": "LOCKED_S3",
                "teacher_s3_sig": "SIG-S3-HSM-998811",
                "unlock_window_expires_at": None,
                "students": [],
            },
        }

        # SCR-BRD-04 & SCR-TCH-03: Maker-Checker Grade Appeals
        self.grade_appeals = [
            {
                "appeal_code": "GA-2026-089",
                "grade_sheet_id": "GS-2026-HK1-12A1-MATH",
                "class_id": "12A1",
                "subject_name": "Toán học",
                "student_code": "HS002",
                "student_name": "Trần Minh Châu",
                "score_component": "FINAL_EXAM",
                "old_score": 6.5,
                "proposed_new_score": 8.0,
                "reason": "Chấm sót câu 4b hình học không gian (có biên bản chấm phúc khảo đính kèm)",
                "evidence_file_uri": "s3://authshield-evidence/appeals/GA-2026-089-exam-paper.pdf",
                "maker_id": "8f14e45f-ceea-467a-a830-15b3a7490101",
                "maker_username": "gv_kiem_pho_ht_01",
                "maker_s3_sig": "SIG-MAKER-S2-7721A9",
                "checker_id": None,
                "checker_s3_sig": None,
                "status": "PENDING_APPROVAL",
                "unlock_window_hours": 24,
                "unlock_expires_at": None,
                "created_at": "2026-11-23T14:20:00+07:00",
            }
        ]

        # SCR-BRD-03: Teaching Schedule Approvals & Facility Budget Requests
        self.facility_budgets = [
            {
                "id": "FB-2026-01",
                "department_name": "Tổ Toán - Tin",
                "title": "Nâng cấp 35 máy tính phòng Lab AI & Khảo thí trực tuyến",
                "estimated_cost": 420000000,
                "status": "PENDING",
                "requested_by": "TS. Nguyễn Văn Minh",
                "created_at": "2026-11-20",
            },
            {
                "id": "FB-2026-02",
                "department_name": "Tổ Lý - Hóa - Sinh",
                "title": "Bổ sung bộ kit cảm biến quang học phòng thí nghiệm Vật lý 12",
                "estimated_cost": 85000000,
                "status": "APPROVED",
                "requested_by": "ThS. Hoàng Văn Sơn",
                "created_at": "2026-11-15",
            },
        ]

        # SCR-BRD-05: Digital Transcripts & Diplomas
        self.digital_transcripts = [
            {
                "id": "DT-2026-HS001",
                "serial_number": "HB-MOET-2026-12A1-001",
                "student_code": "HS001",
                "student_name": "Nguyễn Hải An",
                "class_id": "12A1",
                "document_type": "ELECTRONIC_TRANSCRIPT",
                "gpa_year": 8.6,
                "academic_classification": "GIỎI",
                "conduct_classification": "TỐT",
                "document_sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                "principal_s3_signature": "SIG-HSM-S3-PRINCIPAL-9921",
                "moet_sync_status": "SYNCED_MOET",
            },
            {
                "id": "DT-2026-HS002",
                "serial_number": "HB-MOET-2026-12A1-002",
                "student_code": "HS002",
                "student_name": "Trần Minh Châu",
                "class_id": "12A1",
                "document_type": "ELECTRONIC_TRANSCRIPT",
                "gpa_year": 7.4,
                "academic_classification": "KHÁ",
                "conduct_classification": "TỐT",
                "document_sha256": "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2",
                "principal_s3_signature": None,
                "moet_sync_status": "PENDING",
            },
        ]

        # SCR-BRD-06: Announcements, Feedbacks & MOET Sync
        self.announcements = [
            {
                "id": "ANN-01",
                "record_type": "SCHOOL_ANNOUNCEMENT",
                "title": "Thông báo lịch khóa sổ điểm Học kỳ I năm học 2026-2027 (20/12/2026)",
                "status": "PUBLISHED",
                "resolution_directive": None,
                "created_at": "2026-11-22",
            },
            {
                "id": "FDB-02",
                "record_type": "FEEDBACK_COMPLAINT",
                "title": "Kiến nghị bổ sung thêm đèn chiếu sáng khu tự học thư viện tầng 2",
                "status": "DIRECTED",
                "resolution_directive": "Giao Ban Cơ sở vật chất kiểm tra và lắp đặt bổ sung trước 30/11/2026.",
                "created_at": "2026-11-23",
            },
        ]

        # SCR-TCH-05 & SCR-STU-03: Student Leave Requests
        self.leave_requests = [
            {
                "id": "LR-2026-01",
                "student_code": "HS003",
                "student_name": "Lê Quốc Bảo",
                "class_id": "12A1",
                "from_date": "2026-11-25",
                "to_date": "2026-11-25",
                "reason": "Khám sức khỏe định kỳ theo giấy triệu tập (đính kèm giấy xác nhận y tế)",
                "status": "APPROVED",
            },
            {
                "id": "LR-2026-02",
                "student_code": "HS001",
                "student_name": "Nguyễn Hải An",
                "class_id": "12A1",
                "from_date": "2026-11-28",
                "to_date": "2026-11-28",
                "reason": "Tham dự kỳ thi Olympic Toán học cấp Thành phố",
                "status": "PENDING",
            },
        ]

        # SCR-TCH-06 & SCR-STU-05: Teacher-Student Q&A
        self.qa_threads = [
            {
                "id": "QA-101",
                "class_id": "12A1",
                "subject_name": "Toán học",
                "student_name": "Nguyễn Hải An (HS001)",
                "question_title": "Cách chọn hàm u và dv trong tích phân từng phần chứa hàm logarit?",
                "question_body": "Thầy ơi, khi biểu thức dưới dấu tích phân có dạng P(x).ln(x)dx thì luôn đặt u = ln(x) đúng không ạ?",
                "answer_body": "Đúng rồi An nhé! Theo quy tắc ưu tiên 'Nhất lô - Nhì đa - Tam lượng - Tứ mũ', ta đặt u = ln(x) và dv = P(x)dx.",
                "status": "ANSWERED",
                "created_at": "2026-11-24T19:20:00+07:00",
            },
            {
                "id": "QA-102",
                "class_id": "12A1",
                "subject_name": "Toán học",
                "student_name": "Trần Minh Châu (HS002)",
                "question_title": "Thắc mắc về điều kiện tiệm cận xiên của hàm phân thức hữu tỷ",
                "question_body": "Thầy cho em hỏi khi bậc tử lớn hơn bậc mẫu 1 bậc thì cách tìm tiệm cận xiên nhanh nhất là gì ạ?",
                "answer_body": None,
                "status": "OPEN",
                "created_at": "2026-11-25T08:10:00+07:00",
            },
        ]

        # SCR-TCH-04 & SCR-STU-04: Assignments & Materials
        self.assignments = [
            {
                "assignment_id": "ASN-12A1-MATH-45",
                "class_id": "12A1",
                "subject_name": "Toán học",
                "title": "Bài tập #45: Chuyên đề Tích phân & Ứng dụng hình học",
                "assignment_type": "HOMEWORK_FILE",
                "deadline": "2026-11-23T23:59:59+07:00",
                "late_close_at": "2026-11-26T23:59:59+07:00",
                "max_attempts": 3,
                "current_attempts": 1,
                "penalty_rate": 10.0,
                "last_submission": {
                    "attempt_number": 1,
                    "file_name": "NguyenHaiAn_12A1_TichPhan_v1.pdf",
                    "file_hash": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
                    "submitted_at": "2026-11-24T00:30:00+07:00",
                    "is_late": True,
                    "late_minutes": 30,
                    "penalty_percent": 10.0,
                    "raw_score": 9.0,
                    "final_score": 8.1,
                    "teacher_feedback": "Bài giải chặt chẽ, trình bày rõ ràng. Lưu ý nộp đúng hạn để không bị trừ 10% điểm phạt muộn.",
                },
            }
        ]

        self.tuition_invoices = [
            {
                "invoice_code": "INV-2026-HK1-HS001",
                "student_code": "HS001",
                "student_name": "Nguyễn Hải An",
                "student_user_id": "44444444-5555-6666-7777-888888888804",
                "semester": "Học kỳ I (2026 - 2027)",
                "total_amount": 4500000,
                "paid_amount": 3000000,
                "remaining_debt": 1500000,
                "due_date": "2026-12-05",
                "status": "PARTIALLY_PAID",
                "e_receipt_number": "EREC-VNPAY-2026-8812",
            }
        ]

        self.learning_materials = [
            {
                "id": "MAT-01",
                "title": "Đề cương ôn tập Học kỳ I môn Toán 12",
                "subject": "Toán học",
                "visibility_scope": "CLASS_STUDENTS",
                "file_sha256": "a4b9c2d1e5f809123456789abcdef0123456789abcdef0123456789abcdef012",
            },
            {
                "id": "MAT-02",
                "title": "[MẬT] Biên bản Họp Hội đồng Sư phạm & Quy hoạch Đề thi",
                "subject": "Hội đồng trường",
                "visibility_scope": "INTERNAL_COUNCIL_ONLY",
                "file_sha256": "f9e8d7c6b5a409123456789abcdef0123456789abcdef0123456789abcdef999",
            },
        ]

        # Seed initial WORM Chained HMAC Audit Logs
        self.append_worm_log(
            actor_user_id="11111111-2222-3333-4444-555555555501",
            actor_role="ADMIN",
            acr_level="S3",
            subsystem_code="PH1_AUTH",
            use_case_code="UC-ADM-08",
            action_type="ASSIGN_DUAL_ROLE",
            target_table="user_roles",
            target_record_id="gv_kiem_pho_ht_01",
            after_state={"roles": ["ROLE_BOARD", "ROLE_TEACHER"], "no_role_duplication": True},
        )
        self.append_worm_log(
            actor_user_id="8f14e45f-ceea-467a-a830-15b3a7490101",
            actor_role="TEACHER",
            acr_level="S2",
            subsystem_code="PH4_EXAM",
            use_case_code="UC-TCH-08",
            action_type="CREATE_APPEAL_MAKER",
            target_table="grade_appeals",
            target_record_id="GA-2026-089",
            after_state={"old_score": 6.5, "proposed_new_score": 8.0, "status": "PENDING_APPROVAL"},
        )

    def append_worm_log(
        self,
        actor_user_id: str,
        actor_role: str,
        acr_level: str,
        subsystem_code: str,
        use_case_code: str,
        action_type: str,
        target_table: str,
        target_record_id: str,
        after_state: dict,
    ) -> dict:
        """SoD-03: Appends an immutable HMAC-SHA256 chained audit log record."""
        next_id = len(self.worm_logs) + 1
        prev_hash = self.worm_logs[-1]["entry_hmac_hash"] if self.worm_logs else ("0" * 64)
        after_json = json.dumps(after_state, sort_keys=True, ensure_ascii=False)
        msg = f"{next_id}||{actor_user_id}||{use_case_code}||{after_json}||{prev_hash}".encode("utf-8")
        entry_hash = hmac.new(WORM_HMAC_SECRET, msg, hashlib.sha256).hexdigest()
        record = {
            "id": next_id,
            "actor_user_id": actor_user_id,
            "actor_role": actor_role,
            "acr_level": acr_level,
            "subsystem_code": subsystem_code,
            "use_case_code": use_case_code,
            "action_type": action_type,
            "target_table": target_table,
            "target_record_id": target_record_id,
            "before_state": {"pii_masked": True, "compliance": "ND-13/2023/ND-CP"},
            "after_state": after_state,
            "prev_hmac_hash": prev_hash,
            "entry_hmac_hash": entry_hash,
            "client_ip": "10.24.18.105",
            "created_at": utc_now(),
        }
        self.worm_logs.append(record)
        return record


MOCK_DB = MockDatabase()


def validate_contract_and_golden(spec_path: Path, golden_path: Path) -> int:
    if not spec_path.exists():
        print(f"[ERROR] OpenAPI spec missing: {spec_path}", file=sys.stderr)
        return 1
    spec_text = spec_path.read_text(encoding="utf-8")
    required_markers = [
        "version: \"API-002\"",
        "/api/auth/login",
        "/api/auth/switch-context",
        "/api/auth/step-up/s3",
        "/api/v1/grades/calculate",
        "/api/v1/classes/{classId}/grades",
        "/api/v1/grades/approvals/{approvalId}/sign",
        "ProblemDetail",
        "traceId",
    ]
    for marker in required_markers:
        if marker not in spec_text:
            print(f"[ERROR] Contract missing required marker: {marker}", file=sys.stderr)
            return 1

    if not golden_path.exists():
        print(f"[ERROR] Golden dataset missing: {golden_path}", file=sys.stderr)
        return 1

    with golden_path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        if not rows:
            print("[ERROR] Golden dataset is empty!", file=sys.stderr)
            return 1
        for row in rows:
            res = calculate_grade(
                {
                    "student_code": row["student_code"],
                    "class_id": row["class_id"],
                    "tx1": float(row["tx1"]),
                    "tx2": float(row["tx2"]),
                    "exempt_tx2": row["exempt_tx2"].lower() == "true",
                    "midterm": float(row["midterm"]),
                    "final_exam": float(row["final_exam"]),
                }
            )
            exp_avg = float(row["expected_avg"])
            exp_rank = row["expected_rank"]
            if res["average_score"] != exp_avg or res["academic_rank"] != exp_rank:
                print(
                    f"[ERROR] Golden mismatch on {row['case_id']}: got {res}, expected avg={exp_avg}, rank={exp_rank}",
                    file=sys.stderr,
                )
                return 1
    print(f"[OK] Contract '{spec_path.name}' and {len(rows)} golden cases verified successfully.")
    return 0


class ContractMockHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        origin = self.headers.get("Origin", "")
        if origin in ALLOWED_CORS_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type, Authorization, X-Workspace-Context, X-Auth-ACR, X-Assigned-Classes, X-StepUp-Signature, X-User-Id",
        )
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")

    def _read_json_body(self) -> dict | None:
        raw_len = self.headers.get("Content-Length", "0")
        try:
            length = int(raw_len)
        except ValueError:
            self._send_json(400, make_problem_detail(400, "Bad Request", "Invalid Content-Length header.", "INVALID_CONTENT_LENGTH"), "application/problem+json")
            return None
        if length < 0 or length > MAX_CONTENT_LENGTH:
            self._send_json(413, make_problem_detail(413, "Payload Too Large", "Request body exceeds 1MB limit.", "PAYLOAD_TOO_LARGE"), "application/problem+json")
            return None
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            parsed = json.loads(raw or "{}")
            return parsed if isinstance(parsed, dict) else {}
        except json.JSONDecodeError:
            self._send_json(400, make_problem_detail(400, "Invalid JSON", "Malformed JSON request payload.", "INVALID_JSON"), "application/problem+json")
            return None

    def _send_json(self, status: int, body: dict | list, content_type: str = "application/json"):
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        if path == "/api/v1/screens/catalog":
            self._send_json(
                200,
                {
                    "total_screens": 28,
                    "academic_years": MOCK_DB.academic_years,
                    "classes": MOCK_DB.classes,
                    "subjects": MOCK_DB.subjects,
                    "grading_policy": MOCK_DB.grading_policy,
                    "users": list(MOCK_DB.users.values()),
                    "auth_sessions": MOCK_DB.auth_sessions,
                    "workspace_switch_logs": MOCK_DB.workspace_switch_logs,
                    "batch_jobs": MOCK_DB.batch_jobs,
                    "facility_budgets": MOCK_DB.facility_budgets,
                    "digital_transcripts": MOCK_DB.digital_transcripts,
                    "announcements": MOCK_DB.announcements,
                    "leave_requests": MOCK_DB.leave_requests,
                    "qa_threads": MOCK_DB.qa_threads,
                    "worm_audit_logs": list(reversed(MOCK_DB.worm_logs)),
                },
            )
            return

        if path == "/api/v1/admin/overview":
            self._send_json(
                200,
                {
                    "academic_years": MOCK_DB.academic_years,
                    "classes": MOCK_DB.classes,
                    "subjects": MOCK_DB.subjects,
                    "grading_policy": MOCK_DB.grading_policy,
                    "users": list(MOCK_DB.users.values()),
                    "batch_jobs": MOCK_DB.batch_jobs,
                    "external_integrations": [
                        {"provider_type": "MOET_API", "provider_name": "Trục Liên thông CSDL Ngành Bộ GD&ĐT", "endpoint": "https://api.moet.gov.vn/v2/sync", "client_id": "MOET-CLIENT-2026", "status": "CONNECTED"},
                        {"provider_type": "VNEID_NDXP", "provider_name": "Định danh Điện tử Quốc gia VNeID Mức 2", "endpoint": "https://ndxp.vneid.gov.vn/oidc", "client_id": "VNEID-AUTHSHIELD-L2", "status": "CONNECTED"},
                        {"provider_type": "PAYMENT_VNPAY", "provider_name": "Cổng Thanh toán VNPAY / MoMo (HMAC-SHA256)", "endpoint": "https://pay.vnpay.vn/vpcpay.html", "client_id": "VNPAY-SCHOOL-8812", "status": "CONNECTED"},
                        {"provider_type": "SMS_BRANDNAME", "provider_name": "Cổng SMS Brandname & Zalo ZNS", "endpoint": "https://zns.zalo.me/api/v2", "client_id": "ZNS-AUTHSHIELD-EDU", "status": "CONNECTED"},
                    ],
                    "worm_audit_logs": list(reversed(MOCK_DB.worm_logs)),
                },
            )
            return

        if path == "/api/v1/admin/audit-logs":
            sub_filter = query.get("subsystem", ["ALL"])[0]
            acr_filter = query.get("acr", ["ALL"])[0]
            logs = list(reversed(MOCK_DB.worm_logs))
            if sub_filter != "ALL":
                logs = [x for x in logs if x["subsystem_code"] == sub_filter]
            if acr_filter != "ALL":
                logs = [x for x in logs if x["acr_level"] == acr_filter]
            self._send_json(200, {"logs": logs, "sod03_read_only": True, "hmac_chain_verified": True})
            return

        if path == "/api/v1/board/statistics":
            scope = self.headers.get("X-Workspace-Context", "BOARD")
            if scope != "BOARD":
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "Workspace Scope Violation",
                        f"API '/api/v1/board/statistics' requires X-Workspace-Context='BOARD' (current: '{scope}'). Switch workspace first!",
                        "WORKSPACE_CONTEXT_MISMATCH",
                    ),
                    "application/problem+json",
                )
                return
            self._send_json(
                200,
                {
                    "total_students": 1240,
                    "attendance_rate_today": 98.4,
                    "locked_grade_sheets": 86,
                    "total_grade_sheets": 90,
                    "tuition_collection_rate": 94.2,
                    "grade_distribution": {
                        "GIOI": 42.5,
                        "KHA": 38.0,
                        "TRUNG_BINH": 16.5,
                        "YEU": 3.0,
                    },
                    "appeals": MOCK_DB.grade_appeals,
                    "facility_budgets": MOCK_DB.facility_budgets,
                    "digital_transcripts": MOCK_DB.digital_transcripts,
                    "announcements": MOCK_DB.announcements,
                    "moet_sync_status": "SYNCED (1,240 Học bạ điện tử S3)",
                },
            )
            return

        if path == "/api/v1/teacher/classroom":
            username = query.get("username", ["gv_kiem_pho_ht_01"])[0]
            class_id = query.get("classId", ["12A1"])[0]
            user = MOCK_DB.users.get(username, MOCK_DB.users["gv_kiem_pho_ht_01"])

            if class_id not in user["assigned_classes"]:
                MOCK_DB.append_worm_log(
                    actor_user_id=user["user_id"],
                    actor_role="TEACHER",
                    acr_level=user["current_acr"],
                    subsystem_code="PH3_TEACHING",
                    use_case_code="ANTI_IDOR_BLOCK",
                    action_type="ACCESS_DENIED_403",
                    target_table="exam_grade_sheets",
                    target_record_id=class_id,
                    after_state={"blocked_class": class_id, "assigned_classes": user["assigned_classes"]},
                )
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "Anti-IDOR Data Scope Blocked",
                        f"Chặn Anti-IDOR (Hình 7 Bước 26): Giáo viên '{user['full_name']}' không được phân công giảng dạy lớp '{class_id}'!",
                        "UNIT_SCOPE_FORBIDDEN",
                    ),
                    "application/problem+json",
                )
                return

            materials = [
                m
                for m in MOCK_DB.learning_materials
                if user["can_view_internal_council_docs"] or m["visibility_scope"] != "INTERNAL_COUNCIL_ONLY"
            ]
            self._send_json(
                200,
                {
                    "teacher": user,
                    "grade_sheet": MOCK_DB.grade_sheets.get(class_id),
                    "materials": materials,
                    "appeals": MOCK_DB.grade_appeals,
                    "leave_requests": MOCK_DB.leave_requests,
                    "qa_threads": MOCK_DB.qa_threads,
                },
            )
            return

        if path == "/api/v1/student/portal":
            requested_student_code = query.get("studentCode", ["HS001"])[0]
            token_student_code = "HS001"
            if requested_student_code != token_student_code:
                MOCK_DB.append_worm_log(
                    actor_user_id="44444444-5555-6666-7777-888888888804",
                    actor_role="STUDENT",
                    acr_level="S1",
                    subsystem_code="PH5_LMS_FIN",
                    use_case_code="UC-STU-01",
                    action_type="ACCESS_DENIED_403",
                    target_table="student_profiles",
                    target_record_id=requested_student_code,
                    after_state={"reason": "Gateway Anti-IDOR student_id != token.sub"},
                )
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "Student Anti-IDOR Guard",
                        f"Gateway Anti-IDOR Guard: Học sinh '{token_student_code}' bị chặn truy cập hồ sơ/điểm của học sinh khác ('{requested_student_code}')!",
                        "STUDENT_IDOR_FORBIDDEN",
                    ),
                    "application/problem+json",
                )
                return

            self._send_json(
                200,
                {
                    "profile": MOCK_DB.users["hs_nguyen_an_12a1"],
                    "grades": MOCK_DB.grade_sheets["12A1"]["students"][0],
                    "assignments": MOCK_DB.assignments,
                    "invoices": MOCK_DB.tuition_invoices,
                    "leave_requests": MOCK_DB.leave_requests,
                    "qa_threads": MOCK_DB.qa_threads,
                },
            )
            return

        self._send_json(404, make_problem_detail(404, "Not Found", path, "NOT_FOUND"), "application/problem+json")

    def do_POST(self):
        payload = self._read_json_body()
        if payload is None:
            return

        if self.path == "/api/auth/login":
            username = payload.get("username", "gv_kiem_pho_ht_01")
            password = payload.get("password", "")
            user = MOCK_DB.users.get(username)
            if not user:
                self._send_json(401, make_problem_detail(401, "Unauthorized", "Tài khoản không tồn tại", "AUTH_FAILED"), "application/problem+json")
                return

            if password == "wrong_lockout" or user["failed_login_count"] >= 5:
                user["failed_login_count"] += 1
                user["account_status"] = "TEMP_LOCKED"
                MOCK_DB.append_worm_log(
                    actor_user_id=user["user_id"],
                    actor_role=user["active_scope"],
                    acr_level="S1",
                    subsystem_code="PH1_AUTH",
                    use_case_code="UC-01",
                    action_type="PROGRESSIVE_LOCKOUT_423",
                    target_table="users",
                    target_record_id=username,
                    after_state={"failed_login_count": user["failed_login_count"], "locked_duration": "15 minutes"},
                )
                self._send_json(
                    423,
                    make_problem_detail(
                        423,
                        "Account Temporarily Locked (SCR-AUTH-01 Progressive Lockout)",
                        f"Tài khoản '{username}' đã nhập sai mật khẩu quá ngưỡng và bị khóa lũy tiến 15 phút (HTTP 423 Locked).",
                        "ACCOUNT_PROGRESSIVE_LOCKED",
                    ),
                    "application/problem+json",
                )
                return

            user["failed_login_count"] = 0
            user["account_status"] = "ACTIVE"
            self._send_json(
                200,
                {
                    **user,
                    "access_token": f"eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.{username}.{user['active_scope']}.{user['current_acr']}",
                },
            )
            return

        if self.path == "/api/auth/switch-context":
            username = payload.get("username", "gv_kiem_pho_ht_01")
            target_ws = payload.get("target_workspace", "BOARD")
            user = MOCK_DB.users.get(username, MOCK_DB.users["gv_kiem_pho_ht_01"])
            role_map = {
                "ADMIN": "ROLE_ADMIN",
                "BOARD": "ROLE_BOARD",
                "TEACHER": "ROLE_TEACHER",
                "STUDENT": "ROLE_STUDENT",
            }
            req_role = role_map.get(target_ws)
            if req_role not in user["roles"]:
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "Workspace Switch Denied",
                        f"Tài khoản '{username}' không sở hữu quyền '{req_role}' để chuyển sang góc '{target_ws}'.",
                        "WORKSPACE_ROLE_MISSING",
                    ),
                    "application/problem+json",
                )
                return

            old_ws = user["active_scope"]
            user["active_scope"] = target_ws
            MOCK_DB.workspace_switch_logs.insert(
                0,
                {
                    "id": len(MOCK_DB.workspace_switch_logs) + 101,
                    "session_id": "SES-WEB-9981",
                    "username": username,
                    "from_workspace": old_ws,
                    "to_workspace": target_ws,
                    "issued_context_token_jti": f"ctx-jwt-{uuid.uuid4().hex[:8]}",
                    "switched_at": utc_now(),
                },
            )
            MOCK_DB.append_worm_log(
                actor_user_id=user["user_id"],
                actor_role=target_ws,
                acr_level=user["current_acr"],
                subsystem_code="PH1_AUTH",
                use_case_code="UC-04",
                action_type="WORKSPACE_SWITCH",
                target_table="workspace_switch_logs",
                target_record_id=username,
                after_state={"from_workspace": old_ws, "to_workspace": target_ws},
            )
            self._send_json(
                200,
                {
                    **user,
                    "access_token": f"eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.{username}.{target_ws}.{user['current_acr']}",
                },
            )
            return

        if self.path == "/api/auth/step-up/s3":
            username = payload.get("username", "gv_kiem_pho_ht_01")
            method = payload.get("method", "SOFT_HSM_S3")
            action_ctx = payload.get("action_context", "GRADE_LOCK_S3")
            target_acr = payload.get("target_acr", "S3")
            user = MOCK_DB.users.get(username, MOCK_DB.users["gv_kiem_pho_ht_01"])
            user["current_acr"] = target_acr
            sig = f"{target_acr}-{method}-{hashlib.sha256(f'{username}:{action_ctx}:{utc_now()}'.encode()).hexdigest()[:16].upper()}"
            MOCK_DB.append_worm_log(
                actor_user_id=user["user_id"],
                actor_role=user["active_scope"],
                acr_level=target_acr,
                subsystem_code="PH1_AUTH",
                use_case_code="UC-02",
                action_type=f"STEP_UP_{target_acr}_VERIFIED",
                target_table="step_up_challenges",
                target_record_id=username,
                after_state={"method": method, "action_context": action_ctx, "signature": sig},
            )
            self._send_json(
                200,
                {
                    "current_acr": target_acr,
                    "s3_signature": sig,
                    "step_up_s3_expires_at": (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat(),
                },
            )
            return

        if self.path == "/api/v1/grades/calculate":
            result = calculate_grade(payload)
            self._send_json(200, result)
            return

        if self.path.startswith("/api/v1/grades/approvals/") and self.path.endswith("/sign"):
            parts = self.path.strip("/").split("/")
            approval_id = parts[-2]
            acr = self.headers.get("X-Auth-ACR", "S1")
            status, body = sign_approval_s3(approval_id, acr)
            ctype = "application/json" if status == 200 else "application/problem+json"
            self._send_json(status, body, ctype)
            return

        if self.path == "/api/v1/board/appeals/approve":
            acr = self.headers.get("X-Auth-ACR", "S2")
            checker_id = payload.get("checker_id", "22222222-3333-4444-5555-666666666602")
            appeal_id = payload.get("appeal_id", "GA-2026-089")
            if acr != "S3":
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "Step-Up S3 Required",
                        "Phê duyệt mở khóa sửa điểm (SCR-BRD-04 / UC-BRD-06) bắt buộc xác thực chữ ký số mức ACR=S3 (Soft-HSM / FIDO2).",
                        "STEP_UP_S3_REQUIRED",
                    ),
                    "application/problem+json",
                )
                return

            appeal = next((a for a in MOCK_DB.grade_appeals if a["appeal_code"] == appeal_id), MOCK_DB.grade_appeals[0])
            if appeal["maker_id"] == checker_id:
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "SoD-02 Maker-Checker Violation",
                        "Vi phạm nguyên tắc Phân tách nhiệm vụ SoD-02 (CHECK maker_id != checker_id): Người tạo đơn (Maker) không được tự phê duyệt (Checker) đơn của chính mình!",
                        "SOD_02_MAKER_EQUALS_CHECKER",
                    ),
                    "application/problem+json",
                )
                return

            appeal["status"] = "APPROVED"
            appeal["checker_id"] = checker_id
            appeal["checker_s3_sig"] = f"SIG-CHECKER-S3-{uuid.uuid4().hex[:10].upper()}"
            appeal["unlock_expires_at"] = (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat()

            for stu in MOCK_DB.grade_sheets["12A1"]["students"]:
                if stu["student_code"] == appeal["student_code"]:
                    stu["status"] = "UNLOCKED_FOR_EDIT"

            worm_rec = MOCK_DB.append_worm_log(
                actor_user_id=checker_id,
                actor_role="BOARD",
                acr_level="S3",
                subsystem_code="PH4_EXAM",
                use_case_code="UC-BRD-06",
                action_type="UNLOCK_MAKER_CHECKER_24H",
                target_table="grade_appeals",
                target_record_id=appeal_id,
                after_state={
                    "maker_sig": appeal["maker_s3_sig"],
                    "checker_sig": appeal["checker_s3_sig"],
                    "window_hours": 24,
                },
            )
            self._send_json(200, {"appeal": appeal, "worm_audit_entry": worm_rec})
            return

        if self.path.startswith("/api/v1/student/assignments/") and self.path.endswith("/submit"):
            asn = MOCK_DB.assignments[0]
            if asn["current_attempts"] >= asn["max_attempts"]:
                self._send_json(
                    400,
                    make_problem_detail(
                        400,
                        "Max Attempts Exceeded",
                        f"Đã hết số lượt nộp bài cho phép ({asn['current_attempts']}/{asn['max_attempts']})! (SCR-STU-04 / Hình 9 Bước 7)",
                        "MAX_ATTEMPTS_EXCEEDED",
                    ),
                    "application/problem+json",
                )
                return

            asn["current_attempts"] += 1
            file_name = payload.get("file_name", f"NguyenHaiAn_12A1_TichPhan_v{asn['current_attempts']}.pdf")
            file_hash = hashlib.sha256(f"{file_name}:{utc_now()}".encode("utf-8")).hexdigest()
            sub = {
                "attempt_number": asn["current_attempts"],
                "file_name": file_name,
                "file_hash": file_hash,
                "submitted_at": utc_now(),
                "is_late": True,
                "late_minutes": 30,
                "penalty_percent": 10.0,
                "raw_score": 9.0,
                "final_score": 8.1,
                "teacher_feedback": "Đã ghi nhận nộp bài mới lên MinIO/S3 kèm SHA-256.",
            }
            asn["last_submission"] = sub
            self._send_json(
                200,
                {
                    "message": "Nộp bài thành công! (Ghi nhận nộp muộn 30 phút, trừ 10% điểm theo Hình 9 Bước 12)",
                    "submission": sub,
                    "current_attempts": asn["current_attempts"],
                    "max_attempts": asn["max_attempts"],
                },
            )
            return

        self._send_json(404, make_problem_detail(404, "Not Found", self.path, "NOT_FOUND"), "application/problem+json")

    def do_PUT(self):
        payload = self._read_json_body()
        if payload is None:
            return

        if self.path.startswith("/api/v1/classes/") and self.path.endswith("/grades"):
            parts = self.path.strip("/").split("/")
            class_id = parts[-2]
            scope = self.headers.get("X-Workspace-Context", "TEACHER")
            if scope == "ADMIN":
                self._send_json(
                    403,
                    make_problem_detail(
                        403,
                        "SoD-01 Admin Grade Isolation",
                        "SOD_01_VIOLATION: Quản trị viên hệ thống (ADMIN) bị cách ly hoàn toàn khỏi dữ liệu điểm số!",
                        "SOD_01_ADMIN_ISOLATION",
                    ),
                    "application/problem+json",
                )
                return

            acr = self.headers.get("X-Auth-ACR", "S1")
            assigned = self.headers.get("X-Assigned-Classes", "")
            ok, err = verify_unit_scope_and_acr(class_id, assigned, acr)
            if not ok:
                self._send_json(403, err, "application/problem+json")
                return
            payload["class_id"] = class_id
            self._send_json(200, calculate_grade(payload))
            return

        self._send_json(404, make_problem_detail(404, "Not Found", self.path, "NOT_FOUND"), "application/problem+json")


def main():
    parser = argparse.ArgumentParser(description="AuthShield-LMS OpenAPI Contract Mocker V2.1 (28 Screens & 6 Subsystems)")
    parser.add_argument("--spec", default="api/openapi.yaml", help="Path to OpenAPI YAML")
    parser.add_argument("--golden", default="docs/spec/golden/grade_calculation_golden.csv", help="Path to Golden CSV")
    parser.add_argument("--validate", action="store_true", help="Validate contract and golden dataset")
    parser.add_argument("--serve", action="store_true", help="Run HTTP mock server")
    parser.add_argument("--port", type=int, default=18080, help="Port for mock server")
    args = parser.parse_args()

    spec_path = (REPO_ROOT / args.spec).resolve()
    golden_path = (REPO_ROOT / args.golden).resolve()

    if args.validate:
        sys.exit(validate_contract_and_golden(spec_path, golden_path))

    if args.serve:
        server = HTTPServer(("0.0.0.0", args.port), ContractMockHandler)
        print(f"AuthShield-LMS Contract Mocker (28 Screens) listening on http://127.0.0.1:{args.port}")
        server.serve_forever()


if __name__ == "__main__":
    main()
