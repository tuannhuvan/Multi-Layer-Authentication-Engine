import React, { useState } from 'react';
import {
  PRESET_ACCOUNTS,
  ScreenCode,
  UserSession,
  WormAuditEntry,
} from '../../services/api';

interface AdminWorkspaceProps {
  activeScreen: ScreenCode;
  session: UserSession;
  wormLogs: WormAuditEntry[];
  onRequireStepUpS3: (actionContext: string, onVerified: () => void) => void;
  onNotify: (title: string, detail: string) => void;
}

/**
 * PHÂN KHU 1: KHÔNG GIAN QUẢN TRỊ VIÊN HỆ THỐNG (ADMIN WORKSPACE — active_scope = 'ADMIN' — 6 TRANG)
 * Ràng buộc SoD-01 trên Giao diện Admin: Toàn bộ menu và trang của Admin KHÔNG có bất kỳ màn hình
 * hay nút bấm nào cho phép nhập, sửa hoặc xóa điểm thi của học sinh.
 */
export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  activeScreen,
  wormLogs,
  onRequireStepUpS3,
  onNotify,
}) => {
  // SCR-ADM-01 filters
  const [yearStatusFilter, setYearStatusFilter] = useState<'ALL' | 'ACTIVE' | 'UPCOMING' | 'ARCHIVED_LOCKED'>('ALL');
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
  const [selectedWormLog, setSelectedWormLog] = useState<WormAuditEntry | null>(null);
  const [chainVerifiedBanner, setChainVerifiedBanner] = useState<boolean>(true);

  const academicYears = [
    {
      code: '2026-2027',
      semester: 'Học kỳ I',
      start_date: '05/09/2026',
      end_date: '15/01/2027',
      grade_entry_deadline: '20/12/2026 23:59:59',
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
  ].filter((y) => {
    if (yearStatusFilter !== 'ALL' && y.status !== yearStatusFilter) return false;
    if (yearSearch && !y.code.toLowerCase().includes(yearSearch.toLowerCase())) return false;
    return true;
  });

  const classesList = [
    { class_code: '12A1', grade_level: 'K12', room: 'P.301', max_cap: 45, homeroom: 'TS. Nguyễn Văn Minh', assigned: true },
    { class_code: '12A2', grade_level: 'K12', room: 'P.302', max_cap: 45, homeroom: 'ThS. Lê Thị Lan', assigned: true },
    { class_code: '11A1', grade_level: 'K11', room: 'P.201', max_cap: 45, homeroom: 'ThS. Hoàng Văn Sơn', assigned: true },
    { class_code: '10A1', grade_level: 'K10', room: 'P.101', max_cap: 45, homeroom: 'Chưa gán GVCN', assigned: false },
  ].filter((c) => {
    if (gradeLevelFilter !== 'ALL' && c.grade_level !== gradeLevelFilter) return false;
    if (homeroomFilter === 'ASSIGNED' && !c.assigned) return false;
    if (homeroomFilter === 'UNASSIGNED' && c.assigned) return false;
    return true;
  });

  const subjectsList = [
    { code: 'MOET-TOAN', name: 'Toán học', numeric: true, w1: 1.0, w2: 2.0 },
    { code: 'MOET-VAN', name: 'Ngữ văn', numeric: true, w1: 1.0, w2: 2.0 },
    { code: 'MOET-ANH', name: 'Tiếng Anh', numeric: true, w1: 1.0, w2: 2.0 },
    { code: 'MOET-GDTC', name: 'Giáo dục thể chất', numeric: false, w1: 1.0, w2: 1.0 },
  ].filter((s) => {
    if (subjectTypeFilter === 'NUMERIC' && !s.numeric) return false;
    if (subjectTypeFilter === 'PASS_FAIL' && s.numeric) return false;
    return true;
  });

  const usersList = Object.values(PRESET_ACCOUNTS).filter((u) => {
    if (roleFilter !== 'ALL' && !u.roles.includes(roleFilter)) return false;
    if (dualRoleFilter === 'DUAL' && u.roles.length < 2) return false;
    if (dualRoleFilter === 'SINGLE' && u.roles.length >= 2) return false;
    if (teacherTypeFilter !== 'ALL' && u.teacher_type !== teacherTypeFilter) return false;
    if (accountStatusFilter !== 'ALL' && u.account_status !== accountStatusFilter) return false;
    if (
      userSearch &&
      !`${u.username} ${u.full_name} ${u.email} ${u.vneid_identifier}`
        .toLowerCase()
        .includes(userSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const filteredWormLogs = wormLogs.filter((l) => {
    if (wormSubFilter !== 'ALL' && l.subsystem_code !== wormSubFilter) return false;
    if (wormAcrFilter !== 'ALL' && l.acr_level !== wormAcrFilter) return false;
    if (
      wormSearch &&
      !`${l.use_case_code} ${l.action_type} ${l.target_record_id} ${l.entry_hmac_hash}`
        .toLowerCase()
        .includes(wormSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* SoD-01 Compliance Notice Banner */}
      <div className="rounded-2xl border border-sky-500/30 bg-slate-900/90 px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 font-extrabold text-sky-300">
              PHÂN KHU 1 · ADMIN WORKSPACE ({activeScreen})
            </span>
            <span className="text-slate-300">
              <b>Ràng buộc SoD-01</b>: Giao diện Quản trị viên bị cách ly hoàn toàn khỏi dữ liệu điểm số (Không có bất kỳ menu hay nút nhập/sửa/xóa điểm thi nào).
            </span>
          </div>
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
            SoD-01 & SoD-03 Enforced
          </span>
        </div>
      </div>

      {/* 5. SCR-ADM-01: Cấu Hình Năm Học, Học Kỳ & Thiết Lập Mốc Thời Hạn Khóa Sổ */}
      {activeScreen === 'SCR-ADM-01' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4">
              <div className="text-xs text-slate-400">Năm học hiện hành</div>
              <div className="mt-1 text-xl font-black text-white">2026 - 2027 (ACTIVE)</div>
              <div className="mt-1 text-xs text-emerald-400">Học kỳ I đang mở sổ nhập điểm</div>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4">
              <div className="text-xs text-slate-400">Đồng hồ đếm ngược khóa sổ HK I</div>
              <div className="mt-1 font-mono text-xl font-black text-amber-300">
                14 Ngày : 06 Giờ : 42 Phút
              </div>
              <div className="mt-1 text-xs text-slate-400">Hạn chót: 20/12/2026 23:59:59</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
              <div className="text-xs text-slate-400">Cơ chế bảo vệ mốc khóa sổ</div>
              <div className="mt-1 text-base font-bold text-sky-300">Yêu cầu ACR = S2 + Ghi vết WORM</div>
              <div className="mt-1 text-xs text-slate-400">Bảng: academic_years, semesters</div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-xs space-y-4">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <h3 className="text-sm font-bold uppercase text-sky-400">
                SCR-ADM-01 · Bảng Danh Sách Năm Học, Học Kỳ & Mốc Khóa Sổ (UC-05, UC-ADM-01, UC-ADM-04)
              </h3>
              {/* Bộ lọc (Filters) SCR-ADM-01 */}
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={yearSearch}
                  onChange={(e) => setYearSearch(e.target.value)}
                  placeholder="Tìm mã năm học (2026-2027)..."
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                />
                <select
                  value={yearStatusFilter}
                  onChange={(e) =>
                    setYearStatusFilter(
                      e.target.value as 'ALL' | 'ACTIVE' | 'UPCOMING' | 'ARCHIVED_LOCKED'
                    )
                  }
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
                  <option value="UPCOMING">Sắp tới (UPCOMING)</option>
                  <option value="ARCHIVED_LOCKED">Đã lưu trữ khóa sổ (ARCHIVED_LOCKED)</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2">Mã năm học</th>
                    <th className="pb-2">Học kỳ</th>
                    <th className="pb-2">Ngày bắt đầu</th>
                    <th className="pb-2">Ngày kết thúc</th>
                    <th className="pb-2">Thời hạn khóa sổ (grade_entry_deadline)</th>
                    <th className="pb-2">Trạng thái</th>
                    <th className="pb-2">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {academicYears.map((y, idx) => (
                    <tr key={idx}>
                      <td className="py-3 font-mono font-bold text-sky-300">{y.code}</td>
                      <td className="py-3 font-semibold text-white">{y.semester}</td>
                      <td className="py-3 text-slate-300">{y.start_date}</td>
                      <td className="py-3 text-slate-300">{y.end_date}</td>
                      <td className="py-3 font-mono text-amber-300">{y.grade_entry_deadline}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            y.status === 'ACTIVE'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : y.status === 'UPCOMING'
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {y.status}
                        </span>
                      </td>
                      <td className="py-3">
                        <button
                          onClick={() =>
                            onNotify(
                              'UC-ADM-04 · Đã cập nhật mốc khóa sổ học kỳ (acr = S2)',
                              `Cập nhật grade_entry_deadline cho ${y.code} (${y.semester}) và ghi vết vào WORM Audit.`
                            )
                          }
                          className="rounded-lg bg-sky-600 px-3 py-1 font-bold text-white hover:bg-sky-500"
                        >
                          Chỉnh sửa mốc khóa sổ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. SCR-ADM-02: Thiết Lập Khối Lớp, Môn Học Chuẩn MOET & Cấu Hình Quy Chế Tính Điểm */}
      {activeScreen === 'SCR-ADM-02' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-xs space-y-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h3 className="text-sm font-bold uppercase text-sky-400">
                SCR-ADM-02 · Thiết Lập Khối Lớp, Môn Học Chuẩn MOET & Quy Chế Tính Điểm (Chia 3 Tab)
              </h3>
              <p className="text-slate-400">
                Bảng DB: <code className="font-mono">grade_levels, classes, subjects, grading_policies</code>
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setAdm02Tab('CLASSES')}
                className={`rounded-xl px-3 py-1.5 font-bold ${
                  adm02Tab === 'CLASSES' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 1: Khối & Lớp học (classes)
              </button>
              <button
                onClick={() => setAdm02Tab('SUBJECTS')}
                className={`rounded-xl px-3 py-1.5 font-bold ${
                  adm02Tab === 'SUBJECTS' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 2: Môn học chuẩn MOET
              </button>
              <button
                onClick={() => setAdm02Tab('GRADING')}
                className={`rounded-xl px-3 py-1.5 font-bold ${
                  adm02Tab === 'GRADING' ? 'bg-sky-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 3: Công thức & Biểu điểm
              </button>
            </div>
          </div>

          {adm02Tab === 'CLASSES' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <select
                  value={gradeLevelFilter}
                  onChange={(e) => setGradeLevelFilter(e.target.value as 'ALL' | 'K10' | 'K11' | 'K12')}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Khối lớp: Tất cả</option>
                  <option value="K10">Khối 10</option>
                  <option value="K11">Khối 11</option>
                  <option value="K12">Khối 12</option>
                </select>
                <select
                  value={homeroomFilter}
                  onChange={(e) => setHomeroomFilter(e.target.value as 'ALL' | 'ASSIGNED' | 'UNASSIGNED')}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Trạng thái GV Chủ nhiệm: Tất cả</option>
                  <option value="ASSIGNED">Đã có GVCN</option>
                  <option value="UNASSIGNED">Chưa gán GVCN</option>
                </select>
              </div>

              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2">Mã lớp</th>
                    <th className="pb-2">Khối</th>
                    <th className="pb-2">Phòng học</th>
                    <th className="pb-2">Sĩ số tối đa</th>
                    <th className="pb-2">Giáo viên Chủ nhiệm (homeroom_teacher_id)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {classesList.map((c) => (
                    <tr key={c.class_code}>
                      <td className="py-2.5 font-mono font-bold text-sky-300">{c.class_code}</td>
                      <td className="py-2.5 text-white">{c.grade_level}</td>
                      <td className="py-2.5 text-slate-300">{c.room}</td>
                      <td className="py-2.5 text-slate-300">{c.max_cap} HS</td>
                      <td className="py-2.5 font-semibold text-emerald-300">{c.homeroom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {adm02Tab === 'SUBJECTS' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <select
                  value={subjectTypeFilter}
                  onChange={(e) => setSubjectTypeFilter(e.target.value as 'ALL' | 'NUMERIC' | 'PASS_FAIL')}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Hình thức chấm: Tất cả</option>
                  <option value="NUMERIC">Chấm điểm số (0 - 10)</option>
                  <option value="PASS_FAIL">Đánh giá Đạt / Chưa đạt</option>
                </select>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2">Mã môn Bộ GD&ĐT (moet_subject_code)</th>
                    <th className="pb-2">Tên môn học</th>
                    <th className="pb-2">Hình thức đánh giá</th>
                    <th className="pb-2">Hệ số HK I / HK II</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {subjectsList.map((s) => (
                    <tr key={s.code}>
                      <td className="py-2.5 font-mono font-bold text-amber-300">{s.code}</td>
                      <td className="py-2.5 font-semibold text-white">{s.name}</td>
                      <td className="py-2.5 text-slate-300">
                        {s.numeric ? 'Chấm điểm số (0.0 - 10.0)' : 'Nhận xét Đạt / Chưa đạt'}
                      </td>
                      <td className="py-2.5 font-mono text-sky-300">
                        {s.w1} / {s.w2}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {adm02Tab === 'GRADING' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="text-slate-400">Hệ số điểm Miệng & 15 Phút</div>
                <div className="mt-1 text-lg font-black text-sky-400">Hệ số 1 · Hệ số 1</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="text-slate-400">Hệ số 1 Tiết (Giữa kỳ) & Thi Học Kỳ</div>
                <div className="mt-1 text-lg font-black text-emerald-400">Hệ số 2 · Hệ số 3</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="text-slate-400">Điểm chuẩn qua môn & Phạt nộp bài muộn</div>
                <div className="mt-1 text-lg font-black text-amber-300">
                  GPA &gt;= 5.00 · Phạt muộn -10%
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. SCR-ADM-03: Quản Trị Tài Khoản, Mở Khóa Lũy Tiến & Gán Vai Trò / Kiêm Nhiệm (acr = S3) */}
      {activeScreen === 'SCR-ADM-03' && (
        <div className="space-y-5 text-xs">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
              <div className="text-slate-400">Tổng số Tài khoản SSO</div>
              <div className="mt-1 text-2xl font-black text-white">1,325</div>
            </div>
            <div className="rounded-2xl border border-rose-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">Đang bị Khóa lũy tiến (TEMP_LOCKED)</div>
              <div className="mt-1 text-2xl font-black text-rose-400">2 Tài khoản</div>
            </div>
            <div className="rounded-2xl border border-purple-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">Tài khoản Kiêm nhiệm (Workspace Switcher)</div>
              <div className="mt-1 text-2xl font-black text-purple-300">14 Cán bộ</div>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">GV Thỉnh giảng có hạn hợp đồng</div>
              <div className="mt-1 text-2xl font-black text-amber-300">8 Giáo viên</div>
            </div>
          </div>

          {/* 5 Bộ lọc (Filters) chuẩn SCR-ADM-03 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase text-sky-400">
                SCR-ADM-03 · Quản Trị Tài Khoản, Mở Khóa Lũy Tiến & Gán Vai Trò Kiêm Nhiệm (acr = S3)
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm Username, Họ tên, VNeID..."
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="ALL">Nhóm Vai trò: Tất cả</option>
                <option value="ROLE_ADMIN">ROLE_ADMIN</option>
                <option value="ROLE_BOARD">ROLE_BOARD</option>
                <option value="ROLE_TEACHER">ROLE_TEACHER</option>
                <option value="ROLE_STUDENT">ROLE_STUDENT</option>
              </select>
              <select
                value={dualRoleFilter}
                onChange={(e) => setDualRoleFilter(e.target.value as 'ALL' | 'DUAL' | 'SINGLE')}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="ALL">Chế độ Kiêm nhiệm: Tất cả</option>
                <option value="DUAL">Tài khoản Kiêm nhiệm (&gt;= 2 Roles)</option>
                <option value="SINGLE">Tài khoản Đơn vai trò</option>
              </select>
              <select
                value={teacherTypeFilter}
                onChange={(e) => setTeacherTypeFilter(e.target.value as 'ALL' | 'REGULAR' | 'VISITING')}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="ALL">Loại hình GV: Tất cả</option>
                <option value="REGULAR">GV Cơ hữu (REGULAR)</option>
                <option value="VISITING">GV Thỉnh giảng (VISITING)</option>
              </select>
              <select
                value={accountStatusFilter}
                onChange={(e) => setAccountStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'TEMP_LOCKED')}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              >
                <option value="ALL">Trạng thái: Tất cả</option>
                <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
                <option value="TEMP_LOCKED">Khóa lũy tiến (TEMP_LOCKED)</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2">Username / VNeID</th>
                    <th className="pb-2">Họ và tên</th>
                    <th className="pb-2">Danh sách Vai trò (Không nhân bản Role rác)</th>
                    <th className="pb-2">Loại GV & Hạn HĐ</th>
                    <th className="pb-2">Thao tác Nhanh (UC-ADM-06..08)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {usersList.map((u) => (
                    <tr key={u.username}>
                      <td className="py-3">
                        <div className="font-mono font-bold text-sky-300">{u.username}</div>
                        <div className="font-mono text-[11px] text-slate-500">{u.vneid_identifier}</div>
                      </td>
                      <td className="py-3 font-semibold text-white">{u.full_name}</td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <span
                              key={r}
                              className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-emerald-300"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-slate-300">
                        {u.teacher_type === 'VISITING'
                          ? `Thỉnh giảng (HĐ đến ${u.contract_end_date})`
                          : u.teacher_type === 'REGULAR'
                          ? 'GV Cơ hữu'
                          : '—'}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => setEditingUser(u)}
                            className="rounded-lg bg-purple-600 px-2.5 py-1 font-bold text-white hover:bg-purple-500"
                          >
                            Gán Role & Kiêm nhiệm (S3)
                          </button>
                          <button
                            onClick={() =>
                              onNotify(
                                `UC-ADM-06 · Đã mở khóa lũy tiến cho ${u.username}`,
                                'Đặt lại failed_login_count = 0 và locked_until = NULL.'
                              )
                            }
                            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300"
                          >
                            Mở khóa lũy tiến
                          </button>
                          <button
                            onClick={() =>
                              onNotify(
                                `UC-ADM-07 · Đã cấp mật khẩu tạm thời cho ${u.username}`,
                                'Đã bật cờ users.must_change_password = TRUE.'
                              )
                            }
                            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-amber-300"
                          >
                            Cấp lại MK tạm
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {editingUser && (
              <div className="rounded-2xl border border-purple-500/50 bg-slate-950 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-300">
                    Drawer Cấu Hình Vai Trò & Kiêm Nhiệm (UC-ADM-08): {editingUser.full_name}
                  </span>
                  <button
                    onClick={() => setEditingUser(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    Đóng ✕
                  </button>
                </div>
                <p className="text-slate-400">
                  Tích chọn đồng thời nhiều vai trò gốc (ví dụ `ROLE_BOARD` + `ROLE_TEACHER`). Khi bấm Lưu Phân Quyền, bắt buộc ký số <b>Step-Up S3</b> lưu vào `user_roles.assigned_s3_sig`.
                </p>
                <div className="flex flex-wrap gap-3">
                  {['ROLE_ADMIN', 'ROLE_BOARD', 'ROLE_TEACHER', 'ROLE_STUDENT'].map((r) => (
                    <label key={r} className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5">
                      <input type="checkbox" defaultChecked={editingUser.roles.includes(r)} />
                      <span className="font-mono text-white">{r}</span>
                    </label>
                  ))}
                </div>
                <button
                  onClick={() =>
                    onRequireStepUpS3(`ASSIGN_ROLE_S3 (${editingUser.username})`, () => {
                      setEditingUser(null);
                      onNotify(
                        `UC-ADM-08 · Đã ký số S3 lưu phân quyền cho ${editingUser.username}`,
                        'Đã lưu chữ ký assigned_s3_sig vào bảng user_roles và ghi vết WORM Audit.'
                      );
                    })
                  }
                  className="rounded-xl bg-amber-500 px-4 py-2 font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  🟡 Ký Số Step-Up S3 & Lưu Phân Quyền
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. SCR-ADM-04: Trung Tâm Nhập/Xuất Excel Hàng Loạt & Tự Động Xếp Lớp */}
      {activeScreen === 'SCR-ADM-04' && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
              <h3 className="text-sm font-bold uppercase text-sky-400">
                Khu vực 1 · Nhập Dữ Liệu Hàng Loạt Từ Excel (UC-ADM-09)
              </h3>
              <div className="rounded-xl border-2 border-dashed border-slate-700 bg-slate-950 p-6 text-center">
                <div className="text-sm font-bold text-white">
                  📥 Kéo-thả tệp .xlsx (Hồ sơ Học sinh, Giáo viên, Thời khóa biểu)
                </div>
                <p className="mt-1 text-slate-400">
                  Hệ thống tự động băm SHA-256 tệp nguồn và hiển thị bảng Validation Preview trước khi Commit.
                </p>
                <div className="mt-3 flex justify-center gap-2">
                  <button
                    onClick={() =>
                      onNotify(
                        'UC-ADM-09 · Đã kiểm tra Validation Preview tệp Excel',
                        '450/450 bản ghi hợp lệ · SHA-256: 8a9b1c2d3e4f5a6b...'
                      )
                    }
                    className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white"
                  >
                    Tải Lên & Kiểm Tra Validation
                  </button>
                  <button className="rounded-xl border border-slate-700 px-3 py-2 text-slate-300">
                    Tải tệp Excel mẫu chuẩn
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
              <h3 className="text-sm font-bold uppercase text-emerald-400">
                Khu vực 2 · Tự Động Xếp Lớp & Luân Chuyển Năm Học (UC-ADM-10)
              </h3>
              <div className="rounded-xl bg-slate-950 p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400">Năm học nguồn:</label>
                    <div className="mt-1 rounded-lg bg-slate-900 p-2 font-bold text-white">2025 - 2026</div>
                  </div>
                  <div>
                    <label className="text-slate-400">Năm học đích:</label>
                    <div className="mt-1 rounded-lg bg-slate-900 p-2 font-bold text-emerald-300">2026 - 2027</div>
                  </div>
                </div>
                <button
                  onClick={() =>
                    onNotify(
                      'UC-ADM-10 · Hoàn tất xếp lớp & luân chuyển năm học',
                      '788 Học sinh đủ điều kiện lên lớp (PROMOTED), 2 Học sinh lưu ban (RETAINED).'
                    )
                  }
                  className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-500"
                >
                  🔄 Thực Thi Xét Lên Lớp (PROMOTED / RETAINED)
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase text-amber-400">
                Bảng Lịch Sử Tiến Trình (batch_import_export_jobs)
              </h3>
              <div className="flex gap-2">
                <select
                  value={jobTypeFilter}
                  onChange={(e) => setJobTypeFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Loại tiến trình: Tất cả</option>
                  <option value="IMPORT_STUDENTS">Nhập Học sinh</option>
                  <option value="CLASS_PROMOTION">Xếp lớp & Luân chuyển</option>
                </select>
                <select
                  value={jobStatusFilter}
                  onChange={(e) => setJobStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="COMPLETED">Thành công (COMPLETED)</option>
                </select>
              </div>
            </div>
            <div className="rounded-xl bg-slate-950 p-3 font-mono text-slate-300">
              JOB-IMP-2026-01 · IMPORT_STUDENTS · s3://authshield-batch/imports/DS_HocSinh_K10_2026.xlsx · 450/450 COMPLETED
            </div>
          </div>
        </div>
      )}

      {/* 9. SCR-ADM-05: Quản Lý Sao Lưu (Backup), Phục Hồi CSDL & Giám Sát Hạ Tầng */}
      {activeScreen === 'SCR-ADM-05' && (
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">CSDL Định danh (auth_db)</div>
              <div className="mt-1 text-lg font-black text-emerald-400">ONLINE · 84.2 MB</div>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">CSDL Học vụ (school_db + RLS)</div>
              <div className="mt-1 text-lg font-black text-emerald-400">ONLINE · 295.0 MB</div>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">Kho Nhật ký Bất biến (worm_audit_db)</div>
              <div className="mt-1 text-lg font-black text-amber-300">WORM LOCKED · 49.3 MB</div>
            </div>
            <div className="rounded-2xl border border-sky-500/30 bg-slate-900/80 p-4">
              <div className="text-slate-400">Redis Cluster & MinIO/S3</div>
              <div className="mt-1 text-lg font-black text-sky-300">HA ACTIVE (Failover &lt;= 30s)</div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase text-sky-400">
                SCR-ADM-05 · Danh Sách Bản Sao Lưu Định Kỳ & Phục Hồi CSDL (UC-ADM-11)
              </h3>
              <div className="flex flex-wrap gap-2">
                <select
                  value={dbVaultFilter}
                  onChange={(e) =>
                    setDbVaultFilter(e.target.value as 'ALL' | 'auth_db' | 'school_db' | 'worm_audit_db')
                  }
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                >
                  <option value="ALL">Kho CSDL: Tất cả</option>
                  <option value="auth_db">auth_db</option>
                  <option value="school_db">school_db</option>
                  <option value="worm_audit_db">worm_audit_db</option>
                </select>
                <button
                  onClick={() =>
                    onNotify(
                      'UC-ADM-11 · Đã tạo bản sao lưu Full Backup mới (acr = S2)',
                      'Bản sao lưu đã đẩy lên vùng lưu trữ độc lập MinIO/S3 kèm mã băm SHA-256.'
                    )
                  }
                  className="rounded-xl bg-sky-600 px-3.5 py-1.5 font-bold text-white"
                >
                  ➕ Tạo Bản Sao Lưu Ngay (acr = S2)
                </button>
                <button
                  onClick={() =>
                    onRequireStepUpS3('DB_RESTORE_S3 (UC-ADM-11)', () =>
                      onNotify(
                        'UC-ADM-11 · Đã xác thực S3 và kiểm chứng phục hồi CSDL',
                        'Mã băm SHA-256 bản sao lưu khớp 100%.'
                      )
                    )
                  }
                  className="rounded-xl bg-amber-500 px-3.5 py-1.5 font-extrabold text-slate-950"
                >
                  🟡 Phục Hồi CSDL (Yêu cầu Step-Up S3)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-300">
              <div>
                <b>JOB-BAK-2026-03</b> · Daily Auto Full Backup ({dbVaultFilter}) · 428.5 MB · 25/11/2026 02:00:00
              </div>
              <div className="mt-1 text-emerald-400">
                URI: s3://authshield-dr-vault/backups/full_backup_20261125.dump.enc · SHA-256: 7f6e5d4c3b2a19081726354453627180...
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 10. SCR-ADM-06: Tra Cứu Nhật Ký Kiểm Toán Bất Biến (WORM Audit Logs) & Cấu Hình Cổng Ngoại Vi */}
      {activeScreen === 'SCR-ADM-06' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold uppercase text-emerald-400">
                SCR-ADM-06 · Kho Nhật Ký Kiểm Toán Bất Biến WORM (SoD-03 Read-Only) & Cổng Ngoại Vi
              </h3>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setAdm06Tab('WORM_AUDIT')}
                className={`rounded-xl px-3.5 py-1.5 font-bold ${
                  adm06Tab === 'WORM_AUDIT' ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 1: Nhật ký WORM (UC-ADM-13)
              </button>
              <button
                onClick={() => setAdm06Tab('INTEGRATIONS')}
                className={`rounded-xl px-3.5 py-1.5 font-bold ${
                  adm06Tab === 'INTEGRATIONS' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-400'
                }`}
              >
                Tab 2: Cấu hình Ngoại vi (UC-ADM-14..16 · S3)
              </button>
            </div>
          </div>

          {adm06Tab === 'WORM_AUDIT' ? (
            <div className="space-y-4">
              {/* HMAC-SHA256 Chain Verifier Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3.5">
                <div className="font-bold text-emerald-300">
                  {chainVerifiedBanner
                    ? `🟢 Chuỗi băm HMAC-SHA256 nguyên vẹn 100% (${wormLogs.length} khối liên hoàn: prev_hmac_hash → entry_hmac_hash)`
                    : 'Đang kiểm tra...'}
                </div>
                <button
                  onClick={() => {
                    setChainVerifiedBanner(true);
                    onNotify(
                      'HMAC-SHA256 Chain Verifier',
                      `Đã quét toàn bộ ${wormLogs.length} bản ghi trong worm_audit_db. Không phát hiện chỉnh sửa hay đứt gãy chuỗi băm.`
                    );
                  }}
                  className="rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500"
                >
                  🔍 Kiểm Tra Toàn Vẹn Chuỗi Băm WORM
                </button>
              </div>

              {/* Bộ lọc chuyên sâu (Filters cho Bảng WORM Audit) */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={wormSubFilter}
                  onChange={(e) => setWormSubFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  <option value="ALL">Phân hệ (subsystem_code): Tất cả</option>
                  <option value="PH1_AUTH">PH1_AUTH (Xác thực & Switcher)</option>
                  <option value="PH2_ADMIN">PH2_ADMIN (Quản trị)</option>
                  <option value="PH3_TEACHING">PH3_TEACHING (Giảng dạy & Anti-IDOR)</option>
                  <option value="PH4_EXAM">PH4_EXAM (Ký điểm S3 & Maker-Checker)</option>
                  <option value="PH5_LMS_FIN">PH5_LMS_FIN (LMS & Học phí)</option>
                </select>
                <select
                  value={wormAcrFilter}
                  onChange={(e) => setWormAcrFilter(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  <option value="ALL">Cấp độ Xác thực (acr_level): Tất cả</option>
                  <option value="S1">ACR = S1</option>
                  <option value="S2">ACR = S2</option>
                  <option value="S3">ACR = S3 (Có chữ ký số)</option>
                </select>
                <input
                  type="text"
                  value={wormSearch}
                  onChange={(e) => setWormSearch(e.target.value)}
                  placeholder="Tìm theo Mã UC, Record ID, Mã băm HMAC..."
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>

              <div className="space-y-2">
                {filteredWormLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedWormLog(log)}
                    className="cursor-pointer rounded-xl border border-slate-800 bg-slate-950 p-3.5 transition hover:border-emerald-500/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono font-bold text-emerald-300">
                          #{log.id}
                        </span>
                        <span className="font-bold text-white">{log.use_case_code}</span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-sky-300">
                          {log.action_type}
                        </span>
                        <span className="text-slate-400">
                          {log.subsystem_code} · Scope: <b>{log.actor_role}</b> · ACR: <b>{log.acr_level}</b> · Target:{' '}
                          <b>{log.target_record_id}</b>
                        </span>
                      </div>
                      <span className="text-[11px] text-sky-400 underline">
                        Bấm để xem Before/After JSON & Chữ ký S3
                      </span>
                    </div>
                    <div className="mt-1.5 truncate font-mono text-[11px] text-slate-400">
                      prev: {log.prev_hmac_hash.slice(0, 32)}... → entry_hmac:{' '}
                      <span className="text-emerald-300">{log.entry_hmac_hash}</span>
                    </div>
                  </div>
                ))}
              </div>

              {selectedWormLog && (
                <div className="rounded-2xl border border-emerald-500/50 bg-slate-950 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">
                      Drawer Chi Tiết Bản Ghi WORM #{selectedWormLog.id} ({selectedWormLog.use_case_code}) — Đã che dấu PII theo NĐ 13/2023/NĐ-CP
                    </span>
                    <button
                      onClick={() => setSelectedWormLog(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      Đóng ✕
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 font-mono text-[11px]">
                    <div className="rounded-xl bg-slate-900 p-3">
                      <div className="text-slate-400">before_state_json (Masked PII):</div>
                      <pre className="mt-1 text-amber-200">
                        {JSON.stringify(
                          selectedWormLog.before_state || { pii_masked: true, compliance: 'ND-13/2023' },
                          null,
                          2
                        )}
                      </pre>
                    </div>
                    <div className="rounded-xl bg-slate-900 p-3">
                      <div className="text-slate-400">after_state_json & Digital Signatures:</div>
                      <pre className="mt-1 text-emerald-300">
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
                  title: '1. SMS Brandname / Zalo ZNS / Email SMTP (UC-ADM-14)',
                  endpoint: 'https://zns.zalo.me/api/v2/message',
                  clientId: 'ZNS-AUTHSHIELD-EDU',
                },
                {
                  title: '2. Cổng Thanh Toán VNPAY / MoMo / Napas (UC-ADM-15)',
                  endpoint: 'https://pay.vnpay.vn/vpcpay.html (HMAC-SHA256 Webhook)',
                  clientId: 'VNPAY-SCHOOL-8812',
                },
                {
                  title: '3. Trục CSDL Ngành Bộ GD&ĐT (MOET) & VNeID (UC-ADM-16)',
                  endpoint: 'https://api.moet.gov.vn/v2/sync | https://ndxp.vneid.gov.vn',
                  clientId: 'MOET-VNEID-L2-2026',
                },
              ].map((cfg, i) => (
                <div key={i} className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2.5">
                  <div className="font-bold text-amber-300">{cfg.title}</div>
                  <div className="font-mono text-[11px] text-slate-400">Endpoint: {cfg.endpoint}</div>
                  <div className="font-mono text-[11px] text-slate-300">Client ID: {cfg.clientId}</div>
                  <div className="font-mono text-[11px] text-emerald-400">
                    Secret Key: AES-256-GCM Encrypted (••••••••••••)
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() =>
                        onNotify(`Test Connection: ${cfg.clientId}`, 'Kết nối TLS 1.3 thành công (p95 = 18ms).')
                      }
                      className="rounded-lg bg-slate-800 px-3 py-1.5 font-bold text-sky-300"
                    >
                      Test Connection
                    </button>
                    <button
                      onClick={() =>
                        onRequireStepUpS3(`UPDATE_EXTERNAL_GATEWAY (${cfg.clientId})`, () =>
                          onNotify('Đã lưu cấu hình Cổng ngoại vi (acr = S3)', 'Đã mã hóa AES-256-GCM và ghi vết WORM.')
                        )
                      }
                      className="rounded-lg bg-amber-500 px-3 py-1.5 font-extrabold text-slate-950"
                    >
                      Lưu Cấu Hình (S3)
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
};
