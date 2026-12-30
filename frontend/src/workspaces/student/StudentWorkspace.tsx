import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { ScreenCode, UserSession } from '../../services/api';
import { useCountdown } from '../../hooks/useCountdown';
import { EmptyState, InlineValidationHint } from '../../components/common/StateFeedback';
import { StatusPill } from '../../components/common/StatusPill';

interface StudentWorkspaceProps {
  activeScreen: ScreenCode;
  session: UserSession;
  attemptsUsed: number;
  maxAttempts: number;
  tuitionPaid: boolean;
  isSubmitting?: boolean;
  onSubmitAssignment: () => void;
  onPayTuitionVnpay: () => void;
  onTestStudentIdorViolation: () => void;
  onRequireStepUpS2: (actionContext: string, onVerified: () => void) => void;
  onNotify: (title: string, detail: string) => void;
}

const STUDENT_GRADES_DATA = [
  {
    subject: 'Toán học',
    group: 'NUMERIC',
    tx1: 8.5,
    tx2: 8.0,
    midterm: 8.5,
    finalExam: 9.0,
    avg: 8.6,
    locked: true,
  },
  {
    subject: 'Ngữ văn',
    group: 'NUMERIC',
    tx1: 8.0,
    tx2: 8.0,
    midterm: 8.5,
    finalExam: 8.0,
    avg: 8.2,
    locked: true,
  },
  {
    subject: 'Tiếng Anh',
    group: 'NUMERIC',
    tx1: 8.5,
    tx2: 9.0,
    midterm: 8.5,
    finalExam: 8.5,
    avg: 8.6,
    locked: true,
  },
];

const ATTENDANCE_RECORDS = [
  {
    id: 'ATT-01',
    label: '25/11/2026 · Tiết 2 Toán học (TS. Nguyễn Văn Minh)',
    status: 'PRESENT',
    statusText: 'Có mặt (PRESENT)',
  },
  {
    id: 'ATT-02',
    label: '20/11/2026 · Tiết 1 Tiếng Anh (ThS. Phạm Thu Hương)',
    status: 'EXCUSED_ABSENT',
    statusText: 'Nghỉ có phép (EXCUSED)',
  },
];

