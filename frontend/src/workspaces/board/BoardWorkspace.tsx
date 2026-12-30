import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  FileCheck2,
  KeyRound,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  GradeAppealItem,
  ScreenCode,
  UserSession,
} from '../../services/api';
import { useCountdown } from '../../hooks/useCountdown';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { EmptyState } from '../../components/common/StateFeedback';
import { StatusPill } from '../../components/common/StatusPill';

interface BoardWorkspaceProps {
  activeScreen: ScreenCode;
  session: UserSession;
  appeals: GradeAppealItem[];
  isSubmitting?: boolean;
  onApproveAppealChecker: (appealCode: string, simulateSelfApprovalSod02: boolean) => void;
  onRequireStepUpS3: (actionContext: string, onVerified: () => void) => void;
  onNotify: (title: string, detail: string) => void;
}

const DIRECTORY_STUDENTS = [
  {
    code: 'HS001',
    moet: 'MOET-HS-2026-001',
    name: 'Nguyễn Hải An',
    cls: '12A1',
    gpa: 8.6,
    conduct: 'TỐT',
    tuition: 'Còn nợ 1.500.000 VNĐ',
  },
  {
    code: 'HS002',
    moet: 'MOET-HS-2026-002',
    name: 'Trần Minh Châu',
    cls: '12A1',
    gpa: 6.7,
    conduct: 'TỐT',
    tuition: 'Đã hoàn thành',
  },
  {
    code: 'HS003',
    moet: 'MOET-HS-2026-003',
    name: 'Lê Quốc Bảo',
    cls: '12A1',
    gpa: 8.0,
    conduct: 'KHÁ',
    tuition: 'Miễn giảm 50%',
  },
];

const DIRECTORY_TEACHERS = [
  {
    code: 'GV-001',
    name: 'TS. Nguyễn Văn Minh',
    dept: 'Tổ Toán - Tin',
    type: 'Cơ hữu (REGULAR)',
    rating: 'HOÀN THÀNH XUẤT SẮC NHIỆM VỤ',
  },
  {
    code: 'GV-002',
    name: 'ThS. Phạm Thu Hương',
    dept: 'Tổ Ngoại ngữ',
    type: 'Thỉnh giảng (HĐ đến 30/05/2027)',
    rating: 'HOÀN THÀNH TỐT NHIỆM VỤ',
  },
];

const TRANSCRIPTS_DATA = [
  {
    serial: 'HB-MOET-2026-12A1-001',
    type: 'TRANSCRIPT',
    student: 'Nguyễn Hải An (HS001)',
    gpa: 8.6,
    rank: 'GIỎI',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    signed: true,
  },
  {
    serial: 'HB-MOET-2026-12A1-002',
    type: 'TRANSCRIPT',
    student: 'Trần Minh Châu (HS002)',
    gpa: 6.7,
    rank: 'KHÁ',
    sha256: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    signed: false,
  },
];

/**
 * Live 24-hour unlock window badge powered by useCountdown(targetIso: unlock_expires_at).
 */
const AppealUnlockCountdownBadge: React.FC<{ unlockExpiresAt: string | null }> = ({
  unlockExpiresAt,
}) => {
  const timer = useCountdown({ targetIso: unlockExpiresAt, durationSeconds: 24 * 3600 });
  if (timer.isExpired) {
    return <StatusPill tone="neutral">Đã hết hạn cửa sổ 24h</StatusPill>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#F0FDF4] px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
      <Clock className="h-3.5 w-3.5" />
      <span>Mở khóa 24h · Còn {timer.formattedHms}</span>
    </span>
  );
};

