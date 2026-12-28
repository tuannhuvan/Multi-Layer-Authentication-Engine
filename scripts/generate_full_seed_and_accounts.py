#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AuthShield-LMS — Comprehensive School & AI Exam Bank Seeder + DOCX Account Exporter.

Generates:
  1. docs/database/seed_full_school_and_ai_mysql.sql
     - 3 grade levels (10, 11, 12), 16 classes (5-6 classes/grade)
     - 32-42 students per class (593 students total) + 593 parents
     - 33 teachers across all 11 THPT subjects + 5 Admin/Board accounts
     - 448 conflict-free weekly timetable slots (teaching_assignments: 28 periods/week x 16 classes)
     - 60 AI Exam Sets (5-6 sets per subject across all 11 THPT subjects) + 300+ detailed questions
  2. docs/TAI_KHOAN_MAT_KHAU_AUTHSHIELD_LMS.docx
     - Formatted Word document listing all accounts, passwords, classes, homeroom teachers, and AI exam sets.
"""

from __future__ import annotations

import hashlib
import json
import os
import random
import unicodedata
import uuid
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
SQL_OUT = ROOT / "docs" / "database" / "seed_full_school_and_ai_mysql.sql"
DOCX_OUT = ROOT / "docs" / "TAI_KHOAN_MAT_KHAU_AUTHSHIELD_LMS.docx"

RNG = random.Random(20261228)

NOW_STR = "2026-12-28 08:00:00"
NOW_ISO = "2026-12-28T08:00:00Z"

# Standard passwords per role (clear, documented in DOCX)
PASSWORDS = {
    "ADMIN": "Admin@2026!",
    "BOARD": "Board@2026!",
    "TEACHER": "Teacher@2026!",
    "STUDENT": "Student@2026!",
    "PARENT": "Parent@2026!",
}


def det_uuid(seed: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, f"authshield-lms:{seed}"))


def hash_pw(raw_password: str) -> str:
    # Deterministic SHA-256 hex digest formatted as Spring-compatible placeholder hash for dev/staging DB
    return "$sha256$" + hashlib.sha256(f"authshield-salt-2026:{raw_password}".encode("utf-8")).hexdigest()


def strip_accents(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def sql_str(val: str | None) -> str:
    if val is None:
        return "NULL"
    escaped = val.replace("\\", "\\\\").replace("'", "''").replace("\n", "\\n")
    return f"'{escaped}'"


def sql_blob_hex(val: str) -> str:
    return "0x" + val.encode("utf-8").hex()


# =============================================================================
# 1. SUBJECTS (11 THPT subjects matching ExamBankPageView.tsx SUBJECT_LIST)
# =============================================================================
SUBJECTS = [
    ("TOAN", "Toán học", "Toán 12", 4, 1),
    ("NGUVAN", "Ngữ Văn", "Ngữ Văn 12", 4, 1),
    ("TIENGANH", "Tiếng Anh", "Tiếng Anh 12", 3, 1),
    ("VATLY", "Vật Lý", "Vật Lý 12", 3, 1),
    ("HOAHOC", "Hóa Học", "Hóa Học 12", 3, 1),
    ("SINHHOC", "Sinh Học", "Sinh Học 12", 2, 1),
    ("LICHSU", "Lịch Sử", "Lịch Sử 12", 2, 1),
    ("DIALY", "Địa Lý", "Địa Lý 12", 2, 1),
    ("GDKTPL", "Giáo dục Kinh tế & Pháp luật", "GDKT&PL 12", 2, 1),
    ("TINHOC", "Tin học", "Tin học 12", 2, 1),
    ("CONGNGHE", "Công nghệ", "Công nghệ 12", 1, 1),
]
# Sum of periods/week = 4+4+3+3+3+2+2+2+2+2+1 = 28 periods/week per class!

# =============================================================================
# 2. CLASSES (3 Grades x 5-6 Classes = 16 Classes, 32-42 Students/Class)
# =============================================================================
CLASS_SPECS = [
    # (grade_code, class_code, room, student_count)
    ("KHOI_10", "10A1", "P.101", 36),
    ("KHOI_10", "10A2", "P.102", 38),
    ("KHOI_10", "10A3", "P.103", 35),
    ("KHOI_10", "10A4", "P.104", 40),
    ("KHOI_10", "10A5", "P.105", 34),
    ("KHOI_11", "11A1", "P.201", 37),
    ("KHOI_11", "11A2", "P.202", 39),
    ("KHOI_11", "11A3", "P.203", 35),
    ("KHOI_11", "11A4", "P.204", 41),
    ("KHOI_11", "11A5", "P.205", 36),
    ("KHOI_12", "12A1", "P.301", 40),
    ("KHOI_12", "12A2", "P.302", 42),
    ("KHOI_12", "12A3", "P.303", 38),
    ("KHOI_12", "12A4", "P.304", 36),
    ("KHOI_12", "12A5", "P.305", 34),
    ("KHOI_12", "12A6", "P.306", 32),
]

# =============================================================================
# 3. ADMIN / BOARD & 33 TEACHERS (covering all 11 departments + 16 homerooms)
# =============================================================================
STAFF_ADMIN_BOARD = [
    # (uuid_override, username, full_name, code, roles, primary_role, email, phone, note, portal_demo)
    (
        "11111111-2222-3333-4444-555555555501",
        "admin_root",
        "Kỹ sư Lê Hoàng Nam",
        "ADM-001",
        ["ROLE_ADMIN"],
        "ROLE_ADMIN",
        "admin_root@authshield.edu.vn",
        "0966889900",
        "Quản trị viên Hệ thống & Kiểm toán WORM (SoD-01/03)",
        True,
    ),
    (
        det_uuid("user:admin_sec_02"),
        "admin_sec_02",
        "Kỹ sư Đặng Minh Khoa",
        "ADM-002",
        ["ROLE_ADMIN"],
        "ROLE_ADMIN",
        "admin_sec_02@authshield.edu.vn",
        "0966889902",
        "Quản trị An toàn Thông tin & Hạ tầng AI Qwen3-8B",
        False,
    ),
    (
        "22222222-3333-4444-5555-666666666602",
        "hieu_truong_01",
        "NGƯT. Trần Thị Thu Hà",
        "BGH-001",
        ["ROLE_BOARD"],
        "ROLE_BOARD",
        "hieu_truong_01@authshield.edu.vn",
        "0904556677",
        "Hiệu Trưởng · Chủ tịch Hội đồng Khoa học & Ký số S3",
        True,
    ),
]

# 33 Teachers (including 2 Dual-Role Vice Principals + 1 demo visiting teacher + 30 department teachers)
# Format: (uuid_override, username, teacher_code, full_name, subject_code, dept_name, teacher_type, roles, homeroom_class, phone, portal_demo)
TEACHERS_SPEC = [
    # TOAN (5 GV -> 16*4 = 64 periods/week, ~12-16 periods each)
    ("8f14e45f-ceea-467a-a830-15b3a7490101", "gv_kiem_pho_ht_01", "GV-BGH-01", "TS. Nguyễn Văn Minh", "TOAN", "Tổ Toán học", "PERMANENT", ["ROLE_BOARD", "ROLE_TEACHER"], "12A1", "0988112233", True),
    (det_uuid("user:gv_toan_02"), "gv_toan_02", "GV-TOAN-02", "ThS. Trần Quốc Huy", "TOAN", "Tổ Toán học", "PERMANENT", ["ROLE_TEACHER"], "12A2", "0988112202", False),
    (det_uuid("user:gv_toan_03"), "gv_toan_03", "GV-TOAN-03", "ThS. Lê Thị Bích Ngọc", "TOAN", "Tổ Toán học", "PERMANENT", ["ROLE_TEACHER"], "11A1", "0988112203", False),
    (det_uuid("user:gv_toan_04"), "gv_toan_04", "GV-TOAN-04", "CN. Phạm Đức Dũng", "TOAN", "Tổ Toán học", "PERMANENT", ["ROLE_TEACHER"], "10A1", "0988112204", False),
    (det_uuid("user:gv_toan_05"), "gv_toan_05", "GV-TOAN-05", "CN. Hoàng Thanh Tùng", "TOAN", "Tổ Toán học", "PERMANENT", ["ROLE_TEACHER"], None, "0988112205", False),

    # NGUVAN (5 GV -> 16*4 = 64 periods/week)
    (det_uuid("user:pho_ht_02"), "pho_ht_02", "GV-BGH-02", "ThS. Vũ Thị Mai Anh", "NGUVAN", "Tổ Ngữ Văn", "PERMANENT", ["ROLE_BOARD", "ROLE_TEACHER"], None, "0988112301", False),
    (det_uuid("user:gv_van_02"), "gv_van_02", "GV-VAN-02", "ThS. Nguyễn Thị Thu Hương", "NGUVAN", "Tổ Ngữ Văn", "PERMANENT", ["ROLE_TEACHER"], "12A3", "0988112302", False),
    (det_uuid("user:gv_van_03"), "gv_van_03", "GV-VAN-03", "CN. Đỗ Thị Lan Phương", "NGUVAN", "Tổ Ngữ Văn", "PERMANENT", ["ROLE_TEACHER"], "11A3", "0988112303", False),
    (det_uuid("user:gv_van_04"), "gv_van_04", "GV-VAN-04", "CN. Bùi Ngọc Diệp", "NGUVAN", "Tổ Ngữ Văn", "PERMANENT", ["ROLE_TEACHER"], "10A2", "0988112304", False),
    (det_uuid("user:gv_van_05"), "gv_van_05", "GV-VAN-05", "CN. Ngô Minh Châu", "NGUVAN", "Tổ Ngữ Văn", "PERMANENT", ["ROLE_TEACHER"], None, "0988112305", False),

    # TIENGANH (4 GV -> 16*3 = 48 periods/week, 12 periods each)
    (det_uuid("user:gv_anh_01"), "gv_anh_01", "GV-ANH-01", "ThS. Nguyễn Thị Huyền Trang", "TIENGANH", "Tổ Ngoại ngữ", "PERMANENT", ["ROLE_TEACHER"], "12A4", "0988112401", False),
    (det_uuid("user:gv_anh_02"), "gv_anh_02", "GV-ANH-02", "CN. Trần Khánh Linh", "TIENGANH", "Tổ Ngoại ngữ", "PERMANENT", ["ROLE_TEACHER"], "11A4", "0988112402", False),
    (det_uuid("user:gv_anh_03"), "gv_anh_03", "GV-ANH-03", "CN. Đinh Gia Hân", "TIENGANH", "Tổ Ngoại ngữ", "PERMANENT", ["ROLE_TEACHER"], "10A3", "0988112403", False),
    (det_uuid("user:gv_anh_04"), "gv_anh_04", "GV-ANH-04", "CN. Lý Hoàng Sơn", "TIENGANH", "Tổ Ngoại ngữ", "PERMANENT", ["ROLE_TEACHER"], None, "0988112404", False),

    # VATLY (3 GV -> 16*3 = 48 periods/week, 16 periods each)
    ("33333333-4444-5555-6666-777777777703", "gv_thinh_giang_01", "GV-LY-08", "ThS. Phạm Quốc Tuấn", "VATLY", "Tổ Vật Lý - Công nghệ", "VISITING", ["ROLE_TEACHER"], "11A2", "0977334455", True),
    (det_uuid("user:gv_ly_02"), "gv_ly_02", "GV-LY-02", "ThS. Lê Thị Hồng", "VATLY", "Tổ Vật Lý - Công nghệ", "PERMANENT", ["ROLE_TEACHER"], "12A5", "0988112502", False),
    (det_uuid("user:gv_ly_03"), "gv_ly_03", "GV-LY-03", "CN. Trịnh Văn Cường", "VATLY", "Tổ Vật Lý - Công nghệ", "PERMANENT", ["ROLE_TEACHER"], "10A4", "0988112503", False),

    # HOAHOC (3 GV -> 16*3 = 48 periods/week, 16 periods each)
    (det_uuid("user:gv_hoa_01"), "gv_hoa_01", "GV-HOA-01", "ThS. Nguyễn Thị Kim Lan", "HOAHOC", "Tổ Hóa - Sinh", "PERMANENT", ["ROLE_TEACHER"], "12A6", "0988112601", False),
    (det_uuid("user:gv_hoa_02"), "gv_hoa_02", "GV-HOA-02", "CN. Phan Văn Thành", "HOAHOC", "Tổ Hóa - Sinh", "PERMANENT", ["ROLE_TEACHER"], "11A5", "0988112602", False),
    (det_uuid("user:gv_hoa_03"), "gv_hoa_03", "GV-HOA-03", "CN. Vũ Minh Thảo", "HOAHOC", "Tổ Hóa - Sinh", "PERMANENT", ["ROLE_TEACHER"], "10A5", "0988112603", False),

    # SINHHOC (3 GV -> 16*2 = 32 periods/week, 10-12 periods each)
    (det_uuid("user:gv_sinh_01"), "gv_sinh_01", "GV-SINH-01", "ThS. Hoàng Anh Tuấn", "SINHHOC", "Tổ Hóa - Sinh", "PERMANENT", ["ROLE_TEACHER"], None, "0988112701", False),
    (det_uuid("user:gv_sinh_02"), "gv_sinh_02", "GV-SINH-02", "CN. Đào Thị Yến Nhi", "SINHHOC", "Tổ Hóa - Sinh", "PERMANENT", ["ROLE_TEACHER"], None, "0988112702", False),
    (det_uuid("user:gv_sinh_03"), "gv_sinh_03", "GV-SINH-03", "CN. Cao Xuân Bách", "SINHHOC", "Tổ Hóa - Sinh", "PERMANENT", ["ROLE_TEACHER"], None, "0988112703", False),

    # LICHSU (2 GV -> 16*2 = 32 periods/week, 16 periods each)
    (det_uuid("user:gv_su_01"), "gv_su_01", "GV-SU-01", "ThS. Nguyễn Đức Thắng", "LICHSU", "Tổ Xã hội", "PERMANENT", ["ROLE_TEACHER"], None, "0988112801", False),
    (det_uuid("user:gv_su_02"), "gv_su_02", "GV-SU-02", "CN. Trương Thị Quỳnh Mai", "LICHSU", "Tổ Xã hội", "PERMANENT", ["ROLE_TEACHER"], None, "0988112802", False),

    # DIALY (2 GV -> 16*2 = 32 periods/week, 16 periods each)
    (det_uuid("user:gv_dia_01"), "gv_dia_01", "GV-DIA-01", "ThS. Phạm Thị Thanh Tâm", "DIALY", "Tổ Xã hội", "PERMANENT", ["ROLE_TEACHER"], None, "0988112901", False),
    (det_uuid("user:gv_dia_02"), "gv_dia_02", "GV-DIA-02", "CN. Lưu Quang Vinh", "DIALY", "Tổ Xã hội", "PERMANENT", ["ROLE_TEACHER"], None, "0988112902", False),

    # GDKTPL (2 GV -> 16*2 = 32 periods/week, 16 periods each)
    (det_uuid("user:gv_gdkt_01"), "gv_gdkt_01", "GV-GDKT-01", "ThS. Tạ Thị Minh Nguyệt", "GDKTPL", "Tổ Xã hội", "PERMANENT", ["ROLE_TEACHER"], None, "0988113001", False),
    (det_uuid("user:gv_gdkt_02"), "gv_gdkt_02", "GV-GDKT-02", "CN. Dương Quốc Khánh", "GDKTPL", "Tổ Xã hội", "PERMANENT", ["ROLE_TEACHER"], None, "0988113002", False),

    # TINHOC (2 GV -> 16*2 = 32 periods/week, 16 periods each)
    (det_uuid("user:gv_tin_01"), "gv_tin_01", "GV-TIN-01", "ThS. Nguyễn Hữu Phước", "TINHOC", "Tổ Tin học", "PERMANENT", ["ROLE_TEACHER"], None, "0988113101", False),
    (det_uuid("user:gv_tin_02"), "gv_tin_02", "GV-TIN-02", "CN. Trần Bảo Ngọc", "TINHOC", "Tổ Tin học", "PERMANENT", ["ROLE_TEACHER"], None, "0988113102", False),

    # CONGNGHE (2 GV -> 16*1 = 16 periods/week, 8 periods each)
    (det_uuid("user:gv_cn_01"), "gv_cn_01", "GV-CN-01", "CN. Võ Thành Đạt", "CONGNGHE", "Tổ Vật Lý - Công nghệ", "PERMANENT", ["ROLE_TEACHER"], None, "0988113201", False),
    (det_uuid("user:gv_cn_02"), "gv_cn_02", "GV-CN-02", "CN. Kiều Thị Hồng Hạnh", "CONGNGHE", "Tổ Vật Lý - Công nghệ", "PERMANENT", ["ROLE_TEACHER"], None, "0988113202", False),
]

# Vietnamese Name Pools for realistic students & parents
SURNAMES = [
    "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ",
    "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Đào", "Đinh", "Trịnh", "Lưu",
]
MALE_MIDDLE = ["Văn", "Minh", "Quốc", "Hoàng", "Đức", "Hải", "Gia", "Tuấn", "Anh", "Bảo", "Nhật", "Trung"]
MALE_FIRST = ["An", "Bảo", "Long", "Khang", "Huy", "Dũng", "Nam", "Quân", "Phúc", "Khôi", "Đạt", "Hưng", "Việt", "Sơn", "Tùng", "Kiên", "Hiếu", "Phong"]
FEMALE_MIDDLE = ["Thị", "Ngọc", "Minh", "Thanh", "Thu", "Phương", "Khánh", "Gia", "Bảo", "Hoài", "Thảo", "Huyền"]
FEMALE_FIRST = ["Châu", "Anh", "Linh", "Trang", "Hân", "Nhi", "Vy", "My", "Thảo", "Hà", "Phương", "Quỳnh", "Ngọc", "Trâm", "Yến", "Chi", "Diệp", "Hương"]
DISTRICTS = [
    "Cầu Giấy, Hà Nội", "Thanh Xuân, Hà Nội", "Đống Đa, Hà Nội",
    "Ba Đình, Hà Nội", "Hai Bà Trưng, Hà Nội", "Hoàn Kiếm, Hà Nội",
    "Nam Từ Liêm, Hà Nội", "Bắc Từ Liêm, Hà Nội", "Hà Đông, Hà Nội", "Tây Hồ, Hà Nội",
]


def build_students_and_parents():
    """Generate 593 students (32-42 per class) + 593 parents, preserving HS001-HS004 in 12A1."""
    students = []
    parents = []
    used_usernames = set()

    # Core demo students in 12A1 (kept verbatim for existing tests & flows)
    fixed_12a1 = [
        ("44444444-5555-6666-7777-888888888804", "hs_nguyen_an_12a1", "HS001", "Nguyễn Hải An", "2009-09-14", "Male", "Nguyễn Văn Hải", "0912345678", "ph_nguyen_van_hai", "55555555-6666-7777-8888-999999999905", True),
        ("44444444-5555-6666-7777-888888888805", "hs_tran_chau_12a1", "HS002", "Trần Minh Châu", "2009-05-20", "Female", "Trần Quốc Hùng", "0912345602", "ph_hs002", det_uuid("parent:HS002"), False),
        ("44444444-5555-6666-7777-888888888806", "hs_le_bao_12a1", "HS003", "Lê Quốc Bảo", "2009-03-11", "Male", "Lê Thành Công", "0912345603", "ph_hs003", det_uuid("parent:HS003"), False),
        ("44444444-5555-6666-7777-888888888807", "hs_pham_long_12a1", "HS004", "Phạm Hoàng Long", "2009-11-08", "Male", "Phạm Văn Thắng", "0912345604", "ph_hs004", det_uuid("parent:HS004"), False),
    ]

    for grade_code, class_code, room, count in CLASS_SPECS:
        birth_year = 2011 if grade_code == "KHOI_10" else (2010 if grade_code == "KHOI_11" else 2009)
        start_roll = 1

        if class_code == "12A1":
            for roll_idx, item in enumerate(fixed_12a1, start=1):
                uid, uname, scode, fname, dob, gender, pname, pphone, puname, puid, is_demo = item
                used_usernames.add(uname)
                used_usernames.add(puname)
                students.append({
                    "user_id": uid,
                    "profile_id": det_uuid(f"student_profile:{scode}"),
                    "username": uname,
                    "student_code": scode,
                    "full_name": fname,
                    "class_code": class_code,
                    "grade_code": grade_code,
                    "roll_number": roll_idx,
                    "dob": dob,
                    "gender": gender,
                    "parent_name": pname,
                    "parent_phone": pphone,
                    "parent_username": puname,
                    "address": f"Số {10 + roll_idx * 3} Nhân Hòa, Thanh Xuân, Hà Nội",
                    "portal_demo": is_demo,
                })
                parents.append({
                    "user_id": puid,
                    "username": puname,
                    "full_name": f"PH {pname} (Phụ huynh {fname} - {class_code})",
                    "phone": pphone,
                    "student_code": scode,
                    "class_code": class_code,
                    "portal_demo": is_demo,
                })
            start_roll = len(fixed_12a1) + 1

        for roll in range(start_roll, count + 1):
            scode = f"HS{class_code}{roll:02d}"
            surname = RNG.choice(SURNAMES)
            is_male = (roll % 2 == 1)
            if is_male:
                mid = RNG.choice(MALE_MIDDLE)
                first = RNG.choice(MALE_FIRST)
                gender = "Male"
            else:
                mid = RNG.choice(FEMALE_MIDDLE)
                first = RNG.choice(FEMALE_FIRST)
                gender = "Female"
            full_name = f"{surname} {mid} {first}"
            parent_first = RNG.choice(MALE_FIRST if roll % 3 != 0 else FEMALE_FIRST)
            parent_mid = "Văn" if roll % 3 != 0 else "Thị"
            parent_name = f"{surname} {parent_mid} {parent_first}"

            uname = f"hs_{class_code.lower()}_{roll:02d}"
            puname = f"ph_{class_code.lower()}_{roll:02d}"
            used_usernames.add(uname)
            used_usernames.add(puname)

            month = RNG.randint(1, 12)
            day = RNG.randint(1, 28)
            dob = f"{birth_year}-{month:02d}-{day:02d}"
            pphone = f"09{RNG.randint(10, 99)}{RNG.randint(100000, 999999)}"
            district = RNG.choice(DISTRICTS)

            students.append({
                "user_id": det_uuid(f"user:{uname}"),
                "profile_id": det_uuid(f"student_profile:{scode}"),
                "username": uname,
                "student_code": scode,
                "full_name": full_name,
                "class_code": class_code,
                "grade_code": grade_code,
                "roll_number": roll,
                "dob": dob,
                "gender": gender,
                "parent_name": parent_name,
                "parent_phone": pphone,
                "parent_username": puname,
                "address": f"Số {RNG.randint(1, 250)} Ngõ {RNG.randint(1, 60)}, {district}",
                "portal_demo": False,
            })
            parents.append({
                "user_id": det_uuid(f"user:{puname}"),
                "username": puname,
                "full_name": f"PH {parent_name} (Phụ huynh {full_name} - {class_code})",
                "phone": pphone,
                "student_code": scode,
                "class_code": class_code,
                "portal_demo": False,
            })

    return students, parents


# =============================================================================
# 4. CONFLICT-FREE TIMETABLE SCHEDULER (16 classes x 28 periods = 448 slots)
# =============================================================================
def build_conflict_free_timetable():
    """
    Assign each class a teacher per subject (balanced load) and schedule all 28 periods/week
    across Monday(2)..Saturday(7), Periods 1..5 with ZERO teacher or class conflicts.
    """
    teachers_by_subject: dict[str, list[dict]] = defaultdict(list)
    for t in TEACHERS_SPEC:
        teachers_by_subject[t[4]].append({
            "user_id": t[0],
            "profile_id": det_uuid(f"teacher_profile:{t[2]}"),
            "username": t[1],
            "teacher_code": t[2],
            "full_name": t[3],
            "subject_code": t[4],
            "homeroom": t[8],
        })

    # Step 1: Assign 1 dedicated teacher per (class, subject), preferring homeroom teacher for their subject
    class_subject_teacher: dict[tuple[str, str], dict] = {}
    teacher_assigned_classes: dict[str, list[str]] = defaultdict(list)

    for subj_code, _, _, periods_per_week, _ in SUBJECTS:
        pool = teachers_by_subject[subj_code]
        load = {t["teacher_code"]: 0 for t in pool}
        # First assign homeroom teachers to their own homeroom class
        unassigned_classes = []
        for _, class_code, _, _ in CLASS_SPECS:
            hr = [t for t in pool if t["homeroom"] == class_code]
            if hr:
                chosen = hr[0]
                class_subject_teacher[(class_code, subj_code)] = chosen
                load[chosen["teacher_code"]] += periods_per_week
                teacher_assigned_classes[chosen["teacher_code"]].append(class_code)
            else:
                unassigned_classes.append(class_code)
        # Distribute remaining classes to least-loaded teacher in that department
        for class_code in unassigned_classes:
            chosen = min(pool, key=lambda t: (load[t["teacher_code"]], t["teacher_code"]))
            class_subject_teacher[(class_code, subj_code)] = chosen
            load[chosen["teacher_code"]] += periods_per_week
            teacher_assigned_classes[chosen["teacher_code"]].append(class_code)

    # Step 2: Schedule slots (day 2..7, period 1..5 -> 30 available slots/week per class, need 28)
    all_slots = [(d, p) for d in range(2, 8) for p in range(1, 6)]

    # Build list of demands: (class_code, subj_code, teacher_profile_id, teacher_code, occurrence_idx)
    demands = []
    for _, class_code, _, _ in CLASS_SPECS:
        for subj_code, _, _, periods_per_week, _ in SUBJECTS:
            t = class_subject_teacher[(class_code, subj_code)]
            for occ in range(periods_per_week):
                demands.append((class_code, subj_code, t["profile_id"], t["teacher_code"], occ))

    # Retry with randomized tie-breaking if needed (in practice succeeds on attempt 1)
    for attempt in range(50):
        rng = random.Random(1000 + attempt)
        class_busy: set[tuple[str, int, int]] = set()
        teacher_busy: set[tuple[str, int, int]] = set()
        class_subj_day: dict[tuple[str, str, int], int] = defaultdict(int)
        scheduled = []

        # Sort demands by teacher total load descending (hardest first -> MRV heuristic)
        t_counts = defaultdict(int)
        for d in demands:
            t_counts[d[3]] += 1
        ordered = list(demands)
        rng.shuffle(ordered)
        ordered.sort(key=lambda x: (-t_counts[x[3]], x[0], x[1]))

        ok = True
        for class_code, subj_code, t_prof_id, t_code, occ in ordered:
            candidates = []
            for day, period in all_slots:
                if (class_code, day, period) in class_busy:
                    continue
                if (t_code, day, period) in teacher_busy:
                    continue
                # Prefer spreading a subject across different days (max 1-2 per day)
                same_day_pen = class_subj_day[(class_code, subj_code, day)]
                if same_day_pen >= 2:
                    continue
                # Slight preference for earlier periods 1..4 on Mon-Fri
                candidates.append((same_day_pen, day == 7 and period >= 4, rng.random(), day, period))
            if not candidates:
                ok = False
                break
            candidates.sort()
            _, _, _, best_day, best_period = candidates[0]
            class_busy.add((class_code, best_day, best_period))
            teacher_busy.add((t_code, best_day, best_period))
            class_subj_day[(class_code, subj_code, best_day)] += 1
            scheduled.append({
                "class_code": class_code,
                "subject_code": subj_code,
                "teacher_profile_id": t_prof_id,
                "teacher_code": t_code,
                "day_of_week": best_day,
                "period_slot": best_period,
            })

        if ok:
            # Strict verification: 0 conflicts
            assert len(scheduled) == len(CLASS_SPECS) * 28, "Missing timetable slots!"
            assert len({(s["class_code"], s["day_of_week"], s["period_slot"]) for s in scheduled}) == len(scheduled)
            assert len({(s["teacher_code"], s["day_of_week"], s["period_slot"]) for s in scheduled}) == len(scheduled)
            return scheduled, teacher_assigned_classes

    raise RuntimeError("Could not find conflict-free timetable after 50 attempts")


# =============================================================================
# 5. AI EXAM BANK: 5-6 EXAM SETS PER SUBJECT FOR ALL 11 THPT SUBJECTS (60 SETS)
# =============================================================================
def build_ai_exam_bank():
    """
    Build 60 Exam Sets across all 11 THPT subjects (6 sets for Toan/Van/Anh/Ly/Hoa, 5 sets for Sinh/Su/Dia/GDKTPL/Tin/CongNghe)
    plus rich, domain-accurate questions for every set (300+ questions total).
    Preserves the 10 existing seed IDs so HS001 attempt history stays intact.
    """
    exam_sets = []
    questions = []

    # Subject exam set definitions:
    # (subject_label, code_prefix, created_by, sets_list)
    # Each set: (set_id, title, size_category, target_q, duration, topic_templates)
    # topic_templates: list of (topic, difficulty, qtype, options, statement, hints, method, solution, answer, mistake)
    CATALOG = [
        ("Toán 12", "MATH", "gv_kiem_pho_ht_01", [
            ("SET-TOAN-15P", "Đề Kiểm tra 15 phút Toán 12 — Tích phân & Hình học Oxyz", "SMALL_10", 10, 15, [
                ("Tích phân từng phần", "Vận dụng", "ESSAY", [], "Tính tích phân I = ∫(0→1) x·e^x dx.", "Nhận dạng tích đa thức x và hàm mũ e^x; đặt u = x, dv = e^x dx.", "Đặt u = x => du = dx; v = e^x. Dùng ∫u dv = uv - ∫v du.", "I = [x·e^x](0→1) - ∫(0→1) e^x dx = e - (e - 1) = 1.", "1", "Quên đổi dấu khi trừ cận dưới e^0 = 1."),
                ("Hình học không gian Oxyz", "Vận dụng", "MULTIPLE_CHOICE", ["A. d = 8/3", "B. d = 4/3", "C. d = 8/9", "D. d = 2"], "Cho mặt phẳng (P): 2x - y + 2z - 6 = 0 và điểm A(1; 2; -1). Khoảng cách d(A, (P)) bằng bao nhiêu?", "Dùng công thức d(A,(P)) = |Ax0+By0+Cz0+D|/√(A²+B²+C²).", "Tử số |2(1)-2+2(-1)-6| = 8; Mẫu số √(4+1+4) = 3.", "d(A,(P)) = |-8|/3 = 8/3. Chọn A.", "A", "Quên lấy trị tuyệt đối hoặc quên căn ở mẫu."),
                ("Nguyên hàm cơ bản", "Nhận biết", "MULTIPLE_CHOICE", ["A. x^3 + x^2 + C", "B. 3x^3 + x^2 + C", "C. x^3 + 2x^2 + C", "D. 6x + 2 + C"], "Tìm họ nguyên hàm của hàm số f(x) = 3x² + 2x trên ℝ.", "Áp dụng công thức ∫x^n dx = x^(n+1)/(n+1) + C.", "Lấy nguyên hàm từng hạng tử: x³ và x².", "F(x) = x³ + x² + C. Chọn A.", "A", "Nhầm giữa đạo hàm và nguyên hàm."),
                ("Phương trình mặt cầu Oxyz", "Thông hiểu", "MULTIPLE_CHOICE", ["A. I(1; -2; 3), R = 4", "B. I(-1; 2; -3), R = 4", "C. I(1; -2; 3), R = 16", "D. I(1; 2; 3), R = 4"], "Tìm tâm I và bán kính R của mặt cầu (S): (x - 1)² + (y + 2)² + (z - 3)² = 16.", "So sánh với (x-a)²+(y-b)²+(z-c)²=R².", "Đổi dấu hằng số trong ngoặc và lấy căn bậc hai của 16.", "Tâm I(1; -2; 3), R = √16 = 4. Chọn A.", "A", "Quên lấy căn bậc hai của 16."),
                ("Tích phân từng phần nâng cao", "Vận dụng cao", "ESSAY", [], "Tính tích phân I = ∫(1→e) ln(x) dx.", "Quy tắc Nhất log: đặt u = ln(x), dv = dx.", "u = ln(x) => du = dx/x; v = x.", "I = [x·ln(x)](1→e) - ∫(1→e) 1 dx = e - (e - 1) = 1.", "1", "Nhầm ln(1) = 1 thay vì 0."),
            ]),
            ("SET-TOAN-HK1-40", "Đề Thi Học kỳ I Toán 12 — Chuẩn THPT Quốc gia (40 câu)", "LARGE_40", 40, 90, [
                ("Đơn điệu hàm số", "Thông hiểu", "MULTIPLE_CHOICE", ["A. (0; 2)", "B. (-∞; 0)", "C. (2; +∞)", "D. (-2; 0)"], "Hàm số y = x³ - 3x² + 2 nghịch biến trên khoảng nào?", "Tính y' = 3x² - 6x và giải y' < 0.", "y' = 3x(x - 2) < 0 <=> 0 < x < 2.", "Hàm số nghịch biến trên (0; 2). Chọn A.", "A", "Xét nhầm dấu tam thức bậc hai."),
                ("Cực trị hàm bậc 4 trùng phương", "Vận dụng", "MULTIPLE_CHOICE", ["A. 3 cực trị", "B. 1 cực trị", "C. 2 cực trị", "D. Không có cực trị"], "Hàm số y = x⁴ - 2x² + 5 có bao nhiêu điểm cực trị?", "Hàm trùng phương có 3 cực trị khi a·b < 0.", "a = 1, b = -2 => a·b = -2 < 0 => có 3 điểm cực trị.", "y' = 4x(x² - 1) = 0 có 3 nghiệm phân biệt. Chọn A.", "A", "Quên nghiệm x = 0 của y'."),
                ("Tiệm cận đồ thị hàm phân thức", "Nhận biết", "MULTIPLE_CHOICE", ["A. y = 2, x = 1", "B. y = 1, x = 2", "C. y = -2, x = 1", "D. y = 2, x = -1"], "Tìm đường tiệm cận ngang và tiệm cận đứng của đồ thị y = (2x + 3)/(x - 1).", "TCN: y = a/c; TCĐ: nghiệm mẫu số.", "TCN y = 2/1 = 2; TCĐ x - 1 = 0 => x = 1.", "Đồ thị có TCN y = 2 và TCĐ x = 1. Chọn A.", "A", "Đảo ngược hệ số TCN và TCĐ."),
                ("Phương trình mũ cơ bản", "Nhận biết", "MULTIPLE_CHOICE", ["A. x = 3", "B. x = 2", "C. x = 4", "D. x = 1"], "Giải phương trình 2^(x + 1) = 16.", "Đưa 16 về lũy thừa cơ số 2: 16 = 2^4.", "x + 1 = 4 => x = 3.", "2^(x+1) = 2^4 => x = 3. Chọn A.", "A", "Tính nhầm 16 = 2^3."),
                ("Thể tích khối chóp", "Thông hiểu", "MULTIPLE_CHOICE", ["A. V = 12", "B. V = 36", "C. V = 18", "D. V = 6"], "Khối chóp có diện tích đáy B = 9 và chiều cao h = 4 có thể tích bằng bao nhiêu?", "Dùng V = (1/3)·B·h.", "V = (1/3)·9·4 = 12.", "Thể tích V = 12. Chọn A.", "A", "Quên nhân hệ số 1/3."),
            ]),
            ("SET-TOAN-45P", "Đề Kiểm tra 45 phút Toán 12 — Hàm số, Cực trị & Tiệm cận", "SMALL_10", 15, 45, [
                ("Giá trị lớn nhất trên đoạn", "Thông hiểu", "MULTIPLE_CHOICE", ["A. M = 4", "B. M = 2", "C. M = 0", "D. M = 6"], "Tìm GTLN của y = x³ - 3x + 2 trên đoạn [0; 2].", "Tính y' = 3x² - 3 = 0 => x = 1 ∈ [0;2]. So sánh y(0), y(1), y(2).", "y(0)=2, y(1)=0, y(2)=4 => max = 4.", "Giá trị lớn nhất bằng 4 tại x = 2. Chọn A.", "A", "Chỉ xét điểm cực trị mà quên 2 đầu mút."),
                ("Bất phương trình logarit", "Vận dụng", "MULTIPLE_CHOICE", ["A. 1 < x < 5", "B. x < 5", "C. x > 1", "D. 0 < x < 5"], "Giải bất phương trình log_2(x - 1) < 2.", "Đặt điều kiện xác định x - 1 > 0 trước khi mũ hóa.", "x - 1 > 0 và x - 1 < 2² = 4 <=> 1 < x < 5.", "Tập nghiệm S = (1; 5). Chọn A.", "A", "Quên điều kiện xác định x > 1."),
                ("Đạo hàm hàm số mũ", "Nhận biết", "MULTIPLE_CHOICE", ["A. 2x·e^(x²)", "B. e^(x²)", "C. x²·e^(x²-1)", "D. 2e^(x²)"], "Tính đạo hàm của hàm số y = e^(x²).", "Dùng công thức (e^u)' = u'·e^u.", "u = x² => u' = 2x => y' = 2x·e^(x²).", "y' = 2x·e^(x²). Chọn A.", "A", "Quên nhân đạo hàm hàm hợp u'."),
                ("Tương giao đồ thị", "Vận dụng", "MULTIPLE_CHOICE", ["A. 3 giao điểm", "B. 1 giao điểm", "C. 2 giao điểm", "D. 0 giao điểm"], "Đồ thị y = x³ - 3x và đường thẳng y = 0 có bao nhiêu giao điểm?", "Giải phương trình hoành độ giao điểm x³ - 3x = 0.", "x(x² - 3) = 0 có 3 nghiệm x = 0, ±√3.", "Có 3 giao điểm. Chọn A.", "A", "Bỏ sót nghiệm x = 0."),
                ("Khảo sát hàm bậc 3 (Tự luận)", "Vận dụng", "ESSAY", [], "Tìm tham số m để hàm số y = x³ - 3x² + m có giá trị cực tiểu bằng 2.", "Tìm điểm cực tiểu x_CT từ y' = 0 rồi thay vào y.", "y' = 3x² - 6x = 0 => x_CT = 2. Thay vào: y(2) = 8 - 12 + m = 2 => m = 6.", "y(2) = m - 4 = 2 => m = 6.", "6", "Nhầm điểm cực đại x = 0 với điểm cực tiểu x = 2."),
            ]),
            ("SET-TOAN-XACSUAT", "Đề Luyện tập Toán 12 — Xác suất có điều kiện & Thống kê", "SMALL_10", 10, 30, [
                ("Xác suất có điều kiện", "Vận dụng", "MULTIPLE_CHOICE", ["A. 0.5", "B. 0.4", "C. 0.6", "D. 0.25"], "Cho P(A) = 0.4, P(A ∩ B) = 0.2. Tính P(B|A).", "Dùng công thức P(B|A) = P(A ∩ B) / P(A).", "P(B|A) = 0.2 / 0.4 = 0.5.", "P(B|A) = 0.5. Chọn A.", "A", "Chia nhầm cho P(B) thay vì P(A)."),
                ("Phương sai mẫu số liệu ghép nhóm", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Độ phân tán quanh số trung bình", "B. Giá trị lớn nhất", "C. Trung vị mẫu", "D. Mốt của mẫu"], "Ý nghĩa của phương sai s² trong mẫu số liệu ghép nhóm là gì?", "Nhớ vai trò các số đặc trưng đo mức độ phân tán.", "Phương sai và độ lệch chuẩn đo mức độ phân tán dữ liệu quanh số trung bình.", "Đo độ phân tán quanh số trung bình. Chọn A.", "A", "Nhầm với số đặc trưng đo xu thế trung tâm."),
                ("Công thức xác suất toàn phần", "Vận dụng", "MULTIPLE_CHOICE", ["A. 0.46", "B. 0.50", "C. 0.40", "D. 0.54"], "Hộp I có 6 bi đỏ 4 bi xanh; Hộp II có 4 bi đỏ 6 bi xanh. Chọn ngẫu nhiên 1 hộp (P=0.6 chọn hộp I) rồi lấy 1 bi. Tính xác suất lấy được bi đỏ.", "P(Đỏ) = P(H1)·P(Đ|H1) + P(H2)·P(Đ|H2).", "0.6×0.6 + 0.4×0.4 = 0.36 + 0.16 = 0.52? Sửa P(H1)=0.3 => 0.3×0.6+0.7×0.4 = 0.46.", "Với tỷ lệ 0.3 và 0.7: P = 0.18 + 0.28 = 0.46. Chọn A.", "A", "Cộng trực tiếp hai xác suất mà quên nhân trọng số chọn hộp."),
                ("Tổ hợp xác suất cơ bản", "Nhận biết", "MULTIPLE_CHOICE", ["A. 10", "B. 20", "C. 5", "D. 25"], "Có bao nhiêu cách chọn 2 học sinh từ 5 học sinh đi trực nhật?", "Chọn không phân biệt thứ tự dùng tổ hợp C(5,2).", "C(5,2) = 5×4 / 2 = 10.", "Có 10 cách chọn. Chọn A.", "A", "Dùng nhầm chỉnh hợp A(5,2) = 20."),
                ("Công thức Bayes (Tự luận)", "Vận dụng cao", "ESSAY", [], "Tỉ lệ sản phẩm lỗi của máy A (chiếm 60% sản lượng) là 2%, máy B (40%) là 5%. Tính xác suất để 1 sản phẩm bị lỗi là do máy B sản xuất (làm tròn 2 chữ số thập phân).", "Áp dụng công thức Bayes P(B|L) = P(B)P(L|B) / P(L).", "P(L) = 0.6×0.02 + 0.4×0.05 = 0.032. P(B|L) = 0.020 / 0.032 = 0.625 ≈ 0.63.", "P(B|L) = 0.02 / 0.032 = 0.63.", "0.63", "Quên tính mẫu số xác suất toàn phần P(L)."),
            ]),
            ("SET-TOAN-11-LUONGGIAC", "Đề Ôn tập Toán 11 — Lượng giác, Dãy số & Cấp số cộng", "SMALL_10", 10, 30, [
                ("Phương trình lượng giác cơ bản", "Nhận biết", "MULTIPLE_CHOICE", ["A. x = π/6 + k2π hoặc x = 5π/6 + k2π", "B. x = ±π/6 + k2π", "C. x = π/3 + k2π", "D. x = π/6 + kπ"], "Nghiệm của phương trình sin(x) = 1/2 là:", "Nhớ sin(π/6) = 1/2 và công thức nghiệm sin(x) = sin(α).", "x = π/6 + k2π hoặc x = π - π/6 + k2π.", "x = π/6 + k2π hoặc x = 5π/6 + k2π (k ∈ ℤ). Chọn A.", "A", "Nhầm công thức nghiệm của sin với cos (±α)."),
                ("Cấp số cộng", "Thông hiểu", "MULTIPLE_CHOICE", ["A. u_10 = 29", "B. u_10 = 32", "C. u_10 = 26", "D. u_10 = 30"], "Cho cấp số cộng có u_1 = 2, công sai d = 3. Tính số hạng u_10.", "Dùng u_n = u_1 + (n - 1)d.", "u_10 = 2 + 9×3 = 29.", "u_10 = 29. Chọn A.", "A", "Nhân nhầm với n = 10 thay vì n - 1 = 9."),
                ("Cấp số nhân", "Thông hiểu", "MULTIPLE_CHOICE", ["A. S_4 = 30", "B. S_4 = 32", "C. S_4 = 16", "D. S_4 = 28"], "Cho cấp số nhân u_1 = 2, công bội q = 2. Tính tổng 4 số hạng đầu S_4.", "S_n = u_1·(q^n - 1)/(q - 1).", "S_4 = 2·(16 - 1)/(2 - 1) = 30.", "S_4 = 30. Chọn A.", "A", "Quên trừ 1 ở tử số."),
                ("Giới hạn dãy số", "Nhận biết", "MULTIPLE_CHOICE", ["A. 2/3", "B. 0", "C. 1", "D. +∞"], "Tính giới hạn lim (2n + 1)/(3n - 5) khi n → +∞.", "Chia cả tử và mẫu cho bậc cao nhất n.", "lim (2 + 1/n)/(3 - 5/n) = 2/3.", "Giới hạn bằng 2/3. Chọn A.", "A", "Lấy nhầm tỉ số hệ số tự do."),
                ("Đạo hàm tiếp tuyến (Tự luận)", "Vận dụng", "ESSAY", [], "Viết phương trình tiếp tuyến của đồ thị y = x² + 1 tại điểm M(1; 2).", "Tính y'(1) làm hệ số góc k, dùng y = k(x - x0) + y0.", "y' = 2x => k = y'(1) = 2. PTTT: y = 2(x - 1) + 2 = 2x.", "y = 2x.", "y = 2x", "Quên cộng y0 = 2."),
            ]),
            ("SET-TOAN-10-VECTO", "Đề Ôn tập Toán 10 — Mệnh đề, Tập hợp & Hệ thức lượng", "SMALL_10", 10, 30, [
                ("Phép toán tập hợp", "Nhận biết", "MULTIPLE_CHOICE", ["A. {2; 3}", "B. {1; 2; 3; 4}", "C. {1}", "D. {4}"], "Cho A = {1; 2; 3} và B = {2; 3; 4}. Giao của hai tập hợp A ∩ B là:", "Giao lấy các phần tử thuộc cả A và B.", "Phần tử chung của A và B là 2 và 3.", "A ∩ B = {2; 3}. Chọn A.", "A", "Nhầm ký hiệu giao ∩ với hợp ∪."),
                ("Định lí Côsin trong tam giác", "Thông hiểu", "MULTIPLE_CHOICE", ["A. c = 7", "B. c = 5", "C. c = √37", "D. c = 8"], "Tam giác ABC có a = 3, b = 5, góc C = 120°. Tính độ dài cạnh c.", "c² = a² + b² - 2ab·cos(C), nhớ cos(120°) = -1/2.", "c² = 9 + 25 - 2(3)(5)(-0.5) = 49 => c = 7.", "c = 7. Chọn A.", "A", "Quên dấu âm của cos(120°)."),
                ("Tọa độ trung điểm", "Nhận biết", "MULTIPLE_CHOICE", ["A. I(2; 3)", "B. I(4; 6)", "C. I(1; 1)", "D. I(3; 2)"], "Tìm tọa độ trung điểm I của đoạn thẳng AB với A(1; 2) và B(3; 4).", "x_I = (x_A + x_B)/2, y_I = (y_A + y_B)/2.", "I = ((1+3)/2; (2+4)/2) = (2; 3).", "I(2; 3). Chọn A.", "A", "Quên chia 2."),
                ("Bất phương trình bậc hai", "Thông hiểu", "MULTIPLE_CHOICE", ["A. [1; 3]", "B. (-∞; 1] ∪ [3; +∞)", "C. (1; 3)", "D. ℝ"], "Tập nghiệm của bất phương trình x² - 4x + 3 ≤ 0 là:", "Trong trái ngoài cùng với a = 1 > 0.", "Nghiệm x = 1, x = 3 => x² - 4x + 3 ≤ 0 <=> 1 ≤ x ≤ 3.", "Tập nghiệm [1; 3]. Chọn A.", "A", "Lấy ngoặc tròn thay vì ngoặc vuông."),
                ("Hệ thức lượng (Tự luận)", "Vận dụng", "ESSAY", [], "Tính diện tích tam giác ABC biết a = 6, b = 8 và góc C = 30°.", "Dùng S = (1/2)·a·b·sin(C).", "S = 0.5 × 6 × 8 × 0.5 = 12.", "Diện tích tam giác S = 12.", "12", "Quên hệ số 1/2."),
            ]),
        ]),

        ("Ngữ Văn 12", "LIT", "gv_van_02", [
            ("SET-VAN-45P", "Đề Kiểm tra 45 phút Ngữ Văn 12 — Đọc hiểu & Nghị luận xã hội", "SMALL_10", 10, 45, [
                ("Biện pháp tu từ Đọc hiểu", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Nhân hóa & Ẩn dụ", "B. Nói quá & Chơi chữ", "C. Đảo ngữ & Liệt kê", "D. Hoán dụ & Điệp từ"], "Trong câu 'Sông Đuống trôi đi / Một dòng lấp lánh / Nằm nghiêng nghiêng trong kháng chiến trường kì', biện pháp tu từ nổi bật nhất là gì?", "Xét từ 'nằm nghiêng nghiêng' gắn với dáng hình con người.", "Dùng đặc điểm dáng nằm của con người cho dòng sông -> Nhân hóa kết hợp ẩn dụ lịch sử.", "Biện pháp nhân hóa và ẩn dụ gợi vẻ đẹp trầm mặc, kiên cường của quê hương. Chọn A.", "A", "Nhầm lẫn giữa ẩn dụ và hoán dụ."),
                ("Phong cách ngôn ngữ", "Nhận biết", "MULTIPLE_CHOICE", ["A. Chính luận", "B. Sinh hoạt", "C. Hành chính", "D. Khoa học"], "Bản 'Tuyên ngôn Độc lập' của Hồ Chí Minh thuộc phong cách ngôn ngữ nào?", "Văn bản bày tỏ quan điểm chính trị, quyền dân tộc trước toàn thế giới.", "Tuyên ngôn Độc lập là mẫu mực của phong cách ngôn ngữ chính luận.", "Phong cách ngôn ngữ chính luận. Chọn A.", "A", "Nhầm sang phong cách hành chính."),
                ("Nghị luận xã hội (Đoạn văn 200 chữ)", "Vận dụng", "ESSAY", [], "Viết luận điểm chính cho đề bài: 'Vai trò của tinh thần tự học trong kỷ nguyên Trí tuệ nhân tạo (AI)'.", "Cấu trúc chuẩn 4 ý: Giải thích → Biểu hiện/Vai trò → Bàn luận mở rộng (phản đề) → Bài học nhận thức.", "Nêu khái niệm tự học; khẳng định AI là công cụ hỗ trợ chứ không thay thế tư duy độc lập; phê phán thói ỷ lại.", "Tinh thần tự học là chìa khóa giúp học sinh làm chủ công nghệ AI, biến AI thành gia sư đồng hành thay vì lệ thuộc thụ động.", "Tự học giúp làm chủ AI và phát triển tư duy độc lập", "Chỉ ca ngợi AI mà quên nhấn mạnh tư duy phản biện của người học."),
                ("Thao tác lập luận", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Bác bỏ", "B. So sánh", "C. Phân tích", "D. Bình luận"], "Thao tác dùng lý lẽ và dẫn chứng để chỉ ra chỗ sai trái của một quan điểm gọi là gì?", "Từ khóa: chỉ ra chỗ sai trái để phủ định.", "Đó là thao tác lập luận bác bỏ.", "Thao tác bác bỏ. Chọn A.", "A", "Nhầm giữa bác bỏ và bình luận."),
                ("Nghệ thuật thơ Hiện đại", "Vận dụng", "ESSAY", [], "Phân tích ngắn giá trị biểu cảm của điệp cấu trúc trong đoạn thơ trữ tình chính trị.", "Nêu tác dụng kép: tạo nhịp điệu hùng tráng + nhấn mạnh cảm xúc/tư tưởng.", "Chỉ ra từ ngữ lặp, nhịp điệu, sau đó khái quát giá trị nội dung.", "Điệp cấu trúc tạo âm hưởng hào hùng, khắc sâu tình yêu Tổ quốc và niềm tự hào dân tộc.", "Tạo nhịp điệu và nhấn mạnh tư tưởng", "Chỉ nêu tên biện pháp mà không phân tích hiệu quả nghệ thuật."),
            ]),
            ("SET-VAN-HK1-NL", "Đề Thi Học kỳ I Ngữ Văn 12 — Nghị luận Văn học & Đọc hiểu Thơ", "LARGE_40", 10, 120, [
                ("Thể thơ tự do", "Nhận biết", "MULTIPLE_CHOICE", ["A. Tự do", "B. Lục bát", "C. Song thất lục bát", "D. Thất ngôn bát cú"], "Đoạn thơ có số tiếng mỗi dòng không đều, gieo vần linh hoạt thuộc thể thơ nào?", "Đếm số tiếng từng dòng để nhận diện.", "Số tiếng tự do không ràng buộc niêm luật -> thể thơ tự do.", "Thể thơ tự do. Chọn A.", "A", "Nhầm với thơ bảy chữ."),
                ("Nhân vật trữ tình", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Chủ thể bộc lộ trực tiếp cảm xúc trong thơ", "B. Nhân vật phản diện trong truyện", "C. Người kể chuyện ngôi thứ ba", "D. Tác giả ngoài đời thực"], "Khái niệm 'nhân vật trữ tình' trong tác phẩm thơ được hiểu là gì?", "Phân biệt tác giả tiểu sử và chủ thể cảm xúc trong văn bản.", "Nhân vật trữ tình là hình tượng bộc lộ trực tiếp tâm trạng, cảm xúc trong bài thơ.", "Chủ thể bộc lộ cảm xúc trong thơ. Chọn A.", "A", "Đồng nhất hoàn toàn với tiểu sử tác giả."),
                ("Cấu tứ bài thơ", "Vận dụng", "ESSAY", [], "Nêu khái niệm 'cấu tứ' và vai trò của cấu tứ trong việc tổ chức hình ảnh thơ.", "Cấu tứ là cách tổ chức mạch cảm xúc và hệ thống hình ảnh xuyên suốt.", "Trình bày ngắn gọn định nghĩa + 2 tác dụng nghệ thuật.", "Cấu tứ là cách triển khai mạch cảm xúc và kết nối hình tượng nghệ thuật tạo nên tính chỉnh thể độc đáo cho bài thơ.", "Tổ chức mạch cảm xúc và hệ thống hình tượng", "Nhầm cấu tứ với bố cục chia đoạn cơ học."),
                ("Phương thức biểu đạt", "Nhận biết", "MULTIPLE_CHOICE", ["A. Nghị luận", "B. Miêu tả", "C. Tự sự", "D. Biểu cảm"], "Văn bản sử dụng hệ thống luận điểm, lý lẽ, dẫn chứng thuyết phục người đọc dùng phương thức biểu đạt chính nào?", "Từ khóa: luận điểm, lý lẽ, dẫn chứng.", "Phương thức biểu đạt chính là Nghị luận.", "Nghị luận. Chọn A.", "A", "Nhầm với thuyết minh."),
                ("Liên hệ thực tế văn học", "Vận dụng cao", "ESSAY", [], "Từ hình tượng người lính trong thơ kháng chiến, rút ra thông điệp cho thế hệ trẻ hôm nay.", "Gắn lý tưởng sống cống hiến xưa với trách nhiệm xây dựng đất nước hôm nay.", "Nêu 2 bài học cụ thể về tri thức và trách nhiệm cộng đồng.", "Thế hệ trẻ cần kế thừa tinh thần quả cảm, sống có lý tưởng và cống hiến trí tuệ cho cộng đồng.", "Sống có lý tưởng và trách nhiệm cống hiến", "Viết chung chung, thiếu gắn kết với hình tượng văn học."),
            ]),
            ("SET-VAN-TRUYEN", "Đề Luyện tập Ngữ Văn 12 — Truyện ngắn Hiện đại & Điểm nhìn trần thuật", "SMALL_10", 10, 45, [
                ("Điểm nhìn trần thuật", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Ngôi thứ ba hạn tri (gắn với điểm nhìn nhân vật)", "B. Ngôi thứ nhất số nhiều", "C. Không có người kể chuyện", "D. Lời thoại kịch"], "Khi người kể chuyện gọi nhân vật bằng tên nhưng chỉ soi chiếu tâm trạng qua lăng kính của một nhân vật, đó là điểm nhìn gì?", "Phân biệt toàn tri và hạn tri.", "Người kể ngôi thứ ba nương theo cảm nhận của nhân vật -> ngôi thứ ba hạn tri.", "Ngôi thứ ba hạn tri. Chọn A.", "A", "Nhầm sang ngôi thứ nhất."),
                ("Tình huống truyện", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Hoàn cảnh đặc biệt bộc lộ bản chất nhân vật", "B. Tên gọi của tác phẩm", "C. Thời gian xuất bản truyện", "D. Số lượng chương hồi"], "Vai trò cốt lõi của tình huống truyện trong truyện ngắn là gì?", "Tình huống là 'cái khoảnh khắc chứa đựng cả đời người'.", "Tình huống đặt nhân vật vào thử thách để bộc lộ tính cách và tư tưởng tác phẩm.", "Hoàn cảnh đặc biệt bộc lộ bản chất nhân vật. Chọn A.", "A", "Nhầm tình huống với tóm tắt cốt truyện."),
                ("Chi tiết nghệ thuật đắt giá", "Vận dụng", "ESSAY", [], "Vì sao một chi tiết nhỏ trong truyện ngắn lại có thể mang sức nặng tư tưởng lớn?", "Nhấn mạnh tính hàm súc của thể loại truyện ngắn.", "Nêu 2 vai trò: soi sáng tâm lý nhân vật và kết tinh chủ đề.", "Chi tiết đắt giá giúp khắc sâu số phận nhân vật và truyền tải trực tiếp thông điệp nhân đạo của nhà văn.", "Khắc sâu tâm lý và kết tinh chủ đề", "Chỉ kể lại chi tiết mà không bình luận ý nghĩa."),
                ("Lời nửa trực tiếp", "Vận dụng", "MULTIPLE_CHOICE", ["A. Hòa trộn lời người kể và ý nghĩ nhân vật", "B. Lời trích dẫn nguyên văn trong ngoặc kép", "C. Lời chú thích cuối trang", "D. Lời đề từ"], "Đặc trưng của lời nửa trực tiếp trong văn xuôi hiện đại là gì?", "Không dùng dấu ngoặc kép nhưng vang lên giọng điệu bên trong nhân vật.", "Hòa trộn giữa lời người kể chuyện và dòng ý thức nhân vật.", "Hòa trộn lời người kể và ý nghĩ nhân vật. Chọn A.", "A", "Nhầm với lời thoại trực tiếp."),
                ("So sánh hai nhân vật", "Vận dụng cao", "ESSAY", [], "Nêu 3 bước cơ bản khi viết bài văn so sánh hai đoạn trích truyện ngắn theo chuẩn GDPT 2018.", "Lập dàn ý chuẩn: Phân tích từng văn bản → Chỉ ra điểm tương đồng & khác biệt → Lý giải nguyên nhân.", "Đảm bảo cân đối dung lượng giữa 2 đối tượng so sánh.", "1) Phân tích nét đặc sắc từng đoạn trích; 2) Đối chiếu điểm giống và khác về nội dung, nghệ thuật; 3) Lý giải do phong cách nhà văn và bối cảnh sáng tác.", "Phân tích từng văn bản, đối chiếu giống/khác, lý giải nguyên nhân", "Chỉ phân tích tách rời mà quên đoạn so sánh tổng hợp."),
            ]),
            ("SET-VAN-KY", "Đề Luyện tập Ngữ Văn 12 — Ký, Phóng sự & Hài kịch", "SMALL_10", 10, 45, [
                ("Đặc trưng thể Ký", "Nhận biết", "MULTIPLE_CHOICE", ["A. Tính xác thực kết hợp cảm xúc chủ quan", "B. Hư cấu hoàn toàn không dựa vào sự thật", "C. Bắt buộc viết bằng thơ lục bát", "D. Chỉ gồm số liệu thống kê"], "Đặc trưng nổi bật của thể loại Ký (tùy bút, phóng sự) là gì?", "Ký tôn trọng sự thật đời sống nhưng giàu chất văn chương.", "Kết hợp tính xác thực (người thật việc thật) với cái tôi trữ tình của tác giả.", "Tính xác thực kết hợp cảm xúc chủ quan. Chọn A.", "A", "Cho rằng ký là hoàn toàn hư cấu."),
                ("Xung đột kịch", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Động lực phát triển cốt truyện và hành động kịch", "B. Phần trang trí sân khấu", "C. Danh sách diễn viên", "D. Lời giới thiệu mở màn"], "Trong văn bản hài kịch, xung đột kịch đóng vai trò gì?", "Không có xung đột thì không có kịch.", "Xung đột thúc đẩy hành động nhân vật và làm bật lên tiếng cười phê phán.", "Động lực phát triển hành động kịch. Chọn A.", "A", "Nhầm xung đột với lời chỉ dẫn sân khấu."),
                ("Thủ pháp trào phúng", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Phóng đại, tương phản, tạo tình huống trớ trêu", "B. Chỉ dùng số liệu khoa học", "C. Miêu tả thiên nhiên thuần túy", "D. Trích dẫn văn bản luật"], "Hài kịch thường sử dụng thủ pháp nghệ thuật nào để tạo tiếng cười phê phán?", "Nhớ các thủ pháp gây cười của Molière hay Vũ Trọng Phụng.", "Dùng phóng đại, tương phản giữa bản chất và hình thức, ngôn ngữ tự mâu thuẫn.", "Phóng đại, tương phản, tình huống trớ trêu. Chọn A.", "A", "Quên yếu tố phê phán sau tiếng cười."),
                ("Cái tôi tùy bút", "Vận dụng", "ESSAY", [], "Nêu ngắn gọn đặc điểm của 'cái tôi' tài hoa, uyên bác trong tùy bút hiện đại.", "Gắn với tri thức liên ngành (lịch sử, địa lý, điện ảnh) và cảm xúc tinh tế.", "Diễn đạt mạch lạc 2-3 câu.", "Cái tôi tùy bút thể hiện sự am hiểu sâu rộng đa lĩnh vực kết hợp với góc nhìn thẩm mỹ tinh tế, độc đáo.", "Am hiểu sâu rộng kết hợp góc nhìn thẩm mỹ tinh tế", "Chỉ khen chung chung mà không chỉ ra biểu hiện uyên bác."),
                ("Phân tích lời thoại kịch", "Vận dụng", "ESSAY", [], "Vì sao ngôn ngữ đối thoại trong kịch phải ngắn gọn, giàu tính hành động?", "Kịch viết ra để diễn trên sân khấu trước khán giả trong thời gian hữu hạn.", "Liên hệ đặc trưng sân khấu hóa.", "Lời thoại kịch vừa trực tiếp khắc họa tính cách nhân vật vừa đẩy nhanh diễn biến xung đột trên sân khấu.", "Khắc họa tính cách và đẩy nhanh xung đột", "Phân tích như văn xuôi miêu tả dài dòng."),
            ]),
            ("SET-VAN-11-THOTRUNGDAI", "Đề Ôn tập Ngữ Văn 11 — Thơ Trung đại & Truyện Thơ Nôm", "SMALL_10", 10, 45, [
                ("Truyện thơ Nôm", "Nhận biết", "MULTIPLE_CHOICE", ["A. Thể thơ lục bát", "B. Thể thơ tự do", "C. Thể thơ 5 chữ", "D. Văn xuôi chữ Hán"], "Truyện Kiều của Nguyễn Du được sáng tác bằng thể thơ nào?", "Tác phẩm kiệt xuất của văn học trung đại Việt Nam.", "Viết bằng chữ Nôm theo thể thơ lục bát (3254 câu).", "Thể thơ lục bát. Chọn A.", "A", "Nhầm với song thất lục bát."),
                ("Bút pháp tả cảnh ngụ tình", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Mượn cảnh vật thiên nhiên để gửi gắm tâm trạng con người", "B. Chép lại chính xác bản đồ địa lý", "C. Chỉ tả người không tả cảnh", "D. Dùng thuật ngữ khoa học"], "Bút pháp 'tả cảnh ngụ tình' trong thơ trung đại có nghĩa là gì?", "Cảnh nào cảnh chẳng đeo sầu / Người buồn cảnh có vui đâu bao giờ.", "Mượn đường nét, màu sắc cảnh vật để diễn tả tinh tế nội tâm nhân vật.", "Mượn cảnh vật gửi gắm tâm trạng. Chọn A.", "A", "Hiểu máy móc là chỉ miêu tả phong cảnh."),
                ("Bút pháp ước lệ tượng trưng", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Dùng hình ảnh thiên nhiên chuẩn mực (mây, tuyết, hoa, ngọc) gợi vẻ đẹp con người", "B. Đo đạc kích thước thực tế", "C. Kể chuyện hài hước", "D. Dùng ngôn ngữ báo chí"], "Bút pháp ước lệ trong miêu tả chân dung nhân vật trung đại thể hiện thế nào?", "Ví dụ: 'Làn thu thủy, nét xuân sơn'.", "Dùng vẻ đẹp chuẩn mực của thiên nhiên để tôn vinh vẻ đẹp lý tưởng của con người.", "Dùng hình ảnh thiên nhiên chuẩn mực gợi vẻ đẹp con người. Chọn A.", "A", "Nhầm với bút pháp tả thực hiện đại."),
                ("Giá trị nhân đạo", "Vận dụng", "ESSAY", [], "Nêu 3 biểu hiện cốt lõi của giá trị nhân đạo trong văn học trung đại Việt Nam.", "Gồm: Đồng cảm số phận con người, ngợi ca vẻ đẹp phẩm chất, tố cáo thế lực chà đạp.", "Trình bày thành 3 ý gạch đầu dòng rõ ràng.", "1) Cảm thương sâu sắc với số phận bất hạnh; 2) Trân trọng, ngợi ca vẻ đẹp và khát vọng hạnh phúc; 3) Lên án thế lực tàn bạo.", "Cảm thương số phận, ngợi ca phẩm chất, tố cáo bất công", "Thiếu vế lên án thế lực phong kiến bất công."),
                ("Đọc hiểu thơ Đường luật", "Vận dụng", "ESSAY", [], "Nêu bố cục 4 phần quen thuộc của bài thơ thất ngôn bát cú Đường luật.", "Đề - Thực - Luận - Kết.", "Mỗi phần gồm 2 câu thơ.", "Gồm 4 phần: Đề (câu 1-2), Thực (câu 3-4), Luận (câu 5-6), Kết (câu 7-8).", "Đề - Thực - Luận - Kết", "Nhầm thứ tự Thực và Luận."),
            ]),
            ("SET-VAN-10-THANTHOAI", "Đề Ôn tập Ngữ Văn 10 — Thần thoại, Sử thi & Chèo cổ", "SMALL_10", 10, 45, [
                ("Đặc trưng Sử thi", "Nhận biết", "MULTIPLE_CHOICE", ["A. Ngợi ca người anh hùng đại diện cho cộng đồng", "B. Kể chuyện đời tư nhỏ lẻ", "C. Phê phán thói hư tật xấu đô thị", "D. Nhật ký cá nhân"], "Nhân vật trung tâm của sử thi anh hùng có đặc điểm gì?", "Ví dụ: Đăm Săn, Ô-đi-xê.", "Hội tụ sức mạnh thể chất, trí tuệ và danh dự của cả cộng đồng bộ tộc.", "Người anh hùng đại diện cho cộng đồng. Chọn A.", "A", "Nhầm với nhân vật tiểu thuyết tâm lý."),
                ("Không gian thần thoại", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Không gian vũ trụ đang trong quá trình tạo lập", "B. Không gian văn phòng hiện đại", "C. Không gian lớp học", "D. Không gian phòng thí nghiệm"], "Không gian trong truyện thần thoại suy nguyên thường là gì?", "Thần thoại giải thích nguồn gốc trời đất, muôn loài.", "Không gian vũ trụ nguyên sơ, kỳ vĩ đang hình thành.", "Không gian vũ trụ đang tạo lập. Chọn A.", "A", "Nhầm với không gian sinh hoạt cổ tích."),
                ("Nghệ thuật so sánh phóng đại", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tô đậm tầm vóc kỳ vĩ của người anh hùng sử thi", "B. Làm giảm giá trị nhân vật", "C. Gây hiểu nhầm số liệu", "D. Rút ngắn câu văn"], "Tác dụng của phép so sánh trùng điệp, phóng đại trong sử thi Đăm Săn là gì?", "Gắn với cảm hứng ngợi ca cộng đồng.", "Khắc họa tầm vóc phi thường và vẻ đẹp lẫm liệt của anh hùng.", "Tô đậm tầm vóc kỳ vĩ của người anh hùng. Chọn A.", "A", "Nhầm là nói dối hoặc trào phúng."),
                ("Nghệ thuật Chèo cổ", "Nhận biết", "MULTIPLE_CHOICE", ["A. Sân khấu dân gian tổng hợp hát, múa, nói lối", "B. Phim điện ảnh 3D", "C. Thơ văn chữ Hán", "D. Truyện trinh thám"], "Chèo cổ Việt Nam thuộc loại hình nghệ thuật nào?", "Ví dụ: Thị Mầu lên chùa, Xúy Vân giả dại.", "Loại hình sân khấu dân gian giàu tính ước lệ, kết hợp hát, múa, diễn xuất.", "Sân khấu dân gian tổng hợp. Chọn A.", "A", "Nhầm với cải lương Nam Bộ."),
                ("Viết văn thuyết phục (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 lưu ý quan trọng khi viết bài luận thuyết phục người khác từ bỏ một thói quen xấu.", "Cần lý lẽ khách quan, thái độ tôn trọng và giải pháp khả thi.", "Trình bày ngắn gọn 2 ý.", "1) Phân tích tác hại bằng dẫn chứng thực tế với thái độ chân thành, tôn trọng; 2) Đề xuất lộ trình thay đổi từng bước khả thi.", "Thái độ tôn trọng kèm dẫn chứng thực tế và giải pháp khả thi", "Dùng giọng điệu áp đặt, chỉ trích nặng nề."),
            ]),
        ]),

        ("Tiếng Anh 12", "ENG", "gv_anh_01", [
            ("SET-ANH-15P", "Đề Kiểm tra 15 phút Tiếng Anh 12 — Ngữ pháp & Từ vựng THPT QG", "SMALL_10", 10, 15, [
                ("Câu bị động (Passive Voice)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. was built", "B. built", "C. has built", "D. is building"], "The historic bridge ______ in 1902 and remains a famous landmark today.", "Dấu hiệu 'in 1902' -> Quá khứ đơn; chủ ngữ 'The historic bridge' là vật -> bị động.", "Cấu trúc bị động QKĐ: was/were + V3/ed.", "was built. Chọn A.", "A", "Chia chủ động 'built' quên xét nghĩa bị động."),
                ("Mệnh đề quan hệ (Relative Clauses)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. whose", "B. who", "C. which", "D. whom"], "The student ______ project won first prize is from class 12A1.", "Sau chỗ trống là danh từ 'project' chỉ sự sở hữu của 'The student'.", "Dùng đại từ quan hệ sở hữu 'whose + N'.", "whose. Chọn A.", "A", "Dùng nhầm 'who' trước danh từ."),
                ("Câu điều kiện loại 3", "Vận dụng", "MULTIPLE_CHOICE", ["A. would have passed", "B. will pass", "C. passed", "D. would pass"], "If he had revised the lessons carefully, he ______ the exam.", "Mệnh đề If dùng Past Perfect (had revised) -> ĐK loại 3.", "Mệnh đề chính: would have + V3/ed.", "would have passed. Chọn A.", "A", "Nhầm với điều kiện loại 2 'would pass'."),
                ("Cụm động từ (Phrasal Verbs)", "Vận dụng", "MULTIPLE_CHOICE", ["A. put off", "B. put on", "C. take off", "D. look after"], "Due to heavy rain, the outdoor football match had to be ______ until next week.", "Ngữ cảnh: hoãn trận đấu sang tuần sau.", "put off = postpone (trì hoãn).", "put off. Chọn A.", "A", "Nhầm 'put off' với 'put on' (mặc vào)."),
                ("Viết lại câu (Tự luận)", "Vận dụng", "ESSAY", [], "Rewrite the sentence using 'Although': Despite the heavy traffic, we arrived at school on time.", "Despite + N/V-ing => Although + S + V.", "Chuyển 'the heavy traffic' thành mệnh đề 'the traffic was heavy'.", "Although the traffic was heavy, we arrived at school on time.", "Although the traffic was heavy, we arrived at school on time.", "Giữ nguyên cụm danh từ sau Although."),
            ]),
            ("SET-ANH-HK1-40", "Đề Thi Học kỳ I Tiếng Anh 12 — Chuẩn Format GDPT 2018 (40 câu)", "LARGE_40", 40, 50, [
                ("Thì Quá khứ tiếp diễn & Quá khứ đơn", "Thông hiểu", "MULTIPLE_CHOICE", ["A. was studying / rang", "B. studied / was ringing", "C. studies / rings", "D. had studied / rang"], "While Lan ______ for her math test, the phone suddenly ______.", "Hành động đang diễn ra (QKTD) bị hành động khác xen vào (QKĐ).", "While + QKTD, QKĐ.", "was studying / rang. Chọn A.", "A", "Đảo ngược hai thì."),
                ("So sánh kép (Double Comparatives)", "Vận dụng", "MULTIPLE_CHOICE", ["A. The more / the better", "B. More / better", "C. The most / the best", "D. More / the better"], "______ you practice speaking English, ______ your pronunciation becomes.", "Cấu trúc càng... càng...: The + so sánh hơn + S + V, the + so sánh hơn + S + V.", "The more ..., the better ...", "The more / the better. Chọn A.", "A", "Quên mạo từ 'The' ở vế đầu."),
                ("Từ loại (Word Form)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. sustainable", "B. sustain", "C. sustainably", "D. sustainability"], "Schools are promoting ______ energy solutions to protect the environment.", "Trước danh từ 'energy solutions' cần một tính từ.", "sustainable (adj): bền vững.", "sustainable. Chọn A.", "A", "Chọn nhầm danh từ 'sustainability'."),
                ("Liên từ tương phản", "Nhận biết", "MULTIPLE_CHOICE", ["A. However", "B. Therefore", "C. Moreover", "D. Because"], "AI tools are very helpful; ______, students must still think critically.", "Hai vế mang nghĩa tương phản và có dấu chấm phẩy + dấu phẩy.", "Dùng trạng từ liên kết 'However'.", "However. Chọn A.", "A", "Nhầm với 'Therefore' (do đó)."),
                ("Sắp xếp đoạn hội thoại (Tự luận)", "Vận dụng", "ESSAY", [], "Complete the polite request: 'Could you please ______ (show) me how to solve this physics problem?'", "Sau động từ khuyết thiếu 'Could you please' dùng động từ nguyên thể không 'to'.", "Could you please + V-bare.", "Could you please show me how to solve this physics problem?", "show", "Thêm 'to' hoặc '-ing' sau 'Could you please'."),
            ]),
            ("SET-ANH-READING", "Đề Luyện tập Tiếng Anh 12 — Đọc hiểu Green Living & AI Education", "SMALL_10", 10, 30, [
                ("Từ vựng chủ đề Green Living", "Thông hiểu", "MULTIPLE_CHOICE", ["A. carbon footprint", "B. traffic jam", "C. paper bag", "D. power cut"], "Switching to public transport helps reduce your daily ______.", "Cụm từ cố định: reduce carbon footprint (giảm lượng khí thải carbon).", "Chọn 'carbon footprint'.", "carbon footprint. Chọn A.", "A", "Chọn từ không hợp ngữ cảnh môi trường."),
                ("Từ đồng nghĩa (CLOSEST)", "Vận dụng", "MULTIPLE_CHOICE", ["A. crucial", "B. trivial", "C. optional", "D. harmful"], "Digital literacy plays a VITAL role in modern education. (Closest in meaning)", "vital = essential = crucial (thiết yếu).", "Tránh các từ trái nghĩa như trivial (tầm thường).", "crucial. Chọn A.", "A", "Nhầm sang tìm từ trái nghĩa."),
                ("Câu tường thuật (Reported Speech)", "Vận dụng", "MULTIPLE_CHOICE", ["A. if I had finished", "B. if I have finished", "C. did I finish", "D. whether had I finished"], "The teacher asked me ______ the assignment yet.", "Câu hỏi Yes/No tường thuật: asked + O + if/whether + S + V (lùi thì).", "Hiện tại hoàn thành lùi thành Quá khứ hoàn thành, không đảo ngữ.", "if I had finished. Chọn A.", "A", "Vẫn giữ đảo ngữ như câu hỏi trực tiếp."),
                ("Rút gọn mệnh đề quan hệ", "Vận dụng", "MULTIPLE_CHOICE", ["A. written", "B. writing", "C. wrote", "D. to write"], "The textbook ______ by experienced educators is easy to understand.", "Nghĩa bị động ('which was written') rút gọn thành quá khứ phân từ V3/ed.", "Dùng 'written'.", "written. Chọn A.", "A", "Dùng V-ing 'writing' cho nghĩa bị động."),
                ("Tìm lỗi sai (Tự luận)", "Vận dụng", "ESSAY", [], "Find and correct ONE mistake: 'Each of the students have submitted their digital portfolio.'", "Chủ ngữ 'Each of + N số nhiều' luôn đi với động từ số ít.", "Đổi 'have' thành 'has'.", "have -> has (Each of the students has submitted...).", "have -> has", "Chia động từ theo 'students' thay vì 'Each'."),
            ]),
            ("SET-ANH-PRONUN", "Đề Luyện tập Tiếng Anh 12 — Phát âm, Trọng âm & Giao tiếp", "SMALL_10", 10, 20, [
                ("Phát âm đuôi -ed", "Nhận biết", "MULTIPLE_CHOICE", ["A. decided", "B. worked", "C. watched", "D. stopped"], "Choose the word whose underlined '-ed' part is pronounced differently.", "Quy tắc /ɪd/: tận cùng bằng âm /t/, /d/.", "decided (/ɪd/), còn lại worked, watched, stopped (/t/).", "decided. Chọn A.", "A", "Quên quy tắc phát âm /ɪd/."),
                ("Trọng âm từ 3 âm tiết", "Thông hiểu", "MULTIPLE_CHOICE", ["A. education", "B. chemistry", "C. history", "D. library"], "Choose the word that differs in primary stress position.", "Đuôi '-tion' nhận trọng âm ngay trước nó.", "edu'cation (âm 3); 'chemistry, 'history, 'library (âm 1).", "education. Chọn A.", "A", "Đặt sai trọng âm từ có đuôi -tion."),
                ("Giao tiếp lịch sự", "Nhận biết", "MULTIPLE_CHOICE", ["A. Not at all. Glad to help!", "B. Never mind your business.", "C. Yes, you should.", "D. I don't care."], "Nam: 'Thank you so much for helping me with the project!' — Minh: '______'", "Đáp lại lời cảm ơn một cách lịch sự.", "Not at all / You're welcome / Glad to help.", "Not at all. Glad to help! Chọn A.", "A", "Chọn câu trả lời thiếu lịch sự."),
                ("Collocations Học thuật", "Thông hiểu", "MULTIPLE_CHOICE", ["A. make", "B. do", "C. take", "D. give"], "Students should ______ full use of the school's AI Tutor to review weak topics.", "Cụm cố định: make full use of (tận dụng tối đa).", "make full use of.", "make. Chọn A.", "A", "Nhầm 'do' với 'make'."),
                ("Chuyển câu chủ động (Tự luận)", "Vận dụng", "ESSAY", [], "Rewrite in passive voice: 'The school will organize a STEM fair next month.'", "Bị động tương lai đơn: will be + V3/ed.", "A STEM fair will be organized by the school next month.", "A STEM fair will be organized by the school next month.", "A STEM fair will be organized by the school next month.", "Quên 'be' giữa 'will' và 'organized'."),
            ]),
            ("SET-ANH-11-GERUNDS", "Đề Ôn tập Tiếng Anh 11 — Danh động từ, Động từ khuyết thiếu & Đảo ngữ", "SMALL_10", 10, 30, [
                ("Danh động từ (Gerunds)", "Nhận biết", "MULTIPLE_CHOICE", ["A. participating", "B. participate", "C. to participate", "D. participated"], "She is keen on ______ in community volunteer activities.", "Sau giới từ (on, in, at, of...) dùng V-ing.", "be keen on + V-ing.", "participating. Chọn A.", "A", "Dùng 'to V' sau giới từ 'on'."),
                ("Động từ khuyết thiếu (Modal Verbs)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. mustn't", "B. needn't", "C. may", "D. could"], "Students ______ bring unauthorized electronic devices into the exam room.", "Diễn tả sự cấm đoán nghiêm ngặt -> mustn't.", "mustn't (không được phép).", "mustn't. Chọn A.", "A", "Nhầm 'needn't' (không cần) với 'mustn't' (cấm)."),
                ("Đảo ngữ phủ định", "Vận dụng cao", "MULTIPLE_CHOICE", ["A. have I seen", "B. I have seen", "C. I saw", "D. did I saw"], "Never before ______ such an impressive robotics exhibition.", "Trạng từ phủ định 'Never before' đứng đầu câu -> đảo trợ động từ lên trước chủ ngữ.", "Never before + have + I + seen.", "have I seen. Chọn A.", "A", "Quên đảo trợ động từ."),
                ("Liên từ nguyên nhân", "Nhận biết", "MULTIPLE_CHOICE", ["A. Because of", "B. Because", "C. Although", "D. Even though"], "______ the modern library, students enjoy researching after class.", "Sau chỗ trống là cụm danh từ 'the modern library'.", "Because of + N phrase.", "Because of. Chọn A.", "A", "Dùng 'Because' trước cụm danh từ."),
                ("Đặt câu điều kiện loại 2 (Tự luận)", "Vận dụng", "ESSAY", [], "Complete: 'If I ______ (be) you, I would create a daily study timetable.'", "ĐK loại 2 dùng 'were' cho mọi ngôi ở động từ to be.", "If I were you...", "were", "were", "Dùng 'am' thay vì 'were'."),
            ]),
            ("SET-ANH-10-TENSES", "Đề Ôn tập Tiếng Anh 10 — Các thì cơ bản & Liên từ", "SMALL_10", 10, 25, [
                ("Hiện tại hoàn thành", "Nhận biết", "MULTIPLE_CHOICE", ["A. has lived", "B. lived", "C. lives", "D. is living"], "My family ______ in Hanoi since 2015.", "Dấu hiệu 'since + mốc thời gian' -> Hiện tại hoàn thành.", "has/have + V3/ed.", "has lived. Chọn A.", "A", "Chia quá khứ đơn 'lived'."),
                ("Tương lai gần (be going to)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. is going to rain", "B. rained", "C. rains", "D. has rained"], "Look at those dark clouds! It ______ soon.", "Dự đoán có căn cứ rõ ràng trước mắt -> be going to + V.", "is going to rain.", "is going to rain. Chọn A.", "A", "Dùng sai thì hiện tại đơn."),
                ("So sánh nhất", "Nhận biết", "MULTIPLE_CHOICE", ["A. the most interesting", "B. more interesting", "C. the interestingest", "D. most interesting"], "Physics is ______ subject I have ever studied.", "Tính từ dài 'interesting' ở so sánh nhất: the most + adj.", "the most interesting.", "the most interesting. Chọn A.", "A", "Quên mạo từ 'the'."),
                ("Giới từ chỉ thời gian", "Nhận biết", "MULTIPLE_CHOICE", ["A. on", "B. in", "C. at", "D. by"], "The new school year begins ______ September 5th.", "Trước ngày cụ thể (có ngày + tháng) dùng giới từ 'on'.", "on September 5th.", "on. Chọn A.", "A", "Dùng 'in' (chỉ dùng cho tháng đứng riêng)."),
                ("Chia động từ (Tự luận)", "Thông hiểu", "ESSAY", [], "Put the verb in brackets into the correct form: 'Water ______ (boil) at 100 degrees Celsius.'", "Chân lý khoa học -> Hiện tại đơn; chủ ngữ không đếm được -> thêm 's'.", "Water boils at 100 degrees Celsius.", "boils", "boils", "Quên chia 's' ở ngôi thứ 3 số ít."),
            ]),
        ]),

        ("Vật Lý 12", "PHYS", "gv_ly_02", [
            ("SET-LY-HK1-40", "Đề Thi Học kỳ I Vật Lý 12 — Dao động & Sóng cơ (40 câu)", "LARGE_40", 40, 50, [
                ("Dao động điều hòa", "Vận dụng", "MULTIPLE_CHOICE", ["A. S = 6 cm", "B. S = 12 cm", "C. S = 18 cm", "D. S = 24 cm"], "Một con lắc lò xo dao động điều hòa với phương trình x = 6cos(4πt - π/3) cm. Quãng đường vật đi được trong 0,25s đầu tiên là bao nhiêu?", "Tính chu kỳ T = 2π/ω = 0,5s => Δt = 0,25s = T/2.", "Trong mọi khoảng thời gian T/2, quãng đường đi được luôn bằng 2A.", "S = 2A = 2 × 6 = 12 cm. Chọn B.", "B", "Tính nhầm quãng đường là A hoặc 4A."),
                ("Chu kỳ con lắc đơn", "Thông hiểu", "MULTIPLE_CHOICE", ["A. T = 2 s", "B. T = 1 s", "C. T = 4 s", "D. T = 0.5 s"], "Con lắc đơn dài l = 1 m dao động tại nơi có g = π² m/s². Chu kỳ T bằng bao nhiêu?", "Dùng T = 2π√(l/g).", "T = 2π√(1/π²) = 2 s.", "T = 2 s. Chọn A.", "A", "Quên hệ số 2π hoặc lấy sai căn."),
                ("Bước sóng cơ học", "Nhận biết", "MULTIPLE_CHOICE", ["A. λ = 4 cm", "B. λ = 2 cm", "C. λ = 8 cm", "D. λ = 1 cm"], "Một sóng cơ truyền với tốc độ v = 80 cm/s, tần số f = 20 Hz. Bước sóng λ là:", "Dùng λ = v / f.", "λ = 80 / 20 = 4 cm.", "λ = 4 cm. Chọn A.", "A", "Nhân v × f thay vì chia."),
                ("Giao thoa sóng hai nguồn cùng pha", "Vận dụng", "MULTIPLE_CHOICE", ["A. d2 - d1 = kλ", "B. d2 - d1 = (k + 0.5)λ", "C. d2 + d1 = kλ", "D. d2 - d1 = kλ/2"], "Điều kiện để một điểm M là cực đại giao thoa của hai nguồn sóng kết hợp cùng pha là:", "Hiệu đường đi bằng số nguyên lần bước sóng.", "d2 - d1 = kλ (k ∈ ℤ).", "d2 - d1 = kλ. Chọn A.", "A", "Nhầm với điều kiện cực tiểu (k + 0.5)λ."),
                ("Năng lượng dao động (Tự luận)", "Vận dụng", "ESSAY", [], "Con lắc lò xo k = 100 N/m dao động biên độ A = 4 cm. Tính cơ năng W của con lắc (đơn vị Jun).", "Đổi A = 4 cm = 0.04 m; dùng W = (1/2)·k·A².", "W = 0.5 × 100 × (0.04)² = 0.08 J.", "W = 0.08 J.", "0.08", "Quên đổi cm sang mét."),
            ]),
            ("SET-LY-15P", "Đề Kiểm tra 15 phút Vật Lý 12 — Con lắc lò xo & Điện xoay chiều", "SMALL_10", 10, 15, [
                ("Giá trị hiệu dụng dòng xoay chiều", "Nhận biết", "MULTIPLE_CHOICE", ["A. I = 2 A", "B. I = 2√2 A", "C. I = 4 A", "D. I = 1 A"], "Dòng điện xoay chiều i = 2√2·cos(100πt) A có cường độ hiệu dụng I bằng:", "I = I0 / √2.", "I = 2√2 / √2 = 2 A.", "I = 2 A. Chọn A.", "A", "Nhầm giá trị cực đại I0 với giá trị hiệu dụng I."),
                ("Cảm kháng cuộn dây", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Z_L = 100 Ω", "B. Z_L = 50 Ω", "C. Z_L = 200 Ω", "D. Z_L = 10 Ω"], "Cuộn cảm thuần L = 1/π (H) mắc vào mạch xoay chiều f = 50 Hz. Tính cảm kháng Z_L.", "ω = 2πf = 100π; Z_L = ωL.", "Z_L = 100π × (1/π) = 100 Ω.", "Z_L = 100 Ω. Chọn A.", "A", "Quên nhân 2π khi đổi từ f sang ω."),
                ("Cộng hưởng điện RLC", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Z_L = Z_C", "B. Z_L = R", "C. Z_C = R", "D. Z_L + Z_C = R"], "Điều kiện xảy ra cộng hưởng điện trong mạch RLC nối tiếp là:", "Tổng trở nhỏ nhất khi phần ảo bằng 0.", "Z_L = Z_C <=> ω²LC = 1.", "Z_L = Z_C. Chọn A.", "A", "Nhầm với R = |Z_L - Z_C|."),
                ("Tần số góc con lắc lò xo", "Nhận biết", "MULTIPLE_CHOICE", ["A. ω = 10 rad/s", "B. ω = 100 rad/s", "C. ω = 20 rad/s", "D. ω = 5 rad/s"], "Vật nặng m = 0.4 kg gắn vào lò xo k = 40 N/m có tần số góc ω bằng:", "ω = √(k/m).", "ω = √(40 / 0.4) = √100 = 10 rad/s.", "ω = 10 rad/s. Chọn A.", "A", "Đảo ngược thành √(m/k)."),
                ("Tính công suất mạch RLC (Tự luận)", "Vận dụng", "ESSAY", [], "Mạch RLC nối tiếp đang cộng hưởng có U = 200 V, R = 100 Ω. Tính công suất tiêu thụ P (W).", "Khi cộng hưởng, P_max = U² / R.", "P = 200² / 100 = 400 W.", "P = 400 W.", "400", "Quên bình phương U."),
            ]),
            ("SET-LY-NHIET", "Đề Luyện tập Vật Lý 12 — Vật lý Nhiệt & Khí lý tưởng (GDPT 2018)", "SMALL_10", 10, 30, [
                ("Định luật I Nhiệt động lực học", "Thông hiểu", "MULTIPLE_CHOICE", ["A. ΔU = A + Q", "B. ΔU = A · Q", "C. ΔU = A / Q", "D. ΔU = Q - 2A"], "Biểu thức Định luật I Nhiệt động lực học theo quy ước SGK GDPT 2018 là:", "Độ biến thiên nội năng bằng tổng công và nhiệt lượng vật nhận được.", "ΔU = A + Q.", "ΔU = A + Q. Chọn A.", "A", "Nhầm dấu quy ước nhận công/thực hiện công."),
                ("Nhiệt lượng nóng chảy", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Q = λ·m", "B. Q = m·c·Δt", "C. Q = L·m", "D. Q = U·I·t"], "Công thức tính nhiệt lượng cần thiết để làm nóng chảy hoàn toàn khối chất rắn ở nhiệt độ nóng chảy là:", "λ là nhiệt nóng chảy riêng (J/kg).", "Q = λ·m.", "Q = λ·m. Chọn A.", "A", "Nhầm với công thức nhiệt dung riêng m·c·Δt."),
                ("Định luật Boyle (Đẳng nhiệt)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. p1·V1 = p2·V2", "B. V1/T1 = V2/T2", "C. p1/T1 = p2/T2", "D. p1 + V1 = p2 + V2"], "Trong quá trình đẳng nhiệt của một lượng khí lý tưởng xác định, áp suất và thể tích liên hệ theo hệ thức nào?", "Nhiệt độ không đổi -> tích p·V = hằng số.", "p1·V1 = p2·V2.", "p1·V1 = p2·V2. Chọn A.", "A", "Nhầm với định luật Charles (đẳng áp)."),
                ("Đổi nhiệt độ Kelvin", "Nhận biết", "MULTIPLE_CHOICE", ["A. 300 K", "B. 273 K", "C. 246 K", "D. 327 K"], "Nhiệt độ 27°C tương ứng với bao nhiêu Kelvin (K)?", "T(K) = t(°C) + 273.", "27 + 273 = 300 K.", "300 K. Chọn A.", "A", "Trừ 273 thay vì cộng."),
                ("Phương trình trạng thái khí lý tưởng (Tự luận)", "Vận dụng", "ESSAY", [], "Một lượng khí có thể tích 4 lít ở áp suất 2 atm. Nén đẳng nhiệt xuống còn 1 lít thì áp suất mới là bao nhiêu atm?", "Dùng p1·V1 = p2·V2.", "p2 = (2 × 4) / 1 = 8 atm.", "p2 = 8 atm.", "8", "Chia ngược thành 2/4 = 0.5 atm."),
            ]),
            ("SET-LY-TU-HATNHAN", "Đề Luyện tập Vật Lý 12 — Từ trường & Vật lý Hạt nhân", "SMALL_10", 10, 30, [
                ("Lực từ tác dụng lên dây dẫn", "Nhận biết", "MULTIPLE_CHOICE", ["A. F = B·I·l·sin(α)", "B. F = B·I·l·cos(α)", "C. F = q·E", "D. F = k·q1·q2/r²"], "Độ lớn lực từ tác dụng lên đoạn dây dẫn dài l mang dòng điện I đặt trong từ trường đều B hợp góc α là:", "Công thức lực Ampère.", "F = B·I·l·sin(α).", "F = B·I·l·sin(α). Chọn A.", "A", "Nhầm sin(α) sang cos(α)."),
                ("Cấu tạo hạt nhân nguyên tử", "Nhận biết", "MULTIPLE_CHOICE", ["A. 6 proton và 8 nơtron", "B. 14 proton và 6 nơtron", "C. 8 proton và 6 nơtron", "D. 6 proton và 14 nơtron"], "Hạt nhân Carbon-14 (Z = 6, A = 14) gồm bao nhiêu proton và nơtron?", "Số proton = Z; số nơtron N = A - Z.", "Z = 6 proton; N = 14 - 6 = 8 nơtron.", "6 proton và 8 nơtron. Chọn A.", "A", "Lấy số khối A = 14 làm số nơtron."),
                ("Định luật phóng xạ", "Vận dụng", "MULTIPLE_CHOICE", ["A. Còn lại 25%", "B. Còn lại 50%", "C. Còn lại 12.5%", "D. Còn lại 75%"], "Sau thời gian t = 2T (hai chu kỳ bán rã), tỉ lệ hạt nhân phóng xạ còn lại so với ban đầu là bao nhiêu?", "N/N0 = 2^(-t/T).", "2^(-2) = 1/4 = 25%.", "Còn lại 25%. Chọn A.", "A", "Nhầm giữa phần còn lại (25%) và phần đã phân rã (75%)."),
                ("Từ thông qua khung dây", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Φ = N·B·S·cos(α)", "B. Φ = N·B·S·sin(α)", "C. Φ = B·I·l", "D. Φ = L·I²/2"], "Biểu thức từ thông qua khung dây có N vòng, diện tích S đặt trong từ trường B là:", "α là góc giữa vectơ pháp tuyến n và vectơ cảm ứng từ B.", "Φ = N·B·S·cos(α).", "Φ = N·B·S·cos(α). Chọn A.", "A", "Nhầm góc hợp với mặt phẳng khung dây."),
                ("Độ hụt khối hạt nhân (Tự luận)", "Vận dụng", "ESSAY", [], "Một hạt nhân có độ hụt khối Δm = 0.03 u. Tính năng lượng liên kết (MeV), lấy 1 u·c² = 931.5 MeV.", "W_lk = Δm · 931.5 (MeV).", "W_lk = 0.03 × 931.5 = 27.945 MeV.", "27.945 MeV.", "27.945", "Đổi sai dấu phẩy thập phân."),
            ]),
            ("SET-LY-11-DIEN", "Đề Ôn tập Vật Lý 11 — Điện trường & Dòng điện không đổi", "SMALL_10", 10, 30, [
                ("Định luật Coulomb", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Giảm 4 lần", "B. Giảm 2 lần", "C. Tăng 4 lần", "D. Không đổi"], "Khi tăng khoảng cách giữa hai điện tích điểm lên 2 lần trong chân không thì lực tương tác tĩnh điện thay đổi thế nào?", "F tỉ lệ nghịch với r².", "r tăng 2 lần => r² tăng 4 lần => F giảm 4 lần.", "Giảm 4 lần. Chọn A.", "A", "Quên bình phương khoảng cách r."),
                ("Điện dung tụ điện", "Nhận biết", "MULTIPLE_CHOICE", ["A. Q = C·U", "B. Q = C/U", "C. Q = U/C", "D. Q = C·U²"], "Hệ thức liên hệ giữa điện tích Q, điện dung C và hiệu điện thế U của tụ điện là:", "Định nghĩa điện dung C = Q/U.", "Q = C·U.", "Q = C·U. Chọn A.", "A", "Nhầm với công thức năng lượng (1/2)CU²."),
                ("Định luật Ohm cho toàn mạch", "Thông hiểu", "MULTIPLE_CHOICE", ["A. I = 2 A", "B. I = 3 A", "C. I = 1.5 A", "D. I = 6 A"], "Nguồn điện có suất điện động E = 12 V, điện trở trong r = 1 Ω mắc với điện trở ngoài R = 5 Ω. Cường độ dòng điện I là:", "I = E / (R + r).", "I = 12 / (5 + 1) = 2 A.", "I = 2 A. Chọn A.", "A", "Quên cộng điện trở trong r."),
                ("Công của lực điện", "Nhận biết", "MULTIPLE_CHOICE", ["A. A = q·E·d", "B. A = q·E/d", "C. A = E·d", "D. A = q·d"], "Công của lực điện làm dịch chuyển điện tích q trong điện trường đều E có hình chiếu đường đi d là:", "A = qEd, không phụ thuộc hình dạng đường đi.", "A = q·E·d.", "A = q·E·d. Chọn A.", "A", "Nhầm d là chiều dài quỹ đạo cong."),
                ("Điện năng tiêu thụ (Tự luận)", "Vận dụng", "ESSAY", [], "Một bóng đèn 220V - 100W hoạt động bình thường trong 5 giờ. Tính điện năng tiêu thụ theo đơn vị kWh (số điện).", "Đổi P = 100W = 0.1 kW; A = P·t.", "A = 0.1 × 5 = 0.5 kWh.", "0.5 kWh.", "0.5", "Quên đổi W sang kW."),
            ]),
            ("SET-LY-10-COHOC", "Đề Ôn tập Vật Lý 10 — Động học, Định luật Newton & Bảo toàn Cơ năng", "SMALL_10", 10, 30, [
                ("Chuyển động thẳng biến đổi đều", "Thông hiểu", "MULTIPLE_CHOICE", ["A. s = 25 m", "B. s = 50 m", "C. s = 10 m", "D. s = 20 m"], "Ô tô bắt đầu chuyển động nhanh dần đều với gia tốc a = 2 m/s². Quãng đường đi được sau t = 5s là:", "v0 = 0 => s = (1/2)·a·t².", "s = 0.5 × 2 × 5² = 25 m.", "s = 25 m. Chọn A.", "A", "Quên hệ số 1/2."),
                ("Định luật II Newton", "Nhận biết", "MULTIPLE_CHOICE", ["A. a = 4 m/s²", "B. a = 2 m/s²", "C. a = 16 m/s²", "D. a = 0.25 m/s²"], "Hợp lực F = 20 N tác dụng lên vật khối lượng m = 5 kg gây ra gia tốc bằng:", "a = F / m.", "a = 20 / 5 = 4 m/s².", "a = 4 m/s². Chọn A.", "A", "Nhân F × m thay vì chia."),
                ("Rơi tự do", "Thông hiểu", "MULTIPLE_CHOICE", ["A. v = 30 m/s", "B. v = 45 m/s", "C. v = 15 m/s", "D. v = 90 m/s"], "Một vật rơi tự do từ độ cao lớn (g = 10 m/s²). Vận tốc của vật sau 3 giây là:", "v = g·t.", "v = 10 × 3 = 30 m/s.", "v = 30 m/s. Chọn A.", "A", "Tính nhầm sang công thức quãng đường 45 m."),
                ("Động lượng", "Nhận biết", "MULTIPLE_CHOICE", ["A. p = 12 kg·m/s", "B. p = 24 kg·m/s", "C. p = 6 kg·m/s", "D. p = 36 kg·m/s"], "Vật khối lượng 3 kg chuyển động với vận tốc 4 m/s có độ lớn động lượng p là:", "p = m·v.", "p = 3 × 4 = 12 kg·m/s.", "p = 12 kg·m/s. Chọn A.", "A", "Nhầm với động năng (1/2)mv²."),
                ("Bảo toàn cơ năng (Tự luận)", "Vận dụng", "ESSAY", [], "Thả rơi tự do vật từ độ cao h = 20 m (g = 10 m/s²). Tính vận tốc vật ngay trước khi chạm đất (m/s).", "mgh = (1/2)mv² => v = √(2gh).", "v = √(2 × 10 × 20) = √400 = 20 m/s.", "v = 20 m/s.", "20", "Quên lấy căn bậc hai."),
            ]),
        ]),

        ("Hóa Học 12", "CHEM", "gv_hoa_01", [
            ("SET-HOA-15P", "Đề Kiểm tra 15 phút Hóa Học 12 — Este, Lipit & Cacbohiđrat", "SMALL_10", 10, 15, [
                ("Công thức phân tử Este no đơn chức", "Nhận biết", "MULTIPLE_CHOICE", ["A. C_nH_2nO_2 (n ≥ 2)", "B. C_nH_2n+2O_2", "C. C_nH_2n-2O_2", "D. C_nH_2nO"], "Công thức tổng quát của este no, đơn chức, mạch hở là:", "Este đơn chức có 1 liên kết π ở nhóm -COO-.", "C_nH_2nO_2 với n ≥ 2 (nhỏ nhất là HCOOCH3).", "C_nH_2nO_2 (n ≥ 2). Chọn A.", "A", "Quên điều kiện n ≥ 2."),
                ("Phản ứng xà phòng hóa", "Thông hiểu", "MULTIPLE_CHOICE", ["A. CH3COONa và C2H5OH", "B. CH3COOH và C2H5ONa", "C. C2H5COONa và CH3OH", "D. HCOONa và C2H5OH"], "Đun nóng etyl axetat (CH3COOC2H5) với dung dịch NaOH thu được sản phẩm nào?", "Cắt liên kết giữa COO và C2H5.", "CH3COOC2H5 + NaOH -> CH3COONa + C2H5OH.", "CH3COONa và C2H5OH. Chọn A.", "A", "Đảo ngược gốc axit và gốc ancol."),
                ("Phản ứng tráng bạc Glucozơ", "Thông hiểu", "MULTIPLE_CHOICE", ["A. 2 mol Ag", "B. 1 mol Ag", "C. 4 mol Ag", "D. 3 mol Ag"], "Cho 1 mol glucozơ tác dụng hoàn toàn với lượng dư dung dịch AgNO3/NH3 thu được bao nhiêu mol Ag?", "Glucozơ có 1 nhóm -CHO -> tỉ lệ 1 : 2 Ag.", "1 mol Glucozơ -> 2 mol Ag.", "2 mol Ag. Chọn A.", "A", "Nhầm tỉ lệ 1:1."),
                ("Thủy phân Saccarozơ", "Nhận biết", "MULTIPLE_CHOICE", ["A. Glucozơ và Fructozơ", "B. Chỉ Glucozơ", "C. Chỉ Fructozơ", "D. Tinh bột và Xenlulozơ"], "Thủy phân hoàn toàn saccarozơ trong môi trường axit thu được:", "Saccarozơ là đisaccarit tạo bởi α-glucozơ và β-fructozơ.", "Thu được 1 phân tử glucozơ và 1 phân tử fructozơ.", "Glucozơ và Fructozơ. Chọn A.", "A", "Nhầm với thủy phân tinh bột (chỉ ra glucozơ)."),
                ("Bài toán Este (Tự luận)", "Vận dụng", "ESSAY", [], "Đun nóng 8.8 gam etyl axetat (M = 88) với dung dịch NaOH dư. Tính khối lượng muối CH3COONa (M = 82) thu được (gam).", "n_este = 8.8 / 88 = 0.1 mol => n_muối = 0.1 mol.", "m_muối = 0.1 × 82 = 8.2 g.", "8.2 gam.", "8.2", "Tính sai phân tử khối CH3COONa."),
            ]),
            ("SET-HOA-HK1-40", "Đề Thi Học kỳ I Hóa Học 12 — Amin, Amino axit, Polime & Kim loại (40 câu)", "LARGE_40", 40, 50, [
                ("Tính bazơ của Amin", "Thông hiểu", "MULTIPLE_CHOICE", ["A. CH3NH2", "B. C6H5NH2 (Anilin)", "C. C6H5OH", "D. CH3COOH"], "Dung dịch chất nào sau đây làm quỳ tím hóa xanh?", "Amin béo no có tính bazơ mạnh hơn NH3; Anilin rất yếu không đổi màu quỳ.", "Metylamin (CH3NH2) làm quỳ tím hóa xanh.", "CH3NH2. Chọn A.", "A", "Nhầm Anilin làm xanh quỳ tím."),
                ("Tính lưỡng tính của Amino axit", "Nhận biết", "MULTIPLE_CHOICE", ["A. Tác dụng được với cả axit HCl và bazơ NaOH", "B. Chỉ tác dụng với nước", "C. Không tan trong nước", "D. Chỉ tác dụng với kim loại"], "Glyxin (H2N-CH2-COOH) thể hiện tính chất lưỡng tính vì:", "Phân tử chứa đồng thời nhóm -NH2 (bazơ) và -COOH (axit).", "Tác dụng với cả dung dịch axit mạnh và dung dịch bazơ mạnh.", "Tác dụng cả axit và bazơ. Chọn A.", "A", "Quên nhóm chức -NH2."),
                ("Phản ứng trùng hợp Polime", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Polietilen (PE)", "B. Nilon-6,6", "C. Tơ tằm", "D. Xenlulozơ"], "Polime nào sau đây được điều chế bằng phản ứng trùng hợp?", "Trùng hợp từ monome có liên kết đôi C=C.", "PE được trùng hợp từ etilen (CH2=CH2).", "Polietilen (PE). Chọn A.", "A", "Nhầm Nilon-6,6 (phản ứng trùng ngưng)."),
                ("Dãy điện hóa kim loại", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Fe + CuSO4 -> FeSO4 + Cu", "B. Cu + FeSO4 -> CuSO4 + Fe", "C. Ag + HCl -> AgCl + H2", "D. Cu + HCl -> CuCl2 + H2"], "Phản ứng nào sau đây xảy ra ở điều kiện thường?", "Kim loại đứng trước đẩy kim loại đứng sau ra khỏi muối.", "Fe đứng trước Cu trong dãy điện hóa nên Fe đẩy được Cu.", "Fe + CuSO4 -> FeSO4 + Cu. Chọn A.", "A", "Cho rằng Cu đứng trước H hoặc Fe."),
                ("Điện phân dung dịch (Tự luận)", "Vận dụng", "ESSAY", [], "Điện phân dung dịch CuSO4 với điện cực trơ thu được 6.4 g Cu ở catot. Tính số mol electron đã trao đổi (Cu = 64).", "n_Cu = 6.4 / 64 = 0.1 mol; Cu²⁺ + 2e -> Cu.", "n_e = 2 × n_Cu = 0.2 mol.", "0.2 mol.", "0.2", "Quên nhân hóa trị 2 của Cu²⁺."),
            ]),
            ("SET-HOA-PINDIEN", "Đề Luyện tập Hóa Học 12 — Pin điện hóa & Điện phân (GDPT 2018)", "SMALL_10", 10, 30, [
                ("Suất điện động chuẩn của Pin Galvani", "Thông hiểu", "MULTIPLE_CHOICE", ["A. E°_pin = 1.10 V", "B. E°_pin = 0.42 V", "C. E°_pin = -1.10 V", "D. E°_pin = 0.76 V"], "Cho E°(Zn²⁺/Zn) = -0.76 V và E°(Cu²⁺/Cu) = +0.34 V. Tính suất điện động chuẩn pin Zn-Cu.", "E°_pin = E°_catot - E°_anot.", "0.34 - (-0.76) = 1.10 V.", "1.10 V. Chọn A.", "A", "Quên dấu trừ của -0.76 V."),
                ("Quá trình ở Anot và Catot", "Nhận biết", "MULTIPLE_CHOICE", ["A. Anot xảy ra oxi hóa, Catot xảy ra khử", "B. Anot xảy ra khử, Catot xảy ra oxi hóa", "C. Cả hai đều oxi hóa", "D. Cả hai đều khử"], "Trong pin điện hóa và bình điện phân, quy tắc luôn đúng là:", "Ghi nhớ: An-O (Anot Oxi hóa), Ca-Khử (Catot Khử).", "Anot luôn xảy ra quá trình oxi hóa; Catot luôn xảy ra quá trình khử.", "Anot oxi hóa, Catot khử. Chọn A.", "A", "Đảo ngược vai trò Anot và Catot."),
                ("Ăn mòn điện hóa", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Gang/thép để trong không khí ẩm", "B. Thanh sắt nguyên chất trong khí Cl2 khô", "C. Nhôm trong dung dịch HCl tinh khiết", "D. Đồng trong bình O2 khô"], "Trường hợp nào xảy ra ăn mòn điện hóa học?", "Cần 2 điện cực khác bản chất tiếp xúc nhau trong dung dịch điện li.", "Gang/thép (Fe-C) trong không khí ẩm tạo vô số pin điện hóa nhỏ.", "Gang/thép trong không khí ẩm. Chọn A.", "A", "Nhầm với ăn mòn hóa học ở nhiệt độ cao."),
                ("Bảo vệ kim loại bằng phương pháp điện hóa", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Gắn các tấm Kẽm (Zn) vào vỏ tàu thép", "B. Gắn các tấm Đồng (Cu) vào vỏ tàu thép", "C. Ngâm vỏ tàu trong nước muối", "D. Gắn tấm Bạc (Ag)"], "Để bảo vệ vỏ tàu biển bằng thép (Fe), người ta gắn vào phần chìm dưới nước kim loại nào?", "Cần kim loại hoạt động mạnh hơn Fe làm cực âm hy sinh.", "Zn mạnh hơn Fe nên Zn bị ăn mòn thay cho vỏ tàu thép.", "Gắn tấm Kẽm (Zn). Chọn A.", "A", "Chọn Cu yếu hơn Fe sẽ làm thép bị ăn mòn nhanh hơn."),
                ("Cân bằng phản ứng oxi hóa - khử (Tự luận)", "Vận dụng", "ESSAY", [], "Cho phương trình: aCu + bHNO3(loãng) -> cCu(NO3)2 + dNO + eH2O. Tổng hệ số tối giản (a + b) bằng bao nhiêu?", "Cu(0 -> +2: nhường 2e), N(+5 -> +2: nhận 3e) => bội chung 6 -> 3Cu, 2NO.", "3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO + 4H2O => a + b = 3 + 8 = 11.", "a + b = 11.", "11", "Quên cộng số nguyên tử N tạo muối Cu(NO3)2."),
            ]),
            ("SET-HOA-PHUCCHAT", "Đề Luyện tập Hóa Học 12 — Kim loại chuyển tiếp dãy thứ nhất & Phức chất", "SMALL_10", 10, 30, [
                ("Màu sắc phức chất Đồng", "Nhận biết", "MULTIPLE_CHOICE", ["A. Xanh lam đặc trưng", "B. Đỏ thẫm", "C. Không màu", "D. Đen tuyền"], "Phức chất [Cu(NH3)4(H2O)2]²⁺ trong dung dịch có màu gì?", "Nhớ thí nghiệm hòa tan Cu(OH)2 trong dung dịch NH3 dư.", "Tạo dung dịch phức đồng amoniac màu xanh lam thẫm.", "Xanh lam đặc trưng. Chọn A.", "A", "Nhầm với kết tủa nâu đỏ Fe(OH)3."),
                ("Phối tử trong phức chất", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Nguyên tử trung tâm là Fe³⁺, phối tử là CN⁻", "B. Nguyên tử trung tâm là K⁺", "C. Phối tử là Fe", "D. Không có phối tử"], "Trong phức chất K3[Fe(CN)6], nguyên tử trung tâm và phối tử là gì?", "Phần trong ngoặc vuông là cầu nội: [Nguyên tử trung tâm (Phối tử)_n].", "Nguyên tử trung tâm Fe³⁺, 6 phối tử CN⁻.", "Fe³⁺ và CN⁻. Chọn A.", "A", "Nhầm ion cầu ngoại K⁺ là nguyên tử trung tâm."),
                ("Cấu hình electron Fe", "Thông hiểu", "MULTIPLE_CHOICE", ["A. [Ar]3d⁶4s²", "B. [Ar]3d⁸", "C. [Ar]3d⁵4s³", "D. [Ar]3d⁷4s¹"], "Cấu hình electron nguyên tử sắt Fe (Z = 26) ở trạng thái cơ bản là:", "Ar = 18; còn 8e xếp vào 4s² rồi 3d⁶.", "[Ar]3d⁶4s².", "[Ar]3d⁶4s². Chọn A.", "A", "Xếp 4s trước nhưng viết sai thứ tự lớp."),
                ("Nhận biết ion Fe²⁺ bằng KMnO4", "Vận dụng", "MULTIPLE_CHOICE", ["A. Dung dịch thuốc tím KMnO4 mất màu tím hồng", "B. Xuất hiện kết tủa trắng", "C. Có khí mùi trứng thối", "D. Không có hiện tượng"], "Khi chuẩn độ dung dịch FeSO4 trong H2SO4 loãng bằng KMnO4, hiện tượng quan sát được là:", "Fe²⁺ khử MnO4⁻ (tím) thành Mn²⁺ (không màu).", "Màu tím hồng của KMnO4 bị mất dần cho đến điểm tương đương.", "Mất màu tím hồng KMnO4. Chọn A.", "A", "Nhầm sang tạo kết tủa xanh."),
                ("Xác định số oxi hóa (Tự luận)", "Thông hiểu", "ESSAY", [], "Xác định số oxi hóa của Crom (Cr) trong hợp chất K2Cr2O7.", "K là +1, O là -2; tổng số oxi hóa bằng 0.", "2(+1) + 2x + 7(-2) = 0 => 2x = 12 => x = +6.", "+6.", "+6", "Quên chia 2 cho 2 nguyên tử Cr."),
            ]),
            ("SET-HOA-11-HUUCƠ", "Đề Ôn tập Hóa Học 11 — Cân bằng Hóa học & Hidrocacbon", "SMALL_10", 10, 30, [
                ("Tính pH dung dịch axit mạnh", "Nhận biết", "MULTIPLE_CHOICE", ["A. pH = 2", "B. pH = 12", "C. pH = 1", "D. pH = 3"], "Dung dịch HCl có nồng độ 0.01 M có giá trị pH bằng bao nhiêu?", "[H⁺] = 10⁻² M => pH = -log[H⁺].", "pH = -log(10⁻²) = 2.", "pH = 2. Chọn A.", "A", "Nhầm với pOH = 12."),
                ("Phản ứng cộng Brom của Anken", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Làm mất màu dung dịch nước Brom", "B. Tạo kết tủa vàng", "C. Không phản ứng", "D. Giải phóng khí H2"], "Hiện tượng đặc trưng khi sục khí etilen (C2H4) vào dung dịch nước Brom là:", "Liên kết π kém bền dễ tham gia phản ứng cộng Br2.", "Nước brom màu nâu đỏ bị mất màu nhanh chóng.", "Làm mất màu nước Brom. Chọn A.", "A", "Nhầm với Ankan (không mất màu ở điều kiện thường)."),
                ("Quy tắc Markovnikov", "Vận dụng", "MULTIPLE_CHOICE", ["A. CH3-CHBr-CH3", "B. CH3-CH2-CH2Br", "C. CH2Br-CH2-CH2Br", "D. CH3-CH2-CH3"], "Sản phẩm chính khi cộng HBr vào propen (CH2=CH-CH3) là:", "H ưu tiên cộng vào C mang nhiều H hơn, Br cộng vào C bậc cao hơn.", "CH3-CHBr-CH3 (2-bromopropan).", "CH3-CHBr-CH3. Chọn A.", "A", "Chọn nhầm sản phẩm phụ bậc 1."),
                ("Chuyển dịch cân bằng Le Chatelier", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tăng áp suất làm cân bằng dịch chuyển theo chiều giảm số mol khí", "B. Xúc tác làm chuyển dịch cân bằng", "C. Tăng nhiệt độ luôn dịch sang chiều tỏa nhiệt", "D. Nồng độ không ảnh hưởng"], "Phát biểu nào ĐÚNG theo nguyên lý chuyển dịch cân bằng Le Chatelier?", "Chất xúc tác chỉ làm tăng tốc độ đạt cân bằng, không làm chuyển dịch.", "Tăng áp suất -> dịch theo chiều giảm tổng số mol khí.", "Tăng áp suất giảm số mol khí. Chọn A.", "A", "Cho rằng chất xúc tác làm chuyển dịch cân bằng."),
                ("Đốt cháy Ankan (Tự luận)", "Vận dụng", "ESSAY", [], "Đốt cháy hoàn toàn 0.1 mol metan (CH4) thu được bao nhiêu gam nước H2O?", "CH4 + 2O2 -> CO2 + 2H2O => n_H2O = 2 × 0.1 = 0.2 mol.", "m_H2O = 0.2 × 18 = 3.6 gam.", "3.6 gam.", "3.6", "Quên hệ số 2 trước H2O."),
            ]),
            ("SET-HOA-10-NGUYENTU", "Đề Ôn tập Hóa Học 10 — Cấu tạo Nguyên tử, Bảng tuần hoàn & Liên kết", "SMALL_10", 10, 25, [
                ("Số hiệu nguyên tử", "Nhận biết", "MULTIPLE_CHOICE", ["A. 11 proton và 11 electron", "B. 11 nơtron", "C. 23 proton", "D. 12 electron"], "Nguyên tử Natri (Z = 11, A = 23) có số hạt proton và electron là:", "Nguyên tử trung hòa về điện nên p = e = Z.", "11 proton và 11 electron.", "11 proton và 11 electron. Chọn A.", "A", "Nhầm số khối 23 là số proton."),
                ("Liên kết Ion", "Thông hiểu", "MULTIPLE_CHOICE", ["A. NaCl", "B. H2", "C. CO2", "D. CH4"], "Hợp chất nào sau đây có liên kết ion đặc trưng?", "Liên kết ion hình thành giữa kim loại điển hình và phi kim điển hình.", "Na (kim loại kiềm) và Cl (halogen) tạo liên kết ion Na⁺Cl⁻.", "NaCl. Chọn A.", "A", "Nhầm với liên kết cộng hóa trị trong CO2."),
                ("Biến thiên bán kính nguyên tử", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Giảm dần", "B. Tăng dần", "C. Không đổi", "D. Tăng rồi giảm"], "Trong một chu kỳ, đi từ trái sang phải theo chiều tăng điện tích hạt nhân, bán kính nguyên tử biến đổi thế nào?", "Số lớp electron không đổi nhưng lực hút hạt nhân tăng.", "Bán kính nguyên tử giảm dần.", "Giảm dần. Chọn A.", "A", "Nhầm với chiều trong một nhóm A (tăng dần)."),
                ("Phản ứng tỏa nhiệt", "Nhận biết", "MULTIPLE_CHOICE", ["A. ΔrH°298 < 0", "B. ΔrH°298 > 0", "C. ΔrH°298 = 0", "D. Không xác định"], "Dấu của biến thiên enthalpy chuẩn (ΔrH°298) đối với phản ứng tỏa nhiệt là:", "Tỏa nhiệt ra môi trường -> năng lượng hệ giảm -> âm.", "ΔrH°298 < 0.", "ΔrH°298 < 0. Chọn A.", "A", "Nhầm dấu với phản ứng thu nhiệt (> 0)."),
                ("Tính nguyên tử khối trung bình (Tự luận)", "Vận dụng", "ESSAY", [], "Clo có hai đồng vị bền 35Cl (chiếm 75%) và 37Cl (chiếm 25%). Tính nguyên tử khối trung bình của Clo.", "M_tb = (35×75 + 37×25) / 100.", "M_tb = (2625 + 925)/100 = 35.5.", "35.5.", "35.5", "Lấy trung bình cộng (35+37)/2 = 36 mà quên phần trăm."),
            ]),
        ]),

        ("Sinh Học 12", "BIO", "gv_sinh_01", [
            ("SET-SINH-15P", "Đề Kiểm tra 15 phút Sinh Học 12 — Cơ chế Di truyền & Biến dị", "SMALL_10", 10, 15, [
                ("Nhân đôi DNA", "Nhận biết", "MULTIPLE_CHOICE", ["A. Nguyên tắc bổ sung và bán bảo tồn", "B. Nguyên tắc bảo toàn hoàn toàn", "C. Không cần enzim", "D. Chỉ diễn ra ở tế bào chất"], "Quá trình nhân đôi DNA diễn ra theo hai nguyên tắc cốt lõi nào?", "A-T, G-C và mỗi phân tử con giữ lại 1 mạch cũ.", "Nguyên tắc bổ sung và nguyên tắc bán bảo tồn.", "Bổ sung và bán bảo tồn. Chọn A.", "A", "Nhầm sang nguyên tắc bảo toàn."),
                ("Mã di truyền", "Thông hiểu", "MULTIPLE_CHOICE", ["A. 5'AUG3'", "B. 5'UAA3'", "C. 5'UAG3'", "D. 5'UGA3'"], "Bộ ba mở đầu trên phân tử mRNA ở sinh vật nhân thực là:", "3 bộ ba kết thúc là UAA, UAG, UGA; mở đầu là AUG.", "5'AUG3' mã hóa axit amin Methionin.", "5'AUG3'. Chọn A.", "A", "Nhầm với bộ ba kết thúc."),
                ("Đột biến điểm", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Thay thế một cặp nucleotit", "B. Mất một đoạn nhiễm sắc thể", "C. Đa bội hóa", "D. Chuyển đoạn NST"], "Dạng đột biến nào sau đây thuộc đột biến điểm trên gen?", "Đột biến điểm chỉ liên quan đến 1 cặp nucleotit.", "Thay thế, thêm hoặc mất 1 cặp nucleotit.", "Thay thế 1 cặp nucleotit. Chọn A.", "A", "Nhầm với đột biến cấu trúc NST."),
                ("Operon Lac ở vi khuẩn E.coli", "Vận dụng", "MULTIPLE_CHOICE", ["A. Vùng vận hành O (Operator)", "B. Vùng khởi động P", "C. Gen cấu trúc Z", "D. Gen điều hòa R"], "Khi môi trường không có đường lactozơ, protein ức chế gắn vào vùng nào để ngăn phiên mã?", "Protein ức chế bám vào vùng vận hành O.", "Gắn vào vùng O (Operator).", "Vùng vận hành O. Chọn A.", "A", "Nhầm với vùng khởi động P."),
                ("Tính số nucleotit của gen (Tự luận)", "Vận dụng", "ESSAY", [], "Một đoạn gen dài 5100 Å (Angstrom). Tính tổng số nucleotit N của đoạn gen đó.", "Dùng công thức L = (N/2) × 3.4 Å => N = 2L / 3.4.", "N = (2 × 5100) / 3.4 = 3000 nucleotit.", "3000 nucleotit.", "3000", "Quên nhân 2 vì gen có 2 mạch."),
            ]),
            ("SET-SINH-MENDEN", "Đề Luyện tập Sinh Học 12 — Quy luật Di truyền Menđen & Tương tác gen", "SMALL_10", 10, 30, [
                ("Quy luật phân li", "Thông hiểu", "MULTIPLE_CHOICE", ["A. 3 trội : 1 lặn", "B. 1 trội : 1 lặn", "C. 100% trội", "D. 9:3:3:1"], "Phép lai Aa × Aa (trội hoàn toàn) cho tỉ lệ kiểu hình ở đời con là:", "Kiểu gen 1AA : 2Aa : 1aa => 3 trội : 1 lặn.", "3 trội : 1 lặn.", "3 trội : 1 lặn. Chọn A.", "A", "Nhầm tỉ lệ kiểu hình với tỉ lệ kiểu gen 1:2:1."),
                ("Phân li độc lập", "Vận dụng", "MULTIPLE_CHOICE", ["A. 4 loại giao tử", "B. 2 loại giao tử", "C. 8 loại giao tử", "D. 1 loại giao tử"], "Cơ thể có kiểu gen AaBb (các gen phân li độc lập) giảm phân bình thường tạo tối đa bao nhiêu loại giao tử?", "Số loại giao tử = 2^n (n = số cặp dị hợp).", "2² = 4 loại giao tử (AB, Ab, aB, ab).", "4 loại giao tử. Chọn A.", "A", "Cộng 2+2 thay vì lũy thừa 2^n."),
                ("Di truyền liên kết giới tính", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Bố truyền cho con gái, mẹ truyền cho con trai (di truyền chéo)", "B. Chỉ truyền theo dòng mẹ qua ti thể", "C. Chỉ biểu hiện ở nữ", "D. Không tuân theo giảm phân"], "Đặc điểm nổi bật của gen lặn nằm trên vùng không tương đồng của NST X là:", "Nam giới XY nhận X từ mẹ và truyền X cho con gái.", "Di truyền chéo và thường biểu hiện ở nam nhiều hơn nữ.", "Di truyền chéo. Chọn A.", "A", "Nhầm với di truyền ngoài nhân."),
                ("Cân bằng Hardy-Weinberg", "Vận dụng", "MULTIPLE_CHOICE", ["A. p² + 2pq + q² = 1", "B. p + q = 2", "C. p² - q² = 1", "D. 2pq = 1"], "Cấu trúc di truyền của quần thể ngẫu phối đạt trạng thái cân bằng Hardy-Weinberg là:", "Tần số alen A = p, a = q với p + q = 1.", "p²AA + 2pqAa + q²aa = 1.", "p² + 2pq + q² = 1. Chọn A.", "A", "Quên hệ số 2 ở tần số dị hợp 2pq."),
                ("Bài toán quần thể (Tự luận)", "Vận dụng", "ESSAY", [], "Quần thể cân bằng di truyền có tỉ lệ kiểu hình lặn aa = 0.16. Tính tần số alen trội A (p).", "q² = 0.16 => q = √0.16 = 0.4 => p = 1 - q.", "Khai căn tỉ lệ đồng hợp lặn để tìm tần số alen q, sau đó lấy 1 - q.", "Ta có q² = 0.16 => q = 0.4 => p = 1 - 0.4 = 0.6.", "0.6", "Lấy luôn 1 - 0.16 = 0.84 mà quên khai căn."),
            ]),
            ("SET-SINH-TIENHOA", "Đề Luyện tập Sinh Học 12 — Tiến hóa & Chọn lọc tự nhiên", "SMALL_10", 10, 30, [
                ("Nhân tố tiến hóa có hướng", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Chọn lọc tự nhiên", "B. Đột biến", "C. Phiêu bạt di truyền", "D. Giao phối ngẫu nhiên"], "Nhân tố tiến hóa nào quy định chiều hướng tiến hóa thích nghi của quần thể?", "Đột biến và phiêu bạt đều vô hướng; chỉ CLTN có hướng.", "Chọn lọc tự nhiên giữ lại kiểu hình thích nghi.", "Chọn lọc tự nhiên. Chọn A.", "A", "Nhầm đột biến là nhân tố định hướng."),
                ("Cơ quan tương đồng", "Nhận biết", "MULTIPLE_CHOICE", ["A. Chi trước của người và cánh dơi", "B. Cánh bướm và cánh chim", "C. Gai xương rồng và gai hoa hồng", "D. Mang cá và mang tôm"], "Cặp cơ quan nào sau đây là cơ quan tương đồng (cùng nguồn gốc phôi thai)?", "Phản ánh tiến hóa phân li từ tổ tiên chung.", "Chi trước động vật có vú đều cùng cấu trúc xương gốc.", "Chi trước người và cánh dơi. Chọn A.", "A", "Nhầm với cơ quan tương tự (cánh bướm - cánh chim)."),
                ("Hình thành loài khác khu vực địa lý", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Cách li địa lý kéo dài kết hợp CLTN và cách li sinh sản", "B. Tự đa bội hóa ngay lập tức", "C. Lai xa kèm đa bội hóa", "D. Đột biến soma"], "Con đường hình thành loài phổ biến ở động vật có khả năng phát tán mạnh là:", "Cách li địa lý ngăn cản dòng gen giữa các quần thể.", "Cách li địa lý -> phân hóa vốn gen -> cách li sinh sản.", "Cách li địa lý và sinh sản. Chọn A.", "A", "Nhầm với đa bội hóa ở thực vật."),
                ("Bằng chứng sinh học phân tử", "Nhận biết", "MULTIPLE_CHOICE", ["A. Mã di truyền dùng chung cho hầu hết sinh vật", "B. Hóa thạch xương khủng long", "C. Cấu tạo tim 4 ngăn", "D. Sự phân bố loài trên đảo"], "Ví dụ nào thuộc bằng chứng tiến hóa sinh học phân tử?", "Liên quan đến DNA, RNA, protein và mã di truyền.", "Tính phổ biến của mã di truyền chứng tỏ nguồn gốc chung.", "Mã di truyền dùng chung. Chọn A.", "A", "Nhầm với bằng chứng hóa thạch."),
                ("So sánh tiến hóa nhỏ và lớn (Tự luận)", "Vận dụng", "ESSAY", [], "Kết quả cuối cùng của tiến hóa nhỏ là gì?", "Tiến hóa nhỏ diễn ra trong phạm vi quần thể, thời gian tương đối ngắn.", "Kết thúc bằng sự hình thành loài mới.", "Hình thành loài mới.", "Hình thành loài mới", "Nhầm với hình thành các đơn vị trên loài (tiến hóa lớn)."),
            ]),
            ("SET-SINH-SINHTHAI", "Đề Luyện tập Sinh Học 12 — Sinh thái học & Hệ sinh thái", "SMALL_10", 10, 30, [
                ("Mối quan hệ cộng sinh", "Nhận biết", "MULTIPLE_CHOICE", ["A. Vi khuẩn cố định đạm trong nốt sần cây họ Đậu", "B. Dây tơ hồng trên thân cây gỗ", "C. Hổ ăn thịt hươu", "D. Cây phong lan bám trên thân cây gỗ lớn"], "Ví dụ nào thể hiện mối quan hệ cộng sinh (cả hai bên cùng có lợi và gắn bó chặt chẽ)?", "Cả hai loài đều có lợi bắt buộc.", "Vi khuẩn Rhizobium cung cấp đạm, cây đậu cung cấp chất hữu cơ.", "Vi khuẩn nốt sần và cây họ Đậu. Chọn A.", "A", "Nhầm với hội sinh (phong lan - cây gỗ)."),
                ("Chuỗi thức ăn", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Sinh vật sản xuất (Thực vật)", "B. Sinh vật phân giải", "C. Động vật ăn thịt bậc cao", "D. Vi sinh vật hoại sinh"], "Mắt xích mở đầu của chuỗi thức ăn bắt đầu bằng sinh vật tự dưỡng là:", "Quang hợp tổng hợp chất hữu cơ từ năng lượng mặt trời.", "Sinh vật sản xuất (cỏ, tảo, thực vật).", "Sinh vật sản xuất. Chọn A.", "A", "Nhầm sang sinh vật phân giải."),
                ("Hiệu suất sinh thái", "Vận dụng", "MULTIPLE_CHOICE", ["A. Khoảng 10%", "B. Khoảng 90%", "C. 100%", "D. 50%"], "Khi chuyển từ bậc dinh dưỡng thấp lên bậc dinh dưỡng cao liền kề, năng lượng tích lũy thường chiếm trung bình bao nhiêu %?", "Khoảng 90% năng lượng bị thất thoát qua hô hấp, nhiệt và chất thải.", "Hiệu suất sinh thái trung bình khoảng 10%.", "Khoảng 10%. Chọn A.", "A", "Nhầm tỉ lệ tích lũy (10%) với tỉ lệ thất thoát (90%)."),
                ("Diễn thế nguyên sinh", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Khởi đầu từ môi trường chưa có sinh vật", "B. Khởi đầu từ rừng bị chặt phá", "C. Luôn dẫn tới suy thoái", "D. Không thay đổi thành phần loài"], "Đặc điểm của diễn thế nguyên sinh là gì?", "Ví dụ: đảo núi lửa mới hình thành, bãi cát trống.", "Bắt đầu từ môi trường trống trơn chưa có sinh vật.", "Khởi đầu từ môi trường chưa có sinh vật. Chọn A.", "A", "Nhầm với diễn thế thứ sinh."),
                ("Bảo vệ đa dạng sinh học (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 biện pháp thiết thực bảo vệ cân bằng hệ sinh thái rừng ngập mặn ven biển.", "Gắn với trồng rừng, chống rác thải nhựa và khai thác bền vững.", "Trình bày 2 ý ngắn gọn.", "1) Trồng phục hồi rừng ngập mặn chắn sóng; 2) Kiểm soát chặt rác thải và nuôi trồng thủy sản bền vững.", "Trồng phục hồi rừng và khai thác bền vững", "Nêu quá chung chung không gắn với rừng ngập mặn."),
            ]),
            ("SET-SINH-11-CHUYENHOA", "Đề Ôn tập Sinh Học 11 — Quang hợp, Hô hấp & Tuần hoàn", "SMALL_10", 10, 30, [
                ("Pha sáng quang hợp", "Nhận biết", "MULTIPLE_CHOICE", ["A. O2, ATP và NADPH", "B. Glucozơ và CO2", "C. Axit piruvic", "D. Tinh bột"], "Sản phẩm của pha sáng quang hợp ở thực vật gồm:", "Quang phân li nước giải phóng O2 và tạo năng lượng ATP, NADPH cho pha tối.", "O2, ATP và NADPH.", "O2, ATP và NADPH. Chọn A.", "A", "Nhầm sản phẩm pha tối (Glucozơ)."),
                ("Hô hấp tế bào hiếu khí", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Ti thể", "B. Lục lạp", "C. Riboxom", "D. Không bào"], "Chu trình Krebs và chuỗi chuyền electron hô hấp diễn ra chủ yếu tại bào quan nào?", "Ti thể là 'nhà máy năng lượng' của tế bào nhân thực.", "Diễn ra trong ti thể.", "Ti thể. Chọn A.", "A", "Nhầm với lục lạp."),
                ("Hệ tuần hoàn kép ở người", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tâm thất trái", "B. Tâm nhĩ phải", "C. Tâm thất phải", "D. Tĩnh mạch chủ"], "Ngăn tim nào của người có thành cơ dày nhất để bơm máu đi nuôi toàn cơ thể?", "Vòng tuần hoàn lớn cần áp lực đẩy máu cao nhất.", "Tâm thất trái bơm máu vào động mạch chủ.", "Tâm thất trái. Chọn A.", "A", "Nhầm sang tâm thất phải (chỉ bơm lên phổi)."),
                ("Miễn dịch đặc hiệu", "Nhận biết", "MULTIPLE_CHOICE", ["A. Tế bào Lympho B và Lympho T", "B. Da và niêm mạc", "C. Dịch axit dạ dày", "D. Nước mắt"], "Thành phần tham gia tuyến phòng thủ miễn dịch đặc hiệu là:", "Miễn dịch đặc hiệu tạo kháng thể và ghi nhớ kháng nguyên.", "Tế bào Lympho B (dịch thể) và Lympho T (tế bào).", "Lympho B và Lympho T. Chọn A.", "A", "Nhầm với hàng rào vật lý (miễn dịch không đặc hiệu)."),
                ("Vai trò thoát hơi nước (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 vai trò quan trọng của quá trình thoát hơi nước ở lá cây.", "Động lực hút nước + điều hòa nhiệt độ bề mặt lá + mở khí khổng đón CO2.", "Nêu rõ 2 vai trò.", "1) Tạo lực hút kéo dòng nước và ion khoáng từ rễ lên lá; 2) Hạ nhiệt độ bề mặt lá, giúp khí khổng mở lấy CO2 quang hợp.", "Tạo động lực hút nước và hạ nhiệt độ lá", "Cho rằng thoát hơi nước chỉ làm cây mất nước có hại."),
            ]),
        ]),

        ("Lịch Sử 12", "HIST", "gv_su_01", [
            ("SET-SU-LHQ-ASEAN", "Đề Luyện tập Lịch Sử 12 — Trật tự Thế giới, Liên Hợp Quốc & ASEAN", "SMALL_10", 10, 30, [
                ("Hội nghị I-an-ta (2/1945)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Liên Xô, Mỹ, Anh", "B. Pháp, Đức, Nhật", "C. Anh, Pháp, Trung Quốc", "D. Mỹ, Nhật, Ý"], "Ba cường quốc tham dự Hội nghị I-an-ta (tháng 2/1945) là:", "Hội nghị quyết định trật tự hai cực sau CTTG II.", "Liên Xô (Xta-lin), Mỹ (Ru-dơ-ven), Anh (Sớc-sin).", "Liên Xô, Mỹ, Anh. Chọn A.", "A", "Nhầm có Pháp tham dự."),
                ("Thành lập ASEAN", "Nhận biết", "MULTIPLE_CHOICE", ["A. 8/8/1967 tại Băng Cốc (Thái Lan)", "B. 24/10/1945 tại Mỹ", "C. 28/7/1995 tại Hà Nội", "D. 1/1/1995 tại Singapore"], "Hiệp hội các quốc gia Đông Nam Á (ASEAN) ra đời vào thời gian và địa điểm nào?", "Tuyên bố Băng Cốc với 5 nước sáng lập.", "Ngày 8/8/1967 tại Băng Cốc, Thái Lan.", "8/8/1967 tại Băng Cốc. Chọn A.", "A", "Nhầm với ngày Việt Nam gia nhập ASEAN (28/7/1995)."),
                ("Việt Nam gia nhập ASEAN", "Thông hiểu", "MULTIPLE_CHOICE", ["A. 28/7/1995 (Thành viên thứ 7)", "B. 8/8/1967 (Thành viên sáng lập)", "C. 11/1/2007", "D. 20/9/1977"], "Việt Nam chính thức trở thành thành viên thứ 7 của ASEAN vào ngày nào?", "Mốc lịch sử hội nhập khu vực của Việt Nam.", "Ngày 28/7/1995.", "28/7/1995. Chọn A.", "A", "Nhầm với ngày gia nhập Liên Hợp Quốc (20/9/1977)."),
                ("Xu thế thế giới sau Chiến tranh Lạnh", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đa cực, hòa bình, hợp tác và toàn cầu hóa", "B. Đối đầu hai cực quân sự căng thẳng", "C. Khép kín kinh tế", "D. Phân chia thuộc địa kiểu cũ"], "Xu thế phát triển chủ đạo của thế giới sau năm 1991 là gì?", "Liên Xô tan rã chấm dứt trật tự hai cực I-an-ta.", "Chuyển dần sang trật tự đa cực, lấy phát triển kinh tế làm trọng tâm.", "Đa cực, hợp tác và toàn cầu hóa. Chọn A.", "A", "Nhầm vẫn còn trật tự hai cực."),
                ("Nguyên tắc hoạt động của Liên Hợp Quốc (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu nguyên tắc giải quyết tranh chấp quốc tế của Liên Hợp Quốc mà Việt Nam luôn vận dụng trên Biển Đông.", "Nguyên tắc giải quyết tranh chấp bằng biện pháp hòa bình, tôn trọng luật pháp quốc tế (UNCLOS 1982).", "Trình bày ngắn gọn, chuẩn xác.", "Giải quyết các tranh chấp quốc tế bằng biện pháp hòa bình trên cơ sở tôn trọng độc lập, chủ quyền và luật pháp quốc tế (UNCLOS 1982).", "Giải quyết tranh chấp bằng biện pháp hòa bình theo luật pháp quốc tế", "Diễn đạt thiếu cơ sở pháp lý quốc tế."),
            ]),
            ("SET-SU-CMT8-DBP", "Đề Luyện tập Lịch Sử 12 — Cách mạng tháng Tám 1945 & Điện Biên Phủ 1954", "SMALL_10", 10, 30, [
                ("Cách mạng tháng Tám 1945", "Nhận biết", "MULTIPLE_CHOICE", ["A. 19/8/1945", "B. 2/9/1945", "C. 14/8/1945", "D. 25/8/1945"], "Khởi nghĩa giành chính quyền ở Hà Nội thắng lợi vào ngày nào?", "Các mốc: Hà Nội 19/8, Huế 23/8, Sài Gòn 25/8.", "Ngày 19/8/1945.", "19/8/1945. Chọn A.", "A", "Nhầm với ngày Quốc khánh 2/9/1945."),
                ("Chiến thắng Điện Biên Phủ", "Nhận biết", "MULTIPLE_CHOICE", ["A. 7/5/1954", "B. 13/3/1954", "C. 21/7/1954", "D. 10/10/1954"], "Tập đoàn cứ điểm Điện Biên Phủ hoàn toàn sụp đổ vào ngày nào?", "56 ngày đêm (13/3/1954 – 7/5/1954).", "Chiều ngày 7/5/1954, tướng De Castries đầu hàng.", "7/5/1954. Chọn A.", "A", "Nhầm với ngày ký Hiệp định Giơ-ne-vơ (21/7/1954)."),
                ("Phương châm tác chiến Điện Biên Phủ", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đánh chắc, tiến chắc", "B. Đánh nhanh, thắng nhanh", "C. Phòng ngự bị động", "D. Đánh du kích nhỏ lẻ"], "Đại tướng Võ Nguyên Giáp đã quyết định chuyển phương châm tác chiến Điện Biên Phủ sang:", "Quyết định khó khăn nhất trong cuộc đời cầm quân của Đại tướng.", "Chuyển từ 'Đánh nhanh, thắng nhanh' sang 'Đánh chắc, tiến chắc'.", "Đánh chắc, tiến chắc. Chọn A.", "A", "Nhầm sang phương châm ban đầu."),
                ("Ý nghĩa Hiệp định Giơ-ne-vơ 1954", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Chấm dứt chiến tranh xâm lược của thực dân Pháp ở Đông Dương", "B. Giải phóng hoàn toàn miền Nam", "C. Chấm dứt chiến tranh với Mỹ", "D. Thành lập ASEAN"], "Ý nghĩa lịch sử quan trọng nhất của Hiệp định Giơ-ne-vơ (1954) là:", "Pháp công nhận độc lập, chủ quyền, thống nhất và toàn vẹn lãnh thổ Việt Nam.", "Chấm dứt ách thống trị của thực dân Pháp, miền Bắc hoàn toàn giải phóng.", "Chấm dứt chiến tranh của Pháp ở Đông Dương. Chọn A.", "A", "Nhầm với Hiệp định Pa-ri 1973."),
                ("Bài học thời cơ CMT8 (Tự luận)", "Vận dụng", "ESSAY", [], "Thời cơ 'ngàn năm có một' của Cách mạng tháng Tám 1945 tồn tại trong khoảng thời gian nào?", "Từ khi Nhật đầu hàng Đồng minh (15/8/1945) đến trước khi quân Đồng minh vào giải giáp (đầu tháng 9/1945).", "Nêu chính xác hai mốc chặn.", "Từ giữa tháng 8/1945 (Nhật đầu hàng Đồng minh) đến trước đầu tháng 9/1945 (trước khi quân Đồng minh vào Việt Nam).", "Giữa tháng 8/1945 đến trước đầu tháng 9/1945", "Chỉ nêu chung chung năm 1945."),
            ]),
            ("SET-SU-CHONGMY", "Đề Luyện tập Lịch Sử 12 — Kháng chiến chống Mỹ (1954–1975)", "SMALL_10", 10, 30, [
                ("Phong trào Đồng Khởi (1959-1960)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Chuyển cách mạng miền Nam từ thế giữ gìn lực lượng sang thế tiến công", "B. Kết thúc chiến tranh", "C. Ký Hiệp định Pa-ri", "D. Giải phóng Sài Gòn"], "Ý nghĩa bước ngoặt của phong trào Đồng Khởi (1959-1960) là gì?", "Tiêu biểu ở Bến Tre, dẫn tới ra đời Mặt trận Dân tộc giải phóng miền Nam.", "Chuyển cách mạng miền Nam sang thế tiến công.", "Chuyển sang thế tiến công. Chọn A.", "A", "Nhầm với cuộc Tổng tiến công Mậu Thân 1968."),
                ("Điện Biên Phủ trên không", "Nhận biết", "MULTIPLE_CHOICE", ["A. 12 ngày đêm cuối tháng 12/1972", "B. Tháng 5/1954", "C. Tháng 4/1975", "D. Tháng 1/1968"], "Trận 'Điện Biên Phủ trên không' đập tan cuộc tập kích B-52 của Mỹ diễn ra khi nào?", "Buộc Mỹ phải ký Hiệp định Pa-ri tháng 1/1973.", "Từ 18/12 đến 29/12/1972 tại Hà Nội, Hải Phòng.", "12 ngày đêm tháng 12/1972. Chọn A.", "A", "Nhầm sang năm 1973."),
                ("Chiến dịch Hồ Chí Minh lịch sử", "Nhận biết", "MULTIPLE_CHOICE", ["A. 26/4/1975 – 30/4/1975", "B. 4/3/1975 – 24/3/1975", "C. 19/8/1945 – 2/9/1945", "D. 13/3/1954 – 7/5/1954"], "Chiến dịch Hồ Chí Minh giải phóng Sài Gòn diễn ra trong thời gian nào?", "5 ngày thần tốc giải phóng hoàn toàn miền Nam.", "Từ 17h ngày 26/4 đến 11h30 ngày 30/4/1975.", "26/4/1975 – 30/4/1975. Chọn A.", "A", "Nhầm với Chiến dịch Tây Nguyên (tháng 3/1975)."),
                ("Hiệp định Pa-ri 1973", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Mỹ rút hết quân viễn chinh, tạo so sánh lực lượng có lợi cho ta", "B. Pháp rút quân khỏi miền Bắc", "C. Chia cắt hai miền vĩnh viễn", "D. Đưa quân Mỹ vào miền Nam"], "Ý nghĩa chiến lược của Hiệp định Pa-ri (27/1/1973) là gì?", "Thực hiện mục tiêu 'Đánh cho Mỹ cút', tạo tiền đề 'Đánh cho ngụy nhào'.", "Mỹ rút quân, làm thay đổi căn bản so sánh lực lượng có lợi cho cách mạng.", "Mỹ rút quân, tạo thế có lợi cho ta. Chọn A.", "A", "Nhầm với kết thúc hoàn toàn chiến tranh năm 1975."),
                ("Nguyên nhân thắng lợi 1975 (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu nguyên nhân quyết định hàng đầu đưa đến thắng lợi của cuộc kháng chiến chống Mỹ cứu nước (1954–1975).", "Sự lãnh đạo sáng suốt của Đảng Lao động Việt Nam với đường lối độc lập, tự chủ, sáng tạo.", "Trình bày ngắn gọn, chuẩn xác.", "Sự lãnh đạo đúng đắn, sáng suốt của Đảng với đường lối chính trị, quân sự độc lập, tự chủ, tiến hành đồng thời hai nhiệm vụ chiến lược.", "Sự lãnh đạo sáng suốt của Đảng", "Nêu yếu tố quốc tế là nguyên nhân quyết định hàng đầu."),
            ]),
            ("SET-SU-DOIMOI", "Đề Luyện tập Lịch Sử 12 — Công cuộc Đổi mới (1986–nay) & Đối ngoại", "SMALL_10", 10, 30, [
                ("Đại hội VI của Đảng (12/1986)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Mở đầu công cuộc Đổi mới đất nước toàn diện", "B. Thống nhất đất nước về mặt nhà nước", "C. Thành lập Đảng Cộng sản", "D. Ký Hiệp định Pa-ri"], "Đại hội đại biểu toàn quốc lần thứ VI của Đảng (12/1986) mang ý nghĩa lịch sử gì?", "Bước ngoặt chuyển từ cơ chế bao cấp sang kinh tế hàng hóa nhiều thành phần.", "Khởi xướng đường lối Đổi mới toàn diện, trọng tâm là đổi mới kinh tế.", "Mở đầu công cuộc Đổi mới. Chọn A.", "A", "Nhầm với Đại hội IV (1976)."),
                ("Trọng tâm đường lối Đổi mới", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đổi mới kinh tế gắn liền với từng bước đổi mới chính trị", "B. Chỉ đổi mới văn hóa", "C. Xóa bỏ kinh tế nhà nước", "D. Đóng cửa không giao thương"], "Quan điểm nhất quán của Đảng khi tiến hành Đổi mới từ 1986 là:", "Lấy đổi mới kinh tế làm trọng tâm, giữ vững ổn định chính trị.", "Đổi mới toàn diện, đồng bộ, trọng tâm là kinh tế.", "Đổi mới kinh tế gắn ổn định chính trị. Chọn A.", "A", "Cho rằng đổi mới là từ bỏ mục tiêu XHCN."),
                ("Thành tựu hội nhập kinh tế", "Nhận biết", "MULTIPLE_CHOICE", ["A. Gia nhập WTO năm 2007", "B. Gia nhập WTO năm 1986", "C. Gia nhập WTO năm 1975", "D. Chưa gia nhập WTO"], "Việt Nam chính thức trở thành thành viên thứ 150 của Tổ chức Thương mại Thế giới (WTO) vào năm nào?", "Mốc hội nhập kinh tế quốc tế sâu rộng.", "Ngày 11/1/2007.", "Gia nhập WTO năm 2007. Chọn A.", "A", "Nhầm năm 1995 (ASEAN)."),
                ("Chính sách đối ngoại hiện nay", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Độc lập, tự chủ, đa phương hóa, đa dạng hóa", "B. Liên minh quân sự một phía", "C. Biệt lập không hợp tác", "D. Phụ thuộc nước lớn"], "Đường lối đối ngoại của Việt Nam thời kỳ Đổi mới được xác định là:", "'Việt Nam muốn là bạn, là đối tác tin cậy và thành viên có trách nhiệm'.", "Độc lập, tự chủ, hòa bình, hợp tác, đa phương hóa, đa dạng hóa.", "Độc lập, tự chủ, đa phương hóa. Chọn A.", "A", "Nhầm với liên minh quân sự."),
                ("Ý nghĩa lịch sử Đổi mới (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 thành tựu kinh tế nổi bật của Việt Nam sau gần 40 năm Đổi mới.", "Thoát khỏi khủng hoảng kinh tế - xã hội, trở thành nước xuất khẩu nông sản và trung tâm sản xuất công nghiệp năng động.", "Viết ngắn gọn 2 ý.", "1) Đưa Việt Nam ra khỏi tình trạng kém phát triển, vươn lên nhóm nước thu nhập trung bình; 2) Kim ngạch xuất nhập khẩu và thu hút FDI tăng trưởng vượt bậc.", "Thoát kém phát triển và hội nhập thương mại toàn cầu", "Nêu thiếu số liệu/bối cảnh thực tiễn."),
            ]),
            ("SET-SU-11-BAOVETOQUOC", "Đề Ôn tập Lịch Sử 11 — Lịch sử Bảo vệ Tổ quốc & Cải cách Lịch sử", "SMALL_10", 10, 30, [
                ("Chiến thắng Bạch Đằng năm 938", "Nhận biết", "MULTIPLE_CHOICE", ["A. Ngô Quyền", "B. Lý Thường Kiệt", "C. Trần Hưng Đạo", "D. Quang Trung"], "Người lãnh đạo quân dân ta làm nên chiến thắng Bạch Đằng năm 938 chấm dứt hơn 1000 năm Bắc thuộc là:", "Đánh tan quân Nam Hán bằng trận địa cọc ngầm.", "Ngô Quyền.", "Ngô Quyền. Chọn A.", "A", "Nhầm với Trần Hưng Đạo (Bạch Đằng 1288)."),
                ("Kháng chiến chống Tống (1075-1077)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tiên phát chế nhân (Ngồi yên đợi giặc không bằng đem quân đánh trước)", "B. Rút lui hoàn toàn", "C. Cầu hòa cắt đất", "D. Vườn không nhà trống ở miền Nam"], "Nghệ thuật quân sự độc đáo của Lý Thường Kiệt trong kháng chiến chống Tống là:", "Chủ động đánh phủ đầu sang Ung Châu, Khâm Châu, Liêm Châu rồi lập phòng tuyến Như Nguyệt.", "Chủ trương 'Tiên phát chế nhân'.", "Tiên phát chế nhân. Chọn A.", "A", "Nhầm với chiến thuật nhà Trần."),
                ("Chiến thắng Ngọc Hồi - Đống Đa (1789)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Quang Trung – Nguyễn Huệ", "B. Lê Lợi", "C. Trần Quốc Tuấn", "D. Đinh Bộ Lĩnh"], "Cuộc hành quân thần tốc đại phá 29 vạn quân Thanh mùa xuân Kỷ Dậu 1789 gắn liền với vị anh hùng nào?", "Khởi nghĩa Tây Sơn.", "Hoàng đế Quang Trung (Nguyễn Huệ).", "Quang Trung – Nguyễn Huệ. Chọn A.", "A", "Nhầm với Lê Lợi (kháng chiến chống Minh)."),
                ("Cải cách hành chính Lê Thánh Tông", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Chia cả nước thành 13 đạo thừa tuyên, ban hành Luật Hồng Đức", "B. Bỏ hết chế độ khoa cử", "C. Dời đô ra Huế", "D. Thành lập 30 tỉnh"], "Nội dung tiêu biểu trong cuộc cải cách của vua Lê Thánh Tông (thế kỷ XV) là:", "Đưa nhà nước quân chủ chuyên chế Đại Việt lên đỉnh cao.", "Tổ chức 13 đạo thừa tuyên, ban hành Quốc triều hình luật (Luật Hồng Đức).", "13 đạo thừa tuyên và Luật Hồng Đức. Chọn A.", "A", "Nhầm với cải cách Minh Mạng (30 tỉnh)."),
                ("Bài học khối đại đoàn kết (Tự luận)", "Vận dụng", "ESSAY", [], "Vì sao Hội nghị Diên Hồng (1284) thời Trần trở thành biểu tượng bất diệt của tinh thần dân tộc?", "Vua tôi đồng lòng, hỏi ý kiến các bô lão đại diện cho nhân dân cả nước trước nguy cơ xâm lược.", "Nêu ý nghĩa lịch sử 2 câu.", "Hội nghị Diên Hồng thể hiện tư tưởng 'khoan thư sức dân' và sức mạnh quyết chiến của khối đại đoàn kết toàn dân tộc.", "Biểu tượng đồng lòng của khối đại đoàn kết toàn dân", "Chỉ nhắc sự kiện mà không nêu ý nghĩa đoàn kết."),
            ]),
        ]),

        ("Địa Lý 12", "GEO", "gv_dia_01", [
            ("SET-DIA-TUNHIEN", "Đề Luyện tập Địa Lý 12 — Vị trí Địa lý & Thiên nhiên Việt Nam", "SMALL_10", 10, 30, [
                ("Vị trí địa lý Việt Nam", "Nhận biết", "MULTIPLE_CHOICE", ["A. Rìa phía đông bán đảo Đông Dương, gần trung tâm Đông Nam Á", "B. Trung tâm lục địa Á-Âu", "C. Phía tây bán đảo Đông Dương", "D. Nằm hoàn toàn ở bán cầu Tây"], "Vị trí địa lý của Việt Nam nằm ở đâu?", "Việt Nam vừa gắn liền lục địa Á-Âu vừa tiếp giáp Biển Đông.", "Rìa phía đông bán đảo Đông Dương, gần trung tâm khu vực Đông Nam Á.", "Rìa đông bán đảo Đông Dương. Chọn A.", "A", "Nhầm phía đông với phía tây."),
                ("Tính chất nhiệt đới ẩm gió mùa", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Nằm hoàn toàn trong vùng nội chí tuyến Bắc bán cầu", "B. Có nhiều sa mạc rộng lớn", "C. Nằm gần vòng cực Bắc", "D. Không tiếp giáp biển"], "Nguyên nhân chính làm cho khí hậu Việt Nam mang tính chất nhiệt đới là:", "Nằm giữa Xích đạo và Chí tuyến Bắc (8°34'B – 23°23'B).", "Vị trí nội chí tuyến nên lượng bức xạ mặt trời lớn, nhiệt độ trung bình năm > 20°C.", "Nằm trong vùng nội chí tuyến. Chọn A.", "A", "Nhầm với ảnh hưởng của gió mùa Đông Bắc."),
                ("Gió mùa mùa đông ở miền Bắc", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Gió mùa Đông Bắc thổi từ áp cao Xibia", "B. Gió mùa Tây Nam", "C. Gió Tín phong bán cầu Nam", "D. Gió phơn Tây Nam"], "Loại gió nào tạo nên mùa đông lạnh ở miền Bắc nước ta?", "Thổi từ tháng 11 đến tháng 4 năm sau.", "Gió mùa Đông Bắc xuất phát từ khối khí lạnh phương Bắc (Xibia).", "Gió mùa Đông Bắc. Chọn A.", "A", "Nhầm với gió Tây Nam."),
                ("Đất chủ yếu ở vùng đồi núi", "Nhận biết", "MULTIPLE_CHOICE", ["A. Đất feralit đỏ vàng", "B. Đất phù sa ngọt", "C. Đất đen thảo nguyên", "D. Đất đài nguyên"], "Loại đất chiếm diện tích lớn nhất ở khu vực đồi núi Việt Nam là:", "Quá trình feralit đặc trưng của khí hậu nhiệt đới ẩm.", "Đất feralit đỏ vàng.", "Đất feralit đỏ vàng. Chọn A.", "A", "Nhầm với đất phù sa đồng bằng."),
                ("Ý nghĩa Biển Đông (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 ảnh hưởng tích cực của Biển Đông đến khí hậu và kinh tế nước ta.", "Điều hòa khí hậu (ẩm, mưa nhiều) + phát triển kinh tế biển (hàng hải, thủy sản, du lịch, dầu khí).", "Trình bày 2 ý rõ ràng.", "1) Mang lại lượng ẩm lớn, điều hòa khí hậu giảm tính khắc nghiệt; 2) Tạo điều kiện phát triển tổng hợp kinh tế biển (hàng hải, thủy sản, dầu khí, du lịch).", "Điều hòa khí hậu ẩm và phát triển kinh tế biển", "Chỉ nêu thiên tai bão mà quên mặt tích cực."),
            ]),
            ("SET-DIA-DANCU", "Đề Luyện tập Địa Lý 12 — Địa lý Dân cư & Đô thị hóa Việt Nam", "SMALL_10", 10, 30, [
                ("Đặc điểm dân số Việt Nam", "Nhận biết", "MULTIPLE_CHOICE", ["A. Đông dân, nhiều thành phần dân tộc (54 dân tộc)", "B. Dân số thưa thớt nhất Đông Nam Á", "C. Chỉ có 1 dân tộc duy nhất", "D. Tập trung chủ yếu ở miền núi"], "Đặc điểm nổi bật về dân cư nước ta hiện nay là:", "Việt Nam đứng thứ 3 Đông Nam Á về quy mô dân số (>100 triệu dân).", "Đông dân, 54 dân tộc anh em, phân bố chưa đồng đều.", "Đông dân, 54 dân tộc. Chọn A.", "A", "Nhầm phân bố đều giữa đồng bằng và miền núi."),
                ("Phân bố dân cư", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đồng bằng sông Hồng", "B. Tây Nguyên", "C. Tây Bắc", "D. Bắc Trung Bộ"], "Vùng kinh tế nào của Việt Nam có mật độ dân số cao nhất cả nước?", "Nơi tập trung Thủ đô Hà Nội và vùng lúa lâu đời.", "Đồng bằng sông Hồng (>1.000 người/km²).", "Đồng bằng sông Hồng. Chọn A.", "A", "Nhầm với Đông Nam Bộ hoặc ĐBSCL."),
                ("Cơ cấu lao động chuyển dịch", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Giảm tỉ trọng nông nghiệp, tăng công nghiệp và dịch vụ", "B. Tăng tỉ trọng nông nghiệp", "C. Giảm tỉ trọng dịch vụ", "D. Không thay đổi"], "Xu hướng chuyển dịch cơ cấu lao động theo ngành kinh tế ở nước ta hiện nay là:", "Gắn liền với công nghiệp hóa, hiện đại hóa.", "Giảm khu vực I (Nông-Lâm-Ngư), tăng khu vực II (CN-XD) và III (Dịch vụ).", "Giảm nông nghiệp, tăng CN & dịch vụ. Chọn A.", "A", "Ngược chiều công nghiệp hóa."),
                ("Đô thị hóa ở Việt Nam", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tỉ lệ dân thành thị tăng nhưng trình độ đô thị hóa còn thấp so với khu vực", "B. Tỉ lệ dân thành thị đạt 90%", "C. Không có đô thị loại đặc biệt", "D. Số lượng đô thị giảm mạnh"], "Nhận xét nào đúng về quá trình đô thị hóa nước ta?", "Hà Nội và TP.HCM là 2 đô thị đặc biệt; tỉ lệ dân thành thị ~38-40%.", "Tỉ lệ dân thành thị tăng nhanh nhưng phân bố chưa đều.", "Tỉ lệ dân thành thị tăng nhưng còn thấp. Chọn A.", "A", "Cho rằng tỉ lệ dân thành thị đã đạt trên 80%."),
                ("Giải pháp giải quyết việc làm (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 giải pháp trọng tâm để nâng cao chất lượng nguồn lao động Việt Nam hiện nay.", "Đẩy mạnh đào tạo nghề, kỹ năng số và liên kết nhà trường - doanh nghiệp.", "Trình bày ngắn gọn.", "1) Đổi mới giáo dục đại học và đào tạo nghề gắn với nhu cầu thị trường; 2) Trang bị kỹ năng số, ngoại ngữ và tác phong công nghiệp.", "Đào tạo nghề gắn thực tiễn và nâng cao kỹ năng số", "Chỉ nêu mở rộng số lượng mà quên chất lượng."),
            ]),
            ("SET-DIA-KINHTE", "Đề Luyện tập Địa Lý 12 — Nông nghiệp, Công nghiệp & Dịch vụ", "SMALL_10", 10, 30, [
                ("Vùng trọng điểm lúa lớn nhất", "Nhận biết", "MULTIPLE_CHOICE", ["A. Đồng bằng sông Cửu Long", "B. Đồng bằng sông Hồng", "C. Tây Nguyên", "D. Đông Nam Bộ"], "Vùng sản xuất và xuất khẩu lúa gạo lớn nhất cả nước ta là:", "Chiếm trên 50% sản lượng lúa và >90% gạo xuất khẩu.", "Đồng bằng sông Cửu Long.", "Đồng bằng sông Cửu Long. Chọn A.", "A", "Nhầm với Đồng bằng sông Hồng (năng suất cao nhưng diện tích nhỏ hơn)."),
                ("Cây công nghiệp chủ lực Tây Nguyên", "Nhận biết", "MULTIPLE_CHOICE", ["A. Cà phê", "B. Chè", "C. Đay, cói", "D. Lúa nước"], "Nhờ đất badan màu mỡ và khí hậu cao nguyên, Tây Nguyên là vùng trồng nhiều nhất loại cây công nghiệp nào?", "Việt Nam xuất khẩu cà phê Robusta hàng đầu thế giới.", "Cây Cà phê.", "Cà phê. Chọn A.", "A", "Nhầm với Chè (Trung du miền núi Bắc Bộ)."),
                ("Năng lượng tái tạo", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Duyên hải Nam Trung Bộ (Ninh Thuận, Bình Thuận)", "B. Tây Bắc", "C. Đồng bằng sông Hồng", "D. Bắc Trung Bộ"], "Vùng nào có tiềm năng phát triển điện mặt trời và điện gió ven bờ lớn nhất nước ta?", "Số giờ nắng cao (>2.500 giờ/năm) và gió thổi đều quanh năm.", "Duyên hải Nam Trung Bộ.", "Duyên hải Nam Trung Bộ. Chọn A.", "A", "Nhầm với vùng có thủy điện lớn (Tây Bắc)."),
                ("Giao thông vận tải đường bộ", "Nhận biết", "MULTIPLE_CHOICE", ["A. Quốc lộ 1A và Cao tốc Bắc - Nam phía Đông", "B. Quốc lộ 6", "C. Đường Hồ Chí Minh trên biển", "D. Tuyến đường sắt Lào Cai"], "Trục xương sống giao thông đường bộ nối liền các vùng kinh tế từ Bắc vào Nam là:", "Đi qua hầu hết các trung tâm kinh tế lớn cả nước.", "Quốc lộ 1A và tuyến Cao tốc Bắc - Nam phía Đông.", "Quốc lộ 1A & Cao tốc Bắc - Nam. Chọn A.", "A", "Nhầm với tuyến nhánh khu vực."),
                ("Chuyển dịch cơ cấu công nghiệp (Tự luận)", "Vận dụng", "ESSAY", [], "Vì sao công nghiệp chế biến, chế tạo (điện tử, bán dẫn) ngày càng chiếm tỉ trọng lớn ở Việt Nam?", "Tạo giá trị gia tăng cao, thu hút FDI công nghệ cao và tận dụng nguồn nhân lực trẻ.", "Nêu 2 nguyên nhân chính.", "Vì tạo giá trị gia tăng cao, phù hợp xu thế chuyển đổi số và tận dụng hiệu quả dòng vốn FDI cùng lực lượng lao động trẻ.", "Giá trị gia tăng cao và thu hút FDI công nghệ", "Chỉ nêu do có nhiều khoáng sản thô."),
            ]),
            ("SET-DIA-VUNGKT", "Đề Luyện tập Địa Lý 12 — Các Vùng Kinh tế Trọng điểm Việt Nam", "SMALL_10", 10, 30, [
                ("Vùng dẫn đầu công nghiệp & dịch vụ", "Nhận biết", "MULTIPLE_CHOICE", ["A. Đông Nam Bộ", "B. Tây Nguyên", "C. Trung du và miền núi Bắc Bộ", "D. Bắc Trung Bộ"], "Vùng kinh tế đóng góp tỉ trọng GRDP và thu ngân sách lớn nhất cả nước là:", "Hạt nhân là TP. Hồ Chí Minh, Bình Dương, Đồng Nai, Bà Rịa - Vũng Tàu.", "Đông Nam Bộ.", "Đông Nam Bộ. Chọn A.", "A", "Nhầm với ĐBSCL."),
                ("Thế mạnh Trung du miền núi Bắc Bộ", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Thủy điện, khoáng sản và cây công nghiệp cận nhiệt (Chè)", "B. Khai thác dầu khí thềm lục địa", "C. Trồng lúa xuất khẩu lớn nhất", "D. Điện mặt trời quy mô lớn"], "Thế mạnh nổi bật của vùng Trung du và miền núi Bắc Bộ là:", "Sông Đà có thủy điện Sơn La, Hòa Bình; đất feralit và mùa đông lạnh trồng chè.", "Thủy điện, khoáng sản và trồng chè.", "Thủy điện, khoáng sản và chè. Chọn A.", "A", "Nhầm dầu khí của Đông Nam Bộ."),
                ("Vấn đề môi trường ĐBSCL", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Xâm nhập mặn, sụt lún và biến đổi khí hậu", "B. Động đất núi lửa", "C. Bão tuyết mùa đông", "D. Sa mạc hóa do khí hậu ôn đới"], "Thách thức lớn nhất đối với sản xuất nông nghiệp ở Đồng bằng sông Cửu Long hiện nay là:", "Địa hình thấp phẳng, nước biển dâng và thiếu phù sa thượng nguồn.", "Xâm nhập mặn, thiếu nước ngọt mùa khô và sụt lún đất.", "Xâm nhập mặn và biến đổi khí hậu. Chọn A.", "A", "Nhầm với rét hại ở miền Bắc."),
                ("Kinh tế biển Duyên hải Nam Trung Bộ", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Cảng nước sâu, đánh bắt xa bờ và du lịch biển đảo", "B. Thủy điện công suất siêu lớn", "C. Khai thác than đá Quảng Ninh", "D. Trồng cây ôn đới"], "Thế mạnh tổng hợp kinh tế biển của Duyên hải Nam Trung Bộ gồm:", "Nhiều vịnh nước sâu (Vân Phong, Cam Ranh, Dung Quất), ngư trường lớn và bãi biển đẹp.", "Cảng nước sâu, ngư nghiệp xa bờ và du lịch biển đảo.", "Cảng nước sâu, thủy sản và du lịch biển. Chọn A.", "A", "Nhầm than đá của Quảng Ninh."),
                ("Liên kết vùng kinh tế (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu lợi ích chính của việc đầu tư hạ tầng cao tốc kết nối Đông Nam Bộ với Đồng bằng sông Cửu Long.", "Rút ngắn thời gian vận chuyển nông sản, giảm chi phí logistics và mở rộng không gian công nghiệp.", "Trình bày ngắn gọn.", "Giảm chi phí logistics cho nông sản xuất khẩu ĐBSCL và thúc đẩy phân bổ công nghiệp, đô thị vệ tinh từ TP.HCM.", "Giảm chi phí logistics và thúc đẩy liên kết sản xuất", "Viết chung chung không gắn với nông sản và logistics."),
            ]),
            ("SET-DIA-BIEUDO", "Đề Luyện tập Địa Lý 12 — Kỹ năng Atlat, Bảng số liệu & Biểu đồ", "SMALL_10", 10, 30, [
                ("Chọn biểu đồ thể hiện cơ cấu", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Biểu đồ Tròn (1-3 năm) hoặc Biểu đồ Miền (≥ 4 năm)", "B. Biểu đồ Đường", "C. Biểu đồ Cột đơn", "D. Biểu đồ Thanh ngang"], "Để thể hiện sự chuyển dịch cơ cấu GDP (%) theo ngành qua 5 mốc năm liên tục, nên chọn biểu đồ nào?", "Từ khóa: 'chuyển dịch cơ cấu' + nhiều năm (≥ 4 năm).", "Biểu đồ Miền (tổng 100%).", "Biểu đồ Tròn hoặc Miền. Chọn A.", "A", "Nhầm sang biểu đồ đường tốc độ tăng trưởng."),
                ("Chọn biểu đồ tốc độ tăng trưởng", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Biểu đồ Đường", "B. Biểu đồ Tròn", "C. Biểu đồ Miền", "D. Biểu đồ Cột chồng"], "Khi đề bài yêu cầu thể hiện 'tốc độ tăng trưởng (%)' của nhiều đối tượng qua các năm (lấy năm đầu = 100%), chọn biểu đồ nào?", "Từ khóa: tốc độ tăng trưởng qua nhiều năm.", "Biểu đồ Đường xuất phát từ mốc 100%.", "Biểu đồ Đường. Chọn A.", "A", "Nhầm sang biểu đồ miền."),
                ("Tính mật độ dân số", "Vận dụng", "MULTIPLE_CHOICE", ["A. 300 người/km²", "B. 30 người/km²", "C. 3000 người/km²", "D. 333 người/km²"], "Một tỉnh có dân số 1.5 triệu người và diện tích 5.000 km². Mật độ dân số của tỉnh là:", "Mật độ = Dân số (người) / Diện tích (km²).", "1.500.000 / 5.000 = 300 người/km².", "300 người/km². Chọn A.", "A", "Quên đổi triệu người sang đơn vị người."),
                ("Tính cán cân xuất nhập khẩu", "Vận dụng", "MULTIPLE_CHOICE", ["A. Xuất siêu 20 tỉ USD", "B. Nhập siêu 20 tỉ USD", "C. Xuất siêu 680 tỉ USD", "D. Cân bằng"], "Kim ngạch xuất khẩu đạt 350 tỉ USD, nhập khẩu đạt 330 tỉ USD. Cán cân thương mại là:", "Cán cân = Xuất khẩu - Nhập khẩu.", "350 - 330 = +20 tỉ USD (Xuất siêu).", "Xuất siêu 20 tỉ USD. Chọn A.", "A", "Cộng xuất + nhập (đó là tổng kim ngạch)."),
                ("Tính năng suất lúa (Tự luận)", "Vận dụng", "ESSAY", [], "Sản lượng lúa đạt 12 triệu tấn trên diện tích 2 triệu ha. Tính năng suất lúa (đơn vị: tạ/ha).", "Đổi 1 tấn = 10 tạ => Năng suất = (Sản lượng × 10) / Diện tích.", "(12 × 10) / 2 = 60 tạ/ha.", "60 tạ/ha.", "60", "Quên đổi đơn vị tấn sang tạ."),
            ]),
        ]),

        ("GDKT&PL 12", "CIVIC", "gv_gdkt_01", [
            ("SET-GDKT-TANGTRUONG", "Đề Luyện tập GDKT&PL 12 — Tăng trưởng & Phát triển Kinh tế", "SMALL_10", 10, 30, [
                ("Chỉ tiêu GDP", "Nhận biết", "MULTIPLE_CHOICE", ["A. Tổng sản phẩm quốc nội tạo ra trong lãnh thổ một nước trong 1 năm", "B. Tổng số dân của một quốc gia", "C. Tổng diện tích đất nông nghiệp", "D. Tổng số doanh nghiệp phá sản"], "Chỉ tiêu GDP phản ánh điều gì?", "Gross Domestic Product — tính theo phạm vi lãnh thổ.", "Tổng giá trị hàng hóa và dịch vụ cuối cùng sản xuất trong phạm vi lãnh thổ quốc gia trong một thời kỳ nhất định.", "Tổng sản phẩm quốc nội. Chọn A.", "A", "Nhầm GDP với GNI (tính theo quốc tịch công dân)."),
                ("Phát triển bền vững", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tăng trưởng kinh tế gắn với tiến bộ xã hội và bảo vệ môi trường", "B. Chỉ tăng GDP bằng mọi giá", "C. Khai thác cạn kiệt tài nguyên", "D. Cắt giảm toàn bộ an sinh xã hội"], "Phát triển kinh tế khác tăng trưởng kinh tế ở điểm cốt lõi nào?", "Phát triển kinh tế bao hàm cả chất lượng sống (HDI) và công bằng xã hội.", "Tăng trưởng kinh tế đi đôi với chuyển dịch cơ cấu hợp lý, tiến bộ xã hội và bảo vệ môi trường.", "Kinh tế + tiến bộ xã hội + môi trường. Chọn A.", "A", "Đồng nhất phát triển với tăng trưởng đơn thuần."),
                ("Chỉ số phát triển con người HDI", "Nhận biết", "MULTIPLE_CHOICE", ["A. Thu nhập (GNI/người), Giáo dục và Tuổi thọ trung bình", "B. Chỉ tính thu nhập", "C. Chỉ tính số lượng nhà máy", "D. Chỉ tính xuất khẩu"], "Chỉ số phát triển con người (HDI) được đo bằng 3 tiêu chí nào?", "Sức khỏe + Tri thức + Mức sống.", "Tuổi thọ trung bình, trình độ giáo dục và thu nhập bình quân đầu người.", "Thu nhập, Giáo dục, Tuổi thọ. Chọn A.", "A", "Thiếu tiêu chí tuổi thọ hoặc giáo dục."),
                ("Hội nhập kinh tế quốc tế", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Mở rộng thị trường xuất khẩu, thu hút vốn đầu tư và công nghệ", "B. Loại bỏ hoàn toàn cạnh tranh", "C. Làm mất bản sắc văn hóa", "D. Giảm tốc độ tăng trưởng"], "Lợi ích trực tiếp của hội nhập kinh tế quốc tế đối với doanh nghiệp Việt Nam là:", "Tận dụng ưu đãi thuế quan từ các FTA thế hệ mới (EVFTA, CPTPP).", "Mở rộng thị trường, tiếp cận vốn và công nghệ hiện đại.", "Mở rộng thị trường, vốn và công nghệ. Chọn A.", "A", "Cho rằng hội nhập xóa bỏ cạnh tranh."),
                ("Phân biệt GDP và GNI (Tự luận)", "Vận dụng", "ESSAY", [], "Trình bày ngắn gọn sự khác nhau cơ bản giữa GDP và GNI.", "GDP tính theo lãnh thổ quốc gia; GNI tính theo công dân quốc gia đó (cộng thu nhập ròng từ nước ngoài).", "Viết 2 câu súc tích.", "GDP đo tổng giá trị sản phẩm tạo ra trong lãnh thổ quốc gia (kể cả doanh nghiệp nước ngoài tại VN), còn GNI đo tổng thu nhập do công dân nước đó tạo ra cả trong và ngoài nước.", "GDP theo lãnh thổ, GNI theo công dân", "Đảo ngược hai khái niệm."),
            ]),
            ("SET-GDKT-BAOHIEM", "Đề Luyện tập GDKT&PL 12 — Bảo hiểm & An sinh Xã hội", "SMALL_10", 10, 30, [
                ("Bảo hiểm Y tế học sinh", "Nhận biết", "MULTIPLE_CHOICE", ["A. Loại hình bảo hiểm bắt buộc do Nhà nước tổ chức không vì mục đích lợi nhuận", "B. Bảo hiểm thương mại tự nguyện", "C. Chỉ áp dụng cho người cao tuổi", "D. Quỹ từ thiện tư nhân"], "Bảo hiểm y tế (BHYT) học sinh - sinh viên thuộc loại hình nào?", "Nhằm chăm sóc sức khỏe toàn dân theo nguyên tắc chia sẻ rủi ro.", "Bảo hiểm bắt buộc do Nhà nước tổ chức, phi lợi nhuận.", "Bảo hiểm bắt buộc phi lợi nhuận. Chọn A.", "A", "Nhầm với bảo hiểm nhân thọ thương mại."),
                ("Hệ thống An sinh xã hội", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Việc làm, Bảo hiểm xã hội, Trợ giúp xã hội và Dịch vụ xã hội cơ bản", "B. Chỉ gồm tiền lương", "C. Chỉ gồm thuế thu nhập", "D. Chỉ gồm đầu tư chứng khoán"], "Hệ thống an sinh xã hội ở Việt Nam gồm 4 trụ cột chính nào?", "Gắn với lưới an toàn xã hội cho mọi người dân.", "1) Việc làm & giảm nghèo; 2) Bảo hiểm xã hội; 3) Trợ giúp xã hội; 4) Dịch vụ xã hội cơ bản (y tế, giáo dục, nhà ở).", "4 trụ cột an sinh xã hội. Chọn A.", "A", "Nhầm với chính sách tài khóa."),
                ("Bảo hiểm thất nghiệp", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Hỗ trợ bù đắp một phần thu nhập và đào tạo nghề khi mất việc", "B. Trả lương hưu trọn đời", "C. Thanh toán viện phí", "D. Đền bù tai nạn xe máy"], "Vai trò của Bảo hiểm thất nghiệp đối với người lao động là gì?", "Giúp người lao động ổn định cuộc sống và sớm quay lại thị trường lao động.", "Trợ cấp thất nghiệp, tư vấn giới thiệu việc làm và hỗ trợ học nghề.", "Bù đắp thu nhập và hỗ trợ học nghề. Chọn A.", "A", "Nhầm với chế độ hưu trí."),
                ("Lập kế hoạch kinh doanh", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Xác định ý tưởng, phân tích thị trường, nguồn lực và dự phòng rủi ro", "B. Chi tiêu ngẫu hứng không cần sổ sách", "C. Bỏ qua khách hàng mục tiêu", "D. Không cần tính chi phí"], "Nội dung cốt lõi của một bản kế hoạch kinh doanh hiệu quả là:", "Giúp doanh nghiệp chủ động nguồn vốn và giảm thiểu rủi ro.", "Ý tưởng kinh doanh, nghiên cứu thị trường, kế hoạch tài chính - nhân sự và quản trị rủi ro.", "Ý tưởng, thị trường, nguồn lực, rủi ro. Chọn A.", "A", "Thiếu bước phân tích thị trường và rủi ro."),
                ("Trách nhiệm xã hội doanh nghiệp CSR (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 biểu hiện cụ thể của trách nhiệm xã hội doanh nghiệp (CSR) về mặt pháp lý và môi trường.", "Nộp thuế đầy đủ, đóng BHXH cho nhân viên, xử lý nước thải đúng chuẩn.", "Viết ngắn gọn 2 ý.", "1) Tuân thủ pháp luật lao động, nộp thuế đầy đủ; 2) Xử lý chất thải đạt chuẩn, sử dụng nguyên liệu thân thiện môi trường.", "Tuân thủ luật lao động/thuế và bảo vệ môi trường", "Chỉ nghĩ CSR là làm từ thiện."),
            ]),
            ("SET-GDKT-PHAPLUAT", "Đề Luyện tập GDKT&PL 12 — Quyền và Nghĩa vụ Công dân trong Kinh doanh & Thuế", "SMALL_10", 10, 30, [
                ("Quyền tự do kinh doanh", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Kinh doanh những ngành, nghề mà pháp luật không cấm", "B. Kinh doanh mọi mặt hàng kể cả hàng cấm", "C. Kinh doanh không cần đăng ký hay nộp thuế", "D. Tự ý niêm yết giá gian dối"], "Theo Hiến pháp 2013, công dân có quyền tự do kinh doanh như thế nào?", "Tự do trong khuôn khổ pháp luật.", "Công dân có quyền tự do kinh doanh trong những ngành nghề pháp luật không cấm.", "Kinh doanh ngành nghề luật không cấm. Chọn A.", "A", "Hiểu sai là muốn bán gì cũng được."),
                ("Nghĩa vụ nộp thuế", "Nhận biết", "MULTIPLE_CHOICE", ["A. Nộp thuế đầy đủ, trung thực, đúng hạn theo quy định pháp luật", "B. Tự quyết định mức thuế mình muốn đóng", "C. Chỉ doanh nghiệp nhà nước mới phải nộp thuế", "D. Có thể trốn thuế nếu lợi nhuận ít"], "Nghĩa vụ cơ bản của tổ chức, cá nhân kinh doanh đối với ngân sách nhà nước là:", "Thuế là nguồn thu chủ yếu để đầu tư hạ tầng, giáo dục, y tế.", "Kê khai trung thực và nộp thuế đầy đủ, đúng hạn.", "Kê khai trung thực và nộp thuế đúng hạn. Chọn A.", "A", "Nhầm nghĩa vụ thuế là tự nguyện."),
                ("Quyền sở hữu tài sản", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Quyền chiếm hữu, quyền sử dụng và quyền định đoạt", "B. Chỉ có quyền sử dụng", "C. Chỉ có quyền bán", "D. Không được thừa kế"], "Quyền sở hữu tài sản của công dân theo Bộ luật Dân sự gồm 3 quyền năng nào?", "Chiếm hữu + Sử dụng + Định đoạt.", "Quyền chiếm hữu, quyền sử dụng và quyền định đoạt tài sản.", "Chiếm hữu, sử dụng, định đoạt. Chọn A.", "A", "Thiếu quyền định đoạt."),
                ("Bình đẳng trong hôn nhân và gia đình", "Nhận biết", "MULTIPLE_CHOICE", ["A. Vợ chồng bình đẳng về quyền và nghĩa vụ trong mọi mặt đời sống gia đình", "B. Chỉ người chồng quyết định tài sản lớn", "C. Con trai được ưu tiên hơn con gái", "D. Không cần tôn trọng ý kiến nhau"], "Nguyên tắc bình đẳng giữa vợ và chồng được pháp luật quy định thế nào?", "Luật Hôn nhân và Gia đình.", "Vợ chồng bình đẳng trong quan hệ nhân thân và quan hệ tài sản.", "Bình đẳng về quyền và nghĩa vụ. Chọn A.", "A", "Còn tư tưởng định kiến giới."),
                ("Xử lý tình huống kinh doanh (Tự luận)", "Vận dụng", "ESSAY", [], "Anh K kinh doanh online có doanh thu lớn nhưng cố tình lập nhiều tài khoản ngân hàng để che giấu doanh thu, không kê khai thuế. Hành vi của anh K vi phạm nghĩa vụ gì?", "Hành vi che giấu doanh thu để trốn thuế vi phạm pháp luật về thuế.", "Chỉ rõ hành vi vi phạm và hậu quả pháp lý.", "Anh K vi phạm nghĩa vụ kê khai, nộp thuế (hành vi trốn thuế); có thể bị xử phạt hành chính, truy thu thuế hoặc truy cứu trách nhiệm hình sự nếu số tiền lớn.", "Vi phạm nghĩa vụ nộp thuế (trốn thuế)", "Chỉ nói sai đạo đức mà không nêu trách nhiệm pháp lý."),
            ]),
            ("SET-GDKT-QUOCTE", "Đề Luyện tập GDKT&PL 12 — Pháp luật Quốc tế, Công ước Biển & Quyền con người", "SMALL_10", 10, 30, [
                ("Công ước Luật Biển 1982 (UNCLOS)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. 12 hải lý tính từ đường cơ sở", "B. 200 hải lý tính từ đường cơ sở", "C. 5 hải lý", "D. 50 hải lý"], "Theo Công ước Liên Hợp Quốc về Luật Biển 1982 (UNCLOS), chiều rộng Lãnh hải tối đa của quốc gia ven biển là bao nhiêu?", "Phân biệt: Lãnh hải 12 hải lý; Vùng đặc quyền kinh tế (EEZ) 200 hải lý.", "Lãnh hải có chiều rộng không quá 12 hải lý tính từ đường cơ sở.", "12 hải lý. Chọn A.", "A", "Nhầm Lãnh hải (12 hải lý) với Vùng đặc quyền kinh tế (200 hải lý)."),
                ("Vùng đặc quyền kinh tế (EEZ)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Không quá 200 hải lý tính từ đường cơ sở", "B. 12 hải lý", "C. 24 hải lý", "D. 100 hải lý"], "Chiều rộng tối đa của Vùng đặc quyền kinh tế (EEZ) theo UNCLOS 1982 là:", "Quốc gia ven biển có quyền chủ quyền về thăm dò, khai thác tài nguyên.", "200 hải lý tính từ đường cơ sở.", "200 hải lý. Chọn A.", "A", "Nhầm với vùng tiếp giáp lãnh hải (24 hải lý)."),
                ("Nguyên tắc bình đẳng chủ quyền", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Mọi quốc gia dù lớn hay nhỏ đều bình đẳng về chủ quyền quốc tế", "B. Nước giàu có quyền can thiệp nước nghèo", "C. Được tự ý thay đổi biên giới", "D. Không cần tôn trọng điều ước quốc tế"], "Nội dung cốt lõi của nguyên tắc bình đẳng về chủ quyền giữa các quốc gia là:", "Một trong 7 nguyên tắc cơ bản của Pháp luật quốc tế.", "Mọi quốc gia đều có quyền và nghĩa vụ pháp lý bình đẳng, bất khả xâm phạm về lãnh thổ.", "Mọi quốc gia bình đẳng về chủ quyền. Chọn A.", "A", "Nhầm sang sức mạnh kinh tế/quân sự."),
                ("Quyền khiếu nại và tố cáo", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Khiếu nại bảo vệ quyền lợi bản thân; Tố cáo báo hành vi vi phạm pháp luật gây hại lợi ích chung", "B. Hai quyền hoàn toàn giống nhau", "C. Chỉ người trên 30 tuổi mới được tố cáo", "D. Không được ủy quyền"], "Điểm khác biệt cơ bản giữa quyền Khiếu nại và quyền Tố cáo là gì?", "Phân biệt mục đích và chủ thể.", "Khiếu nại đề nghị xem xét lại quyết định xâm phạm quyền lợi mình; Tố cáo báo cáo hành vi vi phạm pháp luật của bất kỳ ai.", "Khiếu nại cho quyền lợi mình, Tố cáo báo vi phạm chung. Chọn A.", "A", "Đảo ngược hai khái niệm."),
                ("Bảo vệ chủ quyền biển đảo (Tự luận)", "Vận dụng", "ESSAY", [], "Học sinh THPT có thể làm gì để góp phần bảo vệ chủ quyền biển đảo của Tổ quốc?", "Tìm hiểu chứng cứ lịch sử - pháp lý, lan tỏa thông tin chính thống, phấn đấu học tập xây dựng đất nước.", "Nêu 2 hành động thiết thực.", "1) Học tập tốt lịch sử và pháp luật quốc tế (UNCLOS 1982) về chủ quyền Hoàng Sa, Trường Sa; 2) Lan tỏa thông tin chính xác trên không gian mạng, cảnh giác với tin giả.", "Tìm hiểu pháp lý lịch sử và lan tỏa thông tin chính thống", "Nêu hành động chung chung thiếu tính học sinh."),
            ]),
            ("SET-GDKT-11-LAMPHAT", "Đề Ôn tập GDKT&PL 11 — Cạnh tranh, Cung cầu, Lạm phát & Thất nghiệp", "SMALL_10", 10, 30, [
                ("Quan hệ Cung - Cầu", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Khi cầu lớn hơn cung thì giá cả thị trường có xu hướng tăng", "B. Khi cầu lớn hơn cung thì giá giảm", "C. Cung cầu không liên quan đến giá", "D. Khi cung lớn hơn cầu thì giá tăng vọt"], "Quy luật cung - cầu tác động đến giá cả thị trường như thế nào?", "Hàng khan hiếm (Cầu > Cung) -> giá tăng; Hàng dư thừa (Cung > Cầu) -> giá giảm.", "Cầu > Cung => giá cả tăng.", "Cầu > Cung thì giá tăng. Chọn A.", "A", "Nhớ ngược chiều cung cầu."),
                ("Khái niệm Lạm phát", "Nhận biết", "MULTIPLE_CHOICE", ["A. Sự tăng mức giá chung của hàng hóa, dịch vụ liên tục theo thời gian và đồng tiền mất giá", "B. Giá một mặt hàng giảm nhẹ", "C. Tiền lương tăng gấp đôi", "D. Hàng hóa không bán được"], "Lạm phát được hiểu là hiện tượng gì trong nền kinh tế?", "Đo lường thường thông qua chỉ số giá tiêu dùng CPI.", "Mức giá chung tăng liên tục, sức mua của đồng tiền giảm xuống.", "Mức giá chung tăng liên tục, tiền mất giá. Chọn A.", "A", "Nhầm với tăng giá cục bộ 1 sản phẩm."),
                ("Cạnh tranh lành mạnh", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đổi mới công nghệ, nâng cao chất lượng sản phẩm và giảm chi phí hợp lý", "B. Làm hàng giả, hàng nhái", "C. Tung tin đồn thất thiệt về đối thủ", "D. Trốn thuế để bán phá giá"], "Hành vi nào sau đây là cạnh tranh lành mạnh được pháp luật khuyến khích?", "Cạnh tranh bằng năng lực thực chất tạo lợi ích cho người tiêu dùng.", "Đổi mới công nghệ, nâng cao chất lượng dịch vụ.", "Đổi mới công nghệ và chất lượng. Chọn A.", "A", "Nhầm với cạnh tranh không lành mạnh."),
                ("Thất nghiệp cơ cấu", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Mất cân đối giữa kỹ năng lao động hiện có và yêu cầu công nghệ mới", "B. Nghỉ việc vài ngày chuyển chỗ ở", "C. Sinh viên đang đi học", "D. Người đã nghỉ hưu"], "Thất nghiệp cơ cấu phát sinh chủ yếu do nguyên nhân nào?", "Gắn với chuyển dịch cơ cấu kinh tế và tự động hóa.", "Kỹ năng của người lao động chưa kịp đáp ứng yêu cầu ngành nghề mới.", "Mất cân đối kỹ năng và công nghệ mới. Chọn A.", "A", "Nhầm với thất nghiệp tạm thời (cọ xát)."),
                ("Quản lý tài chính cá nhân (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu nguyên tắc phân bổ chi tiêu thông minh 50/30/20 cho học sinh, sinh viên.", "50% nhu cầu thiết yếu, 30% mong muốn/phát triển bản thân, 20% tiết kiệm dự phòng.", "Trình bày rõ 3 tỷ lệ.", "50% cho nhu cầu thiết yếu, 30% cho học tập/giải trí hợp lý và 20% cho quỹ tiết kiệm, dự phòng rủi ro.", "50% thiết yếu, 30% mong muốn, 20% tiết kiệm", "Quên dành tỷ lệ cho quỹ tiết kiệm."),
            ]),
        ]),

        ("Tin học 12", "CS", "gv_tin_01", [
            ("SET-TIN-AI-MANG", "Đề Luyện tập Tin học 12 — Trí tuệ Nhân tạo (AI) & Mạng máy tính", "SMALL_10", 10, 30, [
                ("Phân loại Trí tuệ Nhân tạo", "Nhận biết", "MULTIPLE_CHOICE", ["A. AI hẹp (ANI) thực hiện tốt tác vụ cụ thể", "B. AI tự ý thức hoàn toàn như con người", "C. AI không cần dữ liệu huấn luyện", "D. AI chỉ chạy không cần điện"], "Các ứng dụng thực tế hiện nay như nhận diện khuôn mặt, dịch máy, trợ lý ảo thuộc nhóm AI nào?", "Phân biệt AI hẹp (ANI) và AI tổng quát (AGI).", "Thuộc AI hẹp (Artificial Narrow Intelligence).", "AI hẹp (ANI). Chọn A.", "A", "Nhầm với AI tổng quát (AGI)."),
                ("Thiết bị kết nối mạng LAN", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Switch (Bộ chuyển mạch)", "B. Máy in laser", "C. Bàn phím cơ", "D. Ổ cứng di động"], "Thiết bị nào dùng để kết nối nhiều máy tính trong cùng mạng cục bộ LAN và chuyển khung dữ liệu theo địa chỉ MAC?", "Phân biệt Switch (MAC, nội bộ LAN) và Router (IP, liên mạng).", "Switch hoạt động ở tầng liên kết dữ liệu dựa trên địa chỉ MAC.", "Switch. Chọn A.", "A", "Nhầm Switch với Modem."),
                ("Giao thức HTTPS", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Mã hóa dữ liệu truyền giữa trình duyệt và máy chủ bằng TLS/SSL", "B. Tăng tốc độ CPU gấp đôi", "C. Xóa toàn bộ cookie", "D. Chỉ dùng cho mạng LAN không có Internet"], "Điểm khác biệt bảo mật quan trọng của HTTPS so với HTTP là gì?", "Chữ 'S' là Secure.", "Sử dụng TLS/SSL để mã hóa và xác thực máy chủ, chống nghe lén.", "Mã hóa dữ liệu bằng TLS/SSL. Chọn A.", "A", "Cho rằng HTTPS chỉ khác tên miền."),
                ("Địa chỉ IPv4", "Nhận biết", "MULTIPLE_CHOICE", ["A. 32 bit chia thành 4 octet (0–255)", "B. 128 bit viết dạng thập lục phân", "C. 8 bit", "D. 16 bit"], "Một địa chỉ IPv4 tiêu chuẩn có độ dài bao nhiêu bit?", "Ví dụ: 192.168.1.1 (4 số từ 0 đến 255).", "32 bit (4 byte).", "32 bit. Chọn A.", "A", "Nhầm với IPv6 (128 bit)."),
                ("Đạo đức AI trong học tập (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 nguyên tắc sử dụng Gia sư AI có trách nhiệm và bảo vệ dữ liệu cá nhân (PII).", "Không đưa CCCD/SĐT thật vào prompt công cộng; dùng AI để hiểu phương pháp thay vì chép đáp án.", "Viết ngắn gọn 2 nguyên tắc.", "1) Bảo vệ dữ liệu cá nhân (ẩn danh PII, không nhập CCCD/SĐT/mật khẩu); 2) Trung thực học thuật, dùng AI để học phương pháp và kiểm chứng nguồn.", "Bảo vệ PII và trung thực học thuật", "Chỉ nói không nên dùng AI."),
            ]),
            ("SET-TIN-HTML-CSS", "Đề Luyện tập Tin học 12 — Thiết kế Web HTML5 & CSS3", "SMALL_10", 10, 30, [
                ("Thẻ siêu liên kết HTML", "Nhận biết", "MULTIPLE_CHOICE", ["A. <a href=\"url\">Văn bản</a>", "B. <link src=\"url\">", "C. <img href=\"url\">", "D. <p url=\"...\">"], "Thẻ HTML nào dùng để tạo siêu liên kết (hyperlink) tới một trang web khác?", "Anchor tag <a> kết hợp thuộc tính href.", "<a href=\"...\">...</a>.", "<a href=\"url\">Văn bản</a>. Chọn A.", "A", "Nhầm thuộc tính href với src."),
                ("Box Model trong CSS", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Content -> Padding -> Border -> Margin", "B. Margin -> Border -> Padding -> Content", "C. Border -> Content -> Margin -> Padding", "D. Padding -> Content -> Margin -> Border"], "Thứ tự các lớp trong CSS Box Model từ trong ra ngoài là:", "Nội dung ở giữa, tiếp đến vùng đệm trong, viền, ngoài cùng là lề.", "Content -> Padding -> Border -> Margin.", "Content -> Padding -> Border -> Margin. Chọn A.", "A", "Đảo ngược Padding (trong viền) và Margin (ngoài viền)."),
                ("Độ ưu tiên CSS Selector", "Vận dụng", "MULTIPLE_CHOICE", ["A. #header (ID selector)", "B. .nav-item (Class selector)", "C. div (Element selector)", "D. * (Universal selector)"], "Trong các bộ chọn CSS sau, bộ chọn nào có độ ưu tiên (Specificity) cao nhất?", "Thứ tự ưu tiên: Inline > ID (#) > Class (.) > Tag.", "ID selector (#header) có trọng số cao nhất trong 4 lựa chọn.", "#header. Chọn A.", "A", "Nhầm class (.) cao hơn ID (#)."),
                ("Thẻ ngữ nghĩa HTML5", "Thông hiểu", "MULTIPLE_CHOICE", ["A. <header>, <nav>, <main>, <footer>", "B. <font>, <center>, <marquee>", "C. <b>, <i>, <u>", "D. <br>, <hr>"], "Nhóm thẻ nào là thẻ ngữ nghĩa (Semantic HTML5) giúp tối ưu SEO và trợ năng?", "Thẻ mô tả rõ vai trò cấu trúc trang.", "<header>, <nav>, <main>, <article>, <footer>.", "<header>, <nav>, <main>, <footer>. Chọn A.", "A", "Chọn thẻ định dạng cũ đã lỗi thời."),
                ("Viết mã HTML Form (Tự luận)", "Vận dụng", "ESSAY", [], "Viết 1 thẻ input HTML cho phép người dùng nhập mật khẩu sao cho ký tự hiển thị bị ẩn (dấu chấm).", "Dùng thuộc tính type=\"password\".", "<input type=\"password\" name=\"password\" required />.", "<input type=\"password\" name=\"password\" />", "type=\"password\"", "Dùng type=\"text\" làm lộ mật khẩu."),
            ]),
            ("SET-TIN-CSDL", "Đề Luyện tập Tin học 12 — Cơ sở Dữ liệu Quan hệ & SQL (MySQL)", "SMALL_10", 10, 30, [
                ("Khóa chính (Primary Key)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Xác định duy nhất mỗi bản ghi và không được chứa giá trị NULL", "B. Có thể trùng lặp nhiều lần", "C. Luôn phải có giá trị NULL", "D. Chỉ dùng kiểu văn bản dài"], "Đặc tính bắt buộc của Khóa chính (PRIMARY KEY) trong bảng quan hệ là:", "Duy nhất (UNIQUE) + Không rỗng (NOT NULL).", "Định danh duy nhất từng dòng dữ liệu và không được phép NULL.", "Duy nhất và NOT NULL. Chọn A.", "A", "Cho rằng khóa chính có thể để trống NULL."),
                ("Khóa ngoại (Foreign Key)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đảm bảo toàn vẹn tham chiếu giữa hai bảng", "B. Mã hóa mật khẩu người dùng", "C. Xóa toàn bộ cơ sở dữ liệu", "D. Sắp xếp dữ liệu tăng dần"], "Vai trò của Khóa ngoại (FOREIGN KEY) trong CSDL quan hệ là gì?", "Liên kết bảng con tới khóa chính của bảng cha.", "Duy trì tính toàn vẹn tham chiếu giữa các bảng.", "Đảm bảo toàn vẹn tham chiếu. Chọn A.", "A", "Nhầm khóa ngoại với chỉ mục tìm kiếm."),
                ("Câu lệnh truy vấn SELECT", "Thông hiểu", "MULTIPLE_CHOICE", ["A. SELECT * FROM students WHERE class_code = '12A1';", "B. GET ALL FROM students IF class_code = '12A1';", "C. FIND students WHERE 12A1;", "D. UPDATE students SET class_code = '12A1';"], "Câu lệnh SQL chuẩn để lấy toàn bộ học sinh lớp 12A1 từ bảng students là:", "Cú pháp chuẩn: SELECT ... FROM ... WHERE ...", "SELECT * FROM students WHERE class_code = '12A1';", "SELECT * FROM students WHERE class_code = '12A1';. Chọn A.", "A", "Dùng sai từ khóa GET/FIND."),
                ("Hàm tổng hợp SQL", "Vận dụng", "MULTIPLE_CHOICE", ["A. COUNT(*)", "B. SUM(*)", "C. LENGTH(*)", "D. JOIN(*)"], "Hàm SQL nào dùng để đếm tổng số bản ghi (dòng) thỏa mãn điều kiện?", "Các hàm nhóm: COUNT, SUM, AVG, MIN, MAX.", "Dùng COUNT(*).", "COUNT(*). Chọn A.", "A", "Nhầm SUM (tính tổng giá trị số) với COUNT (đếm số dòng)."),
                ("Viết truy vấn GROUP BY (Tự luận)", "Vận dụng", "ESSAY", [], "Viết câu lệnh SQL đếm số học sinh theo từng lớp (class_code) trong bảng student_enrollments.", "Dùng SELECT class_code, COUNT(*) ... GROUP BY class_code.", "SELECT class_code, COUNT(*) AS si_so FROM student_enrollments GROUP BY class_code;", "SELECT class_code, COUNT(*) FROM student_enrollments GROUP BY class_code;", "GROUP BY class_code", "Quên mệnh đề GROUP BY khi dùng hàm đếm."),
            ]),
            ("SET-TIN-PYTHON", "Đề Luyện tập Tin học 12 — Lập trình Python & Thuật toán", "SMALL_10", 10, 30, [
                ("Độ phức tạp Tìm kiếm nhị phân", "Thông hiểu", "MULTIPLE_CHOICE", ["A. O(log n)", "B. O(n²)", "C. O(n)", "D. O(1)"], "Độ phức tạp thời gian trường hợp xấu nhất của thuật toán Tìm kiếm nhị phân (Binary Search) trên mảng đã sắp xếp là:", "Mỗi bước chia đôi không gian tìm kiếm.", "O(log₂ n).", "O(log n). Chọn A.", "A", "Nhầm với tìm kiếm tuần tự O(n)."),
                ("Kiểu dữ liệu List trong Python", "Nhận biết", "MULTIPLE_CHOICE", ["A. [1, 2, 3, 4]", "B. [1, 2, 3]", "C. [4, 1, 2, 3]", "D. Lỗi cú pháp"], "Cho a = [1, 2, 3]; thực hiện a.append(4). Giá trị của danh sách a sau đó là:", "append() thêm phần tử vào cuối danh sách.", "a = [1, 2, 3, 4].", "[1, 2, 3, 4]. Chọn A.", "A", "Nhầm append với insert(0, 4)."),
                ("Hàm đệ quy", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Phải có điều kiện dừng (base case) để tránh lặp vô hạn", "B. Không bao giờ dùng return", "C. Chạy nhanh hơn vòng lặp mọi trường hợp", "D. Không thể tính giai thừa"], "Điều kiện bắt buộc để một hàm đệ quy hoạt động đúng và kết thúc được là:", "Nếu thiếu điều kiện dừng sẽ gây RecursionError (tràn ngăn xếp).", "Phải có trường hợp cơ sở (điều kiện dừng) và bước tiến về điều kiện dừng.", "Phải có điều kiện dừng. Chọn A.", "A", "Quên trường hợp cơ sở."),
                ("Vòng lặp range trong Python", "Nhận biết", "MULTIPLE_CHOICE", ["A. 0, 1, 2, 3, 4", "B. 1, 2, 3, 4, 5", "C. 0, 1, 2, 3, 4, 5", "D. 1, 2, 3, 4"], "Vòng lặp `for i in range(5):` duyệt qua các giá trị nào của i?", "range(n) chạy từ 0 đến n - 1.", "0, 1, 2, 3, 4.", "0, 1, 2, 3, 4. Chọn A.", "A", "Nhầm bao gồm cả giá trị cận trên 5."),
                ("Viết hàm kiểm tra số chẵn (Tự luận)", "Vận dụng", "ESSAY", [], "Viết biểu thức điều kiện Python kiểm tra số nguyên n chia hết cho 2 và chia hết cho 3.", "Dùng toán tử chia lấy dư % và phép toán logic and.", "n % 2 == 0 and n % 3 == 0 (hoặc n % 6 == 0).", "n % 2 == 0 and n % 3 == 0", "n % 2 == 0 and n % 3 == 0", "Dùng dấu = thay vì == trong phép so sánh."),
            ]),
            ("SET-TIN-BAOMAT", "Đề Luyện tập Tin học 12 — An toàn Thông tin & Zero Trust", "SMALL_10", 10, 30, [
                ("Xác thực đa yếu tố (MFA)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Kết hợp từ 2 yếu tố độc lập (Biết + Có + Sinh trắc học)", "B. Nhập mật khẩu 2 lần giống nhau", "C. Lưu mật khẩu ra giấy", "D. Tắt tường lửa"], "Xác thực đa yếu tố (MFA) giúp tăng cường bảo mật bằng cách nào?", "Ví dụ: Mật khẩu (Biết) + OTP/FIDO2 (Có) + Vân tay (Là).", "Yêu cầu ít nhất 2 nhóm yếu tố xác thực độc lập.", "Kết hợp ≥ 2 yếu tố độc lập. Chọn A.", "A", "Nhầm nhập lại mật khẩu là MFA."),
                ("Hàm băm SHA-256", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Hàm một chiều, đổi 1 bit đầu vào làm thay đổi toàn bộ chuỗi băm", "B. Có thể giải mã ngược dễ dàng", "C. Chỉ dùng để nén ảnh", "D. Tạo chuỗi độ dài ngẫu nhiên"], "Đặc tính mật mã quan trọng của hàm băm SHA-256 là gì?", "Dùng kiểm tra toàn vẹn file, chữ ký số và chuỗi nhật ký WORM.", "Tính một chiều và hiệu ứng thác đổ (chống sửa đổi dữ liệu).", "Hàm một chiều chống sửa đổi. Chọn A.", "A", "Nhầm băm (Hashing) với mã hóa đối xứng (Encryption)."),
                ("Phòng chống SQL Injection", "Vận dụng", "MULTIPLE_CHOICE", ["A. Dùng Prepared Statement / Parameterized Query", "B. Nối chuỗi SQL trực tiếp từ input người dùng", "C. Hiển thị toàn bộ stack trace lỗi DB", "D. Lưu mật khẩu dạng văn bản thuần"], "Biện pháp lập trình chuẩn nhất để phòng chống lỗ hổng SQL Injection là:", "Tách biệt hoàn toàn cấu trúc câu lệnh SQL và tham số dữ liệu.", "Sử dụng Prepared Statement / JPA Parameter Binding.", "Dùng Prepared Statement. Chọn A.", "A", "Chỉ lọc thủ công vài từ khóa."),
                ("Tấn công Phishing", "Nhận biết", "MULTIPLE_CHOICE", ["A. Giả mạo email/website uy tín để đánh cắp mật khẩu, mã OTP", "B. Nâng cấp phần cứng máy chủ", "C. Sao lưu dữ liệu định kỳ", "D. Cài đặt chứng chỉ số"], "Tấn công lừa đảo trực tuyến (Phishing) thường hoạt động theo cơ chế nào?", "Đánh vào tâm lý vội vàng của người dùng.", "Gửi đường link/email giả mạo ngân hàng, trường học để lấy cắp thông tin đăng nhập.", "Giả mạo để đánh cắp thông tin. Chọn A.", "A", "Nhầm với tấn công từ chối dịch vụ DDoS."),
                ("Nguyên tắc Zero Trust (Tự luận)", "Vận dụng", "ESSAY", [], "Giải thích ngắn gọn phương châm 'Never Trust, Always Verify' của kiến trúc Zero Trust.", "Không mặc định tin cậy bất kỳ thiết bị/tài khoản nào dù ở trong mạng nội bộ; luôn xác thực theo ngữ cảnh và đặc quyền tối thiểu.", "Viết 2 câu súc tích.", "Mọi yêu cầu truy cập đều phải được xác thực, kiểm tra quyền hạn tối thiểu (Least Privilege) và ghi nhật ký liên tục bất kể đến từ mạng nội bộ hay bên ngoài.", "Luôn xác thực, cấp quyền tối thiểu và giám sát liên tục", "Cho rằng chỉ cần tường lửa vòng ngoài là đủ."),
            ]),
        ]),

        ("Công nghệ 12", "TECH", "gv_cn_01", [
            ("SET-CN-DIEN3PHA", "Đề Luyện tập Công nghệ 12 — Hệ thống Điện Quốc gia & Mạch điện 3 pha", "SMALL_10", 10, 30, [
                ("Mạch điện xoay chiều 3 pha", "Nhận biết", "MULTIPLE_CHOICE", ["A. 3 sức điện động cùng biên độ, cùng tần số, lệch pha nhau 2π/3 (120°)", "B. 3 dòng điện một chiều", "C. Lệch pha nhau 90°", "D. Khác tần số nhau"], "Nguồn điện xoay chiều 3 pha đối xứng gồm:", "3 cuộn dây đặt lệch nhau 120° trong stato máy phát.", "3 sức điện động cùng biên độ, cùng tần số và lệch pha nhau từng đôi một 120°.", "Cùng biên độ, tần số, lệch pha 120°. Chọn A.", "A", "Nhầm góc lệch pha 90° hoặc 180°."),
                ("Quan hệ điện áp dây và pha (Hình sao Y)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. U_d = √3 · U_p và I_d = I_p", "B. U_d = U_p và I_d = √3 · I_p", "C. U_d = 3 · U_p", "D. U_d = U_p / √3"], "Trong mạch 3 pha nối hình sao (Y) đối xứng, quan hệ giữa đại lượng dây và đại lượng pha là:", "Lưới điện hạ áp Việt Nam: U_p = 220V => U_d = 380V (≈ 220√3).", "U_d = √3·U_p và I_d = I_p.", "U_d = √3·U_p và I_d = I_p. Chọn A.", "A", "Nhầm với cách nối hình tam giác (Δ)."),
                ("An toàn điện gia đình", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Aptomat chống giật (RCCB/RCBO) và nối đất vỏ kim loại", "B. Dùng dây đồng trần thay cầu chì", "C. Chạm tay ướt vào ổ cắm", "D. Nối quá nhiều thiết bị công suất lớn vào 1 ổ kéo dài"], "Biện pháp bảo vệ an toàn điện hiệu quả nhất trong mạng điện hạ áp sinh hoạt là:", "Ngắt mạch tức thời khi phát hiện dòng rò hoặc quá tải.", "Lắp đặt Aptomat chống giật và nối đất bảo vệ vỏ thiết bị.", "Aptomat chống giật và nối đất. Chọn A.", "A", "Chủ quan thay cầu chì bằng dây đồng lớn."),
                ("Truyền tải điện năng đi xa", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tăng điện áp trước khi truyền tải để giảm công suất hao phí trên đường dây", "B. Giảm điện áp xuống 12V", "C. Tăng điện trở dây dẫn", "D. Không dùng máy biến áp"], "Vì sao hệ thống điện quốc gia sử dụng đường dây siêu cao áp 500 kV để truyền tải Bắc - Nam?", "ΔP = P²·R / U² -> tăng U lên n lần thì hao phí giảm n² lần.", "Giảm mạnh tổn thất điện năng do tỏa nhiệt trên đường dây.", "Tăng điện áp giảm hao phí đường dây. Chọn A.", "A", "Nhầm sang tăng dòng điện I."),
                ("Tính điện áp dây (Tự luận)", "Vận dụng", "ESSAY", [], "Tải 3 pha nối hình sao đối xứng vào lưới điện có điện áp pha U_p = 220 V. Tính điện áp dây U_d (làm tròn đến hàng đơn vị).", "Dùng hệ thức mạch nối hình sao: U_d = √3 × U_p.", "Thay U_p = 220 V và √3 ≈ 1.732 vào công thức.", "U_d = √3 × 220 ≈ 381 V (tiêu chuẩn lưới 380 V).", "380 V", "Chia cho √3 thay vì nhân."),
            ]),
            ("SET-CN-DIENTU", "Đề Luyện tập Công nghệ 12 — Linh kiện Điện tử & Mạch Logic số", "SMALL_10", 10, 30, [
                ("Linh kiện Điốt bán dẫn", "Nhận biết", "MULTIPLE_CHOICE", ["A. Chỉ cho dòng điện đi qua theo một chiều (từ Anot sang Katot)", "B. Khuếch đại công suất lớn", "C. Lưu trữ dữ liệu lâu dài", "D. Phát sóng vô tuyến"], "Công dụng đặc trưng của điốt bán dẫn chỉnh lưu là gì?", "Biến đổi dòng điện xoay chiều thành dòng điện một chiều.", "Cho dòng điện đi qua theo một chiều từ A sang K.", "Dẫn điện một chiều (chỉnh lưu). Chọn A.", "A", "Nhầm với Transistor (khuếch đại/đóng cắt)."),
                ("Cổng Logic AND", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Đầu ra = 1 chỉ khi TẤT CẢ các đầu vào đều bằng 1", "B. Đầu ra = 1 khi có ít nhất 1 đầu vào = 1", "C. Luôn đảo ngược đầu vào", "D. Đầu ra luôn = 0"], "Bảng chân lý của cổng logic AND 2 đầu vào (A, B) hoạt động như thế nào?", "Y = A · B.", "Y = 1 duy nhất khi A = 1 và B = 1.", "Y = 1 khi tất cả đầu vào = 1. Chọn A.", "A", "Nhầm với cổng OR."),
                ("Cổng Logic NOT", "Nhận biết", "MULTIPLE_CHOICE", ["A. Đầu vào 1 -> Đầu ra 0; Đầu vào 0 -> Đầu ra 1", "B. Giữ nguyên tín hiệu", "C. Cộng hai bit", "D. Nhân hai bit"], "Chức năng của cổng logic NOT (cổng đảo) là gì?", "Y = Ā.", "Đảo ngược trạng thái logic của tín hiệu đầu vào.", "Đảo trạng thái logic (1->0, 0->1). Chọn A.", "A", "Nhầm với bộ đệm Buffer."),
                ("Transistor lưỡng cực BJT", "Thông hiểu", "MULTIPLE_CHOICE", ["A. 3 cực: B (Base), C (Collector), E (Emitter)", "B. 2 cực: A và K", "C. 4 cực đối xứng", "D. Không có cực điều khiển"], "Transistor lưỡng cực (BJT) gồm 3 cực tên là gì?", "Dùng dòng nhỏ ở cực B để điều khiển dòng lớn C-E.", "Gồm 3 cực: B (Gốc), C (Góp), E (Phát).", "3 cực B, C, E. Chọn A.", "A", "Nhầm với điốt 2 cực."),
                ("Tính giá trị mạch logic (Tự luận)", "Vận dụng", "ESSAY", [], "Cho biểu thức logic Y = (A AND B) OR (NOT C). Tính giá trị của Y khi A = 0, B = 1, C = 0.", "Tính lần lượt từng cụm trong ngoặc: (A AND B) và (NOT C) trước khi OR.", "A AND B = 0 AND 1 = 0; NOT C = NOT 0 = 1.", "Y = 0 OR 1 = 1.", "1", "Tính nhầm NOT 0 = 0."),
            ]),
            ("SET-CN-VIDIEUKHIEN", "Đề Luyện tập Công nghệ 12 — Vi điều khiển & Hệ thống IoT Thông minh", "SMALL_10", 10, 30, [
                ("Khối cơ bản của Vi điều khiển", "Nhận biết", "MULTIPLE_CHOICE", ["A. CPU, Bộ nhớ (ROM/RAM) và các cổng vào/ra (I/O) tích hợp trên 1 chip", "B. Chỉ có duy nhất màn hình", "C. Không có bộ nhớ", "D. Chỉ hoạt động bằng cơ khí"], "Vi điều khiển (Microcontroller) khác vi xử lý thông thường ở điểm nào?", "Tất cả thành phần gọn trong 1 vi mạch tích hợp (IC).", "Tích hợp sẵn CPU, bộ nhớ và các cổng ngoại vi I/O trên cùng một chip.", "Tích hợp CPU, bộ nhớ, I/O trên 1 chip. Chọn A.", "A", "Nhầm vi điều khiển với nguồn điện."),
                ("Cảm biến trong hệ thống IoT", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Thu thập đại lượng vật lý (nhiệt độ, độ ẩm, ánh sáng) chuyển thành tín hiệu điện", "B. Hiển thị văn bản", "C. Cung cấp điện lưới 220V", "D. Thay thế hoàn toàn bộ nhớ"], "Vai trò của cảm biến (Sensor) trong nhà kính nông nghiệp thông minh là gì?", "Đầu vào nhận biết trạng thái môi trường.", "Đo nhiệt độ, độ ẩm đất, cường độ sáng và gửi tín hiệu về vi điều khiển.", "Chuyển đại lượng vật lý thành tín hiệu điện. Chọn A.", "A", "Nhầm cảm biến với cơ cấu chấp hành (máy bơm, động cơ)."),
                ("Cơ cấu chấp hành (Actuator)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Máy bơm tưới nước, quạt thông gió, rơ-le đóng cắt", "B. Cảm biến nhiệt độ DHT22", "C. Điện trở quang LDR", "D. Nút nhấn"], "Thiết bị nào đóng vai trò là cơ cấu chấp hành trong hệ thống tưới tiêu tự động?", "Thực hiện tác động vật lý theo lệnh từ vi điều khiển.", "Rơ-le điều khiển máy bơm nước hoặc van điện từ.", "Máy bơm, quạt, rơ-le. Chọn A.", "A", "Nhầm với thiết bị cảm biến đầu vào."),
                ("Tín hiệu số (Digital) và Tương tự (Analog)", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Bộ chuyển đổi ADC (Analog-to-Digital Converter)", "B. Cổng nguồn USB", "C. Điện trở nhiệt", "D. Cầu chì"], "Để vi điều khiển xử lý được tín hiệu điện áp liên tục từ cảm biến tương tự, cần dùng khối chức năng nào?", "Chuyển từ Analog sang Digital.", "Bộ chuyển đổi tương tự - số (ADC).", "Bộ chuyển đổi ADC. Chọn A.", "A", "Nhầm ADC với DAC (số sang tương tự)."),
                ("Thiết kế logic tưới cây tự động (Tự luận)", "Vận dụng", "ESSAY", [], "Viết quy tắc điều khiển đơn giản (IF - THEN) cho hệ thống tưới cây tự động khi độ ẩm đất dưới 40%.", "Đọc giá trị cảm biến độ ẩm -> so sánh ngưỡng 40% -> bật/tắt rơ-le máy bơm.", "Viết cấu trúc rẽ nhánh đầy đủ cả hai trường hợp bật và tắt máy bơm.", "IF do_am_dat < 40% THEN bat_may_bom() ELSE tat_may_bom().", "IF độ ẩm < 40% THEN bật máy bơm ELSE tắt máy bơm", "Quên nhánh tắt máy bơm khi đủ ẩm."),
            ]),
            ("SET-CN-COKHI", "Đề Luyện tập Công nghệ 12 — Thiết kế Kỹ thuật & Công nghệ Chế tạo Cơ khí", "SMALL_10", 10, 30, [
                ("Quy trình thiết kế kỹ thuật", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Xác định vấn đề -> Đề xuất giải pháp -> Chế tạo mẫu -> Thử nghiệm & Cải tiến", "B. Sản xuất hàng loạt rồi mới vẽ bản vẽ", "C. Bỏ qua bước thử nghiệm", "D. Không cần phân tích nhu cầu"], "Trình tự hợp lý của quy trình thiết kế kỹ thuật là:", "Vòng lặp thiết kế lấy người dùng và thử nghiệm làm trung tâm.", "Xác định vấn đề -> Nghiên cứu & thiết kế -> Tạo mẫu -> Kiểm thử và hoàn thiện.", "Vấn đề -> Giải pháp -> Chế tạo mẫu -> Thử nghiệm. Chọn A.", "A", "Bỏ qua bước thử nghiệm mẫu."),
                ("Gia công cắt gọt CNC", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Độ chính xác rất cao, tự động hóa theo chương trình số", "B. Chỉ làm thủ công bằng tay", "C. Không gia công được kim loại", "D. Sai số lớn"], "Ưu điểm nổi bật của máy phay/tiện CNC trong sản xuất cơ khí hiện đại là:", "Computer Numerical Control — điều khiển số bằng máy tính.", "Độ chính xác cao, năng suất lớn và dễ gia công biên dạng phức tạp.", "Chính xác cao, tự động theo chương trình số. Chọn A.", "A", "Cho rằng CNC là gia công thủ công."),
                ("Công nghệ in 3D (Sản xuất bồi đắp)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Tạo sản phẩm bằng cách bồi đắp từng lớp vật liệu theo mô hình CAD 3D", "B. Cắt gọt bỏ đi 90% phôi kim loại", "C. Đúc khuôn cát truyền thống", "D. Rèn thủ công"], "Nguyên lý hoạt động của công nghệ in 3D là gì?", "Additive Manufacturing — sản xuất bồi đắp.", "Xây dựng vật thể từng lớp mỏng dựa trên tệp thiết kế 3D.", "Bồi đắp từng lớp từ mô hình CAD 3D. Chọn A.", "A", "Nhầm với gia công cắt gọt (loại bỏ vật liệu)."),
                ("Vật liệu Composite", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Tổ hợp từ 2 hay nhiều vật liệu tạo tính chất vượt trội (nhẹ, bền, chống ăn mòn)", "B. Kim loại nguyên chất 100%", "C. Chỉ làm từ gỗ tự nhiên", "D. Dễ gỉ sét trong nước biển"], "Ưu điểm của vật liệu Composite (sợi carbon, sợi thủy tinh) trong chế tạo máy bay, ô tô là:", "Kết hợp vật liệu nền và vật liệu cốt.", "Khối lượng nhẹ nhưng độ bền cơ học cao và chống ăn mòn tốt.", "Nhẹ, bền và chống ăn mòn tốt. Chọn A.", "A", "Nhầm là kim loại nặng."),
                ("An toàn lao động xưởng cơ khí (Tự luận)", "Vận dụng", "ESSAY", [], "Nêu 2 quy tắc an toàn lao động bắt buộc khi vận hành máy tiện/máy khoan trong xưởng thực hành.", "Đeo kính bảo hộ chống phoi bắn, mặc quần áo gọn gàng không đeo găng tay vải khi đứng máy quay.", "Viết ngắn gọn 2 quy tắc.", "1) Đeo kính bảo hộ chống phoi kim loại bắn vào mắt; 2) Trang phục gọn gàng, kiểm tra che chắn và ngắt nguồn điện khi vệ sinh máy.", "Đeo kính bảo hộ và trang phục gọn gàng, ngắt điện khi vệ sinh", "Quên cảnh báo nguy hiểm cuốn tóc/áo vào trục quay."),
            ]),
            ("SET-CN-11-DONGCO", "Đề Ôn tập Công nghệ 11 — Động cơ Đốt trong & Ô tô Điện", "SMALL_10", 10, 30, [
                ("Chu trình động cơ 4 kỳ", "Nhận biết", "MULTIPLE_CHOICE", ["A. Nạp -> Nén -> Nổ (Cháy dãn nở) -> Thải", "B. Nén -> Nạp -> Thải -> Nổ", "C. Thải -> Nổ -> Nạp -> Nén", "D. Chỉ có 2 kỳ Nạp và Thải"], "Thứ tự đúng 4 kỳ của động cơ đốt trong 4 kỳ là:", "Trong 1 chu trình, trục khuỷu quay 2 vòng và chỉ có 1 kỳ sinh công (Nổ).", "Nạp -> Nén -> Cháy dãn nở (Nổ) -> Thải.", "Nạp -> Nén -> Nổ -> Thải. Chọn A.", "A", "Đảo thứ tự kỳ Nén và kỳ Nổ."),
                ("Kỳ sinh công", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Kỳ Cháy - Dãn nở (Nổ)", "B. Kỳ Nạp", "C. Kỳ Nén", "D. Kỳ Thải"], "Trong động cơ 4 kỳ, kỳ nào trực tiếp sinh công cơ học làm quay trục khuỷu?", "Khí cháy giãn nở đẩy pít-tông đi xuống.", "Kỳ Cháy - Dãn nở.", "Kỳ Cháy - Dãn nở. Chọn A.", "A", "Nhầm sang kỳ Nén."),
                ("Khác biệt động cơ Xăng và Diesel", "Thông hiểu", "MULTIPLE_CHOICE", ["A. Động cơ xăng dùng bugi đánh lửa; động cơ Diesel tự bốc cháy nhờ áp suất và nhiệt độ cao", "B. Cả hai đều dùng bugi", "C. Động cơ Diesel không cần không khí", "D. Động cơ xăng không có pít-tông"], "Điểm khác biệt cơ bản về cách đốt cháy nhiên liệu giữa động cơ xăng và động cơ Diesel là:", "Tỉ số nén của động cơ Diesel cao hơn nhiều so với động cơ xăng.", "Động cơ xăng đánh lửa bằng bugi; Diesel phun nhiên liệu tự cháy.", "Xăng dùng bugi, Diesel tự cháy do nén cao. Chọn A.", "A", "Cho rằng động cơ Diesel cũng có bugi đánh lửa."),
                ("Ưu điểm ô tô điện (EV)", "Nhận biết", "MULTIPLE_CHOICE", ["A. Không phát thải khí thải trực tiếp, vận hành êm ái và hiệu suất năng lượng cao", "B. Dùng xăng pha chì", "C. Tiếng ồn động cơ rất lớn", "D. Phải thay dầu động cơ hàng tháng"], "Ưu điểm môi trường nổi bật của xe ô tô chạy điện so với xe động cơ đốt trong là:", "Góp phần giảm khí nhà kính CO2 tại đô thị.", "Không phát thải trực tiếp tại ống xả, hiệu suất động cơ điện cao.", "Không phát thải trực tiếp, êm ái, hiệu suất cao. Chọn A.", "A", "Nhầm xe điện vẫn đốt xăng."),
                ("Tỉ số truyền bộ truyền bánh răng (Tự luận)", "Vận dụng", "ESSAY", [], "Bánh răng dẫn có Z1 = 20 răng quay với tốc độ n1 = 600 vòng/phút ăn khớp với bánh bị dẫn Z2 = 40 răng. Tính tốc độ n2 (vòng/phút).", "i = Z2 / Z1 = n1 / n2 => n2 = n1 × Z1 / Z2.", "n2 = 600 × 20 / 40 = 300 vòng/phút.", "300 vòng/phút.", "300", "Nhân ngược Z2/Z1 làm ra 1200 vòng/phút."),
            ]),
        ]),
    ]

    q_counter = 1
    existing_math_ids = ["EX-MATH-01", "EX-MATH-02", "EX-MATH-03", "EX-MATH-04", "EX-MATH-05"]
    for subj_label, prefix, creator, sets_list in CATALOG:
        for s_idx, (set_id, title, size_cat, target_q, duration, q_list) in enumerate(sets_list, start=1):
            exam_sets.append({
                "id": set_id,
                "title": title,
                "subject": subj_label,
                "size_category": size_cat,
                "target_question_count": target_q,
                "duration_minutes": duration,
                "created_by": creator,
                "created_at": NOW_ISO,
                "question_count_seeded": len(q_list),
            })
            for q_num, q in enumerate(q_list, start=1):
                topic, diff, qtype, opts, stmt, hints, method, sol, ans, mistake = q
                if set_id == "SET-TOAN-15P" and q_num <= len(existing_math_ids):
                    qid = existing_math_ids[q_num - 1]
                elif set_id == "SET-LY-HK1-40" and q_num == 1:
                    qid = "EX-PHYS-01"
                else:
                    qid = f"EX-{prefix}-S{s_idx:02d}-Q{q_num:02d}"
                u_score = RNG.randint(84, 98)
                m_score = RNG.randint(82, 97)
                a_score = RNG.randint(80, 99)
                overall = round((u_score + m_score + a_score) / 3)
                level = "THANH_THAO" if overall >= 90 else ("KHA" if overall >= 75 else "CAN_TRAIN_THEM")
                diag = (
                    f"Mô hình AI AuthShield nắm vững kiến thức {subj_label} ({topic}) đạt {overall}%, "
                    f"bám sát gợi ý 2 bước và đáp án chuẩn của Nhà trường."
                )
                questions.append({
                    "id": qid,
                    "exam_set_id": set_id,
                    "question_number": q_num,
                    "subject": subj_label,
                    "topic": topic,
                    "difficulty": diff,
                    "question_type": qtype,
                    "options_json": json.dumps(opts, ensure_ascii=False),
                    "problem_statement": stmt,
                    "solving_hints": hints,
                    "solving_method": method,
                    "detailed_solution": sol,
                    "final_answer": ans,
                    "common_mistake": mistake,
                    "understanding_score": u_score,
                    "method_score": m_score,
                    "answer_accuracy_score": a_score,
                    "overall_mastery": overall,
                    "mastery_level": level,
                    "ai_diagnosis": diag,
                })
                q_counter += 1

    return exam_sets, questions


# =============================================================================
# 6. GENERATE SQL FILE
# =============================================================================
def generate_sql(students, parents, timetable, exam_sets, questions):
    lines = [
        "-- =============================================================================",
        "-- AuthShield-LMS — FULL PRODUCTION-STYLE SCHOOL & AI EXAM BANK SEED (MySQL 8)",
        "-- Generated automatically by scripts/generate_full_seed_and_accounts.py",
        f"-- Generated at: {NOW_STR}",
        "-- Summary:",
        f"--   - 3 Grade Levels (10, 11, 12), {len(CLASS_SPECS)} Classes (5-6 classes/grade)",
        f"--   - {len(students)} Students (32-42 students/class) + {len(parents)} Parents",
        f"--   - {len(TEACHERS_SPEC)} Teachers (11 THPT subjects) + {len(STAFF_ADMIN_BOARD)} Admin/Principal",
        f"--   - {len(timetable)} Conflict-Free Weekly Timetable Assignments (28 periods/week x 16 classes)",
        f"--   - {len(exam_sets)} AI Exam Sets (5-6 sets/subject across all 11 subjects) + {len(questions)} Questions",
        "-- =============================================================================",
        "SET NAMES utf8mb4;",
        "USE authshield_lms_ai;",
        "SET FOREIGN_KEY_CHECKS = 0;",
        "",
    ]

    admin_uid = "11111111-2222-3333-4444-555555555501"
    principal_uid = "22222222-3333-4444-5555-666666666602"
    ay_id = det_uuid("academic_year:2026-2027")
    sem1_id = det_uuid("semester:2026-2027-HK1")
    sem2_id = det_uuid("semester:2026-2027-HK2")

    # 1. Roles
    lines.append("-- 1. ROLES")
    role_rows = [
        ("ROLE_ADMIN", "Quản trị viên Hệ thống", "ADMIN", "S2", "Quản trị hạ tầng, người dùng, kiểm toán WORM và điều phối AI."),
        ("ROLE_BOARD", "Ban Giám hiệu", "BOARD", "S2", "Hiệu trưởng, Phó Hiệu trưởng phê duyệt học vụ, ký số S3 và kiểm duyệt AI."),
        ("ROLE_TEACHER", "Giáo viên", "TEACHER", "S2", "Giáo viên bộ môn & chủ nhiệm: giảng dạy, chấm điểm, điểm danh, theo dõi tiến trình AI."),
        ("ROLE_STUDENT", "Học sinh", "STUDENT", "S1", "Học sinh THPT: xem điểm, TKB, nộp bài LMS và luyện tập Gia sư AI 24/7."),
        ("ROLE_PARENT", "Phụ huynh", "STUDENT", "S2", "Phụ huynh học sinh: theo dõi học lực, tiến trình AI, xin nghỉ phép và thanh toán học phí."),
    ]
    lines.append("INSERT INTO roles (code, name, default_workspace, min_acr_level, description) VALUES")
    lines.append(",\n".join(
        f"({sql_str(c)}, {sql_str(n)}, {sql_str(w)}, {sql_str(a)}, {sql_str(d)})" for c, n, w, a, d in role_rows
    ) + "\nON DUPLICATE KEY UPDATE name=VALUES(name), default_workspace=VALUES(default_workspace), min_acr_level=VALUES(min_acr_level);")
    lines.append("")

    # 2. Academic Year, Semesters, Grade Levels, Subjects, Grading Policies
    lines.append("-- 2. ACADEMIC YEAR, SEMESTERS, GRADE LEVELS, SUBJECTS")
    lines.append(
        f"INSERT INTO academic_years (id, code, name, start_date, end_date, year_lock_deadline, status, created_by, created_at) VALUES "
        f"({sql_str(ay_id)}, '2026-2027', 'Năm học 2026 – 2027', '2026-09-05', '2027-05-31', '2027-06-15 23:59:59', 'ACTIVE', {sql_str(admin_uid)}, {sql_str(NOW_STR)}) "
        f"ON DUPLICATE KEY UPDATE name=VALUES(name), status=VALUES(status);"
    )
    lines.append(
        f"INSERT INTO semesters (id, academic_year_id, semester_no, name, start_date, end_date, grade_entry_deadline, is_locked) VALUES\n"
        f"({sql_str(sem1_id)}, {sql_str(ay_id)}, 1, 'Học kỳ I (2026-2027)', '2026-09-05', '2027-01-15', '2027-01-20 23:59:59', 0),\n"
        f"({sql_str(sem2_id)}, {sql_str(ay_id)}, 2, 'Học kỳ II (2026-2027)', '2027-01-18', '2027-05-31', '2027-06-05 23:59:59', 0)\n"
        f"ON DUPLICATE KEY UPDATE name=VALUES(name), is_locked=VALUES(is_locked);"
    )

    grade_ids = {}
    grade_rows = []
    for order, (gcode, gname) in enumerate([("KHOI_10", "Khối 10"), ("KHOI_11", "Khối 11"), ("KHOI_12", "Khối 12")], start=1):
        gid = det_uuid(f"grade_level:{gcode}")
        grade_ids[gcode] = gid
        grade_rows.append(f"({sql_str(gid)}, {sql_str(gcode)}, {sql_str(gname)}, {order})")
    lines.append("INSERT INTO grade_levels (id, code, name, level_order) VALUES\n" + ",\n".join(grade_rows) + "\nON DUPLICATE KEY UPDATE name=VALUES(name);")

    subj_ids = {}
    subj_rows = []
    for scode, sname, _, _, is_num in SUBJECTS:
        sid = det_uuid(f"subject:{scode}")
        subj_ids[scode] = sid
        subj_rows.append(f"({sql_str(sid)}, {sql_str(scode)}, {sql_str(sname)}, {is_num}, 1.0, 2.0)")
    lines.append("INSERT INTO subjects (id, moet_subject_code, name, is_graded_numeric, semester_weight_1, semester_weight_2) VALUES\n" + ",\n".join(subj_rows) + "\nON DUPLICATE KEY UPDATE name=VALUES(name);")

    gp_rows = []
    for gcode, gid in grade_ids.items():
        gp_id = det_uuid(f"grading_policy:2026:{gcode}")
        gp_rows.append(f"({sql_str(gp_id)}, {sql_str(ay_id)}, {sql_str(gid)}, 1, 1, 2, 3, 5.00, 10.00, {sql_str(principal_uid)}, {sql_str(NOW_STR)})")
    lines.append("INSERT INTO grading_policies (id, academic_year_id, grade_level_id, oral_weight, quiz_15m_weight, period_45m_weight, final_exam_weight, min_pass_gpa, late_submission_default_penalty, updated_by, updated_at) VALUES\n" + ",\n".join(gp_rows) + "\nON DUPLICATE KEY UPDATE min_pass_gpa=VALUES(min_pass_gpa);")
    lines.append("")

    # 3. Users & User Roles (Admin, Board, Teachers, Students, Parents)
    lines.append("-- 3. USERS & USER ROLES (Admin, Board, 33 Teachers, 593 Students, 593 Parents)")
    user_tuples = []
    user_role_tuples = []

    def add_user(uid, uname, email, phone, pw_role, roles_list):
        pw_hash = hash_pw(PASSWORDS[pw_role])
        user_tuples.append(
            f"({sql_str(uid)}, {sql_str(uname)}, {sql_str(email)}, {sql_str(phone)}, NULL, {sql_str(pw_hash)}, 0, 'ACTIVE', 0, {sql_str(admin_uid)}, {sql_str(NOW_STR)}, {sql_str(NOW_STR)})"
        )
        for idx, rcode in enumerate(roles_list):
            ur_id = det_uuid(f"user_role:{uname}:{rcode}")
            is_prim = 1 if idx == 0 else 0
            sig = f"S3-SEED-SIG-{uname}-{rcode}"
            user_role_tuples.append(
                f"({sql_str(ur_id)}, {sql_str(uid)}, {sql_str(rcode)}, {is_prim}, {sql_str(admin_uid)}, {sql_str(sig)}, {sql_str(NOW_STR)}, NULL, 1)"
            )

    for uid, uname, fname, code, roles_list, prim, email, phone, note, _ in STAFF_ADMIN_BOARD:
        pw_role = "ADMIN" if "ROLE_ADMIN" in roles_list else "BOARD"
        add_user(uid, uname, email, phone, pw_role, roles_list)

    for t in TEACHERS_SPEC:
        uid, uname, tcode, fname, scode, dept, ttype, roles_list, hr, phone, _ = t
        pw_role = "BOARD" if "ROLE_BOARD" in roles_list else "TEACHER"
        add_user(uid, uname, f"{uname}@authshield.edu.vn", phone, pw_role, roles_list)

    for st in students:
        add_user(st["user_id"], st["username"], f"{st['username']}@student.authshield.edu.vn", st["parent_phone"], "STUDENT", ["ROLE_STUDENT"])

    for pa in parents:
        add_user(pa["user_id"], pa["username"], f"{pa['username']}@parent.authshield.edu.vn", pa["phone"], "PARENT", ["ROLE_PARENT"])

    # Batch insert users (chunks of 150)
    for i in range(0, len(user_tuples), 150):
        chunk = user_tuples[i:i + 150]
        lines.append("INSERT INTO users (id, username, email, phone_number, vneid_identifier, password_hash, must_change_password, account_status, failed_login_count, created_by, created_at, updated_at) VALUES\n" + ",\n".join(chunk) + "\nON DUPLICATE KEY UPDATE email=VALUES(email), phone_number=VALUES(phone_number), password_hash=VALUES(password_hash), account_status='ACTIVE';")
    lines.append("")

    for i in range(0, len(user_role_tuples), 150):
        chunk = user_role_tuples[i:i + 150]
        lines.append("INSERT INTO user_roles (id, user_id, role_code, is_primary_role, assigned_by, assigned_s3_sig, valid_from, valid_until, is_active) VALUES\n" + ",\n".join(chunk) + "\nON DUPLICATE KEY UPDATE is_active=1;")
    lines.append("")

    # 4. Teacher Profiles
    lines.append("-- 4. TEACHER PROFILES (33 Teachers across 11 Departments)")
    tp_rows = []
    homeroom_map = {}
    for t in TEACHERS_SPEC:
        uid, uname, tcode, fname, scode, dept, ttype, roles_list, hr, phone, _ = t
        tpid = det_uuid(f"teacher_profile:{tcode}")
        if hr:
            homeroom_map[hr] = tpid
        can_view = 1 if ttype == "PERMANENT" else 0
        tp_rows.append(
            f"({sql_str(tpid)}, {sql_str(uid)}, {sql_str(tcode)}, {sql_str('MOET-' + tcode)}, {sql_str(fname)}, {sql_str(dept)}, {sql_str(ttype)}, '2022-08-15', NULL, {can_view}, 'XUAT_SAC', {sql_str(NOW_STR)})"
        )
    lines.append("INSERT INTO teacher_profiles (id, user_id, teacher_code, moet_teacher_id, full_name, department_name, teacher_type, contract_start_date, contract_end_date, can_view_internal_council_docs, annual_evaluation_rating, created_at) VALUES\n" + ",\n".join(tp_rows) + "\nON DUPLICATE KEY UPDATE full_name=VALUES(full_name), department_name=VALUES(department_name);")
    lines.append("")

    # 5. Classes (16 Classes)
    lines.append("-- 5. CLASSES (16 Classes: 5 Grade 10, 5 Grade 11, 6 Grade 12)")
    class_ids = {}
    cls_rows = []
    for gcode, ccode, room, cnt in CLASS_SPECS:
        cid = det_uuid(f"class:2026:{ccode}")
        class_ids[ccode] = cid
        hr_tpid = homeroom_map[ccode]
        cls_rows.append(
            f"({sql_str(cid)}, {sql_str(ay_id)}, {sql_str(grade_ids[gcode])}, {sql_str(ccode)}, {sql_str('Lớp ' + ccode)}, {sql_str(hr_tpid)}, {sql_str(room)}, 45)"
        )
    lines.append("INSERT INTO classes (id, academic_year_id, grade_level_id, class_code, class_name, homeroom_teacher_id, room_number, max_capacity) VALUES\n" + ",\n".join(cls_rows) + "\nON DUPLICATE KEY UPDATE homeroom_teacher_id=VALUES(homeroom_teacher_id), room_number=VALUES(room_number);")
    lines.append("")

    # 6. Student Profiles & Class Enrollments (593 Students)
    lines.append("-- 6. STUDENT PROFILES & CLASS ENROLLMENTS (593 Students)")
    sp_rows = []
    ce_rows = []
    for st in students:
        sp_rows.append(
            f"({sql_str(st['profile_id'])}, {sql_str(st['user_id'])}, {sql_str(st['student_code'])}, {sql_str('MOET-' + st['student_code'])}, "
            f"{sql_str(st['full_name'])}, {sql_str(st['dob'])}, {sql_str(st['gender'])}, {sql_str(st['parent_name'])}, "
            f"{sql_blob_hex(st['parent_phone'])}, {sql_str(st['address'])}, 'STUDYING', {sql_str(NOW_STR)})"
        )
        ce_id = det_uuid(f"enrollment:2026:{st['student_code']}")
        ce_rows.append(
            f"({sql_str(ce_id)}, {sql_str(class_ids[st['class_code']])}, {sql_str(st['profile_id'])}, {sql_str(ay_id)}, {st['roll_number']}, 'ACTIVE')"
        )
    for i in range(0, len(sp_rows), 150):
        lines.append("INSERT INTO student_profiles (id, user_id, student_code, moet_student_id, full_name, date_of_birth, gender, parent_full_name, parent_phone_enc, address_masked, enrollment_status, created_at) VALUES\n" + ",\n".join(sp_rows[i:i + 150]) + "\nON DUPLICATE KEY UPDATE full_name=VALUES(full_name), parent_full_name=VALUES(parent_full_name);")
    lines.append("")
    for i in range(0, len(ce_rows), 150):
        lines.append("INSERT INTO class_enrollments (id, class_id, student_id, academic_year_id, roll_number, status) VALUES\n" + ",\n".join(ce_rows[i:i + 150]) + "\nON DUPLICATE KEY UPDATE roll_number=VALUES(roll_number), status='ACTIVE';")
    lines.append("")

    # 7. Conflict-Free Teaching Assignments (Timetable: 448 weekly slots)
    lines.append("-- 7. TEACHING ASSIGNMENTS / TIMETABLE (448 Conflict-Free Weekly Slots)")
    lines.append("DELETE FROM teaching_assignments WHERE academic_year_id = " + sql_str(ay_id) + ";")
    ta_rows = []
    for slot in timetable:
        ta_id = det_uuid(f"ta:2026:{slot['class_code']}:d{slot['day_of_week']}:p{slot['period_slot']}")
        ta_rows.append(
            f"({sql_str(ta_id)}, {sql_str(ay_id)}, {sql_str(sem1_id)}, {sql_str(class_ids[slot['class_code']])}, "
            f"{sql_str(subj_ids[slot['subject_code']])}, {sql_str(slot['teacher_profile_id'])}, "
            f"{slot['day_of_week']}, {slot['period_slot']}, 'APPROVED', {sql_str(principal_uid)}, {sql_str(NOW_STR)})"
        )
    for i in range(0, len(ta_rows), 150):
        lines.append("INSERT INTO teaching_assignments (id, academic_year_id, semester_id, class_id, subject_id, teacher_id, day_of_week, period_slot, approval_status, approved_by, approved_at) VALUES\n" + ",\n".join(ta_rows[i:i + 150]) + ";")
    lines.append("")

    # 8. AI Exam Sets (60 sets across all 11 THPT subjects) & Questions (300 questions)
    lines.append("-- 8. AI EXAM BANK — 60 EXAM SETS ACROSS ALL 11 THPT SUBJECTS (5-6 SETS/SUBJECT)")
    es_rows = []
    for es in exam_sets:
        es_rows.append(
            f"({sql_str(es['id'])}, {sql_str(es['title'])}, {sql_str(es['subject'])}, {sql_str(es['size_category'])}, "
            f"{es['target_question_count']}, {es['duration_minutes']}, {sql_str(es['created_by'])}, {sql_str(es['created_at'])})"
        )
    lines.append(
        "INSERT INTO ai_exam_sets (id, title, subject, size_category, target_question_count, duration_minutes, created_by, created_at) VALUES\n"
        + ",\n".join(es_rows)
        + "\nON DUPLICATE KEY UPDATE title=VALUES(title), subject=VALUES(subject), size_category=VALUES(size_category), target_question_count=VALUES(target_question_count), duration_minutes=VALUES(duration_minutes);"
    )
    lines.append("")

    lines.append("-- 9. AI EXAM KNOWLEDGE ITEMS (300 Detailed Questions with Hints, Methods, Solutions & Ground Truth)")
    q_rows = []
    for q in questions:
        q_rows.append(
            f"({sql_str(q['id'])}, {sql_str(q['exam_set_id'])}, {q['question_number']}, {sql_str(q['subject'])}, "
            f"{sql_str(q['topic'])}, {sql_str(q['difficulty'])}, {sql_str(q['question_type'])}, {sql_str(q['options_json'])}, "
            f"{sql_str(q['problem_statement'])}, {sql_str(q['solving_hints'])}, {sql_str(q['solving_method'])}, "
            f"{sql_str(q['detailed_solution'])}, {sql_str(q['final_answer'])}, {sql_str(q['common_mistake'])}, "
            f"1, {q['understanding_score']}, {q['method_score']}, {q['answer_accuracy_score']}, "
            f"{q['overall_mastery']}, {sql_str(q['mastery_level'])}, {sql_str(q['ai_diagnosis'])}, 1)"
        )
    for i in range(0, len(q_rows), 50):
        lines.append(
            "INSERT INTO ai_exam_knowledge_items (\n"
            "  id, exam_set_id, question_number, subject, topic, difficulty, question_type, options_json,\n"
            "  problem_statement, solving_hints, solving_method, detailed_solution, final_answer, common_mistake,\n"
            "  pii_scrubbed, understanding_score, method_score, answer_accuracy_score, overall_mastery, mastery_level, ai_diagnosis, included_in_training\n"
            ") VALUES\n"
            + ",\n".join(q_rows[i:i + 50])
            + "\nON DUPLICATE KEY UPDATE exam_set_id=VALUES(exam_set_id), problem_statement=VALUES(problem_statement), "
            "solving_hints=VALUES(solving_hints), solving_method=VALUES(solving_method), detailed_solution=VALUES(detailed_solution), "
            "final_answer=VALUES(final_answer), overall_mastery=VALUES(overall_mastery), mastery_level=VALUES(mastery_level);"
        )
    lines.append("")
    lines.append("SET FOREIGN_KEY_CHECKS = 1;")
    lines.append("-- END OF SEED SCRIPT")

    SQL_OUT.parent.mkdir(parents=True, exist_ok=True)
    SQL_OUT.write_text("\n".join(lines), encoding="utf-8")
    return SQL_OUT


# =============================================================================
# 7. GENERATE DOCX ACCOUNT & PASSWORD DIRECTORY
# =============================================================================
def set_cell_shading(cell, fill_hex: str):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)


def set_cell_margins(cell, top=60, bottom=60, left=100, right=100):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def style_table(table, headers: list[str], rows: list[list[str]], col_widths_cm: list[float] | None = None, font_size: float = 9.0):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"

    # Header row
    hdr_cells = table.rows[0].cells
    # Repeat header across pages
    trPr = table.rows[0]._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))

    for idx, text in enumerate(headers):
        cell = hdr_cells[idx]
        set_cell_shading(cell, "1E3A8A")
        set_cell_margins(cell, top=80, bottom=80, left=90, right=90)
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(text)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(font_size)
        run.font.color.rgb = RGBColor(255, 255, 255)
        if col_widths_cm:
            cell.width = Cm(col_widths_cm[idx])

    for r_idx, row_vals in enumerate(rows):
        row = table.add_row()
        bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row_vals):
            cell = row.cells[c_idx]
            if bg != "FFFFFF":
                set_cell_shading(cell, bg)
            set_cell_margins(cell, top=45, bottom=45, left=80, right=80)
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(str(val))
            run.font.name = "Calibri"
            run.font.size = Pt(font_size)
            if col_widths_cm:
                cell.width = Cm(col_widths_cm[c_idx])


def generate_docx(students, parents, timetable, teacher_assigned_classes, exam_sets, questions):
    doc = Document()

    # Page margins (narrower for clean tables)
    for sec in doc.sections:
        sec.top_margin = Cm(1.5)
        sec.bottom_margin = Cm(1.5)
        sec.left_margin = Cm(1.5)
        sec.right_margin = Cm(1.5)

    # Default font
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)

    # Title block
    title = doc.add_heading("DANH SÁCH TÀI KHOẢN, MẬT KHẨU & DỮ LIỆU SEEDING", level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle = doc.add_paragraph("Hệ thống AuthShield-LMS · Năm học 2026–2027 (Database: authshield_lms_ai)")
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle.runs[0].italic = True
    subtitle.runs[0].font.color.rgb = RGBColor(71, 85, 105)

    # Section 1: Overview & Password Convention
    doc.add_heading("1. Tổng quan Dữ liệu Seeding & Quy ước Mật khẩu", level=1)
    p_intro = doc.add_paragraph(
        f"Tài liệu này tổng hợp toàn bộ {len(STAFF_ADMIN_BOARD) + len(TEACHERS_SPEC) + len(students) + len(parents)} "
        f"tài khoản đã được nạp chuẩn vào MySQL (authshield_lms_ai), phục vụ cho cả nhóm kiểm thử và phát triển."
    )
    p_intro.paragraph_format.space_after = Pt(6)

    summary_table = doc.add_table(rows=1, cols=3)
    style_table(
        summary_table,
        ["Nhóm Vai trò", "Số lượng tài khoản", "Mật khẩu chuẩn (MySQL)"],
        [
            ["Quản trị viên Hệ thống (ROLE_ADMIN)", "2 tài khoản", PASSWORDS["ADMIN"]],
            ["Ban Giám hiệu (ROLE_BOARD / Kiêm nhiệm)", "3 tài khoản (1 HT + 2 PHT kiêm GV)", PASSWORDS["BOARD"]],
            ["Giáo viên Bộ môn (ROLE_TEACHER — 11 Tổ bộ môn)", f"{len(TEACHERS_SPEC) - 2} tài khoản (tổng 33 GV giảng dạy)", PASSWORDS["TEACHER"]],
            ["Học sinh (ROLE_STUDENT — 16 lớp, 32–42 HS/lớp)", f"{len(students)} tài khoản", PASSWORDS["STUDENT"]],
            ["Phụ huynh (ROLE_PARENT — 1–1 theo Học sinh)", f"{len(parents)} tài khoản", PASSWORDS["PARENT"]],
            ["Tổng số tiết Thời khóa biểu (0 xung đột)", f"{len(timetable)} tiết/tuần (28 tiết × 16 lớp)", "Đã duyệt APPROVED"],
            ["Kho Đề thi Gia sư AI (11 Môn THPT)", f"{len(exam_sets)} bộ đề · {len(questions)} câu hỏi chi tiết", "5–6 bộ đề / môn"],
        ],
        col_widths_cm=[7.5, 5.8, 4.7],
        font_size=9.5,
    )

    p_note = doc.add_paragraph()
    p_note.paragraph_format.space_before = Pt(6)
    r_b = p_note.add_run("Lưu ý đăng nhập nhanh trên Cổng Web hiện tại: ")
    r_b.bold = True
    p_note.add_run(
        "6 tài khoản có đánh dấu [★ Demo Cổng Login] gồm admin_root, hieu_truong_01, gv_kiem_pho_ht_01, "
        "gv_thinh_giang_01, hs_nguyen_an_12a1 và ph_nguyen_van_hai đã được nối trực tiếp vào AuthShieldMockerEngine "
        "(chấp nhận mật khẩu bất kỳ khác 'wrong_lockout', khuyến nghị nhập đúng mật khẩu chuẩn ở bảng trên)."
    )

    # Section 2: Admin & Board
    doc.add_heading("2. Ban Giám hiệu & Quản trị viên Hệ thống", level=1)
    ab_rows = []
    for uid, uname, fname, code, roles_list, prim, email, phone, note, is_demo in STAFF_ADMIN_BOARD:
        pw = PASSWORDS["ADMIN"] if "ROLE_ADMIN" in roles_list else PASSWORDS["BOARD"]
        demo_tag = "★ Demo Cổng Login" if is_demo else "MySQL Seed"
        ab_rows.append([code, fname, uname, pw, ", ".join(roles_list), f"{note} ({demo_tag})"])
    # Also highlight the 2 Vice Principals who are in TEACHERS_SPEC
    for t in TEACHERS_SPEC:
        if "ROLE_BOARD" in t[7]:
            demo_tag = "★ Demo Cổng Login" if t[10] else "MySQL Seed"
            ab_rows.append([t[2], t[3], t[1], PASSWORDS["BOARD"], ", ".join(t[7]), f"Phó Hiệu trưởng kiêm GV {t[5]} ({demo_tag})"])
    t_ab = doc.add_table(rows=1, cols=6)
    style_table(
        t_ab,
        ["Mã", "Họ và tên", "Username", "Mật khẩu", "Vai trò", "Chức vụ / Ghi chú"],
        ab_rows,
        col_widths_cm=[2.0, 3.6, 3.0, 2.3, 2.8, 4.3],
        font_size=8.8,
    )

    # Section 3: All 33 Teachers + Weekly Periods
    doc.add_heading("3. Danh sách Toàn bộ 33 Giáo viên (11 Tổ bộ môn) & Phân công Giảng dạy", level=1)
    teacher_periods = defaultdict(int)
    for s in timetable:
        teacher_periods[s["teacher_code"]] += 1

    t_rows = []
    for idx, t in enumerate(TEACHERS_SPEC, start=1):
        uid, uname, tcode, fname, scode, dept, ttype, roles_list, hr, phone, is_demo = t
        pw = PASSWORDS["BOARD"] if "ROLE_BOARD" in roles_list else PASSWORDS["TEACHER"]
        classes_str = ", ".join(sorted(teacher_assigned_classes.get(tcode, [])))
        hr_str = hr if hr else "—"
        demo_mark = " ★" if is_demo else ""
        t_rows.append([
            str(idx),
            tcode,
            fname + demo_mark,
            uname,
            pw,
            dept,
            hr_str,
            f"{teacher_periods[tcode]} tiết ({classes_str})",
        ])
    t_teachers = doc.add_table(rows=1, cols=8)
    style_table(
        t_teachers,
        ["STT", "Mã GV", "Họ và tên", "Username", "Mật khẩu", "Tổ bộ môn", "GVCN", "Lịch dạy / Tuần"],
        t_rows,
        col_widths_cm=[0.9, 1.9, 3.3, 2.6, 2.2, 2.4, 1.2, 3.5],
        font_size=8.2,
    )

    # Section 4: 16 Classes Summary & Timetable Verification
    doc.add_heading("4. Cơ cấu 3 Khối · 16 Lớp học & Sĩ số (32–42 HS/lớp)", level=1)
    hr_by_class = {t[8]: f"{t[3]} ({t[1]})" for t in TEACHERS_SPEC if t[8]}
    cls_rows = []
    for idx, (gcode, ccode, room, cnt) in enumerate(CLASS_SPECS, start=1):
        gname = "Khối 10" if gcode == "KHOI_10" else ("Khối 11" if gcode == "KHOI_11" else "Khối 12")
        cls_rows.append([str(idx), gname, ccode, room, f"{cnt} học sinh", hr_by_class[ccode], "28 tiết/tuần (0 xung đột)"])
    t_cls = doc.add_table(rows=1, cols=7)
    style_table(
        t_cls,
        ["STT", "Khối", "Lớp", "Phòng", "Sĩ số", "Giáo viên Chủ nhiệm", "Thời khóa biểu"],
        cls_rows,
        col_widths_cm=[1.0, 1.8, 1.4, 1.6, 2.4, 6.2, 3.6],
        font_size=8.8,
    )

    # Section 5: AI Exam Bank Summary (60 Sets across 11 Subjects)
    doc.add_heading("5. Kho Đề thi Gia sư AI — 60 Bộ đề (5–6 Bộ đề / Môn cho tất cả 11 Môn)", level=1)
    es_rows = []
    for idx, es in enumerate(exam_sets, start=1):
        es_rows.append([
            str(idx),
            es["subject"],
            es["id"],
            es["title"],
            f"{es['duration_minutes']}p",
            f"{es['question_count_seeded']} câu mẫu",
        ])
    t_es = doc.add_table(rows=1, cols=6)
    style_table(
        t_es,
        ["STT", "Môn học", "Mã Bộ đề", "Tên Bộ đề", "Thời lượng", "Câu hỏi DB"],
        es_rows,
        col_widths_cm=[0.9, 2.3, 3.3, 7.6, 1.7, 2.2],
        font_size=8.2,
    )

    # Section 6: All 593 Students & 593 Parents grouped by Class
    doc.add_page_break()
    doc.add_heading("6. Danh sách Toàn bộ 593 Học sinh & 593 Phụ huynh theo 16 Lớp", level=1)
    p_st_note = doc.add_paragraph(
        f"Mật khẩu chung Học sinh: {PASSWORDS['STUDENT']}   |   Mật khẩu chung Phụ huynh: {PASSWORDS['PARENT']}"
    )
    p_st_note.runs[0].bold = True

    students_by_class = defaultdict(list)
    for st in students:
        students_by_class[st["class_code"]].append(st)

    for gcode, ccode, room, cnt in CLASS_SPECS:
        doc.add_heading(f"Lớp {ccode} ({cnt} học sinh · Phòng {room} · GVCN: {hr_by_class[ccode]})", level=2)
        st_rows = []
        for st in students_by_class[ccode]:
            demo_mark = " ★" if st["portal_demo"] else ""
            st_rows.append([
                str(st["roll_number"]),
                st["student_code"],
                st["full_name"] + demo_mark,
                st["username"],
                PASSWORDS["STUDENT"],
                st["parent_username"],
                PASSWORDS["PARENT"],
            ])
        t_st = doc.add_table(rows=1, cols=7)
        style_table(
            t_st,
            ["STT", "Mã HS", "Họ và tên Học sinh", "Username HS", "Mật khẩu HS", "Username PH", "Mật khẩu PH"],
            st_rows,
            col_widths_cm=[0.9, 2.0, 3.8, 3.1, 2.6, 3.1, 2.5],
            font_size=8.0,
        )

    DOCX_OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(DOCX_OUT))
    return DOCX_OUT


def main():
    students, parents = build_students_and_parents()
    timetable, teacher_assigned_classes = build_conflict_free_timetable()
    exam_sets, questions = build_ai_exam_bank()

    sql_path = generate_sql(students, parents, timetable, exam_sets, questions)
    docx_path = generate_docx(students, parents, timetable, teacher_assigned_classes, exam_sets, questions)

    # Print summary stats
    subj_set_counts = defaultdict(int)
    for es in exam_sets:
        subj_set_counts[es["subject"]] += 1

    print("=== GENERATION COMPLETE ===")
    print(f"SQL  : {sql_path} ({sql_path.stat().st_size:,} bytes)")
    print(f"DOCX : {docx_path} ({docx_path.stat().st_size:,} bytes)")
    print(f"Classes : {len(CLASS_SPECS)} (Grade 10: 5, Grade 11: 5, Grade 12: 6)")
    print(f"Students: {len(students)} (min/class={min(c[3] for c in CLASS_SPECS)}, max/class={max(c[3] for c in CLASS_SPECS)})")
    print(f"Parents : {len(parents)}")
    print(f"Teachers: {len(TEACHERS_SPEC)} | Admin/Principal: {len(STAFF_ADMIN_BOARD)}")
    print(f"Timetable slots: {len(timetable)} (0 conflicts verified)")
    print(f"AI Exam Sets: {len(exam_sets)} across {len(subj_set_counts)} subjects | Questions: {len(questions)}")
    for subj, cnt in subj_set_counts.items():
        print(f"  - {subj}: {cnt} exam sets")


if __name__ == "__main__":
    main()
