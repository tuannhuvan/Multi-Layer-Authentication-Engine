import React, { useCallback, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  KeyRound,
  Lock,
  MessageSquare,
  Save,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  GradeAppealItem,
  isStudentGradeRowLocked,
  ScreenCode,
  StudentGradeRow,
  UserSession,
} from '../../services/api';
import { ScoreInputCell } from '../../components/common/ScoreInputCell';
import { EmptyState, InlineValidationHint } from '../../components/common/StateFeedback';
import { StatusPill } from '../../components/common/StatusPill';
import { TablePagination } from '../../components/common/TablePagination';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { DEFAULT_PAGE_SIZE } from '../../constants/domainConstants';

interface TeacherWorkspaceProps {
  activeScreen: ScreenCode;
  session: UserSession;
  selectedClassId: string;
  students: StudentGradeRow[];
  appeals: GradeAppealItem[];
  sheetLockedS3: boolean;
  isSubmitting?: boolean;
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
  onCreateMakerAppeal: (
    studentCode: string,
    oldScore: number,
    newScore: number,
    reason: string
  ) => void;
  onNotify: (title: string, detail: string) => void;
}

export const TeacherWorkspace: React.FC<TeacherWorkspaceProps> = React.memo(
  ({
    activeScreen,
    session,
    selectedClassId,
    students,
    appeals,
    sheetLockedS3,
    isSubmitting = false,
    onSelectClass,
    onUpdateStudentGrade,
    onLockGradeSheetS3,
    onCreateMakerAppeal,
    onNotify,
  }) => {
    // SCR-TCH-01 state
    const [lessonTopic, setLessonTopic] = useState('Tiết 24: Nguyên hàm & Tích phân từng phần');
    const [teacherRemarks, setTeacherRemarks] = useState(
      'Lớp học nghiêm túc, 100% học sinh hoàn thành bài tập đầy đủ.'
    );
    const [periodRating, setPeriodRating] = useState('A');
    const [attendanceMap, setAttendanceMap] = useState<Record<string, string>>({
      HS001: 'PRESENT',
      HS002: 'PRESENT',
      HS003: 'EXCUSED_ABSENT',
      HS004: 'LATE',
    });

    // SCR-TCH-02 filters & inline cell validity map
    const [studentSearch, setStudentSearch] = useState('');
    const [scoreFilter, setScoreFilter] = useState<'ALL' | 'BELOW_AVG'>('ALL');
    const [gradePage, setGradePage] = useState<number>(1);
    const [invalidScoreCells, setInvalidScoreCells] = useState<Record<string, boolean>>({});
    const debouncedStudentSearch = useDebouncedValue(studentSearch, 200);

    // SCR-TCH-03 state & inline validation
    const [appealTarget, setAppealTarget] = useState('HS002');
    const [proposedScoreDraft, setProposedScoreDraft] = useState('8.0');
    const [proposedScoreError, setProposedScoreError] = useState<string | null>(null);
    const [appealReason, setAppealReason] = useState(
      'Chấm sót câu 4b hình học không gian (có đính kèm ảnh chụp bài thi gốc trên MinIO/S3)'
    );
    const [makerAppealFilter, setMakerAppealFilter] = useState('ALL');

    // SCR-TCH-04 tabs
    const [tch04Tab, setTch04Tab] = useState<'MATERIALS' | 'ASSIGNMENTS' | 'GRADING'>('MATERIALS');
    const [rawScoreDraft, setRawScoreDraft] = useState('9.0');
    const [rawScoreError, setRawScoreError] = useState<string | null>(null);

    // SCR-TCH-05 tabs
    const [tch05Tab, setTch05Tab] = useState<
      'ALL_GRADES' | 'PROFILES' | 'CONDUCT' | 'LEAVE_REQUESTS'
    >('ALL_GRADES');

    const handleCellValidityChange = useCallback((cellKey: string, isValid: boolean) => {
      setInvalidScoreCells((prev) => {
        if (isValid) {
          if (!prev[cellKey]) return prev;
          const next = { ...prev };
          delete next[cellKey];
          return next;
        }
        if (prev[cellKey]) return prev;
        return { ...prev, [cellKey]: true };
      });
    }, []);

    const hasInvalidGradebookCells = Object.keys(invalidScoreCells).length > 0;

    const filteredStudents = useMemo(() => {
      if (activeScreen !== 'SCR-TCH-02') return [];
      const q = debouncedStudentSearch.trim().toLowerCase();
      return students.filter((s) => {
        if (scoreFilter === 'BELOW_AVG' && s.average_score >= 5.0) return false;
        if (q && !`${s.student_code} ${s.full_name}`.toLowerCase().includes(q)) return false;
        return true;
      });
    }, [activeScreen, students, scoreFilter, debouncedStudentSearch]);

    const pagedStudents = useMemo(() => {
      const start = (gradePage - 1) * DEFAULT_PAGE_SIZE;
      return filteredStudents.slice(start, start + DEFAULT_PAGE_SIZE);
    }, [filteredStudents, gradePage]);

    const filteredMakerAppeals = useMemo(() => {
      if (activeScreen !== 'SCR-TCH-03') return [];
      return appeals.filter((a) => makerAppealFilter === 'ALL' || a.status === makerAppealFilter);
    }, [activeScreen, appeals, makerAppealFilter]);

    const handleSubmitMakerAppeal = (e: React.FormEvent) => {
      e.preventDefault();
      const parsed = Number(proposedScoreDraft.trim().replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) {
        setProposedScoreError('Điểm mới đề xuất phải nằm trong khoảng 0.0 – 10.0.');
        return;
      }
      if (!appealReason.trim()) {
        setProposedScoreError('Vui lòng nhập lý do giải trình phúc khảo.');
        return;
      }
      setProposedScoreError(null);
      const targetStu = students.find((s) => s.student_code === appealTarget);
      onCreateMakerAppeal(
        appealTarget,
        targetStu?.final_exam ?? 6.5,
        Math.round(parsed * 100) / 100,
        appealReason.trim()
      );
    };

    const parsedLmsRawScore = Number(rawScoreDraft.trim().replace(',', '.'));
    const validLmsRawScore =
      Number.isFinite(parsedLmsRawScore) && parsedLmsRawScore >= 0 && parsedLmsRawScore <= 10;

    return (
      <div className="space-y-6 text-sm">
        {/* Data Scope & Anti-IDOR Banner */}
        <div className="edu-card px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="primary" dot>
                PHÂN KHU 3 · TEACHER WORKSPACE ({activeScreen})
              </StatusPill>
              <span className="text-[#1E293B]">
                Lớp được phân công:{' '}
                <b className="font-mono text-[#0D9488]">{session.assigned_classes.join(', ')}</b>
              </span>
              {session.teacher_type === 'VISITING' ? (
                <StatusPill tone="warning">
                  GV Thỉnh giảng · HĐ đến {session.contract_end_date} (Ẩn tài liệu Hội đồng)
                </StatusPill>
              ) : (
                <StatusPill tone="success">
                  GV Cơ hữu · Chủ nhiệm {session.homeroom_class}
                </StatusPill>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSelectClass('12A1')}
                className={`h-8 rounded-lg px-3 text-xs font-semibold transition ${
                  selectedClassId === '12A1'
                    ? 'bg-[#0D9488] text-white'
                    : 'border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-slate-50'
                }`}
              >
                Lớp 12A1 (Hợp lệ)
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSelectClass('12A2')}
                className="h-8 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              >
                Thử Lớp 12A2 (Kiểm thử Chặn 403 Anti-IDOR)
              </button>
            </div>
          </div>
        </div>

        {/* 17. SCR-TCH-01 */}
        {activeScreen === 'SCR-TCH-01' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Điểm Danh Sĩ Số Tiết Học Lớp {selectedClassId} (UC-TCH-01)
              </h2>
              <div className="space-y-2.5">
                {students.map((s) => (
                  <div
                    key={s.student_code}
                    className="edu-inset flex flex-wrap items-center justify-between gap-2 p-3.5"
                  >
                    <div>
                      <div className="font-semibold text-[#0F172A]">
                        <span className="font-mono text-[#2563EB]">{s.student_code}</span> —{' '}
                        {s.full_name}
                      </div>
                      {s.student_code === 'HS003' && (
                        <div className="mt-0.5 text-xs text-amber-700">
                          Gợi ý hệ thống: Đã có đơn xin nghỉ được GVCN duyệt (LR-2026-01)
                        </div>
                      )}
                    </div>
                    <select
                      aria-label={`Trạng thái điểm danh của ${s.full_name}`}
                      value={attendanceMap[s.student_code] || 'PRESENT'}
                      onChange={(e) =>
                        setAttendanceMap((prev) => ({
                          ...prev,
                          [s.student_code]: e.target.value,
                        }))
                      }
                      className="edu-input px-3 text-xs font-semibold"
                    >
                      <option value="PRESENT">Có mặt (PRESENT)</option>
                      <option value="EXCUSED_ABSENT">Nghỉ có phép (EXCUSED)</option>
                      <option value="UNEXCUSED_ABSENT">Nghỉ không phép (UNEXCUSED)</option>
                      <option value="LATE">Đi muộn (LATE)</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Ghi Sổ Đầu Bài Điện Tử & Nhận Xét Tiết Học (UC-TCH-03)
              </h2>
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="tch01-lesson-topic"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Tên bài dạy theo phân phối chương trình
                  </label>
                  <input
                    id="tch01-lesson-topic"
                    type="text"
                    value={lessonTopic}
                    onChange={(e) => setLessonTopic(e.target.value)}
                    className="edu-input w-full px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tch01-remarks"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Nhận xét học tập & nề nếp lớp
                  </label>
                  <textarea
                    id="tch01-remarks"
                    rows={3}
                    value={teacherRemarks}
                    onChange={(e) => setTeacherRemarks(e.target.value)}
                    className="edu-input w-full p-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tch01-rating"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Xếp loại tiết học
                  </label>
                  <select
                    id="tch01-rating"
                    value={periodRating}
                    onChange={(e) => setPeriodRating(e.target.value)}
                    className="edu-input w-full px-3 text-sm font-semibold text-emerald-700"
                  >
                    <option value="A">Loại A (Tốt)</option>
                    <option value="B">Loại B (Khá)</option>
                    <option value="C">Loại C (Trung bình)</option>
                    <option value="D">Loại D (Kém)</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNotify(
                      'UC-TCH-01 & 03 · Đã ký xác nhận Sổ đầu bài & Điểm danh',
                      `Lớp ${selectedClassId} · Bài dạy: ${lessonTopic} · Xếp loại: ${periodRating}.`
                    )
                  }
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Ký xác nhận Sổ đầu bài điện tử (ACR = S2)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 18. SCR-TCH-02 */}
        {activeScreen === 'SCR-TCH-02' && (
          <div className="edu-card space-y-4 p-6">
            {/* Gradebook Toolbar & Single Primary Action */}
            <div className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Sổ điểm Lớp {selectedClassId} — Môn Toán học
                </h2>
                {sheetLockedS3 ? (
                  <StatusPill tone="danger" dot>
                    Đã ký số khóa cứng (LOCKED_S3)
                  </StatusPill>
                ) : (
                  <StatusPill tone="success" dot>
                    Đang mở nhập điểm (DRAFT / Mở khóa 24h)
                  </StatusPill>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={hasInvalidGradebookCells || isSubmitting}
                  onClick={() =>
                    onNotify(
                      'UC-TCH-02 · Đã lưu bản nháp sổ điểm (ACR = S2)',
                      'Điểm trung bình môn đã được tính chuẩn xác theo thuật toán BR-031 HALF_UP.'
                    )
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save className="h-4 w-4 text-[#64748B]" />
                  <span>Lưu bản nháp (S2)</span>
                </button>

                {/* Single Primary CTA on Screen */}
                <button
                  type="button"
                  disabled={hasInvalidGradebookCells || isSubmitting}
                  onClick={onLockGradeSheetS3}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Ký số S3 & Khóa bảng điểm</span>
                </button>
              </div>
            </div>

            {hasInvalidGradebookCells && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-red-700"
              >
                Có ô điểm không hợp lệ (ngoài khoảng 0.0 – 10.0 hoặc đang bỏ trống). Vui lòng sửa các ô viền đỏ trước khi Lưu hoặc Ký khóa S3.
              </div>
            )}

            {/* Table Filter Bar */}
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Chọn lớp được phân công"
                value={selectedClassId}
                onChange={(e) => onSelectClass(e.target.value)}
                className="edu-input px-3 text-xs font-semibold text-[#0D9488]"
              >
                {session.assigned_classes.map((c) => (
                  <option key={c} value={c}>
                    Lớp phân công: {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="Tìm kiếm học sinh theo mã hoặc tên"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Tìm theo Tên hoặc Mã HS..."
                className="edu-input px-3 text-xs"
              />
              <select
                aria-label="Lọc mức điểm trung bình"
                value={scoreFilter}
                onChange={(e) => setScoreFilter(e.target.value as 'ALL' | 'BELOW_AVG')}
                className="edu-input px-3 text-xs font-medium"
              >
                <option value="ALL">Mức điểm: Tất cả học sinh</option>
                <option value="BELOW_AVG">Điểm dưới TB (&lt; 5.0)</option>
              </select>
            </div>

            {filteredStudents.length === 0 ? (
              <EmptyState
                title="Không tìm thấy học sinh phù hợp"
                description="Không có dòng điểm nào khớp với từ khóa hoặc bộ lọc mức điểm."
                actionLabel="Xóa bộ lọc"
                onAction={() => {
                  setStudentSearch('');
                  setScoreFilter('ALL');
                }}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-3 py-3">Mã HS</th>
                      <th className="px-3 py-3">Họ và tên Học sinh</th>
                      <th className="px-3 py-3 text-right">Miệng (x1)</th>
                      <th className="px-3 py-3 text-right">15 Phút (x1)</th>
                      <th className="px-3 py-3 text-center">Miễn 15p</th>
                      <th className="px-3 py-3 text-right">Giữa kỳ (x2)</th>
                      <th className="px-3 py-3 text-right">Cuối kỳ (x3)</th>
                      <th className="px-3 py-3 text-right">ĐTB Môn</th>
                      <th className="px-3 py-3 text-center">Xếp loại</th>
                      <th className="px-3 py-3 text-center">Trạng thái dòng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {pagedStudents.map((stu) => {
                      const locked = isStudentGradeRowLocked(stu, sheetLockedS3);
                      return (
                        <tr key={stu.student_code} className="hover:bg-slate-50">
                          <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                            {stu.student_code}
                          </td>
                          <td className="px-3 py-3 font-semibold text-[#0F172A]">
                            {stu.full_name}
                          </td>
                          <td className="px-3 py-3 text-right align-top">
                            <ScoreInputCell
                              cellKey={`${stu.student_code}-tx1`}
                              ariaLabel={`Điểm miệng của ${stu.full_name}`}
                              value={stu.tx1}
                              disabled={locked}
                              onValidityChange={handleCellValidityChange}
                              onCommitValidScore={(val) =>
                                onUpdateStudentGrade(
                                  stu.student_code,
                                  val,
                                  stu.tx2,
                                  stu.exempt_tx2,
                                  stu.midterm,
                                  stu.final_exam
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-3 text-right align-top">
                            <ScoreInputCell
                              cellKey={`${stu.student_code}-tx2`}
                              ariaLabel={`Điểm 15 phút của ${stu.full_name}`}
                              value={stu.tx2}
                              disabled={locked || stu.exempt_tx2}
                              onValidityChange={handleCellValidityChange}
                              onCommitValidScore={(val) =>
                                onUpdateStudentGrade(
                                  stu.student_code,
                                  stu.tx1,
                                  val,
                                  stu.exempt_tx2,
                                  stu.midterm,
                                  stu.final_exam
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <input
                              type="checkbox"
                              aria-label={`Miễn cột điểm 15 phút cho ${stu.full_name}`}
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
                              className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] disabled:opacity-45"
                            />
                          </td>
                          <td className="px-3 py-3 text-right align-top">
                            <ScoreInputCell
                              cellKey={`${stu.student_code}-midterm`}
                              ariaLabel={`Điểm giữa kỳ của ${stu.full_name}`}
                              value={stu.midterm}
                              disabled={locked}
                              onValidityChange={handleCellValidityChange}
                              onCommitValidScore={(val) =>
                                onUpdateStudentGrade(
                                  stu.student_code,
                                  stu.tx1,
                                  stu.tx2,
                                  stu.exempt_tx2,
                                  val,
                                  stu.final_exam
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-3 text-right align-top">
                            <ScoreInputCell
                              cellKey={`${stu.student_code}-final`}
                              ariaLabel={`Điểm cuối kỳ của ${stu.full_name}`}
                              value={stu.final_exam}
                              disabled={locked}
                              onValidityChange={handleCellValidityChange}
                              onCommitValidScore={(val) =>
                                onUpdateStudentGrade(
                                  stu.student_code,
                                  stu.tx1,
                                  stu.tx2,
                                  stu.exempt_tx2,
                                  stu.midterm,
                                  val
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                            {stu.average_score.toFixed(1)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusPill
                              tone={
                                stu.academic_rank === 'GIOI'
                                  ? 'success'
                                  : stu.academic_rank === 'KHA'
                                    ? 'primary'
                                    : stu.academic_rank === 'TRUNG_BINH'
                                      ? 'warning'
                                      : 'danger'
                              }
                            >
                              {stu.academic_rank}
                            </StatusPill>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusPill
                              tone={
                                locked
                                  ? 'danger'
                                  : stu.status === 'UNLOCKED_FOR_EDIT'
                                    ? 'warning'
                                    : 'neutral'
                              }
                              className="font-mono text-[11px]"
                            >
                              {locked ? 'LOCKED_S3' : stu.status}
                            </StatusPill>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <TablePagination
                  currentPage={gradePage}
                  totalItems={filteredStudents.length}
                  pageSize={DEFAULT_PAGE_SIZE}
                  onPageChange={setGradePage}
                />
              </div>
            )}
          </div>
        )}

        {/* 19. SCR-TCH-03 */}
        {activeScreen === 'SCR-TCH-03' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={handleSubmitMakerAppeal} noValidate className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Tạo Đơn Đề Nghị Mở Khóa Sửa Điểm (Maker · UC-TCH-08)
              </h2>
              <div>
                <label
                  htmlFor="tch03-student-select"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Học sinh cần đề nghị mở khóa sửa điểm
                </label>
                <select
                  id="tch03-student-select"
                  value={appealTarget}
                  onChange={(e) => setAppealTarget(e.target.value)}
                  className="edu-input w-full px-3 text-sm"
                >
                  {students.map((s) => (
                    <option key={s.student_code} value={s.student_code}>
                      {s.student_code} — {s.full_name} (Điểm CK hiện tại: {s.final_exam.toFixed(1)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="tch03-proposed-score"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Điểm mới đề xuất (0.0 – 10.0)
                </label>
                <input
                  id="tch03-proposed-score"
                  type="text"
                  inputMode="decimal"
                  value={proposedScoreDraft}
                  onChange={(e) => {
                    setProposedScoreDraft(e.target.value);
                    if (proposedScoreError) setProposedScoreError(null);
                  }}
                  className={`edu-input w-full px-3 font-mono text-sm tabular-nums ${
                    proposedScoreError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {proposedScoreError && <InlineValidationHint message={proposedScoreError} />}
              </div>
              <div>
                <label
                  htmlFor="tch03-reason"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Lý do giải trình & Minh chứng bài thi gốc (MinIO/S3)
                </label>
                <textarea
                  id="tch03-reason"
                  rows={3}
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  className="edu-input w-full p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>Gửi đơn đề nghị mở khóa 24h (Ghi vết WORM)</span>
              </button>
            </form>

            <div className="edu-card space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Theo Dõi Trạng Thái Đơn Đã Gửi
                </h2>
                <select
                  aria-label="Lọc trạng thái đơn đã gửi"
                  value={makerAppealFilter}
                  onChange={(e) => setMakerAppealFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="PENDING_APPROVAL">Chờ BGH duyệt</option>
                  <option value="APPROVED">Đã duyệt (Mở khóa 24h)</option>
                  <option value="COMPLETED_EDIT">Đã hoàn tất sửa điểm</option>
                </select>
              </div>

              {filteredMakerAppeals.length === 0 ? (
                <EmptyState
                  title="Không có đơn nào trong mục này"
                  description="Đặt lại bộ lọc trạng thái để xem toàn bộ lịch sử đơn phúc khảo."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => setMakerAppealFilter('ALL')}
                />
              ) : (
                <div className="space-y-3">
                  {filteredMakerAppeals.map((a) => (
                    <div key={a.appeal_code} className="edu-inset space-y-1.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">
                          {a.appeal_code} — {a.student_name} ({a.student_code})
                        </span>
                        <StatusPill
                          tone={
                            a.status === 'APPROVED'
                              ? 'success'
                              : a.status === 'PENDING_APPROVAL'
                                ? 'warning'
                                : 'primary'
                          }
                        >
                          {a.status}
                        </StatusPill>
                      </div>
                      <div className="text-xs text-[#64748B]">
                        Điểm cũ:{' '}
                        <b className="font-mono text-red-700 tabular-nums">
                          {a.old_score.toFixed(1)}
                        </b>{' '}
                        → Đề xuất:{' '}
                        <b className="font-mono text-emerald-700 tabular-nums">
                          {a.proposed_new_score.toFixed(1)}
                        </b>{' '}
                        · {a.reason}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 20. SCR-TCH-04 */}
        {activeScreen === 'SCR-TCH-04' && (
          <div className="edu-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Kho Học Liệu Số, Giao Bài Tập & Chấm Bài LMS
              </h2>
              <div className="flex flex-wrap rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTch04Tab('MATERIALS')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    tch04Tab === 'MATERIALS'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Học liệu & Hội đồng
                </button>
                <button
                  type="button"
                  onClick={() => setTch04Tab('ASSIGNMENTS')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    tch04Tab === 'ASSIGNMENTS'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Giao bài tập
                </button>
                <button
                  type="button"
                  onClick={() => setTch04Tab('GRADING')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    tch04Tab === 'GRADING'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Chấm bài & Phạt muộn
                </button>
              </div>
            </div>

            {tch04Tab === 'MATERIALS' && (
              <div className="space-y-3">
                <div className="edu-inset flex items-start gap-3 p-4">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      Đề cương ôn tập Học kỳ I môn Toán 12
                    </div>
                    <div className="font-mono text-xs text-[#64748B]">
                      Scope: CLASS_STUDENTS · SHA-256: a4b9c2d1e5f80912...
                    </div>
                  </div>
                </div>
                {session.can_view_internal_council_docs ? (
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-[#F0FDF4] p-4">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                    <div>
                      <div className="font-semibold text-emerald-900">
                        [INTERNAL_COUNCIL_ONLY] Biên bản Họp Hội đồng Sư phạm & Quy hoạch Đề thi
                      </div>
                      <div className="text-xs text-emerald-800">
                        Hiển thị cho Giáo viên Cơ hữu (teacher_type = REGULAR).
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-[#FFFBEB] p-4">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    <div className="text-xs font-semibold text-amber-900">
                      Đã ẩn mục Tài liệu Nội bộ Hội đồng Sư phạm theo chính sách GV Thỉnh giảng (UC-TCH-10).
                    </div>
                  </div>
                )}
              </div>
            )}

            {tch04Tab === 'ASSIGNMENTS' && (
              <div className="edu-inset space-y-2 p-4">
                <div className="font-bold text-[#0F172A]">
                  Bài tập #45: Chuyên đề Tích phân & Ứng dụng hình học (Lớp 12A1)
                </div>
                <div className="text-xs text-[#1E293B]">
                  Hạn nộp: <span className="font-mono">23:59:59 10/11</span> · Đóng cổng:{' '}
                  <span className="font-mono">23:59:59 13/11</span> · Số lượt tối đa:{' '}
                  <b>3 lượt</b> · Phạt nộp muộn: <b>-10%</b>.
                </div>
              </div>
            )}

            {tch04Tab === 'GRADING' && (
              <div className="edu-inset space-y-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0F172A]">
                      Bài nộp: Nguyễn Hải An (HS001)
                    </span>
                    <StatusPill tone="warning">Nộp muộn 30 phút (-10%)</StatusPill>
                  </div>
                  <span className="font-mono text-xs text-[#64748B]">
                    SHA-256: 9f86d081884c7d659a2feaa0c55ad015...
                  </span>
                </div>
                <div className="flex flex-wrap items-start gap-4">
                  <div>
                    <label
                      htmlFor="tch04-raw-score"
                      className="mb-1 block text-xs font-semibold text-[#1E293B]"
                    >
                      Điểm gốc (0.0 – 10.0)
                    </label>
                    <input
                      id="tch04-raw-score"
                      type="text"
                      inputMode="decimal"
                      value={rawScoreDraft}
                      onChange={(e) => {
                        const v = e.target.value;
                        setRawScoreDraft(v);
                        const num = Number(v.trim().replace(',', '.'));
                        if (!v.trim() || !Number.isFinite(num) || num < 0 || num > 10) {
                          setRawScoreError('Nhập điểm 0.0 – 10.0');
                        } else {
                          setRawScoreError(null);
                        }
                      }}
                      className={`edu-input w-28 px-3 text-right font-mono text-sm tabular-nums ${
                        rawScoreError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                      }`}
                    />
                    {rawScoreError && <InlineValidationHint message={rawScoreError} />}
                  </div>

                  <div className="pt-6 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                    → Điểm sau trừ phạt 10%:{' '}
                    {validLmsRawScore ? (parsedLmsRawScore * 0.9).toFixed(2) : '—'}
                  </div>

                  <div className="pt-5">
                    <button
                      type="button"
                      disabled={!validLmsRawScore}
                      onClick={() =>
                        onNotify(
                          'UC-TCH-06 · Đã lưu điểm chấm bài tập LMS',
                          `Điểm gốc: ${parsedLmsRawScore.toFixed(1)} → Điểm sau phạt muộn 10%: ${(
                            parsedLmsRawScore * 0.9
                          ).toFixed(2)}`
                        )
                      }
                      className="inline-flex h-10 items-center rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Lưu điểm & Phản hồi
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 21. SCR-TCH-05 */}
        {activeScreen === 'SCR-TCH-05' && (
          <div className="edu-card space-y-4 p-6">
            {!session.homeroom_class ? (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-[#FEF2F2] p-5 text-red-900">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
                <div>
                  <div className="font-bold">Anti-IDOR Homeroom Check (HTTP 403)</div>
                  <p className="mt-1 text-xs">
                    Tài khoản <b>{session.full_name}</b> không được gán làm Giáo viên Chủ nhiệm nên không có quyền truy cập phân hệ này.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Không Gian Giáo Viên Chủ Nhiệm Lớp {session.homeroom_class}
                  </h2>
                  <div className="flex flex-wrap rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                    {(
                      [
                        ['ALL_GRADES', 'Điểm các môn'],
                        ['PROFILES', 'Hồ sơ HS'],
                        ['CONDUCT', 'Hạnh kiểm'],
                        ['LEAVE_REQUESTS', 'Đơn xin nghỉ'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setTch05Tab(key)}
                        className={`h-8 rounded-md px-3 font-semibold transition ${
                          tch05Tab === key
                            ? 'bg-[#2563EB] text-white'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {tch05Tab === 'ALL_GRADES' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                        <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          <th className="px-3 py-3">Mã HS</th>
                          <th className="px-3 py-3">Họ và tên</th>
                          <th className="px-3 py-3 text-right">Toán</th>
                          <th className="px-3 py-3 text-right">Ngữ văn</th>
                          <th className="px-3 py-3 text-right">Tiếng Anh</th>
                          <th className="px-3 py-3 text-right">Vật lý</th>
                          <th className="px-3 py-3 text-right">ĐTB Chung (Chỉ xem)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {students.map((s) => (
                          <tr key={s.student_code} className="hover:bg-slate-50">
                            <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                              {s.student_code}
                            </td>
                            <td className="px-3 py-3 font-semibold text-[#0F172A]">
                              {s.full_name}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-emerald-700 tabular-nums">
                              {s.average_score.toFixed(1)}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                              8.2
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                              8.5
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                              8.0
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                              {((s.average_score + 8.2 + 8.5 + 8.0) / 4).toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {tch05Tab === 'PROFILES' && (
                  <div className="edu-inset p-4 text-sm text-[#1E293B]">
                    HS001 Nguyễn Hải An · Ngày sinh: 14/05/2008 · Phụ huynh liên kết: Ông Nguyễn Văn Hải (SĐT & CCCD đã che theo Nghị định 13/2023/NĐ-CP).
                  </div>
                )}

                {tch05Tab === 'CONDUCT' && (
                  <div className="space-y-2.5">
                    {students.map((s) => (
                      <div
                        key={s.student_code}
                        className="edu-inset flex flex-wrap items-center justify-between gap-2 p-3.5"
                      >
                        <span className="font-semibold text-[#0F172A]">
                          <span className="font-mono text-[#2563EB]">{s.student_code}</span> —{' '}
                          {s.full_name} (Chuyên cần: {s.attendance_present})
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusPill tone="success">Hạnh kiểm: {s.conduct_grade}</StatusPill>
                          <button
                            type="button"
                            onClick={() =>
                              onNotify(
                                `UC-TCH-13 · Đã lưu xếp loại hạnh kiểm cho ${s.full_name}`,
                                'Đã cập nhật hồ sơ sổ liên lạc điện tử.'
                              )
                            }
                            className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                          >
                            Lưu nhận xét
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {tch05Tab === 'LEAVE_REQUESTS' && (
                  <div className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <div className="font-semibold text-[#0F172A]">
                        LR-2026-02 · HS001 Nguyễn Hải An · Xin nghỉ ngày 28/11/2026
                      </div>
                      <div className="text-xs text-[#64748B]">
                        Lý do: Tham dự kỳ thi Olympic Toán học cấp Thành phố
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          'UC-TCH-14 · Đã duyệt đơn xin nghỉ học có phép LR-2026-02',
                          'Tự động đồng bộ sang bảng điểm danh tiết học.'
                        )
                      }
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Duyệt nghỉ có phép</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 22. SCR-TCH-06 */}
        {activeScreen === 'SCR-TCH-06' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Kết Xuất & Gửi Sổ Liên Lạc Điện Tử (UC-TCH-15)
              </h2>
              <p className="text-xs leading-relaxed text-[#64748B]">
                Tổng hợp điểm các môn, chuyên cần và nhận xét của GV Chủ nhiệm thành phiếu Sổ liên lạc PDF gửi tới Phụ huynh qua Zalo ZNS / SMS Brandname.
              </p>
              <button
                type="button"
                onClick={() =>
                  onNotify(
                    'UC-TCH-15 · Đã phát hành Sổ liên lạc điện tử hàng loạt',
                    'Đã gửi 45 phiếu PDF qua Zalo ZNS & SMS Brandname tới phụ huynh lớp 12A1.'
                  )
                }
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                <Send className="h-4 w-4" />
                <span>Phát hành Sổ liên lạc hàng loạt (Zalo ZNS / SMS)</span>
              </button>
            </div>

            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Hộp Thư Hỏi Đáp Học Tập (teacher_student_qa)
              </h2>
              <div className="edu-inset space-y-3 p-4">
                <div className="text-sm font-semibold text-[#0F172A]">
                  QA-102 · Trần Minh Châu (HS002): Thắc mắc về điều kiện tiệm cận xiên của hàm phân thức hữu tỷ
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNotify(
                      'Đã gửi phản hồi cho học sinh HS002',
                      'Trạng thái câu hỏi đã cập nhật sang ANSWERED.'
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>Gửi hướng dẫn giải chi tiết</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

TeacherWorkspace.displayName = 'TeacherWorkspace';
