import React, { useState } from 'react';
import { UserSession } from '../../services/api';

interface UserProfileViewProps {
  session: UserSession;
  isDark?: boolean;
  onBackHome: () => void;
}

interface ProfileDetailMeta {
  code: string;
  dob: string;
  gender: string;
  address: string;
  telephone: string;
  identityNumber: string;
  dateIssue: string;
  placeIssue: string;
  program: string;
  campus: string;
  badges: [string, string, string];
  decisions: { code: string; date: string; title: string; status: string }[];
}

const PROFILE_META_BY_USER: Record<string, ProfileDetailMeta> = {
  hs_nguyen_an_12a1: {
    code: 'HS001',
    dob: '14/09/2009',
    gender: 'Male',
    address: 'Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội',
    telephone: '0376621227',
    identityNumber: '001209028345',
    dateIssue: '10/05/2024',
    placeIssue: 'Cục cảnh sát quản lý hành chính về trật tự xã hội',
    program: 'Lớp 12A1 · Ban Khoa học Tự nhiên',
    campus: 'AuthShield-LMS Hà Nội',
    badges: ['NoKhoa', 'HD', 'Term 4'],
    decisions: [
      { code: 'QĐ-2026-014', date: '05/09/2026', title: 'Quyết định biên chế Lớp 12A1 năm học 2026–2027', status: 'Hiệu lực' },
      { code: 'QĐ-2026-088', date: '15/10/2026', title: 'Cấp học bổng Khuyến khích học tập Học kỳ I', status: 'Đã ký S3' },
    ],
  },
  ph_nguyen_van_hai: {
    code: 'PH001',
    dob: '22/03/1979',
    gender: 'Male',
    address: 'Số 33 Nhân Hòa, Nhân Chính, Thanh Xuân, Thành phố Hà Nội',
    telephone: '0912345678',
    identityNumber: '001079019822',
    dateIssue: '18/06/2021',
    placeIssue: 'Cục cảnh sát quản lý hành chính về trật tự xã hội',
    program: 'Phụ huynh HS Nguyễn Hải An (HS001 · Lớp 12A1)',
    campus: 'AuthShield-LMS Hà Nội',
    badges: ['Parents', 'HD', 'HK1-2026'],
    decisions: [
      { code: 'LK-2026-HS001', date: '01/09/2026', title: 'Xác thực liên kết giám hộ hợp pháp với học sinh HS001 (VNeID L2)', status: 'Đã duyệt' },
    ],
  },
  gv_kiem_pho_ht_01: {
    code: 'GV-BGH-01',
    dob: '12/08/1982',
    gender: 'Male',
    address: 'Tầng 8, Tòa nhà Học vụ, Cầu Giấy, Thành phố Hà Nội',
    telephone: '0988112233',
    identityNumber: '001082044519',
    dateIssue: '12/04/2021',
    placeIssue: 'Cục cảnh sát quản lý hành chính về trật tự xã hội',
    program: 'Phó Hiệu Trưởng kiêm GV Bộ môn Toán (12A1, 10A1)',
    campus: 'AuthShield-LMS Hà Nội',
    badges: ['DualRole', 'HD', 'ACR-S2'],
    decisions: [
      { code: 'QĐ-2025-102', date: '01/08/2025', title: 'Quyết định bổ nhiệm Phó Hiệu Trưởng phụ trách Chuyên môn', status: 'Hiệu lực' },
      { code: 'PC-2026-019', date: '28/08/2026', title: 'Phân công giảng dạy môn Toán lớp 12A1, 10A1 (No-Duplication)', status: 'Đã ký S3' },
    ],
  },
  gv_thinh_giang_01: {
    code: 'GV-LY-08',
    dob: '05/11/1988',
    gender: 'Male',
    address: 'Số 18 Hoàng Quốc Việt, Cầu Giấy, Thành phố Hà Nội',
    telephone: '0977334455',
    identityNumber: '001088031209',
    dateIssue: '20/05/2021',
    placeIssue: 'Cục cảnh sát quản lý hành chính về trật tự xã hội',
    program: 'Giáo viên Bộ môn Vật Lý · Lớp 11A2',
    campus: 'AuthShield-LMS Hà Nội',
    badges: ['Teacher', 'HD', 'HK1-2026'],
    decisions: [
      { code: 'PC-2026-042', date: '28/08/2026', title: 'Phân công giảng dạy Vật Lý lớp 11A2 (Hợp đồng thỉnh giảng)', status: 'Hiệu lực' },
    ],
  },
  hieu_truong_01: {
    code: 'BGH-001',
    dob: '19/04/1975',
    gender: 'Female',
    address: 'Số 12 Lý Thường Kiệt, Hoàn Kiếm, Thành phố Hà Nội',
    telephone: '0904556677',
    identityNumber: '001175009911',
    dateIssue: '08/03/2021',
    placeIssue: 'Cục cảnh sát quản lý hành chính về trật tự xã hội',
    program: 'Hiệu Trưởng · Chủ tịch Hội đồng Khoa học & Ký số S3',
    campus: 'AuthShield-LMS Hà Nội',
    badges: ['Board', 'HD', 'Checker'],
    decisions: [
      { code: 'QĐ-SO-2024-09', date: '15/07/2024', title: 'Quyết định bổ nhiệm Hiệu Trưởng & Cấp chứng thư số HSM S3', status: 'Hiệu lực' },
    ],
  },
  admin_root: {
    code: 'ADM-001',
    dob: '27/02/1990',
    gender: 'Male',
    address: 'Trung tâm Dữ liệu & An toàn Thông tin, Nam Từ Liêm, Hà Nội',
    telephone: '0966889900',
    identityNumber: '001090051122',
    dateIssue: '14/07/2021',
    placeIssue: 'Cục cảnh sát quản lý hành chính về trật tự xã hội',
    program: 'Quản trị Hệ thống & Kiểm toán WORM (SoD-01/03)',
    campus: 'AuthShield-LMS Hà Nội',
    badges: ['Admin', 'HD', 'SoD-01'],
    decisions: [
      { code: 'QĐ-IT-2026-01', date: '02/01/2026', title: 'Ủy quyền quản trị hạ tầng Zero Trust (cấm can thiệp điểm số)', status: 'Hiệu lực' },
    ],
  },
};

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  session,
  isDark = false,
  onBackHome,
}) => {
  const [showDecisions, setShowDecisions] = useState(false);
  const meta = PROFILE_META_BY_USER[session.username] || PROFILE_META_BY_USER.hs_nguyen_an_12a1;

  const displayName = session.full_name.split('(')[0].trim();

  return (
    <div className="space-y-5">
      {/* Breadcrumb bar matching reference: "Home / AuthShield-LMS Hà Nội" */}
      <div className="flex items-center gap-2 text-sm">
        <button
          onClick={onBackHome}
          className="text-slate-400 hover:text-[#F26722] transition font-medium"
        >
          Home
        </button>
        <span className="text-slate-400">/</span>
        <span className={isDark ? 'font-semibold text-white' : 'font-semibold text-slate-800'}>
          {meta.campus}
        </span>
      </div>

      {/* Main Profile Card with Dashed Border matching reference 1:1 */}
      <div
        className={`rounded-md border border-dashed p-6 sm:p-8 shadow-sm ${
          isDark
            ? 'border-white/25 bg-[#21232B] text-white'
            : 'border-slate-400/80 bg-white text-slate-800'
        }`}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          {/* LEFT: Circular Avatar + Name + Code + 3 Pill Badges + Program */}
          <div className="lg:col-span-5 flex flex-col sm:flex-row items-center sm:items-start gap-6 lg:border-r lg:border-slate-200/80 lg:pr-6">
            {/* Circular Avatar matching reference silhouette gradient */}
            <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-full bg-gradient-to-b from-[#3b4b75] via-[#6d7ea8] to-[#e68a4d] shadow-md ring-2 ring-slate-200/70 flex items-end justify-center">
              <svg
                viewBox="0 0 120 120"
                className="h-28 w-28 text-[#0b132b]/90"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="60" cy="44" r="22" />
                <path d="M22 116c2-24 18-38 38-38s36 14 38 38H22z" />
              </svg>
            </div>

            <div className="text-center sm:text-left min-w-0">
              <h2 className="text-2xl font-bold tracking-tight">{displayName}</h2>
              <div className="mt-0.5 text-base font-bold font-mono tracking-wide opacity-90">
                {meta.code}
              </div>

              {/* 3 Colored Pill Badges: Orange, Green, Blue */}
              <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2">
                <span className="keep-white-text rounded-full bg-[#F26722] px-3 py-0.5 text-xs font-semibold text-white">
                  {meta.badges[0]}
                </span>
                <span className="keep-white-text rounded-full bg-[#5CB85C] px-3 py-0.5 text-xs font-semibold text-white">
                  {meta.badges[1]}
                </span>
                <span className="keep-white-text rounded-full bg-[#2E74B5] px-3 py-0.5 text-xs font-semibold text-white">
                  {meta.badges[2]}
                </span>
              </div>

              <p className="mt-3.5 text-xs leading-relaxed opacity-85">{meta.program}</p>
            </div>
          </div>

          {/* RIGHT: 2-Column Info Grid with Orange Icons & Subtle Row Dividers */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8">
            {/* Sub-column 1: DOB, Gender, Address, Telephone */}
            <div className="divide-y divide-slate-200/70">
              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 6a2 2 0 1 0-2-2c0 .74.4 1.38 1 1.72V8H7a3 3 0 0 0-3 3v9h16v-9a3 3 0 0 0-3-3h-4V5.72c.6-.34 1-.98 1-1.72zM6 13h12v5H6v-5z" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Date of birth</div>
                  <div className="mt-0.5 text-xs font-mono text-slate-500">{meta.dob}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                    <circle cx="12" cy="9" r="5" />
                    <path strokeLinecap="round" d="M12 14v7m-3-3h6" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Gender</div>
                  <div className="mt-0.5 text-xs text-slate-500">{meta.gender}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M21 3 3 10.53v.98l6.84 2.65L12.48 21h.98L21 3z" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Address</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-500">{meta.address}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Telephone</div>
                  <div className="mt-0.5 text-xs font-mono text-slate-500">{meta.telephone}</div>
                </div>
              </div>
            </div>

            {/* Sub-column 2: Identity Number, Date issue, Place Issue */}
            <div className="divide-y divide-slate-200/70">
              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM8 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm4 7H4v-1c0-1.33 2.67-2 4-2s4 .67 4 2v1zm8-4h-6v-2h6v2zm0-4h-6V6h6v2z" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Identity Number</div>
                  <div className="mt-0.5 text-xs font-mono text-slate-500">
                    {meta.identityNumber}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10z" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Date issue</div>
                  <div className="mt-0.5 text-xs font-mono text-slate-500">{meta.dateIssue}</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-3">
                <span className="mt-0.5 text-[#F26722]">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="6" />
                    <path strokeLinecap="round" d="m20 20-4.2-4.2" />
                  </svg>
                </span>
                <div>
                  <div className="text-xs font-bold">Place Issue</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {meta.placeIssue}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Outlined Pill Button matching reference: "Related Decision" */}
      <div>
        <button
          type="button"
          onClick={() => setShowDecisions((v) => !v)}
          className="rounded-full border border-[#F26722] bg-transparent px-5 py-2 text-xs font-semibold text-[#F26722] transition hover:bg-[#F26722] hover:text-white"
        >
          Related Decision
        </button>

        {showDecisions && (
          <div
            className={`mt-3 overflow-hidden rounded-xl border ${
              isDark ? 'border-white/10 bg-[#21232B]' : 'border-slate-200 bg-white'
            }`}
          >
            <table className="w-full text-left text-xs">
              <thead className={isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-50 text-slate-600'}>
                <tr>
                  <th className="px-4 py-2.5 font-bold">Số Quyết định</th>
                  <th className="px-4 py-2.5 font-bold">Ngày ký</th>
                  <th className="px-4 py-2.5 font-bold">Nội dung</th>
                  <th className="px-4 py-2.5 font-bold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {meta.decisions.map((d) => (
                  <tr key={d.code}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#F26722]">{d.code}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{d.date}</td>
                    <td className="px-4 py-2.5">{d.title}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-[#5CB85C]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#3d8b3d]">
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