export const StudentWorkspace: React.FC<StudentWorkspaceProps> = React.memo(
  ({
    activeScreen,
    session,
    attemptsUsed,
    maxAttempts,
    tuitionPaid,
    isSubmitting = false,
    onSubmitAssignment,
    onPayTuitionVnpay,
    onTestStudentIdorViolation,
    onNotify,
  }) => {
    const [scheduleMode, setScheduleMode] = useState<'WEEKLY_TKB' | 'EXAM_SCHEDULE'>('WEEKLY_TKB');

    const [stu02SemFilter, setStu02SemFilter] = useState('HK1');
    const [stu02GroupFilter, setStu02GroupFilter] = useState('ALL');

    const [attStatusFilter, setAttStatusFilter] = useState('ALL');
    const [leaveReason, setLeaveReason] = useState(
      'Tham dự kỳ thi Olympic Toán học cấp Thành phố'
    );
    const [leaveError, setLeaveError] = useState<string | null>(null);

    const [hwSubjectFilter, setHwSubjectFilter] = useState('ALL');
    const [hwStatusFilter, setHwStatusFilter] = useState('ALL');

    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [questionText, setQuestionText] = useState('');
    const [questionError, setQuestionError] = useState<string | null>(null);

    // Live 15-minute online quiz timer (replaces static fake "14:22s")
    const quizTimer = useCountdown({
      durationSeconds: 15 * 60,
      active: activeScreen === 'SCR-STU-05' && !quizSubmitted,
    });

    const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');

    const linkedCode = session.linked_student_code || 'HS001';
    const isParent = session.login_portal === 'PARENTS';

    const filteredSubjectGrades = useMemo(() => {
      if (activeScreen !== 'SCR-STU-02') return [];
      return STUDENT_GRADES_DATA.filter(
        (g) => stu02GroupFilter === 'ALL' || g.group === stu02GroupFilter
      );
    }, [activeScreen, stu02GroupFilter]);

    const filteredAttendance = useMemo(() => {
      if (activeScreen !== 'SCR-STU-03') return [];
      return ATTENDANCE_RECORDS.filter(
        (r) => attStatusFilter === 'ALL' || r.status === attStatusFilter
      );
    }, [activeScreen, attStatusFilter]);

    const showInvoiceRow = useMemo(() => {
      if (activeScreen !== 'SCR-STU-06') return false;
      if (paymentStatusFilter === 'ALL') return true;
      if (paymentStatusFilter === 'PAID') return tuitionPaid;
      return !tuitionPaid;
    }, [activeScreen, paymentStatusFilter, tuitionPaid]);

    return (
      <div className="space-y-6 text-sm">
        {/* Student Anti-IDOR Guard Banner */}
        <div className="edu-card px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="primary" dot>
                PHÂN KHU 4 · {isParent ? 'PARENT PORTAL' : 'STUDENT WORKSPACE'} ({activeScreen})
              </StatusPill>
              <span className="text-[#1E293B]">
                <b>Gateway Anti-IDOR Guard:</b> Cưỡng chế dữ liệu riêng của mã học sinh{' '}
                <code className="font-mono font-semibold text-[#2563EB]">{linkedCode}</code>.
              </span>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onTestStudentIdorViolation}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Kiểm thử xem chéo điểm HS002 (Chặn 403 Anti-IDOR)</span>
            </button>
          </div>
        </div>

        {/* 23. SCR-STU-01 */}
        {activeScreen === 'SCR-STU-01' && (
          <div className="space-y-6">
            <div className="edu-card flex flex-wrap items-center justify-between gap-4 p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-lg font-bold text-[#2563EB]">
                  HA
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Nguyễn Hải An · Mã HS: {linkedCode} · Lớp 12A1
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Mã định danh Bộ GD&ĐT:{' '}
                    <b className="font-mono text-[#2563EB]">MOET-HS-2026-001</b> · GV Chủ nhiệm:{' '}
                    <b>TS. Nguyễn Văn Minh</b>
                  </p>
                </div>
              </div>
              <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setScheduleMode('WEEKLY_TKB')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    scheduleMode === 'WEEKLY_TKB'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Thời khóa biểu tuần
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleMode('EXAM_SCHEDULE')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    scheduleMode === 'EXAM_SCHEDULE'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Lịch thi học kỳ
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Điểm TB Học kỳ tạm tính</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  8.6 (GIỎI)
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Tỷ lệ Chuyên cần</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                  97.8%
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Bài tập sắp đến hạn</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-amber-700 tabular-nums">
                  1 (#45)
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Trạng thái Học phí HK I</div>
                <div
                  className={`mt-1 text-right font-mono text-lg font-bold tabular-nums ${
                    tuitionPaid ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {tuitionPaid ? 'ĐÃ HOÀN TẤT' : '1.500.000 VNĐ'}
                </div>
              </div>
            </div>

            <div className="edu-card p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {scheduleMode === 'WEEKLY_TKB'
                  ? 'Thời Khóa Biểu Hàng Tuần Lớp 12A1 (UC-STU-02)'
                  : 'Lịch Thi Học Kỳ I Năm Học 2026 – 2027'}
              </h2>
              <div className="edu-inset mt-3 p-4 font-mono text-xs leading-relaxed text-[#1E293B]">
                {scheduleMode === 'WEEKLY_TKB'
                  ? 'Thứ 2: Tiết 1–2 Toán học (P.301) · Tiết 3–4 Ngữ văn | Thứ 3: Tiết 1–2 Tiếng Anh · Tiết 3–4 Vật lý'
                  : '15/12/2026 07:30: Thi HK1 Toán học (Phòng P.301 · SBD 01) | 16/12/2026 07:30: Ngữ văn (Phòng P.301)'}
              </div>
            </div>
          </div>
        )}

        {/* 24. SCR-STU-02 */}
        {activeScreen === 'SCR-STU-02' && (
          <div className="edu-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Bảng Điểm Cá Nhân ({linkedCode}) & Hạnh Kiểm
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Chọn học kỳ"
                  value={stu02SemFilter}
                  onChange={(e) => setStu02SemFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="HK1">Học kỳ I (2026–2027)</option>
                  <option value="HK2">Học kỳ II</option>
                  <option value="ALL">Cả năm</option>
                </select>
                <select
                  aria-label="Chọn nhóm môn học"
                  value={stu02GroupFilter}
                  onChange={(e) => setStu02GroupFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Nhóm môn: Tất cả</option>
                  <option value="NUMERIC">Môn tính điểm số</option>
                  <option value="COMMENT">Môn đánh giá nhận xét</option>
                </select>
              </div>
            </div>

            {filteredSubjectGrades.length === 0 ? (
              <EmptyState
                title="Chưa có môn đánh giá nhận xét trong kỳ này"
                description="Chọn lại bộ lọc nhóm môn để xem bảng điểm các môn tính điểm số."
                actionLabel="Xóa bộ lọc"
                onAction={() => setStu02GroupFilter('ALL')}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-3 py-3">Môn học</th>
                      <th className="px-3 py-3 text-right">Điểm Miệng</th>
                      <th className="px-3 py-3 text-right">Điểm 15 phút</th>
                      <th className="px-3 py-3 text-right">Giữa kỳ</th>
                      <th className="px-3 py-3 text-right">Cuối kỳ</th>
                      <th className="px-3 py-3 text-right">ĐTB Môn</th>
                      <th className="px-3 py-3 text-center">Trạng thái xác thực</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredSubjectGrades.map((row) => (
                      <tr key={row.subject} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-semibold text-[#0F172A]">{row.subject}</td>
                        <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                          {row.tx1.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                          {row.tx2.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                          {row.midterm.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                          {row.finalExam.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                          {row.avg.toFixed(1)}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <StatusPill tone="success">
                            <Lock className="h-3 w-3" />
                            <span>Đã ký số S3</span>
                          </StatusPill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="font-bold text-[#0F172A]">
                  Tổng kết Học lực: <span className="text-emerald-700">GIỎI (8.5)</span> · Hạnh kiểm:{' '}
                  <span className="text-[#2563EB]">TỐT</span>
                </div>
                <div className="mt-0.5 text-xs text-[#64748B]">
                  Nhận xét GVCN: Học sinh chăm ngoan, có tư duy Toán học tốt, tích cực tham gia hoạt động lớp.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNotify(
                    'UC-STU-05 · Đã tải Học bạ Điện tử đã ký số S3 (PDF)',
                    'Số hiệu: HB-MOET-2026-12A1-001 · Chữ ký SHA-256 hợp lệ.'
                  )
                }
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Download className="h-4 w-4" />
                <span>Tải Học bạ Điện tử S3 (PDF)</span>
              </button>
            </div>
          </div>
        )}

        {/* 25. SCR-STU-03 */}
        {activeScreen === 'SCR-STU-03' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="edu-card space-y-4 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Lịch Sử Điểm Danh Từng Tiết
                </h2>
                <select
                  aria-label="Lọc trạng thái điểm danh"
                  value={attStatusFilter}
                  onChange={(e) => setAttStatusFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="PRESENT">Có mặt</option>
                  <option value="EXCUSED_ABSENT">Nghỉ có phép</option>
                  <option value="UNEXCUSED_ABSENT">Nghỉ không phép</option>
                </select>
              </div>

              {filteredAttendance.length === 0 ? (
                <EmptyState
                  title="Không có bản ghi điểm danh khớp bộ lọc"
                  description="Chưa ghi nhận buổi nghỉ không phép nào trong học kỳ."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => setAttStatusFilter('ALL')}
                />
              ) : (
                <div className="space-y-2.5">
                  {filteredAttendance.map((rec) => (
                    <div
                      key={rec.id}
                      className="edu-inset flex flex-wrap items-center justify-between gap-2 p-3.5"
                    >
                      <span className="font-medium text-[#0F172A]">{rec.label}</span>
                      <StatusPill
                        tone={rec.status === 'PRESENT' ? 'success' : 'warning'}
                        dot
                      >
                        {rec.statusText}
                      </StatusPill>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (leaveReason.trim().length < 10) {
                  setLeaveError('Vui lòng nêu rõ lý do xin nghỉ học (tối thiểu 10 ký tự).');
                  return;
                }
                setLeaveError(null);
                onNotify(
                  'UC-STU-10 · Đã gửi đơn xin nghỉ học tới GV Chủ nhiệm',
                  'Đơn đã chuyển vào hàng đợi SCR-TCH-05 của TS. Nguyễn Văn Minh.'
                );
              }}
              noValidate
              className="edu-card space-y-4 p-6"
            >
              <h2 className="text-lg font-bold text-[#0F172A]">
                Gửi Đơn Xin Nghỉ Học Điện Tử (UC-STU-10)
              </h2>
              <div>
                <label
                  htmlFor="stu03-leave-reason"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Lý do xin nghỉ học & Minh chứng đính kèm
                </label>
                <input
                  id="stu03-leave-reason"
                  type="text"
                  value={leaveReason}
                  onChange={(e) => {
                    setLeaveReason(e.target.value);
                    if (leaveError) setLeaveError(null);
                  }}
                  className={`edu-input w-full px-3 text-sm ${
                    leaveError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {leaveError && <InlineValidationHint message={leaveError} />}
              </div>
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Send className="h-4 w-4" />
                <span>Gửi đơn xin nghỉ học tới GV Chủ nhiệm</span>
              </button>
            </form>
          </div>
        )}

        {/* 26. SCR-STU-04 */}
        {activeScreen === 'SCR-STU-04' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Kho Học Liệu & Nộp Bài Tập Về Nhà (Kiểm Soát Lượt Nộp & Phạt Muộn)
              </h2>
              <div className="flex gap-2">
                <select
                  aria-label="Lọc môn học bài tập"
                  value={hwSubjectFilter}
                  onChange={(e) => setHwSubjectFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Môn học: Tất cả</option>
                  <option value="MATH">Toán học</option>
                </select>
                <select
                  aria-label="Lọc trạng thái nộp bài"
                  value={hwStatusFilter}
                  onChange={(e) => setHwStatusFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="LATE">Nộp trễ (-10%)</option>
                </select>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-base font-bold text-[#0F172A]">
                    Bài tập #45: Chuyên đề Tích phân & Ứng dụng hình học (Môn Toán học)
                  </div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    Hạn nộp chuẩn: <b className="font-mono text-red-700">23:59:59 10/11</b> · Giờ máy chủ:{' '}
                    <b className="font-mono text-amber-700">00:30:00 11/11 (Trễ 30 phút)</b>
                  </div>
                </div>
                <StatusPill tone="warning" className="font-mono">
                  Lượt đã nộp: {attemptsUsed} / {maxAttempts}
                </StatusPill>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-[#FFFBEB] p-3.5 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                <span>
                  <b>Cảnh báo nộp trễ:</b> Hệ thống tự động ghi nhận{' '}
                  <code className="font-mono">is_late = TRUE</code> và áp dụng <b>trừ 10% điểm</b> theo quy chế học vụ.
                </span>
              </div>

              <div className="edu-inset p-3.5 font-mono text-xs text-[#1E293B]">
                Biên nhận lần nộp #{attemptsUsed} · SHA-256:{' '}
                <span className="text-emerald-700">
                  9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
                </span>{' '}
                · Điểm gốc: 9.0 → Sau trừ phạt 10%: <b className="text-[#2563EB]">8.1</b>
              </div>

              <button
                type="button"
                disabled={attemptsUsed >= maxAttempts || isSubmitting}
                onClick={onSubmitAssignment}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : attemptsUsed >= maxAttempts ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>
                  {attemptsUsed >= maxAttempts
                    ? 'Đã hết số lượt nộp bài cho phép (3/3 lượt)'
                    : `Tải bài làm lên MinIO/S3 (Lượt ${attemptsUsed + 1}/${maxAttempts})`}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* 27. SCR-STU-05 */}
        {activeScreen === 'SCR-STU-05' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="edu-card space-y-4 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Kiểm Tra Trực Tuyến (UC-STU-08)
                </h2>
                <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs font-bold text-red-700 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Còn {quizTimer.formattedMs}</span>
                </span>
              </div>

              <div className="edu-inset space-y-2.5 p-4">
                <div className="font-semibold text-[#0F172A]">
                  Câu 1: Họ nguyên hàm của hàm số f(x) = cos(x) + 2x là:
                </div>
                <div className="space-y-2 text-sm text-[#1E293B]">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="q1" defaultChecked />
                    <span>A. sin(x) + x² + C</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="q1" />
                    <span>B. -sin(x) + x² + C</span>
                  </label>
                </div>
              </div>

              <button
                type="button"
                disabled={quizSubmitted || quizTimer.isExpired}
                onClick={() => {
                  setQuizSubmitted(true);
                  onNotify(
                    'UC-STU-08 · Đã nộp bài kiểm tra trực tuyến',
                    'Hệ thống đã lưu bài làm kèm dấu thời gian chuẩn máy chủ.'
                  );
                }}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {quizSubmitted ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Đã nộp bài kiểm tra</span>
                  </>
                ) : (
                  <span>Nộp bài kiểm tra trực tuyến</span>
                )}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!questionText.trim()) {
                  setQuestionError('Vui lòng nhập nội dung câu hỏi cần gửi Giáo viên.');
                  return;
                }
                setQuestionError(null);
                setQuestionText('');
                onNotify(
                  'UC-STU-09 · Đã gửi câu hỏi tới Giáo viên bộ môn',
                  'Câu hỏi hiển thị tại hộp thư SCR-TCH-06 của Giáo viên.'
                );
              }}
              noValidate
              className="edu-card space-y-4 p-6"
            >
              <h2 className="text-lg font-bold text-[#0F172A]">
                Hỏi Đáp Trao Đổi Với Giáo Viên (UC-STU-09)
              </h2>
              <div>
                <label
                  htmlFor="stu05-question-input"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Nội dung câu hỏi học tập gửi TS. Nguyễn Văn Minh
                </label>
                <input
                  id="stu05-question-input"
                  type="text"
                  value={questionText}
                  onChange={(e) => {
                    setQuestionText(e.target.value);
                    if (questionError) setQuestionError(null);
                  }}
                  placeholder="Ví dụ: Em xin hỏi cách đổi biến tích phân từng phần..."
                  className={`edu-input w-full px-3 text-sm ${
                    questionError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {questionError && <InlineValidationHint message={questionError} />}
              </div>
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#1E293B] transition hover:bg-slate-50"
              >
                <Send className="h-4 w-4 text-[#2563EB]" />
                <span>Gửi câu hỏi mới</span>
              </button>
            </form>
          </div>
        )}

        {/* 28. SCR-STU-06 */}
        {activeScreen === 'SCR-STU-06' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Tổng học phí Học kỳ I</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                  4.500.000 VNĐ
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Đã thanh toán</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {tuitionPaid ? '4.500.000 VNĐ' : '3.000.000 VNĐ'}
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Công nợ còn lại (Hạn: 05/12/2026)
                </div>
                <div
                  className={`mt-1 text-right font-mono text-2xl font-bold tabular-nums ${
                    tuitionPaid ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {tuitionPaid ? '0 VNĐ' : '1.500.000 VNĐ'}
                </div>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Thanh Toán Học Phí Trực Tuyến (Step-Up ACR = S2) & Biên Lai Điện Tử
                </h2>
                <select
                  aria-label="Lọc trạng thái hóa đơn"
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="UNPAID">Chưa thanh toán (UNPAID)</option>
                  <option value="PAID">Đã hoàn tất (PAID)</option>
                </select>
              </div>

              {!showInvoiceRow ? (
                <EmptyState
                  title="Không có hóa đơn ở trạng thái đã chọn"
                  description="Đặt lại bộ lọc trạng thái để xem thông tin hóa đơn Học kỳ I."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => setPaymentStatusFilter('ALL')}
                />
              ) : (
                <div className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <div className="font-bold text-[#0F172A]">
                      Hóa đơn INV-2026-HK1-{linkedCode} · Học kỳ I (2026 – 2027)
                    </div>
                    <div className="mt-0.5 text-xs text-[#64748B]">
                      Cổng thanh toán: <b>VNPAY QR / MoMo / Napas</b> · Đối soát Webhook{' '}
                      <code className="font-mono text-[#2563EB]">HMAC-SHA256</code> tức thời.
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={tuitionPaid || isSubmitting}
                      onClick={onPayTuitionVnpay}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {tuitionPaid ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Đã gạch nợ thành công (PAID)</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4" />
                          <span>Thanh toán VNPAY 1.500.000 VNĐ (S2)</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          'UC-STU-13 · Đã tải Biên lai điện tử (PDF)',
                          'Số biên lai: EREC-VNPAY-2026-8812 · Chữ ký HMAC-SHA256 hợp lệ.'
                        )
                      }
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                    >
                      <FileText className="h-4 w-4 text-[#2563EB]" />
                      <span>Tải Biên lai Điện tử</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
);

StudentWorkspace.displayName = 'StudentWorkspace';