export const BoardWorkspace: React.FC<BoardWorkspaceProps> = React.memo(
  ({
    activeScreen,
    session,
    appeals,
    isSubmitting = false,
    onApproveAppealChecker,
    onRequireStepUpS3,
    onNotify,
  }) => {
    const [brd01GradeFilter, setBrd01GradeFilter] = useState('ALL');
    const [brd01SubjectFilter, setBrd01SubjectFilter] = useState('ALL');
    const [brd01SheetStatusFilter, setBrd01SheetStatusFilter] = useState('ALL');

    const [brd02Tab, setBrd02Tab] = useState<'STUDENTS' | 'TEACHERS'>('STUDENTS');
    const [brd02Search, setBrd02Search] = useState('');

    const [brd03TypeFilter, setBrd03TypeFilter] = useState<'ALL' | 'SCHEDULE' | 'BUDGET'>('ALL');

    const [appealStatusFilter, setAppealStatusFilter] = useState<string>('ALL');
    const [appealSearch, setAppealSearch] = useState<string>('');
    const debouncedBrd02Search = useDebouncedValue(brd02Search, 200);
    const debouncedAppealSearch = useDebouncedValue(appealSearch, 200);

    const [brd05Tab, setBrd05Tab] = useState<'GRADE_SHEETS' | 'TRANSCRIPTS'>('GRADE_SHEETS');
    const [docTypeFilter, setDocTypeFilter] = useState('ALL');

    const [brd06SectionFilter, setBrd06SectionFilter] = useState<
      'ALL' | 'FINANCE' | 'ANNOUNCEMENTS' | 'MOET'
    >('ALL');

    const pendingAppealCount = useMemo(
      () => appeals.filter((a) => a.status === 'PENDING_APPROVAL').length,
      [appeals]
    );

    const filteredDirectoryStudents = useMemo(() => {
      if (activeScreen !== 'SCR-BRD-02' || brd02Tab !== 'STUDENTS') return [];
      const q = debouncedBrd02Search.trim().toLowerCase();
      if (!q) return DIRECTORY_STUDENTS;
      return DIRECTORY_STUDENTS.filter((s) =>
        `${s.code} ${s.moet} ${s.name} ${s.cls}`.toLowerCase().includes(q)
      );
    }, [activeScreen, brd02Tab, debouncedBrd02Search]);

    const filteredDirectoryTeachers = useMemo(() => {
      if (activeScreen !== 'SCR-BRD-02' || brd02Tab !== 'TEACHERS') return [];
      const q = debouncedBrd02Search.trim().toLowerCase();
      if (!q) return DIRECTORY_TEACHERS;
      return DIRECTORY_TEACHERS.filter((t) =>
        `${t.code} ${t.name} ${t.dept}`.toLowerCase().includes(q)
      );
    }, [activeScreen, brd02Tab, debouncedBrd02Search]);

    const filteredAppeals = useMemo(() => {
      if (activeScreen !== 'SCR-BRD-04') return [];
      const q = debouncedAppealSearch.trim().toLowerCase();
      return appeals.filter((ap) => {
        if (appealStatusFilter !== 'ALL' && ap.status !== appealStatusFilter) return false;
        if (
          q &&
          !`${ap.appeal_code} ${ap.student_name} ${ap.student_code} ${ap.maker_username}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      });
    }, [activeScreen, appeals, appealStatusFilter, debouncedAppealSearch]);

    const filteredTranscripts = useMemo(() => {
      if (activeScreen !== 'SCR-BRD-05' || brd05Tab !== 'TRANSCRIPTS') return [];
      return TRANSCRIPTS_DATA.filter((d) => docTypeFilter === 'ALL' || d.type === docTypeFilter);
    }, [activeScreen, brd05Tab, docTypeFilter]);

    return (
      <div className="space-y-6 text-sm">
        {/* Executive Zone Banner */}
        <div className="edu-card px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="primary" dot>
                PHÂN KHU 2 · BOARD WORKSPACE ({activeScreen})
              </StatusPill>
              <span className="text-[#1E293B]">
                Ngữ cảnh điều hành toàn trường (
                <code className="font-mono text-[#2563EB]">active_scope = BOARD</code>).
              </span>
            </div>
            <StatusPill tone="success">Checker S3 · SoD-02 Enforced</StatusPill>
          </div>
        </div>

        {/* 11. SCR-BRD-01 */}
        {activeScreen === 'SCR-BRD-01' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Sĩ số & Chuyên cần hôm nay
                </div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  98.4%
                </div>
                <div className="mt-1 text-xs text-[#64748B]">
                  1.240 HS · 18 Có phép · 4 Không phép
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Tiến độ Ký khóa S3 Toàn trường
                </div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                  86 / 90
                </div>
                <div className="mt-1 text-xs text-[#64748B]">95.5% Đã khóa · Còn 4 sổ DRAFT</div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Đơn Phúc khảo Chờ duyệt
                </div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-amber-700 tabular-nums">
                  {pendingAppealCount}
                </div>
                <div className="mt-1 text-xs text-[#64748B]">Chờ Checker ký mở khóa 24h</div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Tỷ lệ Thu Học phí HK I</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                  94.2%
                </div>
                <div className="mt-1 text-xs text-[#64748B]">Đối soát tự động VNPAY / MoMo</div>
              </div>
            </div>

            <div className="edu-card space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Phổ Điểm & Giám Sát Tiến Độ Vào Điểm Các Khối Lớp
                </h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Lọc khối lớp"
                    value={brd01GradeFilter}
                    onChange={(e) => setBrd01GradeFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Khối lớp: Tất cả</option>
                    <option value="K10">Khối 10</option>
                    <option value="K11">Khối 11</option>
                    <option value="K12">Khối 12</option>
                  </select>
                  <select
                    aria-label="Lọc tổ bộ môn"
                    value={brd01SubjectFilter}
                    onChange={(e) => setBrd01SubjectFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Tổ bộ môn: Tất cả</option>
                    <option value="MATH">Toán học</option>
                    <option value="LIT">Ngữ văn</option>
                    <option value="ENG">Tiếng Anh</option>
                  </select>
                  <select
                    aria-label="Lọc trạng thái sổ điểm"
                    value={brd01SheetStatusFilter}
                    onChange={(e) => setBrd01SheetStatusFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Trạng thái sổ: Tất cả</option>
                    <option value="DRAFT">Chưa khóa (DRAFT)</option>
                    <option value="LOCKED_S3">Đã ký khóa S3</option>
                    <option value="UNLOCKED">Đang mở khóa 24h</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                {[
                  { label: 'Học lực GIỎI (≥ 8.0)', pct: '42.5%', color: 'bg-[#16A34A]' },
                  { label: 'Học lực KHÁ (6.5 – 7.9)', pct: '38.0%', color: 'bg-[#2563EB]' },
                  { label: 'TRUNG BÌNH (5.0 – 6.4)', pct: '16.5%', color: 'bg-[#D97706]' },
                  { label: 'Học lực YẾU (< 5.0)', pct: '3.0%', color: 'bg-[#DC2626]' },
                ].map((b, i) => (
                  <div key={i} className="edu-inset p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                      <span>{b.label}</span>
                      <span className="font-mono tabular-nums">{b.pct}</span>
                    </div>
                    <div className="mt-2.5 h-2 w-full rounded-full bg-slate-200">
                      <div className={`h-2 rounded-full ${b.color}`} style={{ width: b.pct }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-[#FFFBEB] p-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                    <span>Lớp 12A1 — Môn Toán học (GV: TS. Nguyễn Văn Minh) đang ở trạng thái DRAFT</span>
                  </div>
                  <div className="text-amber-800">
                    Sắp đến hạn khóa sổ học kỳ. Cần hoàn tất nhập điểm và ký khóa S3.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNotify(
                      'UC-BRD-03 · Đã gửi nhắc nhở khóa sổ cho Giáo viên',
                      'Đã đẩy thông báo qua Zalo ZNS & Web Portal tới TS. Nguyễn Văn Minh.'
                    )
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>Gửi nhắc nhở khóa sổ</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 12. SCR-BRD-02 */}
        {activeScreen === 'SCR-BRD-02' && (
          <div className="edu-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Hồ Sơ Học Sinh 360° & Đánh Giá Nhân Sự Giáo Viên
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setBrd02Tab('STUDENTS')}
                    className={`h-8 rounded-md px-3 font-semibold transition ${
                      brd02Tab === 'STUDENTS'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Hồ sơ Học sinh
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrd02Tab('TEACHERS')}
                    className={`h-8 rounded-md px-3 font-semibold transition ${
                      brd02Tab === 'TEACHERS'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Đánh giá Giáo viên
                  </button>
                </div>
                <input
                  type="text"
                  aria-label="Tìm kiếm hồ sơ học sinh hoặc giáo viên"
                  value={brd02Search}
                  onChange={(e) => setBrd02Search(e.target.value)}
                  placeholder="Tìm Mã HS, Mã GV, Họ tên..."
                  className="edu-input px-3 text-xs"
                />
              </div>
            </div>

            {brd02Tab === 'STUDENTS' ? (
              filteredDirectoryStudents.length === 0 ? (
                <EmptyState
                  title="Không tìm thấy hồ sơ học sinh"
                  description="Không có học sinh nào khớp với từ khóa tìm kiếm."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => setBrd02Search('')}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                      <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                        <th className="px-3 py-3">Mã HS / Mã MOET</th>
                        <th className="px-3 py-3">Họ và tên</th>
                        <th className="px-3 py-3">Lớp</th>
                        <th className="px-3 py-3 text-right">ĐTB Học kỳ</th>
                        <th className="px-3 py-3 text-center">Hạnh kiểm</th>
                        <th className="px-3 py-3">Tình trạng học phí</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredDirectoryStudents.map((s) => (
                        <tr key={s.code} className="hover:bg-slate-50">
                          <td className="px-3 py-3 font-mono text-xs">
                            <span className="font-semibold text-[#2563EB]">{s.code}</span> ·{' '}
                            <span className="text-[#64748B]">{s.moet}</span>
                          </td>
                          <td className="px-3 py-3 font-semibold text-[#0F172A]">{s.name}</td>
                          <td className="px-3 py-3 text-[#1E293B]">{s.cls}</td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                            {s.gpa.toFixed(1)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusPill tone="success">{s.conduct}</StatusPill>
                          </td>
                          <td className="px-3 py-3 text-xs text-[#1E293B]">{s.tuition}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : filteredDirectoryTeachers.length === 0 ? (
              <EmptyState
                title="Không tìm thấy hồ sơ giáo viên"
                description="Không có giáo viên nào khớp với từ khóa tìm kiếm."
                actionLabel="Xóa bộ lọc"
                onAction={() => setBrd02Search('')}
              />
            ) : (
              <div className="space-y-3">
                {filteredDirectoryTeachers.map((t) => (
                  <div
                    key={t.code}
                    className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <div className="font-bold text-[#0F172A]">
                        {t.name} ({t.code} · {t.dept})
                      </div>
                      <div className="mt-0.5 text-xs text-[#64748B]">
                        Loại hình: {t.type} · Xếp loại:{' '}
                        <b className="text-emerald-700">{t.rating}</b>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          `UC-BRD-09 · Đã lưu đánh giá viên chức cho ${t.name}`,
                          'Đã cập nhật trường teacher_profiles.annual_evaluation_rating.'
                        )
                      }
                      className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                    >
                      Cập nhật đánh giá
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 13. SCR-BRD-03 */}
        {activeScreen === 'SCR-BRD-03' && (
          <div className="space-y-5">
            <div className="flex justify-end">
              <select
                aria-label="Lọc loại phê duyệt"
                value={brd03TypeFilter}
                onChange={(e) =>
                  setBrd03TypeFilter(e.target.value as 'ALL' | 'SCHEDULE' | 'BUDGET')
                }
                className="edu-input px-3 text-xs font-medium"
              >
                <option value="ALL">Loại phê duyệt: Tất cả</option>
                <option value="SCHEDULE">Thời khóa biểu & Phân công chuyên môn (ACR = S3)</option>
                <option value="BUDGET">Dự trù Cơ sở vật chất (ACR = S2)</option>
              </select>
            </div>

            {(brd03TypeFilter === 'ALL' || brd03TypeFilter === 'SCHEDULE') && (
              <div className="edu-card space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#0F172A]">
                      Phê Duyệt Phân Công Chuyên Môn & Thời Khóa Biểu (UC-BRD-05 · S3)
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Bảng <code className="font-mono text-[#2563EB]">teaching_assignments</code> sau khi ký số S3 làm nguồn dữ liệu gốc cho chốt chặn Anti-IDOR của Giáo viên.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRequireStepUpS3('APPROVE_TEACHING_ASSIGNMENTS_S3 (UC-BRD-05)', () =>
                        onNotify(
                          'UC-BRD-05 · Đã ký số S3 phê duyệt Thời khóa biểu toàn trường',
                          'Đã kích hoạt chốt chặn Anti-IDOR theo phân công chuyên môn.'
                        )
                      )
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>Phê duyệt & Ký số S3</span>
                  </button>
                </div>
                <div className="edu-inset p-4 font-mono text-xs leading-relaxed text-[#1E293B]">
                  • Lớp 12A1 — Môn Toán học: TS. Nguyễn Văn Minh (Thứ 2 Tiết 1–2, Thứ 5 Tiết 3–4) — [APPROVED]
                  <br />• Lớp 12A2 — Môn Toán học: ThS. Lê Thị Lan (Thứ 3 Tiết 1–2) — [APPROVED]
                </div>
              </div>
            )}

            {(brd03TypeFilter === 'ALL' || brd03TypeFilter === 'BUDGET') && (
              <div className="edu-card space-y-3 p-6">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Phê Duyệt Dự Trù Cơ Sở Vật Chất (UC-BRD-10)
                </h2>
                <div className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      FB-2026-01 · Tổ Toán - Tin: Nâng cấp 35 máy tính phòng Lab khảo thí trực tuyến
                    </div>
                    <div className="mt-1 text-xs text-[#64748B]">
                      Chi phí dự kiến:{' '}
                      <b className="font-mono text-amber-700 tabular-nums">420.000.000 VNĐ</b> · Người đề xuất: TS. Nguyễn Văn Minh
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        'UC-BRD-10 · Đã phê duyệt dự trù CSVC FB-2026-01',
                        'Trạng thái chuyển sang APPROVED.'
                      )
                    }
                    className="inline-flex h-10 items-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                  >
                    Phê duyệt dự trù (ACR = S2)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 14. SCR-BRD-04 */}
        {activeScreen === 'SCR-BRD-04' && (
          <div className="edu-card space-y-4 p-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Trung Tâm Phê Duyệt Mở Khóa Sửa Điểm 24 Giờ (Maker-Checker SoD-02)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Chốt chặn <b>SoD-02:</b> Nếu tài khoản đang đăng nhập trùng với người tạo đơn (
                  <code className="font-mono">user_id == maker_id</code>), nút Phê duyệt bị khóa cứng.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="Tìm kiếm đơn mở khóa sửa điểm"
                  value={appealSearch}
                  onChange={(e) => setAppealSearch(e.target.value)}
                  placeholder="Tìm mã đơn GA-2026-..., HS, GV..."
                  className="edu-input px-3 text-xs"
                />
                <select
                  aria-label="Lọc trạng thái đơn phúc khảo"
                  value={appealStatusFilter}
                  onChange={(e) => setAppealStatusFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="PENDING_APPROVAL">Chờ thẩm định</option>
                  <option value="APPROVED">Đang mở khóa 24h</option>
                  <option value="COMPLETED_EDIT">Đã hoàn tất sửa & khóa lại</option>
                  <option value="REJECTED">Đã từ chối</option>
                </select>
              </div>
            </div>

            {filteredAppeals.length === 0 ? (
              <EmptyState
                title="Không có đơn đề nghị mở khóa sửa điểm"
                description="Không tìm thấy hồ sơ phúc khảo nào khớp với bộ lọc hiện tại."
                actionLabel="Xóa bộ lọc"
                onAction={() => {
                  setAppealSearch('');
                  setAppealStatusFilter('ALL');
                }}
              />
            ) : (
              <div className="space-y-3">
                {filteredAppeals.map((ap) => {
                  const isSelfMaker = session.user_id === ap.maker_id;
                  const alreadyApproved = ap.status !== 'PENDING_APPROVAL';
                  return (
                    <div key={ap.appeal_code} className="edu-inset space-y-3 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-bold text-[#2563EB]">
                            {ap.appeal_code}
                          </span>
                          <span className="font-bold text-[#0F172A]">
                            HS: {ap.student_name} ({ap.student_code}) · Lớp {ap.class_id}
                          </span>
                          {ap.status === 'APPROVED' ? (
                            <AppealUnlockCountdownBadge unlockExpiresAt={ap.unlock_expires_at} />
                          ) : ap.status === 'COMPLETED_EDIT' ? (
                            <StatusPill tone="primary">Đã sửa & khóa lại S3</StatusPill>
                          ) : (
                            <StatusPill tone="warning" dot>
                              Chờ Checker thẩm định
                            </StatusPill>
                          )}
                        </div>
                        <span className="font-mono text-xs text-[#64748B]">
                          Minh chứng: {ap.evidence_file_uri}
                        </span>
                      </div>

                      <div className="text-sm text-[#1E293B]">
                        Cột điểm: <b className="font-mono">{ap.score_component}</b> · Điểm cũ:{' '}
                        <b className="font-mono text-red-700 tabular-nums">
                          {ap.old_score.toFixed(1)}
                        </b>{' '}
                        → Điểm đề xuất:{' '}
                        <b className="font-mono text-emerald-700 tabular-nums">
                          {ap.proposed_new_score.toFixed(1)}
                        </b>{' '}
                        · Lý do: <i>{ap.reason}</i>
                      </div>

                      {isSelfMaker && ap.status === 'PENDING_APPROVAL' && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-[#FEF2F2] p-3 text-xs text-red-800">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                          <span>
                            <b>Chốt chặn SoD-02:</b> Tài khoản hiện tại (<b>{session.username}</b>) trùng với Người lập đơn (<code className="font-mono">maker_id</code>). Vui lòng chuyển sang tài khoản <b>Hiệu Trưởng (hieu_truong_01)</b> để phê duyệt.
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                        <div className="font-mono text-xs text-[#64748B]">
                          Maker: {ap.maker_username} ({ap.maker_s3_sig})
                          {ap.checker_s3_sig && ` · Checker S3: ${ap.checker_s3_sig}`}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isSubmitting || alreadyApproved}
                            onClick={() => onApproveAppealChecker(ap.appeal_code, true)}
                            className="inline-flex h-9 items-center rounded-lg border border-red-200 bg-[#FEF2F2] px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Kiểm thử Chặn Tự Duyệt (403 SoD-02)
                          </button>
                          <button
                            type="button"
                            disabled={isSelfMaker || alreadyApproved || isSubmitting}
                            onClick={() => onApproveAppealChecker(ap.appeal_code, false)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              {alreadyApproved
                                ? 'Đã phê duyệt'
                                : 'Phê duyệt & Mở khóa 24h (S3)'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 15. SCR-BRD-05 */}
        {activeScreen === 'SCR-BRD-05' && (
          <div className="edu-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Ký Số Điện Tử Bảng Điểm Khóa, Học Bạ & Văn Bằng Tốt Nghiệp (S3/HSM)
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setBrd05Tab('GRADE_SHEETS')}
                    className={`h-8 rounded-md px-3 font-semibold transition ${
                      brd05Tab === 'GRADE_SHEETS'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Bảng điểm Lớp-Môn
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrd05Tab('TRANSCRIPTS')}
                    className={`h-8 rounded-md px-3 font-semibold transition ${
                      brd05Tab === 'TRANSCRIPTS'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Học bạ & Văn bằng
                  </button>
                </div>
                {brd05Tab === 'TRANSCRIPTS' && (
                  <select
                    aria-label="Lọc loại văn bản ký số"
                    value={docTypeFilter}
                    onChange={(e) => setDocTypeFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Loại văn bản: Tất cả</option>
                    <option value="TRANSCRIPT">Học bạ điện tử cuối năm</option>
                    <option value="DIPLOMA">Giấy chứng nhận tốt nghiệp</option>
                  </select>
                )}
              </div>
            </div>

            {brd05Tab === 'GRADE_SHEETS' ? (
              <div className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-bold text-[#0F172A]">
                    GS-2026-HK1-12A2-MATH · Lớp 12A2 — Môn Toán học
                  </div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    Đã khóa bởi GV bộ môn (SIG-S3-HSM-998811) · Chờ Ban Giám hiệu ký chốt sổ chính thức.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onRequireStepUpS3('BOARD_FINAL_SIGN_SHEET_S3 (GS-2026-HK1-12A2-MATH)', () =>
                      onNotify(
                        'UC-BRD-07 · Đã ký số S3 chốt bảng điểm Lớp 12A2',
                        'Trạng thái chuyển sang BOARD_FINAL_SIGNED.'
                      )
                    )
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Ký số chốt bảng điểm (Soft-HSM S3)</span>
                </button>
              </div>
            ) : filteredTranscripts.length === 0 ? (
              <EmptyState
                title="Không có hồ sơ văn bằng trong mục này"
                description="Chọn lại bộ lọc loại văn bản để xem danh sách Học bạ điện tử."
                actionLabel="Xóa bộ lọc"
                onAction={() => setDocTypeFilter('ALL')}
              />
            ) : (
              <div className="space-y-3">
                {filteredTranscripts.map((hb) => (
                  <div
                    key={hb.serial}
                    className="edu-inset flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <div className="font-bold text-[#0F172A]">
                        {hb.serial} · {hb.student} · ĐTB:{' '}
                        <span className="font-mono text-emerald-700 tabular-nums">
                          {hb.gpa.toFixed(1)} ({hb.rank})
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[#64748B]">
                        SHA-256: {hb.sha256}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onRequireStepUpS3(`SIGN_TRANSCRIPT_S3 (${hb.serial})`, () =>
                          onNotify(
                            `UC-BRD-08 · Đã ký số S3 Học bạ ${hb.serial}`,
                            'Tệp PDF Học bạ đã nhúng chữ ký số PKI/Soft-HSM của Hiệu trưởng.'
                          )
                        )
                      }
                      className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
                        hb.signed
                          ? 'border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-slate-50'
                          : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                      }`}
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>
                        {hb.signed ? 'Đã ký số S3 (Xem / Ký lại)' : 'Ký số Soft-HSM (ACR = S3)'}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 16. SCR-BRD-06 */}
        {activeScreen === 'SCR-BRD-06' && (
          <div className="space-y-5">
            <div className="flex justify-end">
              <select
                aria-label="Lọc khu vực hiển thị"
                value={brd06SectionFilter}
                onChange={(e) =>
                  setBrd06SectionFilter(
                    e.target.value as 'ALL' | 'FINANCE' | 'ANNOUNCEMENTS' | 'MOET'
                  )
                }
                className="edu-input px-3 text-xs font-medium"
              >
                <option value="ALL">Phân mục hiển thị: Tất cả</option>
                <option value="FINANCE">1. Báo cáo Thu chi Học phí</option>
                <option value="ANNOUNCEMENTS">2. Thông báo & Chỉ đạo Phản ánh</option>
                <option value="MOET">3. Đồng bộ CSDL Ngành Bộ GD&ĐT</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {(brd06SectionFilter === 'ALL' || brd06SectionFilter === 'FINANCE') && (
                <div className="edu-card space-y-3 p-6">
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Báo Cáo Thu Chi Học Phí (UC-BRD-11)
                  </h2>
                  <div className="edu-inset space-y-2 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Tổng thu VNPAY / MoMo:</span>
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        5,24 Tỷ VNĐ (94.2%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Công nợ còn lại:</span>
                      <span className="font-mono font-bold text-amber-700 tabular-nums">
                        320 Triệu VNĐ (72 HS)
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {(brd06SectionFilter === 'ALL' || brd06SectionFilter === 'ANNOUNCEMENTS') && (
                <div className="edu-card space-y-3 p-6">
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Thông Báo & Phản Ánh (UC-BRD-12)
                  </h2>
                  <div className="edu-inset space-y-3 p-4 text-xs">
                    <div className="font-semibold text-[#0F172A]">
                      Phản ánh FDB-02: Bổ sung đèn chiếu sáng khu tự học thư viện tầng 2
                    </div>
                    <div className="text-[#64748B]">
                      Chỉ đạo: Giao Ban CSVC hoàn thành lắp đặt trước 30/11/2026.
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          'UC-BRD-12 · Đã ban hành thông báo toàn trường',
                          'Thông báo đã đồng bộ tới Web Portal, Mobile App & Zalo ZNS.'
                        )
                      }
                      className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3.5 font-semibold text-[#1E293B] hover:bg-slate-50"
                    >
                      Ban hành thông báo mới
                    </button>
                  </div>
                </div>
              )}

              {(brd06SectionFilter === 'ALL' || brd06SectionFilter === 'MOET') && (
                <div className="edu-card space-y-3 p-6">
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Liên Thông CSDL Ngành MOET (UC-BRD-14)
                  </h2>
                  <div className="edu-inset space-y-3 p-4 text-xs">
                    <div className="text-[#1E293B]">
                      Gói đồng bộ: Hồ sơ HS, Đội ngũ GV, Phổ điểm HK1 & Học bạ điện tử đã ký số S3.
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          'UC-BRD-14 · Đã đồng bộ gói XML/JSON lên CSDL Ngành Bộ GD&ĐT',
                          'MOET Response Code: 200_SYNC_OK · SHA-256 Verified.'
                        )
                      }
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Kiểm tra XML/JSON & Gửi liên thông MOET</span>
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

BoardWorkspace.displayName = 'BoardWorkspace';
