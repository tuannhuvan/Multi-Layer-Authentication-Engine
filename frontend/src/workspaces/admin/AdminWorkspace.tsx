import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  PRESET_ACCOUNTS,
  ScreenCode,
  UserSession,
  WormAuditEntry,
} from '../../services/api';
import { useCountdown } from '../../hooks/useCountdown';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { DEFAULT_PAGE_SIZE } from '../../constants/domainConstants';
import { EmptyState } from '../../components/common/StateFeedback';
import { StatusPill } from '../../components/common/StatusPill';
import { TablePagination } from '../../components/common/TablePagination';

interface AdminWorkspaceProps {
  activeScreen: ScreenCode;
  session: UserSession;
  wormLogs: WormAuditEntry[];
  wormChainValid?: boolean;
  isSubmitting?: boolean;
  onVerifyWormChain?: () => void;
  onRequireStepUpS3: (actionContext: string, onVerified: () => void) => void;
  onNotify: (title: string, detail: string) => void;
}

const ACADEMIC_YEARS_DATA = [
  {
    code: '2026-2027',
    semester: 'Học kỳ I',
    start_date: '05/09/2026',
    end_date: '15/01/2027',
    grade_entry_deadline: '31/12/2026 23:59:59',
    is_locked: false,
    status: 'ACTIVE',
  },
  {
    code: '2026-2027',
    semester: 'Học kỳ II',
    start_date: '18/01/2027',
    end_date: '25/05/2027',
    grade_entry_deadline: '20/05/2027 23:59:59',
    is_locked: false,
    status: 'UPCOMING',
  },
  {
    code: '2025-2026',
    semester: 'Cả năm (HK I & HK II)',
    start_date: '05/09/2025',
    end_date: '25/05/2026',
    grade_entry_deadline: '20/05/2026 23:59:59',
    is_locked: true,
    status: 'ARCHIVED_LOCKED',
  },
];

const CLASSES_DATA = [
  { class_code: '12A1', grade_level: 'K12', room: 'P.301', max_cap: 45, homeroom: 'TS. Nguyễn Văn Minh', assigned: true },
  { class_code: '12A2', grade_level: 'K12', room: 'P.302', max_cap: 45, homeroom: 'ThS. Lê Thị Lan', assigned: true },
  { class_code: '11A1', grade_level: 'K11', room: 'P.201', max_cap: 45, homeroom: 'ThS. Hoàng Văn Sơn', assigned: true },
  { class_code: '10A1', grade_level: 'K10', room: 'P.101', max_cap: 45, homeroom: 'Chưa gán GVCN', assigned: false },
];

const SUBJECTS_DATA = [
  { code: 'MOET-TOAN', name: 'Toán học', numeric: true, w1: 1.0, w2: 2.0 },
  { code: 'MOET-VAN', name: 'Ngữ văn', numeric: true, w1: 1.0, w2: 2.0 },
  { code: 'MOET-ANH', name: 'Tiếng Anh', numeric: true, w1: 1.0, w2: 2.0 },
  { code: 'MOET-GDTC', name: 'Giáo dục thể chất', numeric: false, w1: 1.0, w2: 1.0 },
];

const BATCH_JOBS_DATA = [
  {
    job_id: 'JOB-IMP-2026-01',
    type: 'IMPORT_STUDENTS',
    uri: 's3://authshield-batch/imports/DS_HocSinh_K10_2026.xlsx',
    records: '450/450',
    status: 'COMPLETED',
  },
  {
    job_id: 'JOB-PRM-2026-02',
    type: 'CLASS_PROMOTION',
    uri: 's3://authshield-batch/promotions/LuanChuyen_2026_2027.json',
    records: '788/790',
    status: 'COMPLETED',
  },
];

/**
 * PHÂN KHU 1: ADMIN WORKSPACE (6 TRANG)
 * Ràng buộc SoD-01: Quản trị viên cách ly hoàn toàn khỏi dữ liệu điểm số học sinh.
 */
