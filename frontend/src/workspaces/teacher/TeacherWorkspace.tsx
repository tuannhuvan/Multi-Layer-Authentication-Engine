import React, { useState } from 'react';
import {
  GradeAppealItem,
  ScreenCode,
  StudentGradeRow,
  UserSession,
} from '../../services/api';

interface TeacherWorkspaceProps {
  activeScreen: ScreenCode;
  session: UserSession;
  selectedClassId: string;
  students: StudentGradeRow[];
  appeals: GradeAppealItem[];
  sheetLockedS3: boolean;
  onSelectClass: (classId: string) => void;
  onUpdateStudentGrade: (
    studentCode: string,
    tx1: number,
    tx2: number,
    exemptTx2: boolean,
    midterm: number,
    finalExam: number
  ) => void;
  onLockGradeSheetS3: () => void;
  onCreateMakerAppeal: (studentCode: string, oldScore: number, newScore: number, reason: string) => void;
  onNotify: (title: string, detail: string) => void;
}

/**
 * PHÂN KHU 3: KHÔNG GIAN GIÁO VIÊN (TEACHER WORKSPACE — active_scope = 'TEACHER' — 6 TRANG: SCR-TCH-01..06)
 * - SCR-TCH-01: Lịch dạy Cá nhân, Điểm danh Tiết học & Ghi Sổ đầu bài Điện tử
 * - SCR-TCH-02: Sổ điểm Bộ môn, Nhập điểm Thành phần & Ký số S3 Khóa Bảng điểm
 * - SCR-TCH-03: Quản lý Đơn Đề nghị Mở khóa Sửa điểm (Maker Workflow — Hình 8)
 * - SCR-TCH-04: Kho Học liệu Số, Giao Bài tập & Chấm Bài tập LMS (Ẩn tài liệu Hội đồng với GV Thỉnh giảng UC-TCH-10)
 * - SCR-TCH-05: Không gian Đặc quyền Giáo viên Chủ nhiệm (4 Tab: Điểm toàn lớp, Hồ sơ, Hạnh kiểm, Đơn nghỉ học)
 * - SCR-TCH-06: Xuất Sổ liên lạc Điện tử Gửi Phụ huynh & Hỏi đáp Học tập (Q&A)
 */
