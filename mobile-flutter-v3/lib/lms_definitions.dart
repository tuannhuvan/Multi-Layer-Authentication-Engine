// Generated from the isolated LMS web field contract; never contains account data.
const lmsDefinitions = <String, dynamic>{
  "resources": {
    "years": {
      "title": "Năm học",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": ["name", "start_date", "end_date"],
      "fields": [
        {
          "name": "name",
          "label": "Tên năm học",
          "type": "text",
          "required": true
        },
        {
          "name": "start_date",
          "label": "Ngày bắt đầu",
          "type": "date",
          "required": true
        },
        {
          "name": "end_date",
          "label": "Ngày kết thúc",
          "type": "date",
          "required": true
        }
      ]
    },
    "semesters": {
      "title": "Học kỳ",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": ["name", "year_id", "start_date", "end_date", "status"],
      "fields": [
        {
          "name": "year_id",
          "label": "Năm học",
          "type": "reference",
          "required": true,
          "source": "years"
        },
        {
          "name": "name",
          "label": "Tên học kỳ",
          "type": "text",
          "required": true
        },
        {
          "name": "start_date",
          "label": "Ngày bắt đầu",
          "type": "date",
          "required": true
        },
        {
          "name": "end_date",
          "label": "Ngày kết thúc",
          "type": "date",
          "required": true
        },
        {
          "name": "status",
          "label": "Trạng thái",
          "type": "select",
          "required": true,
          "values": ["OPEN", "CLOSED"]
        }
      ],
      "editFields": [
        {
          "name": "name",
          "label": "Tên học kỳ",
          "type": "text",
          "required": true
        },
        {
          "name": "start_date",
          "label": "Ngày bắt đầu",
          "type": "date",
          "required": true
        },
        {
          "name": "end_date",
          "label": "Ngày kết thúc",
          "type": "date",
          "required": true
        },
        {
          "name": "status",
          "label": "Trạng thái",
          "type": "select",
          "required": true,
          "values": ["OPEN", "CLOSED"]
        }
      ]
    },
    "subjects": {
      "title": "Môn học",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": ["code", "name"],
      "fields": [
        {
          "name": "code",
          "label": "Mã môn học",
          "type": "text",
          "required": true
        },
        {
          "name": "name",
          "label": "Tên môn học",
          "type": "text",
          "required": true
        }
      ],
      "editFields": [
        {
          "name": "name",
          "label": "Tên môn học",
          "type": "text",
          "required": true
        }
      ]
    },
    "classes": {
      "title": "Lớp học",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": ["id", "name", "year_id"],
      "fields": [
        {"name": "id", "label": "Mã lớp", "type": "text", "required": true},
        {
          "name": "year_id",
          "label": "Năm học",
          "type": "reference",
          "required": true,
          "source": "years"
        },
        {"name": "name", "label": "Tên lớp", "type": "text", "required": true}
      ],
      "editFields": [
        {"name": "name", "label": "Tên lớp", "type": "text", "required": true}
      ]
    },
    "enrolments": {
      "title": "Xếp lớp học sinh",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": ["class_id", "semester_id", "student_code", "status"],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Trạng thái phân công",
          "type": "select",
          "required": true,
          "values": ["ACTIVE", "INACTIVE"]
        }
      ]
    },
    "teacher-assignments": {
      "title": "Phân công giảng dạy",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": [
        "class_id",
        "semester_id",
        "subject_id",
        "username",
        "status"
      ],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "subject_id",
          "label": "Môn học",
          "type": "reference",
          "required": true,
          "source": "subjects"
        },
        {
          "name": "username",
          "label": "Giáo viên",
          "type": "reference",
          "required": true,
          "source": "teachers"
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Trạng thái phân công",
          "type": "select",
          "required": true,
          "values": ["ACTIVE", "INACTIVE"]
        }
      ]
    },
    "grade-sheets": {
      "title": "Sổ điểm theo môn",
      "group": "ĐÀO TẠO",
      "read": ["ROLE_BOARD", "ROLE_TEACHER"],
      "create": ["ROLE_TEACHER"],
      "edit": [],
      "sign": "GRADE_SHEET_LOCK",
      "columns": ["title", "class_id", "semester_id", "subject_id", "status"],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "subject_id",
          "label": "Môn học",
          "type": "reference",
          "required": true,
          "source": "subjects"
        },
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true}
      ]
    },
    "grades": {
      "title": "Điểm học tập",
      "group": "ĐÀO TẠO",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_TEACHER"],
      "edit": ["ROLE_TEACHER"],
      "columns": [
        "sheet_id",
        "student_code",
        "tx1",
        "tx2",
        "midterm",
        "final_exam",
        "average_score",
        "academic_rank",
        "sheet_status"
      ],
      "fields": [
        {
          "name": "sheet_id",
          "label": "Sổ điểm",
          "type": "reference",
          "required": true,
          "source": "gradeSheets"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {
          "name": "tx1",
          "label": "TX1",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "tx2",
          "label": "TX2",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "midterm",
          "label": "Giữa kỳ",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "final_exam",
          "label": "Cuối kỳ",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "exempt_tx2",
          "label": "Miễn điểm TX2",
          "type": "boolean",
          "required": false
        }
      ],
      "editFields": [
        {
          "name": "tx1",
          "label": "TX1",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "tx2",
          "label": "TX2",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "midterm",
          "label": "Giữa kỳ",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "final_exam",
          "label": "Cuối kỳ",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        },
        {
          "name": "exempt_tx2",
          "label": "Miễn điểm TX2",
          "type": "boolean",
          "required": false
        }
      ],
      "note":
          "Điểm theo môn và học kỳ. Chỉ sửa sổ DRAFT; miễn TX2 cần hồ sơ miễn điểm đã được ban giám hiệu duyệt. Học sinh chỉ thấy điểm đã công bố."
    },
    "attendance": {
      "title": "Điểm danh",
      "group": "ĐÀO TẠO",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_TEACHER"],
      "edit": ["ROLE_TEACHER"],
      "columns": [
        "attendance_date",
        "class_id",
        "student_code",
        "period",
        "status"
      ],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {
          "name": "attendance_date",
          "label": "Ngày điểm danh",
          "type": "date",
          "required": true
        },
        {
          "name": "period",
          "label": "Tiết học",
          "type": "integer",
          "required": true,
          "min": 1,
          "max": 12
        },
        {
          "name": "status",
          "label": "Có mặt",
          "type": "select",
          "required": true,
          "values": ["PRESENT", "ABSENT", "LATE"]
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Có mặt",
          "type": "select",
          "required": true,
          "values": ["PRESENT", "ABSENT", "LATE"]
        }
      ]
    },
    "leaves": {
      "title": "Đơn xin nghỉ",
      "group": "ĐÀO TẠO",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_STUDENT", "ROLE_PARENT"],
      "edit": ["ROLE_TEACHER"],
      "columns": [
        "student_code",
        "class_id",
        "from_date",
        "to_date",
        "reason",
        "status"
      ],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {
          "name": "from_date",
          "label": "Nghỉ từ ngày",
          "type": "date",
          "required": true
        },
        {
          "name": "to_date",
          "label": "Đến ngày",
          "type": "date",
          "required": true
        },
        {
          "name": "reason",
          "label": "Lý do nghỉ",
          "type": "textarea",
          "required": true
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Kết quả duyệt",
          "type": "select",
          "required": true,
          "values": ["APPROVED", "REJECTED"]
        }
      ]
    },
    "materials": {
      "title": "Học liệu",
      "group": "LỚP HỌC SỐ",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_TEACHER"],
      "edit": ["ROLE_TEACHER"],
      "columns": ["title", "class_id", "subject_id", "content", "resource_url"],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "subject_id",
          "label": "Môn học",
          "type": "reference",
          "required": true,
          "source": "subjects"
        },
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "content",
          "label": "Nội dung",
          "type": "textarea",
          "required": true
        },
        {
          "name": "resource_url",
          "label": "Liên kết tài liệu HTTPS",
          "type": "url",
          "required": false
        }
      ],
      "editFields": [
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "content",
          "label": "Nội dung",
          "type": "textarea",
          "required": true
        },
        {
          "name": "resource_url",
          "label": "Liên kết tài liệu HTTPS",
          "type": "url",
          "required": false
        }
      ]
    },
    "assignments": {
      "title": "Bài tập",
      "group": "LỚP HỌC SỐ",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_TEACHER"],
      "edit": ["ROLE_TEACHER"],
      "columns": [
        "title",
        "class_id",
        "subject_id",
        "due_at",
        "max_attempts",
        "late_penalty_percent"
      ],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "subject_id",
          "label": "Môn học",
          "type": "reference",
          "required": true,
          "source": "subjects"
        },
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "description",
          "label": "Yêu cầu bài tập",
          "type": "textarea",
          "required": true
        },
        {
          "name": "due_at",
          "label": "Hạn nộp",
          "type": "datetime-local",
          "required": true
        },
        {
          "name": "max_attempts",
          "label": "Số lượt nộp tối đa",
          "type": "integer",
          "required": true,
          "min": 1,
          "max": 10
        },
        {
          "name": "late_penalty_percent",
          "label": "Phạt nộp muộn (%)",
          "type": "integer",
          "required": true,
          "min": 0,
          "max": 100
        }
      ],
      "editFields": [
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "description",
          "label": "Yêu cầu bài tập",
          "type": "textarea",
          "required": true
        },
        {
          "name": "due_at",
          "label": "Hạn nộp",
          "type": "datetime-local",
          "required": true
        },
        {
          "name": "max_attempts",
          "label": "Số lượt nộp tối đa",
          "type": "integer",
          "required": true,
          "min": 1,
          "max": 10
        },
        {
          "name": "late_penalty_percent",
          "label": "Phạt nộp muộn (%)",
          "type": "integer",
          "required": true,
          "min": 0,
          "max": 100
        }
      ],
      "note":
          "Hạn nộp, số lượt và mức phạt không được thay đổi sau khi đã có bài nộp. Backend kiểm tra điều kiện thực tế."
    },
    "submissions": {
      "title": "Bài đã nộp & chấm",
      "group": "LỚP HỌC SỐ",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_STUDENT"],
      "edit": ["ROLE_TEACHER"],
      "columns": [
        "assignment_id",
        "student_code",
        "submitted_at",
        "content",
        "score",
        "status"
      ],
      "fields": [
        {
          "name": "assignment_id",
          "label": "Bài tập",
          "type": "reference",
          "required": true,
          "source": "assignments"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {
          "name": "content",
          "label": "Nội dung",
          "type": "textarea",
          "required": true
        }
      ],
      "editFields": [
        {
          "name": "score",
          "label": "Điểm chấm",
          "type": "number",
          "required": true,
          "min": 0,
          "max": 10,
          "step": "0.01"
        }
      ]
    },
    "timetable": {
      "title": "Thời khóa biểu",
      "group": "ĐIỀU HÀNH",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_BOARD"],
      "edit": ["ROLE_BOARD"],
      "sign": "TIMETABLE_APPROVE",
      "columns": [
        "class_id",
        "subject_id",
        "teacher_username",
        "weekday",
        "start_period",
        "end_period",
        "room",
        "status"
      ],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "subject_id",
          "label": "Môn học",
          "type": "reference",
          "required": true,
          "source": "subjects"
        },
        {
          "name": "teacher_username",
          "label": "Giáo viên",
          "type": "reference",
          "required": true,
          "source": "teachers"
        },
        {
          "name": "weekday",
          "label": "Thứ trong tuần (1–7)",
          "type": "integer",
          "required": true,
          "min": 1,
          "max": 7
        },
        {
          "name": "start_period",
          "label": "Tiết bắt đầu",
          "type": "integer",
          "required": true,
          "min": 1,
          "max": 12
        },
        {
          "name": "end_period",
          "label": "Tiết kết thúc",
          "type": "integer",
          "required": true,
          "min": 1,
          "max": 12
        },
        {"name": "room", "label": "Phòng học", "type": "text", "required": true}
      ]
    },
    "invoices": {
      "title": "Khoản thu học phí",
      "group": "TÀI CHÍNH NỘI BỘ",
      "read": ["ROLE_BOARD", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_BOARD"],
      "edit": ["ROLE_BOARD"],
      "columns": ["title", "student_code", "class_id", "amount", "status"],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        },
        {
          "name": "semester_id",
          "label": "Học kỳ",
          "type": "reference",
          "required": true,
          "source": "semesters"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "amount",
          "label": "Số tiền (VNĐ)",
          "type": "number",
          "required": true,
          "min": 1,
          "step": "0.01"
        }
      ],
      "editFields": [
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "amount",
          "label": "Số tiền (VNĐ)",
          "type": "number",
          "required": true,
          "min": 1,
          "step": "0.01"
        }
      ]
    },
    "payment-intents": {
      "title": "Đối soát thanh toán",
      "group": "TÀI CHÍNH NỘI BỘ",
      "read": ["ROLE_BOARD", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_STUDENT", "ROLE_PARENT"],
      "edit": ["ROLE_BOARD"],
      "columns": [
        "invoice_id",
        "student_code",
        "amount",
        "status",
        "receipt_code",
        "created_at"
      ],
      "fields": [
        {
          "name": "invoice_id",
          "label": "Khoản thu",
          "type": "reference",
          "required": true,
          "source": "invoices"
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Xác nhận đã nhận tiền nội bộ",
          "type": "select",
          "required": true,
          "values": ["CONFIRMED"]
        }
      ],
      "note":
          "Chỉ ghi nhận/đối soát nội bộ. Không thực hiện giao dịch ngân hàng hoặc giả lập VNPAY/MoMo."
    },
    "notices": {
      "title": "Thông báo",
      "group": "KẾT NỐI",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_BOARD", "ROLE_TEACHER"],
      "edit": ["ROLE_BOARD", "ROLE_TEACHER"],
      "columns": ["title", "class_id", "content", "created_at"],
      "fields": [
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": false,
          "source": "classes"
        },
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "content",
          "label": "Nội dung",
          "type": "textarea",
          "required": true
        }
      ],
      "editFields": [
        {"name": "title", "label": "Tiêu đề", "type": "text", "required": true},
        {
          "name": "content",
          "label": "Nội dung",
          "type": "textarea",
          "required": true
        }
      ]
    },
    "messages": {
      "title": "Tin nhắn",
      "group": "KẾT NỐI",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "edit": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "columns": [
        "sender_username",
        "recipient_username",
        "subject",
        "content",
        "created_at",
        "read_at"
      ],
      "fields": [
        {
          "name": "recipient_username",
          "label": "Người nhận",
          "type": "reference",
          "required": true,
          "source": "users"
        },
        {
          "name": "subject",
          "label": "Chủ đề",
          "type": "text",
          "required": true
        },
        {
          "name": "content",
          "label": "Nội dung",
          "type": "textarea",
          "required": true
        }
      ],
      "editFields": [
        {
          "name": "read",
          "label": "Đánh dấu đã đọc",
          "type": "boolean",
          "required": false
        }
      ]
    },
    "appeals": {
      "title": "Phúc khảo điểm",
      "group": "ĐIỀU HÀNH",
      "read": ["ROLE_BOARD", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"],
      "create": ["ROLE_TEACHER"],
      "edit": ["ROLE_BOARD"],
      "sign": "APPEAL_APPROVE",
      "columns": [
        "sheet_id",
        "student_code",
        "reason",
        "maker_username",
        "status",
        "signature_id"
      ],
      "fields": [
        {
          "name": "sheet_id",
          "label": "Sổ điểm",
          "type": "reference",
          "required": true,
          "source": "gradeSheets"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {
          "name": "reason",
          "label": "Lý do phúc khảo",
          "type": "textarea",
          "required": true
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Từ chối yêu cầu",
          "type": "select",
          "required": true,
          "values": ["REJECTED"]
        }
      ]
    },
    "users": {
      "title": "Tài khoản & trạng thái",
      "group": "QUẢN TRỊ RIÊNG",
      "admin": true,
      "account": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": ["ROLE_ADMIN"],
      "columns": ["username", "full_name", "roles", "enabled", "version"],
      "fields": [
        {
          "name": "username",
          "label": "Tên đăng nhập",
          "type": "text",
          "required": true
        },
        {
          "name": "fullName",
          "label": "Họ tên",
          "type": "text",
          "required": true
        },
        {
          "name": "password",
          "label": "Mật khẩu cố định",
          "type": "password",
          "required": true
        },
        {
          "name": "roles",
          "label": "Vai trò",
          "type": "roles",
          "required": true
        },
        {
          "name": "assignedClasses",
          "label": "Lớp phụ trách (phân cách dấu phẩy)",
          "type": "csv",
          "required": false
        },
        {
          "name": "studentCodes",
          "label": "Mã học sinh liên kết (phân cách dấu phẩy)",
          "type": "csv",
          "required": false
        }
      ],
      "editFields": [
        {
          "name": "enabled",
          "label": "Tài khoản hoạt động",
          "type": "boolean",
          "required": false
        },
        {
          "name": "roles",
          "label": "Vai trò",
          "type": "roles",
          "required": true
        },
        {
          "name": "assignedClasses",
          "label": "Lớp phụ trách (phân cách dấu phẩy)",
          "type": "csv",
          "required": false
        },
        {
          "name": "studentCodes",
          "label": "Mã học sinh liên kết (phân cách dấu phẩy)",
          "type": "csv",
          "required": false
        }
      ]
    },
    "students": {
      "title": "Hồ sơ học sinh",
      "group": "HỌC VỤ",
      "admin": true,
      "read": ["ROLE_ADMIN"],
      "create": ["ROLE_ADMIN"],
      "edit": [],
      "columns": ["student_code", "full_name", "class_id"],
      "fields": [
        {
          "name": "student_code",
          "label": "Mã học sinh",
          "type": "text",
          "required": true
        },
        {
          "name": "full_name",
          "label": "Họ tên",
          "type": "text",
          "required": true
        },
        {
          "name": "class_id",
          "label": "Lớp học",
          "type": "reference",
          "required": true,
          "source": "classes"
        }
      ]
    },
    "exemptions": {
      "title": "Miễn điểm thành phần",
      "group": "ĐÀO TẠO",
      "read": ["ROLE_BOARD", "ROLE_TEACHER"],
      "create": ["ROLE_TEACHER"],
      "edit": ["ROLE_BOARD"],
      "columns": ["sheet_id", "student_code", "reason", "status"],
      "fields": [
        {
          "name": "sheet_id",
          "label": "Sổ điểm",
          "type": "reference",
          "required": true,
          "source": "gradeSheets"
        },
        {
          "name": "student_code",
          "label": "Học sinh",
          "type": "reference",
          "required": true,
          "source": "students"
        },
        {
          "name": "reason",
          "label": "Lý do miễn điểm",
          "type": "textarea",
          "required": true
        }
      ],
      "editFields": [
        {
          "name": "status",
          "label": "Quyết định miễn điểm",
          "type": "select",
          "required": true,
          "values": ["APPROVED", "REJECTED"]
        }
      ]
    }
  },
  "labels": {
    "read_at": "Đã đọc lúc",
    "id": "Mã",
    "name": "Tên",
    "code": "Mã môn",
    "year_id": "Năm học",
    "semester_id": "Học kỳ",
    "class_id": "Lớp",
    "subject_id": "Môn",
    "username": "Tài khoản",
    "student_code": "Học sinh",
    "teacher_username": "Giáo viên",
    "title": "Tiêu đề",
    "content": "Nội dung",
    "status": "Trạng thái",
    "start_date": "Bắt đầu",
    "end_date": "Kết thúc",
    "from_date": "Nghỉ từ",
    "to_date": "Đến ngày",
    "reason": "Lý do",
    "tx1": "TX1",
    "tx2": "TX2",
    "midterm": "Giữa kỳ",
    "final_exam": "Cuối kỳ",
    "average_score": "Trung bình",
    "academic_rank": "Xếp loại",
    "sheet_status": "Trạng thái sổ",
    "sheet_id": "Sổ điểm",
    "attendance_date": "Ngày",
    "period": "Tiết",
    "due_at": "Hạn nộp",
    "resource_url": "Tài liệu",
    "max_attempts": "Lượt nộp tối đa",
    "late_penalty_percent": "Phạt muộn (%)",
    "assignment_id": "Bài tập",
    "submitted_at": "Ngày nộp",
    "score": "Điểm",
    "weekday": "Thứ",
    "start_period": "Từ tiết",
    "end_period": "Đến tiết",
    "room": "Phòng",
    "amount": "Số tiền",
    "invoice_id": "Khoản thu",
    "receipt_code": "Biên nhận",
    "sender_username": "Người gửi",
    "recipient_username": "Người nhận",
    "subject": "Chủ đề",
    "created_at": "Ngày tạo",
    "maker_username": "Người lập",
    "signature_id": "Chữ ký",
    "full_name": "Họ tên",
    "roles": "Vai trò",
    "enabled": "Hoạt động",
    "version": "Phiên bản"
  },
  "statusLabels": {
    "OPEN": "Đang mở",
    "CLOSED": "Đã đóng",
    "DRAFT": "Bản nháp",
    "LOCKED_S3": "Đã ký khóa",
    "LOCKED": "Đã khóa",
    "APPROVED": "Đã duyệt",
    "REJECTED": "Từ chối",
    "PENDING": "Đang chờ",
    "PENDING_APPROVAL": "Chờ phê duyệt",
    "PRESENT": "Có mặt",
    "ABSENT": "Vắng",
    "LATE": "Đi muộn",
    "CONFIRMED": "Đã đối soát nội bộ",
    "PAID_INTERNAL": "Đã đối soát nội bộ",
    "ACTIVE": "Đang hiệu lực",
    "INACTIVE": "Ngừng hiệu lực",
    "PAID": "Đã thanh toán",
    "UNPAID": "Chưa thanh toán",
    "SUBMITTED": "Đã nộp",
    "GRADED": "Đã chấm"
  }
};