export const AdminWorkspace: React.FC<AdminWorkspaceProps> = React.memo(
  ({
    activeScreen,
    wormLogs,
    wormChainValid = true,
    isSubmitting = false,
    onVerifyWormChain,
    onRequireStepUpS3,
    onNotify,
  }) => {
    // Live deadline countdown for SCR-ADM-01 (14d 6h 42m = 1,233,720s live ticking)
    const semesterDeadlineTimer = useCountdown({
      durationSeconds: 14 * 86400 + 6 * 3600 + 42 * 60,
      active: activeScreen === 'SCR-ADM-01',
    });

    // SCR-ADM-01 filters
    const [yearStatusFilter, setYearStatusFilter] = useState<
      'ALL' | 'ACTIVE' | 'UPCOMING' | 'ARCHIVED_LOCKED'
    >('ALL');
    const [yearSearch, setYearSearch] = useState('');

    // SCR-ADM-02 tabs & filters
    const [adm02Tab, setAdm02Tab] = useState<'CLASSES' | 'SUBJECTS' | 'GRADING'>('CLASSES');
    const [gradeLevelFilter, setGradeLevelFilter] = useState<'ALL' | 'K10' | 'K11' | 'K12'>('ALL');
    const [homeroomFilter, setHomeroomFilter] = useState<'ALL' | 'ASSIGNED' | 'UNASSIGNED'>('ALL');
    const [subjectTypeFilter, setSubjectTypeFilter] = useState<'ALL' | 'NUMERIC' | 'PASS_FAIL'>('ALL');

    // SCR-ADM-03 filters & drawer
    const [userSearch, setUserSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('ALL');
    const [dualRoleFilter, setDualRoleFilter] = useState<'ALL' | 'DUAL' | 'SINGLE'>('ALL');
    const [teacherTypeFilter, setTeacherTypeFilter] = useState<'ALL' | 'REGULAR' | 'VISITING'>('ALL');
    const [accountStatusFilter, setAccountStatusFilter] = useState<'ALL' | 'ACTIVE' | 'TEMP_LOCKED'>('ALL');
    const [editingUser, setEditingUser] = useState<UserSession | null>(null);

    // SCR-ADM-04 filters
    const [jobTypeFilter, setJobTypeFilter] = useState<string>('ALL');
    const [jobStatusFilter, setJobStatusFilter] = useState<string>('ALL');

    // SCR-ADM-05 filters
    const [dbVaultFilter, setDbVaultFilter] = useState<'ALL' | 'auth_db' | 'school_db' | 'worm_audit_db'>('ALL');

    // SCR-ADM-06 tabs, filters & drawer
    const [adm06Tab, setAdm06Tab] = useState<'WORM_AUDIT' | 'INTEGRATIONS'>('WORM_AUDIT');
    const [wormSubFilter, setWormSubFilter] = useState<string>('ALL');
    const [wormAcrFilter, setWormAcrFilter] = useState<string>('ALL');
    const [wormSearch, setWormSearch] = useState<string>('');
    const [wormPage, setWormPage] = useState<number>(1);
    const [usersPage, setUsersPage] = useState<number>(1);
    const [selectedWormLog, setSelectedWormLog] = useState<WormAuditEntry | null>(null);

    const debouncedYearSearch = useDebouncedValue(yearSearch, 200);
    const debouncedUserSearch = useDebouncedValue(userSearch, 200);
    const debouncedWormSearch = useDebouncedValue(wormSearch, 200);

    const academicYears = useMemo(() => {
      if (activeScreen !== 'SCR-ADM-01') return [];
      const q = debouncedYearSearch.trim().toLowerCase();
      return ACADEMIC_YEARS_DATA.filter((y) => {
        if (yearStatusFilter !== 'ALL' && y.status !== yearStatusFilter) return false;
        if (q && !`${y.code} ${y.semester}`.toLowerCase().includes(q)) return false;
        return true;
      });
    }, [activeScreen, yearStatusFilter, debouncedYearSearch]);

    const classesList = useMemo(() => {
      if (activeScreen !== 'SCR-ADM-02' || adm02Tab !== 'CLASSES') return [];
      return CLASSES_DATA.filter((c) => {
        if (gradeLevelFilter !== 'ALL' && c.grade_level !== gradeLevelFilter) return false;
        if (homeroomFilter === 'ASSIGNED' && !c.assigned) return false;
        if (homeroomFilter === 'UNASSIGNED' && c.assigned) return false;
        return true;
      });
    }, [activeScreen, adm02Tab, gradeLevelFilter, homeroomFilter]);

    const subjectsList = useMemo(() => {
      if (activeScreen !== 'SCR-ADM-02' || adm02Tab !== 'SUBJECTS') return [];
      return SUBJECTS_DATA.filter((s) => {
        if (subjectTypeFilter === 'NUMERIC' && !s.numeric) return false;
        if (subjectTypeFilter === 'PASS_FAIL' && s.numeric) return false;
        return true;
      });
    }, [activeScreen, adm02Tab, subjectTypeFilter]);

    const usersList = useMemo(() => {
      if (activeScreen !== 'SCR-ADM-03') return [];
      const q = debouncedUserSearch.trim().toLowerCase();
      return Object.values(PRESET_ACCOUNTS).filter((u) => {
        if (roleFilter !== 'ALL' && !u.roles.includes(roleFilter)) return false;
        if (dualRoleFilter === 'DUAL' && u.roles.length < 2) return false;
        if (dualRoleFilter === 'SINGLE' && u.roles.length >= 2) return false;
        if (teacherTypeFilter !== 'ALL' && u.teacher_type !== teacherTypeFilter) return false;
        if (accountStatusFilter !== 'ALL' && u.account_status !== accountStatusFilter) return false;
        if (
          q &&
          !`${u.username} ${u.full_name} ${u.email} ${u.vneid_identifier}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      });
    }, [
      activeScreen,
      roleFilter,
      dualRoleFilter,
      teacherTypeFilter,
      accountStatusFilter,
      debouncedUserSearch,
    ]);

    const pagedUsers = useMemo(() => {
      const start = (usersPage - 1) * DEFAULT_PAGE_SIZE;
      return usersList.slice(start, start + DEFAULT_PAGE_SIZE);
    }, [usersList, usersPage]);

    const filteredBatchJobs = useMemo(() => {
      if (activeScreen !== 'SCR-ADM-04') return [];
      return BATCH_JOBS_DATA.filter((j) => {
        if (jobTypeFilter !== 'ALL' && j.type !== jobTypeFilter) return false;
        if (jobStatusFilter !== 'ALL' && j.status !== jobStatusFilter) return false;
        return true;
      });
    }, [activeScreen, jobTypeFilter, jobStatusFilter]);

    const filteredWormLogs = useMemo(() => {
      if (activeScreen !== 'SCR-ADM-06' || adm06Tab !== 'WORM_AUDIT') return [];
      const q = debouncedWormSearch.trim().toLowerCase();
      return wormLogs.filter((l) => {
        if (wormSubFilter !== 'ALL' && l.subsystem_code !== wormSubFilter) return false;
        if (wormAcrFilter !== 'ALL' && l.acr_level !== wormAcrFilter) return false;
        if (
          q &&
          !`${l.use_case_code} ${l.action_type} ${l.target_record_id} ${l.entry_hmac_hash}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      });
    }, [activeScreen, adm06Tab, wormLogs, wormSubFilter, wormAcrFilter, debouncedWormSearch]);

    const pagedWormLogs = useMemo(() => {
      const start = (wormPage - 1) * DEFAULT_PAGE_SIZE;
      return filteredWormLogs.slice(start, start + DEFAULT_PAGE_SIZE);
    }, [filteredWormLogs, wormPage]);

    return (
      <div className="space-y-6 text-sm">
        {/* SoD-01 Compliance Notice Banner */}
        <div className="edu-card px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="primary" dot>
                PHÂN KHU 1 · ADMIN WORKSPACE ({activeScreen})
              </StatusPill>
              <span className="text-[#1E293B]">
                <b>Ràng buộc SoD-01:</b> Quản trị viên hệ thống bị cách ly hoàn toàn khỏi dữ liệu điểm số (Không có quyền xem, nhập, sửa hoặc xóa điểm học sinh).
              </span>
            </div>
            <StatusPill tone="success">SoD-01 & SoD-03 Enforced</StatusPill>
          </div>
        </div>

        {/* 5. SCR-ADM-01 */}
        {activeScreen === 'SCR-ADM-01' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Năm học hiện hành</div>
                <div className="mt-1 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                  2026–2027 (ACTIVE)
                </div>
                <div className="mt-1 text-xs font-medium text-emerald-700">
                  Học kỳ I đang mở sổ nhập điểm
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Đồng hồ đếm ngược khóa sổ HK I
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                  {semesterDeadlineTimer.formattedDaysHms}
                </div>
                <div className="mt-1 text-xs text-[#64748B]">Hạn chót: 31/12/2026 23:59:59</div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Cơ chế bảo vệ mốc khóa sổ</div>
                <div className="mt-1 text-base font-bold text-[#2563EB]">
                  Yêu cầu ACR = S2 + Ghi vết WORM
                </div>
                <div className="mt-1 font-mono text-xs text-[#64748B]">
                  academic_years, semesters
                </div>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Danh Sách Năm Học, Học Kỳ & Mốc Khóa Sổ
                </h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    aria-label="Tìm kiếm mã năm học"
                    value={yearSearch}
                    onChange={(e) => setYearSearch(e.target.value)}
                    placeholder="Tìm năm học (2026-2027)..."
                    className="edu-input px-3 text-xs"
                  />
                  <select
                    aria-label="Lọc trạng thái năm học"
                    value={yearStatusFilter}
                    onChange={(e) =>
                      setYearStatusFilter(
                        e.target.value as 'ALL' | 'ACTIVE' | 'UPCOMING' | 'ARCHIVED_LOCKED'
                      )
                    }
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Trạng thái: Tất cả</option>
                    <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
                    <option value="UPCOMING">Sắp tới (UPCOMING)</option>
                    <option value="ARCHIVED_LOCKED">Đã khóa lưu trữ (ARCHIVED)</option>
                  </select>
                </div>
              </div>

              {academicYears.length === 0 ? (
                <EmptyState
                  title="Không tìm thấy năm học phù hợp"
                  description="Thử xóa từ khóa hoặc đặt lại bộ lọc trạng thái năm học."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => {
                    setYearSearch('');
                    setYearStatusFilter('ALL');
                  }}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                      <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                        <th className="px-3 py-3">Mã năm học</th>
                        <th className="px-3 py-3">Học kỳ</th>
                        <th className="px-3 py-3 text-right">Ngày bắt đầu</th>
                        <th className="px-3 py-3 text-right">Ngày kết thúc</th>
                        <th className="px-3 py-3 text-right">Thời hạn khóa sổ</th>
                        <th className="px-3 py-3 text-center">Trạng thái</th>
                        <th className="px-3 py-3 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {academicYears.map((y, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                            {y.code}
                          </td>
                          <td className="px-3 py-3 font-semibold text-[#0F172A]">{y.semester}</td>
                          <td className="px-3 py-3 text-right font-mono text-xs text-[#1E293B] tabular-nums">
                            {y.start_date}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs text-[#1E293B] tabular-nums">
                            {y.end_date}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs font-semibold text-amber-700 tabular-nums">
                            {y.grade_entry_deadline}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusPill
                              tone={
                                y.status === 'ACTIVE'
                                  ? 'success'
                                  : y.status === 'UPCOMING'
                                    ? 'primary'
                                    : 'neutral'
                              }
                            >
                              {y.status}
                            </StatusPill>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                onNotify(
                                  'UC-ADM-04 · Đã cập nhật mốc khóa sổ học kỳ (ACR = S2)',
                                  `Đã cập nhật hạn khóa sổ cho ${y.code} (${y.semester}) và ghi vết vào WORM Audit.`
                                )
                              }
                              className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] transition hover:bg-slate-50"
                            >
                              Cập nhật mốc khóa sổ
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 6. SCR-ADM-02 */}
        {activeScreen === 'SCR-ADM-02' && (
          <div className="edu-card space-y-5 p-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Thiết Lập Khối Lớp, Môn Học Chuẩn MOET & Quy Chế Tính Điểm
                </h2>
                <p className="text-xs text-[#64748B]">
                  Bảng dữ liệu:{' '}
                  <code className="font-mono">grade_levels, classes, subjects, grading_policies</code>
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setAdm02Tab('CLASSES')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    adm02Tab === 'CLASSES'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Khối & Lớp học
                </button>
                <button
                  type="button"
                  onClick={() => setAdm02Tab('SUBJECTS')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    adm02Tab === 'SUBJECTS'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Môn học MOET
                </button>
                <button
                  type="button"
                  onClick={() => setAdm02Tab('GRADING')}
                  className={`h-8 rounded-md px-3 font-semibold transition ${
                    adm02Tab === 'GRADING'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Công thức BR-031
                </button>
              </div>
            </div>

            {adm02Tab === 'CLASSES' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Lọc theo khối lớp"
                    value={gradeLevelFilter}
                    onChange={(e) =>
                      setGradeLevelFilter(e.target.value as 'ALL' | 'K10' | 'K11' | 'K12')
                    }
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Khối lớp: Tất cả</option>
                    <option value="K10">Khối 10</option>
                    <option value="K11">Khối 11</option>
                    <option value="K12">Khối 12</option>
                  </select>
                  <select
                    aria-label="Lọc trạng thái GV chủ nhiệm"
                    value={homeroomFilter}
                    onChange={(e) =>
                      setHomeroomFilter(e.target.value as 'ALL' | 'ASSIGNED' | 'UNASSIGNED')
                    }
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">GV Chủ nhiệm: Tất cả</option>
                    <option value="ASSIGNED">Đã có GVCN</option>
                    <option value="UNASSIGNED">Chưa gán GVCN</option>
                  </select>
                </div>

                {classesList.length === 0 ? (
                  <EmptyState
                    title="Không có lớp học khớp bộ lọc"
                    description="Thử đặt lại bộ lọc khối lớp và trạng thái phân công GV Chủ nhiệm."
                    actionLabel="Xóa bộ lọc"
                    onAction={() => {
                      setGradeLevelFilter('ALL');
                      setHomeroomFilter('ALL');
                    }}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                        <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          <th className="px-3 py-3">Mã lớp</th>
                          <th className="px-3 py-3">Khối</th>
                          <th className="px-3 py-3">Phòng học</th>
                          <th className="px-3 py-3 text-right">Sĩ số tối đa</th>
                          <th className="px-3 py-3">Giáo viên Chủ nhiệm</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {classesList.map((c) => (
                          <tr key={c.class_code} className="hover:bg-slate-50">
                            <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                              {c.class_code}
                            </td>
                            <td className="px-3 py-3 text-[#0F172A]">{c.grade_level}</td>
                            <td className="px-3 py-3 text-[#1E293B]">{c.room}</td>
                            <td className="px-3 py-3 text-right font-mono text-[#1E293B] tabular-nums">
                              {c.max_cap} HS
                            </td>
                            <td className="px-3 py-3 font-medium text-[#0F172A]">
                              {c.assigned ? (
                                <span className="text-emerald-700">{c.homeroom}</span>
                              ) : (
                                <StatusPill tone="warning">{c.homeroom}</StatusPill>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {adm02Tab === 'SUBJECTS' && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <select
                    aria-label="Lọc hình thức chấm điểm"
                    value={subjectTypeFilter}
                    onChange={(e) =>
                      setSubjectTypeFilter(e.target.value as 'ALL' | 'NUMERIC' | 'PASS_FAIL')
                    }
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Hình thức chấm: Tất cả</option>
                    <option value="NUMERIC">Chấm điểm số (0.0 – 10.0)</option>
                    <option value="PASS_FAIL">Đánh giá Đạt / Chưa đạt</option>
                  </select>
                </div>

                {subjectsList.length === 0 ? (
                  <EmptyState
                    title="Không có môn học khớp bộ lọc"
                    description="Đặt lại bộ lọc hình thức đánh giá để xem toàn bộ môn học."
                    actionLabel="Xóa bộ lọc"
                    onAction={() => setSubjectTypeFilter('ALL')}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                        <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          <th className="px-3 py-3">Mã môn Bộ GD&ĐT</th>
                          <th className="px-3 py-3">Tên môn học</th>
                          <th className="px-3 py-3">Hình thức đánh giá</th>
                          <th className="px-3 py-3 text-right">Hệ số HK I / HK II</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {subjectsList.map((s) => (
                          <tr key={s.code} className="hover:bg-slate-50">
                            <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                              {s.code}
                            </td>
                            <td className="px-3 py-3 font-semibold text-[#0F172A]">{s.name}</td>
                            <td className="px-3 py-3 text-[#1E293B]">
                              {s.numeric ? 'Chấm điểm số (0.0 – 10.0)' : 'Nhận xét Đạt / Chưa đạt'}
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-semibold text-[#1E293B] tabular-nums">
                              {s.w1.toFixed(1)} / {s.w2.toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {adm02Tab === 'GRADING' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="edu-inset p-4">
                  <div className="text-xs font-medium text-[#64748B]">
                    Hệ số điểm Miệng (TX1) & 15 Phút (TX2)
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#2563EB] tabular-nums">
                    Hệ số 1 · Hệ số 1
                  </div>
                </div>
                <div className="edu-inset p-4">
                  <div className="text-xs font-medium text-[#64748B]">
                    Hệ số Giữa kỳ (GK) & Cuối kỳ (CK)
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    Hệ số 2 · Hệ số 3
                  </div>
                </div>
                <div className="edu-inset p-4">
                  <div className="text-xs font-medium text-[#64748B]">
                    Quy tắc điểm liệt thành phần & Phạt muộn
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-700 tabular-nums">
                    Xét minScore · Phạt muộn -10%
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. SCR-ADM-03 */}
        {activeScreen === 'SCR-ADM-03' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Tổng số Tài khoản SSO</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                  1.325
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Đang Khóa lũy tiến (TEMP_LOCKED)
                </div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-red-700 tabular-nums">
                  2
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Tài khoản Kiêm nhiệm (Dual-Role)
                </div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-[#2563EB] tabular-nums">
                  14
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">GV Thỉnh giảng có hạn HĐ</div>
                <div className="mt-1 text-right font-mono text-2xl font-bold text-amber-700 tabular-nums">
                  8
                </div>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Quản Trị Tài Khoản, Mở Khóa Lũy Tiến & Gán Vai Trò Kiêm Nhiệm (ACR = S3)
              </h2>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  aria-label="Tìm kiếm tài khoản"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Tìm Username, Họ tên, VNeID..."
                  className="edu-input px-3 text-xs"
                />
                <select
                  aria-label="Lọc theo vai trò"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Vai trò: Tất cả</option>
                  <option value="ROLE_ADMIN">ROLE_ADMIN</option>
                  <option value="ROLE_BOARD">ROLE_BOARD</option>
                  <option value="ROLE_TEACHER">ROLE_TEACHER</option>
                  <option value="ROLE_STUDENT">ROLE_STUDENT</option>
                  <option value="ROLE_PARENT">ROLE_PARENT</option>
                </select>
                <select
                  aria-label="Lọc chế độ kiêm nhiệm"
                  value={dualRoleFilter}
                  onChange={(e) => setDualRoleFilter(e.target.value as 'ALL' | 'DUAL' | 'SINGLE')}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Kiêm nhiệm: Tất cả</option>
                  <option value="DUAL">Kiêm nhiệm (&gt;= 2 Roles)</option>
                  <option value="SINGLE">Đơn vai trò</option>
                </select>
                <select
                  aria-label="Lọc loại hình giáo viên"
                  value={teacherTypeFilter}
                  onChange={(e) =>
                    setTeacherTypeFilter(e.target.value as 'ALL' | 'REGULAR' | 'VISITING')
                  }
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Loại GV: Tất cả</option>
                  <option value="REGULAR">GV Cơ hữu</option>
                  <option value="VISITING">GV Thỉnh giảng</option>
                </select>
                <select
                  aria-label="Lọc trạng thái tài khoản"
                  value={accountStatusFilter}
                  onChange={(e) =>
                    setAccountStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'TEMP_LOCKED')
                  }
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="ACTIVE">Hoạt động (ACTIVE)</option>
                  <option value="TEMP_LOCKED">Đang khóa (TEMP_LOCKED)</option>
                </select>
              </div>

              {usersList.length === 0 ? (
                <EmptyState
                  title="Không có tài khoản khớp điều kiện lọc"
                  description="Đặt lại 5 bộ lọc tìm kiếm để hiển thị toàn bộ danh sách tài khoản."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => {
                    setUserSearch('');
                    setRoleFilter('ALL');
                    setDualRoleFilter('ALL');
                    setTeacherTypeFilter('ALL');
                    setAccountStatusFilter('ALL');
                  }}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                      <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                        <th className="px-3 py-3">Username / VNeID</th>
                        <th className="px-3 py-3">Họ và tên</th>
                        <th className="px-3 py-3">Vai trò được cấp</th>
                        <th className="px-3 py-3">Loại GV & Hạn HĐ</th>
                        <th className="px-3 py-3 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {pagedUsers.map((u) => (
                        <tr key={u.username} className="hover:bg-slate-50">
                          <td className="px-3 py-3">
                            <div className="font-mono font-semibold text-[#2563EB]">
                              {u.username}
                            </div>
                            <div className="font-mono text-xs text-[#64748B]">
                              {u.vneid_identifier}
                            </div>
                          </td>
                          <td className="px-3 py-3 font-semibold text-[#0F172A]">{u.full_name}</td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              {u.roles.map((r) => (
                                <StatusPill key={r} tone="primary" className="font-mono text-[11px]">
                                  {r}
                                </StatusPill>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs text-[#1E293B]">
                            {u.teacher_type === 'VISITING'
                              ? `Thỉnh giảng (đến ${u.contract_end_date})`
                              : u.teacher_type === 'REGULAR'
                                ? 'GV Cơ hữu'
                                : '—'}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <div className="inline-flex flex-wrap justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingUser(u)}
                                className="inline-flex h-8 items-center rounded-lg bg-[#2563EB] px-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                              >
                                Gán Role (S3)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onNotify(
                                    `UC-ADM-06 · Đã mở khóa lũy tiến cho ${u.username}`,
                                    'Đã đặt lại failed_login_count = 0 và locked_until = NULL.'
                                  )
                                }
                                className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                              >
                                Mở khóa
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onNotify(
                                    `UC-ADM-07 · Đã cấp mật khẩu tạm cho ${u.username}`,
                                    'Đã bật cờ users.must_change_password = TRUE.'
                                  )
                                }
                                className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                              >
                                Cấp MK tạm
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <TablePagination
                    currentPage={usersPage}
                    totalItems={usersList.length}
                    pageSize={DEFAULT_PAGE_SIZE}
                    onPageChange={setUsersPage}
                  />
                </div>
              )}

              {editingUser && (
                <div className="edu-inset space-y-3 border-blue-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0F172A]">
                      Cấu hình Vai trò & Kiêm nhiệm (UC-ADM-08): {editingUser.full_name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      aria-label="Đóng khung cấu hình"
                      className="rounded-lg p-1 text-[#64748B] hover:bg-slate-200 hover:text-[#0F172A]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Tích chọn các vai trò gốc (không sinh role rác). Khi lưu phân quyền, bắt buộc xác thực chữ ký <b>Step-Up S3</b>.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {['ROLE_ADMIN', 'ROLE_BOARD', 'ROLE_TEACHER', 'ROLE_STUDENT'].map((r) => (
                      <label
                        key={r}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                      >
                        <input type="checkbox" defaultChecked={editingUser.roles.includes(r)} />
                        <span className="font-mono">{r}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onRequireStepUpS3(`ASSIGN_ROLE_S3 (${editingUser.username})`, () => {
                          setEditingUser(null);
                          onNotify(
                            `UC-ADM-08 · Đã ký số S3 lưu phân quyền cho ${editingUser.username}`,
                            'Đã lưu chữ ký assigned_s3_sig vào bảng user_roles và ghi vết WORM.'
                          );
                        })
                      }
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>Ký số Step-Up S3 & Lưu phân quyền</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 8. SCR-ADM-04 */}
        {activeScreen === 'SCR-ADM-04' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="edu-card space-y-4 p-6">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Nhập Dữ Liệu Hàng Loạt Từ Excel (UC-ADM-09)
                </h2>
                <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-center">
                  <FileSpreadsheet className="mx-auto h-7 w-7 text-[#2563EB]" />
                  <div className="mt-2 text-sm font-semibold text-[#0F172A]">
                    Tải lên tệp .xlsx (Hồ sơ Học sinh, Giáo viên, Thời khóa biểu)
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Tự động băm SHA-256 tệp nguồn và kiểm tra Validation Preview trước khi ghi vào CSDL.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onNotify(
                          'UC-ADM-09 · Đã kiểm tra Validation Preview tệp Excel',
                          '450/450 bản ghi hợp lệ · SHA-256: 8a9b1c2d3e4f5a6b...'
                        )
                      }
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Tải lên & Kiểm tra Validation</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onNotify('Biểu mẫu Excel chuẩn', 'Đã tải xuống tệp mẫu DS_HocSinh_MOET_2026.xlsx.')
                      }
                      className="inline-flex h-10 items-center rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                    >
                      Tải tệp mẫu chuẩn
                    </button>
                  </div>
                </div>
              </div>

              <div className="edu-card space-y-4 p-6">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Tự Động Xếp Lớp & Luân Chuyển Năm Học (UC-ADM-10)
                </h2>
                <div className="edu-inset space-y-4 p-4">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="font-medium text-[#64748B]">Năm học nguồn</span>
                      <div className="mt-1 rounded-lg border border-[#E2E8F0] bg-white p-2.5 font-mono font-semibold text-[#0F172A]">
                        2025 – 2026
                      </div>
                    </div>
                    <div>
                      <span className="font-medium text-[#64748B]">Năm học đích</span>
                      <div className="mt-1 rounded-lg border border-[#E2E8F0] bg-white p-2.5 font-mono font-semibold text-emerald-700">
                        2026 – 2027
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        'UC-ADM-10 · Hoàn tất xếp lớp & luân chuyển năm học',
                        '788 Học sinh đủ điều kiện lên lớp (PROMOTED), 2 Học sinh ở lại lớp (RETAINED).'
                      )
                    }
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] transition hover:bg-slate-50"
                  >
                    <RefreshCw className="h-4 w-4 text-[#2563EB]" />
                    <span>Thực thi xét lên lớp tự động (PROMOTED / RETAINED)</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Lịch Sử Tiến Trình Hàng Loạt (batch_import_export_jobs)
                </h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Lọc loại tiến trình"
                    value={jobTypeFilter}
                    onChange={(e) => setJobTypeFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Loại tiến trình: Tất cả</option>
                    <option value="IMPORT_STUDENTS">Nhập Học sinh</option>
                    <option value="CLASS_PROMOTION">Xếp lớp & Luân chuyển</option>
                  </select>
                  <select
                    aria-label="Lọc trạng thái tiến trình"
                    value={jobStatusFilter}
                    onChange={(e) => setJobStatusFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Trạng thái: Tất cả</option>
                    <option value="COMPLETED">Thành công (COMPLETED)</option>
                    <option value="FAILED">Thất bại (FAILED)</option>
                  </select>
                </div>
              </div>

              {filteredBatchJobs.length === 0 ? (
                <EmptyState
                  title="Không có tiến trình nào khớp bộ lọc"
                  description="Đặt lại bộ lọc loại tiến trình hoặc trạng thái để xem lịch sử."
                  actionLabel="Xóa bộ lọc"
                  onAction={() => {
                    setJobTypeFilter('ALL');
                    setJobStatusFilter('ALL');
                  }}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                      <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                        <th className="px-3 py-3">Mã Job</th>
                        <th className="px-3 py-3">Loại tác vụ</th>
                        <th className="px-3 py-3">Đường dẫn MinIO/S3</th>
                        <th className="px-3 py-3 text-right">Bản ghi</th>
                        <th className="px-3 py-3 text-center">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredBatchJobs.map((j) => (
                        <tr key={j.job_id} className="hover:bg-slate-50">
                          <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                            {j.job_id}
                          </td>
                          <td className="px-3 py-3 font-mono text-xs text-[#1E293B]">{j.type}</td>
                          <td className="px-3 py-3 font-mono text-xs text-[#64748B]">{j.uri}</td>
                          <td className="px-3 py-3 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                            {j.records}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusPill tone="success">{j.status}</StatusPill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 9. SCR-ADM-05 */}
        {activeScreen === 'SCR-ADM-05' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">CSDL Định danh (auth_db)</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  ONLINE · 84.2 MB
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">CSDL Học vụ (school_db)</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  ONLINE · 295.0 MB
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">
                  Kho Nhật ký WORM (worm_audit_db)
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                  LOCKED · 49.3 MB
                </div>
              </div>
              <div className="edu-card p-4">
                <div className="text-xs font-medium text-[#64748B]">Redis Cluster & MinIO</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#2563EB] tabular-nums">
                  HA ACTIVE (&lt;=30s)
                </div>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Sao Lưu Định Kỳ & Phục Hồi CSDL (UC-ADM-11)
                </h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Chọn kho CSDL"
                    value={dbVaultFilter}
                    onChange={(e) =>
                      setDbVaultFilter(
                        e.target.value as 'ALL' | 'auth_db' | 'school_db' | 'worm_audit_db'
                      )
                    }
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Kho CSDL: Tất cả</option>
                    <option value="auth_db">auth_db</option>
                    <option value="school_db">school_db</option>
                    <option value="worm_audit_db">worm_audit_db</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onNotify(
                        'UC-ADM-11 · Đã khởi tạo bản sao lưu mới (ACR = S2)',
                        'Bản sao lưu đã đẩy lên kho lưu trữ độc lập kèm mã băm SHA-256.'
                      )
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tạo bản sao lưu (S2)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequireStepUpS3('DB_RESTORE_S3 (UC-ADM-11)', () =>
                        onNotify(
                          'UC-ADM-11 · Đã xác thực S3 và kiểm chứng phục hồi CSDL',
                          'Mã băm SHA-256 bản sao lưu khớp 100%.'
                        )
                      )
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                  >
                    <Database className="h-4 w-4 text-[#2563EB]" />
                    <span>Phục hồi CSDL (Step-Up S3)</span>
                  </button>
                </div>
              </div>

              <div className="edu-inset p-4 font-mono text-xs text-[#1E293B]">
                <div>
                  <b>JOB-BAK-2026-03</b> · Daily Auto Full Backup ({dbVaultFilter}) · 428.5 MB · 25/11/2026 02:00:00 UTC
                </div>
                <div className="mt-1 text-emerald-700">
                  URI: s3://authshield-dr-vault/backups/full_backup_20261125.dump.enc · SHA-256: 7f6e5d4c3b2a19081726354453627180...
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 10. SCR-ADM-06 */}
        {activeScreen === 'SCR-ADM-06' && (
          <div className="edu-card space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Kho Nhật Ký Kiểm Toán Bất Biến WORM (SoD-03 Read-Only) & Cổng Ngoại Vi
              </h2>
              <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setAdm06Tab('WORM_AUDIT')}
                  className={`h-8 rounded-md px-3.5 font-semibold transition ${
                    adm06Tab === 'WORM_AUDIT'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Nhật ký WORM (UC-ADM-13)
                </button>
                <button
                  type="button"
                  onClick={() => setAdm06Tab('INTEGRATIONS')}
                  className={`h-8 rounded-md px-3.5 font-semibold transition ${
                    adm06Tab === 'INTEGRATIONS'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Cổng Ngoại vi (UC-ADM-14..16)
                </button>
              </div>
            </div>

            {adm06Tab === 'WORM_AUDIT' ? (
              <div className="space-y-4">
                {/* Live Server HMAC-SHA256 Chain Verifier Bar (No Fake UX!) */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs ${
                    wormChainValid
                      ? 'border-emerald-200 bg-[#F0FDF4] text-emerald-900'
                      : 'border-red-200 bg-[#FEF2F2] text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {wormChainValid ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 shrink-0 text-[#DC2626]" />
                    )}
                    <span>
                      {wormChainValid
                        ? `Chuỗi băm HMAC-SHA256 Canonical JSON nguyên vẹn (${wormLogs.length} bản ghi liên kết)`
                        : 'Cảnh báo: Phát hiện bất thường chữ ký trong chuỗi băm WORM!'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      if (onVerifyWormChain) {
                        onVerifyWormChain();
                      }
                    }}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <SearchCheck className="h-3.5 w-3.5" />
                    )}
                    <span>Kiểm chứng chuỗi băm từ Máy chủ</span>
                  </button>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    aria-label="Lọc theo phân hệ"
                    value={wormSubFilter}
                    onChange={(e) => setWormSubFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Phân hệ: Tất cả</option>
                    <option value="PH1_AUTH">PH1_AUTH (Xác thực & Switcher)</option>
                    <option value="PH2_ADMIN">PH2_ADMIN (Quản trị)</option>
                    <option value="PH3_TEACHING">PH3_TEACHING (Giảng dạy & Anti-IDOR)</option>
                    <option value="PH4_EXAM">PH4_EXAM (Ký điểm S3 & Maker-Checker)</option>
                    <option value="PH5_LMS_FIN">PH5_LMS_FIN (LMS & Học phí)</option>
                  </select>
                  <select
                    aria-label="Lọc theo cấp độ ACR"
                    value={wormAcrFilter}
                    onChange={(e) => setWormAcrFilter(e.target.value)}
                    className="edu-input px-3 text-xs font-medium"
                  >
                    <option value="ALL">Cấp độ xác thực: Tất cả</option>
                    <option value="S1">ACR = S1</option>
                    <option value="S2">ACR = S2</option>
                    <option value="S3">ACR = S3 (Ký số)</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Tìm kiếm nhật ký WORM"
                    value={wormSearch}
                    onChange={(e) => setWormSearch(e.target.value)}
                    placeholder="Tìm Mã UC, Action, Record ID, HMAC..."
                    className="edu-input px-3 text-xs"
                  />
                </div>

                {filteredWormLogs.length === 0 ? (
                  <EmptyState
                    title="Không tìm thấy bản ghi WORM Audit"
                    description="Không có nhật ký kiểm toán nào khớp với điều kiện lọc hiện tại."
                    actionLabel="Xóa bộ lọc"
                    onAction={() => {
                      setWormSubFilter('ALL');
                      setWormAcrFilter('ALL');
                      setWormSearch('');
                    }}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                        <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          <th className="px-3 py-3 text-right">#ID</th>
                          <th className="px-3 py-3">Use Case / Action</th>
                          <th className="px-3 py-3">Đối tượng đích</th>
                          <th className="px-3 py-3 text-center">ACR</th>
                          <th className="px-3 py-3">Chuỗi băm HMAC-SHA256</th>
                          <th className="px-3 py-3 text-right">Thời gian (UTC)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {pagedWormLogs.map((log) => (
                          <tr
                            key={log.id}
                            onClick={() => setSelectedWormLog(log)}
                            className="cursor-pointer transition hover:bg-slate-50"
                          >
                            <td className="px-3 py-3 text-right font-mono font-semibold text-[#2563EB] tabular-nums">
                              #{log.id}
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-semibold text-[#0F172A]">{log.action_type}</div>
                              <div className="font-mono text-xs text-[#64748B]">
                                {log.use_case_code} · {log.subsystem_code}
                              </div>
                            </td>
                            <td className="px-3 py-3 font-mono text-xs text-[#1E293B]">
                              {log.target_table} / <b>{log.target_record_id}</b>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <StatusPill
                                tone={log.acr_level === 'S3' ? 'success' : 'primary'}
                                className="font-mono"
                              >
                                {log.acr_level}
                              </StatusPill>
                            </td>
                            <td className="max-w-xs truncate px-3 py-3 font-mono text-xs text-emerald-700">
                              {log.entry_hmac_hash}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs text-[#64748B] tabular-nums">
                              {log.created_at}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <TablePagination
                      currentPage={wormPage}
                      totalItems={filteredWormLogs.length}
                      pageSize={DEFAULT_PAGE_SIZE}
                      onPageChange={setWormPage}
                    />
                  </div>
                )}

                {selectedWormLog && (
                  <div className="edu-inset space-y-3 border-blue-200 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Chi tiết Bản ghi WORM #{selectedWormLog.id} ({selectedWormLog.use_case_code}) — Đã che PII theo NĐ 13/2023/NĐ-CP
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedWormLog(null)}
                        aria-label="Đóng chi tiết WORM"
                        className="rounded-lg p-1 text-[#64748B] hover:bg-slate-200 hover:text-[#0F172A]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 font-mono text-xs md:grid-cols-2">
                      <div className="rounded-lg border border-[#E2E8F0] bg-white p-3">
                        <div className="text-[#64748B]">before_state_json (Masked PII):</div>
                        <pre className="mt-1 overflow-x-auto text-[#1E293B]">
                          {JSON.stringify(
                            selectedWormLog.before_state || {
                              pii_masked: true,
                              compliance: 'ND-13/2023',
                            },
                            null,
                            2
                          )}
                        </pre>
                      </div>
                      <div className="rounded-lg border border-[#E2E8F0] bg-white p-3">
                        <div className="text-[#64748B]">after_state_json & Signatures:</div>
                        <pre className="mt-1 overflow-x-auto text-emerald-700">
                          {JSON.stringify(selectedWormLog.after_state, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[
                  {
                    title: '1. SMS Brandname / Zalo ZNS (UC-ADM-14)',
                    endpoint: 'https://zns.zalo.me/api/v2/message',
                    clientId: 'ZNS-AUTHSHIELD-EDU',
                  },
                  {
                    title: '2. Cổng VNPAY / MoMo (UC-ADM-15)',
                    endpoint: 'https://pay.vnpay.vn/vpcpay.html',
                    clientId: 'VNPAY-SCHOOL-8812',
                  },
                  {
                    title: '3. Trục CSDL Ngành MOET & VNeID (UC-ADM-16)',
                    endpoint: 'https://api.moet.gov.vn/v2/sync',
                    clientId: 'MOET-VNEID-L2-2026',
                  },
                ].map((cfg, i) => (
                  <div key={i} className="edu-inset space-y-2.5 p-4 text-xs">
                    <div className="text-sm font-bold text-[#0F172A]">{cfg.title}</div>
                    <div className="font-mono text-[#64748B]">Endpoint: {cfg.endpoint}</div>
                    <div className="font-mono text-[#1E293B]">Client ID: {cfg.clientId}</div>
                    <div className="flex items-center gap-1 font-mono text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>AES-256-GCM Encrypted</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          onNotify(
                            `Kiểm tra kết nối: ${cfg.clientId}`,
                            'Kết nối TLS 1.3 thành công (độ trễ p95 = 18ms).'
                          )
                        }
                        className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 font-semibold text-[#1E293B] hover:bg-slate-50"
                      >
                        Kiểm tra kết nối
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRequireStepUpS3(`UPDATE_EXTERNAL_GATEWAY (${cfg.clientId})`, () =>
                            onNotify(
                              'Đã lưu cấu hình Cổng ngoại vi (ACR = S3)',
                              'Đã mã hóa khóa bí mật và ghi vết vào sổ cái WORM.'
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-[#2563EB] px-3 font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Lưu cấu hình (S3)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);

AdminWorkspace.displayName = 'AdminWorkspace';