export const TeacherWorkspace: React.FC<TeacherWorkspaceProps> = ({
  activeScreen,
  session,
  selectedClassId,
  students,
  appeals,
  sheetLockedS3,
  onSelectClass,
  onUpdateStudentGrade,
  onLockGradeSheetS3,
  onCreateMakerAppeal,
  onNotify,
}) => {
  // SCR-TCH-01 state
  const [lessonTopic, setLessonTopic] = useState('Tiết 24: Nguyên hàm & Tích phân từng phần');
  const [teacherRemarks, setTeacherRemarks] = useState('Lớp học nghiêm túc, 100% học sinh làm bài tập đầy đủ.');
  const [periodRating, setPeriodRating] = useState('A');
  const [attendanceMap, setAttendanceMap] = useState<Record<string, string>>({
    HS001: 'PRESENT',
    HS002: 'PRESENT',
    HS003: 'EXCUSED_ABSENT',
    HS004: 'LATE',
  });

  // SCR-TCH-02 filters
  const [studentSearch, setStudentSearch] = useState('');
  const [scoreFilter, setScoreFilter] = useState<'ALL' | 'BELOW_AVG'>('ALL');

  // SCR-TCH-03 state & filters
  const [appealTarget, setAppealTarget] = useState('HS002');
  const [proposedScore, setProposedScore] = useState(8.0);
  const [appealReason, setAppealReason] = useState(
    'Chấm sót câu 4b hình học không gian (có đính kèm ảnh chụp bài thi gốc trên MinIO/S3)'
  );
  const [makerAppealFilter, setMakerAppealFilter] = useState('ALL');

  // SCR-TCH-04 tabs
  const [tch04Tab, setTch04Tab] = useState<'MATERIALS' | 'ASSIGNMENTS' | 'GRADING'>('MATERIALS');
  const [rawScoreInput, setRawScoreInput] = useState(9.0);

  // SCR-TCH-05 tabs & filters
  const [tch05Tab, setTch05Tab] = useState<'ALL_GRADES' | 'PROFILES' | 'CONDUCT' | 'LEAVE_REQUESTS'>('ALL_GRADES');

  const filteredStudents = students.filter((s) => {
    if (scoreFilter === 'BELOW_AVG' && s.average_score >= 5.0) return false;
    if (
      studentSearch &&
      !`${s.student_code} ${s.full_name}`.toLowerCase().includes(studentSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Data Scope & Visiting Teacher Contract Banner */}
      <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-900 px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-extrabold text-emerald-300">
              🟢 PHÂN KHU 3 · TEACHER WORKSPACE ({activeScreen})
            </span>
            <span className="text-slate-300">
              Phạm vi phân công (<code className="font-mono text-emerald-300">teaching_assignments</code>):{' '}
              <b>{session.assigned_classes.join(', ')}</b>
            </span>
            {session.teacher_type === 'VISITING' ? (
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-300">
                ⏳ GV Thỉnh Giảng · Hợp đồng hiệu lực đến: {session.contract_end_date} (UC-TCH-09 & Ẩn tài liệu Hội đồng UC-TCH-10)
              </span>
            ) : (
              <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 font-bold text-sky-300">
                GV Cơ Hữu · Chủ nhiệm lớp {session.homeroom_class}
              </span>
            )}
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => onSelectClass('12A1')}
              className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
            >
              Lớp 12A1 (Hợp lệ)
            </button>
            <button
              onClick={() => onSelectClass('12A2')}
              className="rounded-lg border border-rose-500/50 bg-rose-500/15 px-2.5 py-1 font-bold text-rose-200 hover:bg-rose-500/25"
            >
              Thử Lớp 12A2 (Test Chặn 403 Anti-IDOR)
            </button>
          </div>
        </div>
      </div>

      {/* 17. SCR-TCH-01: Lịch Dạy Cá Nhân, Điểm Danh Tiết Học & Ghi Sổ Đầu Bài Điện Tử */}
      {activeScreen === 'SCR-TCH-01' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 text-xs">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <h3 className="text-sm font-bold uppercase text-emerald-400">
              SCR-TCH-01 · Điểm Danh Sĩ Số Tiết Học Lớp {selectedClassId} (UC-TCH-01)
            </h3>
            <div className="space-y-2.5">
              {students.map((s) => (
                <div
                  key={s.student_code}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3"
                >
                  <div>
                    <div className="font-bold text-white">
                      {s.student_code} — {s.full_name}
                    </div>
                    {s.student_code === 'HS003' && (
                      <div className="text-[11px] text-amber-300">
                        💡 Gợi ý tự động: HS đã có đơn xin nghỉ được GVCN duyệt (LR-2026-01)
                      </div>
                    )}
                  </div>
                  <select
                    value={attendanceMap[s.student_code] || 'PRESENT'}
                    onChange={(e) =>
                      setAttendanceMap((prev) => ({ ...prev, [s.student_code]: e.target.value }))
                    }
                    className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-bold text-white"
                  >
                    <option value="PRESENT">🟢 Có mặt (PRESENT)</option>
                    <option value="EXCUSED_ABSENT">🟡 Nghỉ có phép (EXCUSED_ABSENT)</option>
                    <option value="UNEXCUSED_ABSENT">🔴 Nghỉ không phép (UNEXCUSED_ABSENT)</option>
                    <option value="LATE">🟠 Đi muộn (LATE)</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <h3 className="text-sm font-bold uppercase text-sky-400">
              Ghi Sổ Đầu Bài Điện Tử & Nhận Xét Tiết Học (UC-TCH-03 · class_logbooks)
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-slate-400">Tên bài dạy theo phân phối chương trình (lesson_topic):</label>
                <input
                  type="text"
                  value={lessonTopic}
                  onChange={(e) => setLessonTopic(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400">Nhận xét học tập & nề nếp lớp (teacher_remarks):</label>
                <textarea
                  rows={3}
                  value={teacherRemarks}
                  onChange={(e) => setTeacherRemarks(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400">Xếp loại tiết học (period_rating):</label>
                <select
                  value={periodRating}
                  onChange={(e) => setPeriodRating(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-bold text-emerald-300"
                >
                  <option value="A">Loại A (Tốt)</option>
                  <option value="B">Loại B (Khá)</option>
                  <option value="C">Loại C (Trung bình)</option>
                  <option value="D">Loại D (Kém)</option>
                </select>
              </div>
              <button
                onClick={() =>
                  onNotify(
                    'UC-TCH-01 & 03 · Đã ký xác nhận Sổ đầu bài & Điểm danh tiết học',
                    `Lớp ${selectedClassId} · Bài dạy: ${lessonTopic} · Xếp loại: ${periodRating}.`
                  )
                }
                className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-500"
              >
                ✍️ Ký Xác Nhận Sổ Đầu Bài Điện Tử (acr = S2)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 18. SCR-TCH-02: Sổ Điểm Bộ Môn, Nhập Điểm Thành Phần & Ký Số S3 Khóa Bảng Điểm */}
      {activeScreen === 'SCR-TCH-02' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-xs space-y-4">
          {/* Sheet Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-white">Trạng thái Bảng điểm Lớp {selectedClassId} — Môn Toán:</span>
              <span
                className={`rounded-full px-3 py-0.5 font-bold ${
                  sheetLockedS3
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {sheetLockedS3
                  ? '🔒 Đã ký số khóa cứng (LOCKED_S3)'
                  : '📝 Bản nháp (DRAFT) / ⏳ Đang mở khóa sửa điểm 24h'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  onNotify('UC-TCH-02 · Đã lưu bản nháp sổ điểm (acr = S2)', 'Tự động tính ĐTBm theo BR-031 HALF_UP.')
                }
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-bold text-slate-200"
              >
                💾 Lưu Bản Nháp (acr = S2)
              </button>
              <button
                onClick={onLockGradeSheetS3}
                className="rounded-xl bg-amber-500 px-4 py-1.5 font-extrabold text-slate-950 hover:bg-amber-400"
              >
                🟡 Ký Số S3 & Khóa Bảng Điểm (UC-TCH-07)
              </button>
            </div>
          </div>

          {/* Bộ lọc (Filters - Cưỡng chế Anti-IDOR) */}
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedClassId}
              onChange={(e) => onSelectClass(e.target.value)}
              className="rounded-xl border border-emerald-500/50 bg-slate-950 px-3 py-1.5 font-bold text-emerald-300"
            >
              {session.assigned_classes.map((c) => (
                <option key={c} value={c}>
                  Lớp được phân công: {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Tìm Học sinh theo Tên hoặc Mã HS..."
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
            />
            <select
              value={scoreFilter}
              onChange={(e) => setScoreFilter(e.target.value as 'ALL' | 'BELOW_AVG')}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
            >
              <option value="ALL">Bộ lọc mức điểm: Tất cả</option>
              <option value="BELOW_AVG">Điểm dưới TB (&lt; 5.0)</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2">Mã HS</th>
                  <th className="pb-2">Họ và tên Học sinh</th>
                  <th className="pb-2">Miệng (HS1)</th>
                  <th className="pb-2">15 Phút (HS1)</th>
                  <th className="pb-2">Miễn 15p</th>
                  <th className="pb-2">1 Tiết (HS2)</th>
                  <th className="pb-2">Thi HK (HS3)</th>
                  <th className="pb-2">ĐTB Môn</th>
                  <th className="pb-2">Trạng thái dòng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredStudents.map((stu) => {
                  const locked = stu.status === 'LOCKED_S3' || sheetLockedS3;
                  return (
                    <tr key={stu.student_code}>
                      <td className="py-2.5 font-mono font-bold text-sky-300">{stu.student_code}</td>
                      <td className="py-2.5 font-semibold text-white">{stu.full_name}</td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          disabled={locked}
                          value={stu.tx1}
                          onChange={(e) =>
                            onUpdateStudentGrade(
                              stu.student_code,
                              parseFloat(e.target.value) || 0,
                              stu.tx2,
                              stu.exempt_tx2,
                              stu.midterm,
                              stu.final_exam
                            )
                          }
                          className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono text-white disabled:opacity-45"
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          disabled={locked || stu.exempt_tx2}
                          value={stu.tx2}
                          onChange={(e) =>
                            onUpdateStudentGrade(
                              stu.student_code,
                              stu.tx1,
                              parseFloat(e.target.value) || 0,
                              stu.exempt_tx2,
                              stu.midterm,
                              stu.final_exam
                            )
                          }
                          className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono text-white disabled:opacity-45"
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="checkbox"
                          disabled={locked}
                          checked={stu.exempt_tx2}
                          onChange={(e) =>
                            onUpdateStudentGrade(
                              stu.student_code,
                              stu.tx1,
                              stu.tx2,
                              e.target.checked,
                              stu.midterm,
                              stu.final_exam
                            )
                          }
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          disabled={locked}
                          value={stu.midterm}
                          onChange={(e) =>
                            onUpdateStudentGrade(
                              stu.student_code,
                              stu.tx1,
                              stu.tx2,
                              stu.exempt_tx2,
                              parseFloat(e.target.value) || 0,
                              stu.final_exam
                            )
                          }
                          className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono text-white disabled:opacity-45"
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          disabled={locked}
                          value={stu.final_exam}
                          onChange={(e) =>
                            onUpdateStudentGrade(
                              stu.student_code,
                              stu.tx1,
                              stu.tx2,
                              stu.exempt_tx2,
                              stu.midterm,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono text-white disabled:opacity-45"
                        />
                      </td>
                      <td className="py-2.5 font-mono text-sm font-black text-emerald-400">
                        {stu.average_score.toFixed(1)} ({stu.academic_rank})
                      </td>
                      <td className="py-2.5">
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                          {stu.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 19. SCR-TCH-03: Quản Lý Đơn Đề Nghị Mở Khóa Sửa Điểm (Maker Workflow — Hình 8) */}
      {activeScreen === 'SCR-TCH-03' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 text-xs">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase text-amber-400">
              SCR-TCH-03 · Tạo Đơn Đề Nghị Mở Khóa Sửa Điểm (Maker Form · UC-18, UC-TCH-08)
            </h3>
            <div>
              <label className="text-slate-400">Học sinh cần xin mở khóa sửa điểm:</label>
              <select
                value={appealTarget}
                onChange={(e) => setAppealTarget(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                {students.map((s) => (
                  <option key={s.student_code} value={s.student_code}>
                    {s.student_code} — {s.full_name} (Điểm đang khóa: {s.final_exam})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-400">Điểm mới đề xuất:</label>
              <input
                type="number"
                step="0.5"
                value={proposedScore}
                onChange={(e) => setProposedScore(parseFloat(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-white"
              />
            </div>
            <div>
              <label className="text-slate-400">Lý do giải trình & Tệp ảnh bài thi gốc (MinIO/S3):</label>
              <textarea
                rows={2}
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <button
              onClick={() => onCreateMakerAppeal(appealTarget, 6.5, proposedScore, appealReason)}
              className="w-full rounded-xl bg-amber-500 py-2.5 font-extrabold text-slate-950 hover:bg-amber-400"
            >
              📤 Gửi Đơn Mở Khóa Sửa Điểm (Sinh mã GA-2026-xxx & Ghi vết WORM)
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase text-sky-400">
                Bảng Theo Dõi Trạng Thái Đơn Đã Gửi
              </h3>
              <select
                value={makerAppealFilter}
                onChange={(e) => setMakerAppealFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1 text-white"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="PENDING_APPROVAL">Chờ Ban Lãnh đạo duyệt</option>
                <option value="APPROVED">Đã duyệt - Mở khóa 24h</option>
              </select>
            </div>
            {appeals
              .filter((a) => makerAppealFilter === 'ALL' || a.status === makerAppealFilter)
              .map((a) => (
                <div key={a.appeal_code} className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span className="text-amber-300">{a.appeal_code} — {a.student_name}</span>
                    <span className="text-emerald-300">{a.status}</span>
                  </div>
                  <div className="text-slate-400">
                    Điểm cũ: {a.old_score} → Đề xuất: {a.proposed_new_score} · {a.reason}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 20. SCR-TCH-04: Kho Học Liệu Số, Giao Bài Tập Về Nhà & Chấm Bài Tập LMS */}
      {activeScreen === 'SCR-TCH-04' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase text-emerald-400">
              SCR-TCH-04 · Kho Học Liệu Số, Giao Bài Tập & Chấm Bài LMS (Chia 3 Tab)
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setTch04Tab('MATERIALS')}
                className={`rounded-xl px-3 py-1.5 font-bold ${
                  tch04Tab === 'MATERIALS' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 1: Học liệu & Tài liệu Hội đồng (UC-TCH-04, 10)
              </button>
              <button
                onClick={() => setTch04Tab('ASSIGNMENTS')}
                className={`rounded-xl px-3 py-1.5 font-bold ${
                  tch04Tab === 'ASSIGNMENTS' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 2: Giao bài tập & Hạn nộp (UC-TCH-05)
              </button>
              <button
                onClick={() => setTch04Tab('GRADING')}
                className={`rounded-xl px-3 py-1.5 font-bold ${
                  tch04Tab === 'GRADING' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 3: Chấm bài & Trừ phạt muộn (UC-TCH-06)
              </button>
            </div>
          </div>

          {tch04Tab === 'MATERIALS' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="font-bold text-white">📄 Đề cương ôn tập Học kỳ I môn Toán 12</div>
                <div className="text-slate-400">Scope: CLASS_STUDENTS · MinIO SHA-256: a4b9c2d1e5f80912...</div>
              </div>
              {session.can_view_internal_council_docs ? (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4">
                  <div className="font-bold text-emerald-300">
                    🔐 [INTERNAL_COUNCIL_ONLY] Biên bản Họp Hội đồng Sư phạm & Quy hoạch Đề thi
                  </div>
                  <div className="text-slate-300">
                    Hiển thị vì bạn là Giáo viên Cơ hữu (`teacher_type = REGULAR`).
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4">
                  <div className="font-bold text-amber-300">
                    🔒 Đã Ẩn Mục Tài Liệu Nội Bộ Hội Đồng Sư Phạm (Ràng buộc GV Thỉnh giảng UC-TCH-10)
                  </div>
                </div>
              )}
            </div>
          )}

          {tch04Tab === 'ASSIGNMENTS' && (
            <div className="rounded-xl bg-slate-950 p-4 space-y-2">
              <div className="font-bold text-white">
                Bài tập #45: Chuyên đề Tích phân & Ứng dụng hình học (Lớp 12A1)
              </div>
              <div className="text-slate-300">
                Deadline: 23:59:59 10/11 · Đóng cổng (`late_close_at`): 23:59:59 13/11 · Số lượt nộp tối đa (`max_attempts`): <b>3 lần</b> · Phạt nộp muộn (`penalty_rate`): <b>-10%</b>.
              </div>
            </div>
          )}

          {tch04Tab === 'GRADING' && (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-white">Bài nộp của: Nguyễn Hải An (HS001)</span>
                  <span className="ml-2 rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                    🟠 Nộp muộn 30 phút (Tự động trừ 10%)
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  SHA-256: 9f86d081884c7d659a2feaa0c55ad015...
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label className="text-slate-400">Điểm gốc (raw_score):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={rawScoreInput}
                    onChange={(e) => setRawScoreInput(parseFloat(e.target.value) || 0)}
                    className="ml-2 w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-white"
                  />
                </div>
                <div className="text-sm font-black text-emerald-400">
                  → Điểm sau trừ phạt 10% (final_score): {(rawScoreInput * 0.9).toFixed(2)}
                </div>
                <button
                  onClick={() =>
                    onNotify(
                      'UC-TCH-06 · Đã lưu điểm chấm bài tập LMS',
                      `Điểm gốc: ${rawScoreInput} -> Điểm thực nhận sau phạt muộn 10%: ${(rawScoreInput * 0.9).toFixed(2)}`
                    )
                  }
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 font-bold text-white"
                >
                  Lưu Điểm & Phản Hồi
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 21. SCR-TCH-05: Không Gian Đặc Quyền Giáo Viên Chủ Nhiệm (4 Tab) */}
      {activeScreen === 'SCR-TCH-05' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-xs space-y-4">
          {!session.homeroom_class ? (
            <div className="rounded-xl border border-rose-500 bg-rose-950/40 p-5 text-rose-200">
              🚫 <b>Anti-IDOR Homeroom Check (HTTP 403)</b>: Tài khoản <b>{session.full_name}</b> không phải là Giáo viên Chủ nhiệm (`classes.homeroom_teacher_id`), không được phép truy cập Không gian Chủ nhiệm!
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold uppercase text-sky-400">
                    SCR-TCH-05 · Không Gian Đặc Quyền Giáo Viên Chủ Nhiệm Lớp {session.homeroom_class} (4 Tab)
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setTch05Tab('ALL_GRADES')}
                    className={`rounded-xl px-3 py-1.5 font-bold ${
                      tch05Tab === 'ALL_GRADES' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Tab 1: Bảng điểm Tất cả các Môn (Read-only)
                  </button>
                  <button
                    onClick={() => setTch05Tab('PROFILES')}
                    className={`rounded-xl px-3 py-1.5 font-bold ${
                      tch05Tab === 'PROFILES' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Tab 2: Hồ sơ Lý lịch HS
                  </button>
                  <button
                    onClick={() => setTch05Tab('CONDUCT')}
                    className={`rounded-xl px-3 py-1.5 font-bold ${
                      tch05Tab === 'CONDUCT' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Tab 3: Đánh giá Hạnh kiểm
                  </button>
                  <button
                    onClick={() => setTch05Tab('LEAVE_REQUESTS')}
                    className={`rounded-xl px-3 py-1.5 font-bold ${
                      tch05Tab === 'LEAVE_REQUESTS' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                    }`}
                  >
                    Tab 4: Duyệt Đơn xin nghỉ học
                  </button>
                </div>
              </div>

              {tch05Tab === 'ALL_GRADES' && (
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="pb-2">Mã HS</th>
                      <th className="pb-2">Họ tên</th>
                      <th className="pb-2">Toán</th>
                      <th className="pb-2">Ngữ văn</th>
                      <th className="pb-2">Tiếng Anh</th>
                      <th className="pb-2">Vật lý</th>
                      <th className="pb-2">ĐTB Chung (Read-only)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {students.map((s) => (
                      <tr key={s.student_code}>
                        <td className="py-2.5 font-mono text-sky-300">{s.student_code}</td>
                        <td className="py-2.5 font-bold text-white">{s.full_name}</td>
                        <td className="py-2.5 font-mono text-emerald-400">{s.average_score}</td>
                        <td className="py-2.5 font-mono text-slate-300">8.2</td>
                        <td className="py-2.5 font-mono text-slate-300">8.5</td>
                        <td className="py-2.5 font-mono text-slate-300">8.0</td>
                        <td className="py-2.5 font-mono font-bold text-amber-300">
                          {((s.average_score + 8.2 + 8.5 + 8.0) / 4).toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tch05Tab === 'PROFILES' && (
                <div className="rounded-xl bg-slate-950 p-4 text-slate-300">
                  HS001 Nguyễn Hải An · Ngày sinh: 14/05/2008 · Phụ huynh: Ông Nguyễn Văn Hải (SĐT đã mã hóa AES-256-GCM theo NĐ 13/2023/NĐ-CP).
                </div>
              )}

              {tch05Tab === 'CONDUCT' && (
                <div className="space-y-2">
                  {students.map((s) => (
                    <div
                      key={s.student_code}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950 p-3"
                    >
                      <span className="font-bold text-white">
                        {s.student_code} — {s.full_name} (Chuyên cần: {s.attendance_present})
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-300">
                          Hạnh kiểm: {s.conduct_grade}
                        </span>
                        <button
                          onClick={() =>
                            onNotify(
                              `UC-TCH-13 · Đã lưu xếp loại hạnh kiểm cho ${s.full_name}`,
                              'Đã cập nhật bảng conduct_And_contact_books.'
                            )
                          }
                          className="rounded-lg bg-sky-600 px-3 py-1 font-bold text-white"
                        >
                          Lưu nhận xét GVCN
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tch05Tab === 'LEAVE_REQUESTS' && (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white">
                      LR-2026-02 · HS001 Nguyễn Hải An · Xin nghỉ ngày 28/11/2026
                    </div>
                    <div className="text-slate-400">
                      Lý do: Tham dự kỳ thi Olympic Toán học cấp Thành phố
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      onNotify('UC-TCH-14 · Đã duyệt đơn xin nghỉ học có phép LR-2026-02', 'Tự động đồng bộ sang bảng điểm danh tiết học.')
                    }
                    className="rounded-xl bg-emerald-600 px-4 py-1.5 font-bold text-white"
                  >
                    ✅ Duyệt Nghỉ Có Phép
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 22. SCR-TCH-06: Xuất Sổ Liên Lạc Điện Tử Gửi Phụ Huynh & Hỏi Đáp Học Tập */}
      {activeScreen === 'SCR-TCH-06' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 text-xs">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase text-emerald-400">
              Khu vực 1 · Kết Xuất & Gửi Sổ Liên Lạc Điện Tử (UC-TCH-15)
            </h3>
            <p className="text-slate-400">
              Tổng hợp điểm các môn + hạnh kiểm + nhận xét GVCN thành phiếu Sổ liên lạc PDF đẩy qua SMS Brandname / Zalo ZNS.
            </p>
            <button
              onClick={() =>
                onNotify(
                  'UC-TCH-15 · Đã phát hành Sổ liên lạc điện tử hàng loạt',
                  'Đã gửi 45 phiếu PDF qua Zalo ZNS & SMS Brandname tới phụ huynh lớp 12A1.'
                )
              }
              className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-500"
            >
              📨 Phát Hành & Gửi Sổ Liên Lạc Hàng Loạt Qua SMS / Zalo ZNS
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase text-sky-400">
              Khu vực 2 · Hộp Thư Hỏi Đáp Học Tập Với Học Sinh (teacher_student_qa)
            </h3>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
              <div className="font-bold text-white">
                QA-102 · Trần Minh Châu (HS002): Thắc mắc về điều kiện tiệm cận xiên của hàm phân thức hữu tỷ
              </div>
              <button
                onClick={() =>
                  onNotify('Đã gửi câu trả lời cho HS002', 'Trạng thái câu hỏi chuyển sang ANSWERED.')
                }
                className="rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white"
              >
                💬 Gửi Phản Hồi Giải Đáp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
