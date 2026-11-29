import React, { useState } from 'react';
import { ScreenCode } from '../../services/api';

interface AkademiHeroDashboardProps {
  isDark: boolean;
  onNavigateScreen: (code: ScreenCode) => void;
  onNotify: (title: string, detail: string) => void;
}

/**
 * Replicates the exact Akademi Creative Light / Creative Dark Dashboard from the uploaded screenshots:
 * 1. Top 4 KPI Strip: Students (932 - #4D44B5), Teachers (754 - #FB7D5B), Events (40 - #FCC43E), Foods/Modules (32k - #303972)
 * 2. Row 2: "School Performance" smooth dual bezier wave SVG chart (This Week 1.245 vs Last Week 1.356)
 *           + "School Overview" 12-month mixed Bar & Area SVG chart (Week | Month | Year | All)
 * 3. Row 3: "School Calendar" (with orange highlighted day 5 / 14) + "Teacher Details" table with Good/Bad pills & pagination
 * 4. Row 4: "Unpaid Student Intuition" table with orange class icon, ID, Fees, Rank, Print & More actions
 */
export const AkademiHeroDashboard: React.FC<AkademiHeroDashboardProps> = ({
  isDark,
  onNavigateScreen,
  onNotify,
}) => {
  const [overviewPeriod, setOverviewPeriod] = useState<'Week' | 'Month' | 'Year' | 'All'>('Week');
  const [selectedDay, setSelectedDay] = useState<number>(5);
  const [teacherPage, setTeacherPage] = useState<number>(1);

  const cardBg = isDark ? 'bg-[#21232B] border-white/10 text-white' : 'bg-white border-[#E6E8F8] text-[#303972]';
  const mutedText = isDark ? 'text-[#9499B7]' : 'text-[#A098AE]';

  const teachers = [
    { name: 'Hanu (TS. Nguyễn Văn Minh)', subject: 'Programming / Toán', qual: 'B.Tech / TS', fee: '$ 217.70', perf: 'Good', code: 'SCR-TCH-02' as ScreenCode },
    { name: 'Hardy (ThS. Lê Thị Lan)', subject: 'Basic Algorithm', qual: 'B.E', fee: '$ 17.70', perf: 'Good', code: 'SCR-TCH-01' as ScreenCode },
    { name: 'Harry (ThS. Phạm Thu Hương)', subject: 'English (Thỉnh giảng)', qual: 'B.Tech', fee: '$ 219.70', perf: 'Good', code: 'SCR-TCH-04' as ScreenCode },
    { name: 'Harry John', subject: 'History', qual: 'B.Tech', fee: '$ 19.70', perf: 'Good', code: 'SCR-TCH-05' as ScreenCode },
    { name: 'Jack Karma', subject: 'Programming', qual: 'B.Tech', fee: '$ 192.70', perf: 'Good', code: 'SCR-TCH-03' as ScreenCode },
    { name: 'James', subject: 'History', qual: 'B.Com', fee: '$ 21.70', perf: 'Bad', code: 'SCR-BRD-02' as ScreenCode },
    { name: 'James Brown', subject: 'History', qual: 'B.Com', fee: '$ 15.70', perf: 'Bad', code: 'SCR-BRD-02' as ScreenCode },
    { name: 'Janny', subject: 'Basic Algorithm', qual: 'B.Tech', fee: '$ 21.70', perf: 'Good', code: 'SCR-TCH-06' as ScreenCode },
  ];

  const unpaidStudents = [
    {
      name: 'Jordan Nico (Nguyễn Hải An)',
      id: 'ID 123456789 (HS001)',
      cls: 'VII B (12A1)',
      fees: '$ 52,036',
      rank: 'First (GIỎI)',
      avatarBg: 'bg-[#303972]',
    },
    {
      name: 'Karen Hope (Trần Minh Châu)',
      id: 'ID 1234567812 (HS002)',
      cls: 'VII A (12A1)',
      fees: '$ 53,036',
      rank: 'First (KHÁ)',
      avatarBg: 'bg-[#FB7D5B]',
    },
    {
      name: 'Nadila Adja (Lê Quốc Bảo)',
      id: 'ID 1234567813 (HS003)',
      cls: 'VII A (12A1)',
      fees: '$ 54,036',
      rank: 'First (GIỎI)',
      avatarBg: 'bg-[#4D44B5]',
    },
  ];

  const barHeights = [68, 80, 65, 95, 45, 95, 75, 70, 90, 32, 70, 62];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const calendarDays = [
    [30, 1, 2, 3, 4, 5, 6],
    [7, 8, 9, 10, 11, 12, 13],
    [14, 15, 16, 17, 18, 19, 20],
    [21, 22, 23, 24, 25, 26, 27],
    [28, 29, 30, 31, 1, 2, 3],
    [4, 5, 6, 7, 8, 9, 10],
  ];

  return (
    <div className="space-y-6">
      {/* 1. TOP 4 KPI STRIP (Students 932, Teachers 754, Events 40, Foods 32k) */}
      <div className={`grid grid-cols-2 gap-4 rounded-[20px] border p-5 shadow-sm xl:grid-cols-4 ${cardBg}`}>
        {[
          {
            label: 'Students',
            value: '932',
            sub: 'SCR-STU-01 · Anti-IDOR',
            color: 'bg-[#4D44B5]',
            target: 'SCR-STU-01' as ScreenCode,
            icon: '🎓',
          },
          {
            label: 'Teachers',
            value: '754',
            sub: 'SCR-TCH-02 · Sổ điểm S3',
            color: 'bg-[#FB7D5B]',
            target: 'SCR-TCH-02' as ScreenCode,
            icon: '👨‍🏫',
          },
          {
            label: 'Events',
            value: '40',
            sub: 'SCR-BRD-04 · Phúc khảo 24h',
            color: 'bg-[#FCC43E]',
            target: 'SCR-BRD-04' as ScreenCode,
            icon: '📅',
          },
          {
            label: 'Foods & WORM',
            value: '32k',
            sub: 'SCR-ADM-06 · HMAC Chain',
            color: 'bg-[#303972]',
            target: 'SCR-ADM-06' as ScreenCode,
            icon: '🛡️',
          },
        ].map((item, idx) => (
          <button
            key={idx}
            onClick={() => onNavigateScreen(item.target)}
            className="flex items-center gap-4 rounded-2xl p-2 text-left transition hover:scale-[1.01]"
          >
            <div
              className={`keep-white-text flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl text-white shadow-md ${item.color}`}
            >
              {item.icon}
            </div>
            <div>
              <div className={`text-xs font-medium ${mutedText}`}>{item.label}</div>
              <div className="text-2xl font-extrabold tracking-tight">{item.value}</div>
              <div className="text-[10px] font-semibold text-[#4D44B5]">{item.sub}</div>
            </div>
          </button>
        ))}
      </div>

      {/* 2. CHARTS ROW: School Performance (Dual Wave) + School Overview (Bars + Area) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Left Chart: School Performance */}
        <div className={`rounded-[20px] border p-6 shadow-sm ${cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">School Performance</h3>
            <div className="flex items-center gap-5 text-xs">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#4D44B5]" />
                  <span className={mutedText}>This Week</span>
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold">1.245</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#FB7D5B]" />
                  <span className={mutedText}>Last Week</span>
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold">1.356</div>
              </div>
            </div>
          </div>

          {/* Smooth Bezier Dual Wave SVG */}
          <div className="mt-5">
            <svg viewBox="0 0 520 190" className="h-48 w-full overflow-visible">
              <defs>
                <linearGradient id="purpleWaveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4D44B5" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#4D44B5" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="orangeWaveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB7D5B" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#FB7D5B" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[30, 65, 100, 135, 165].map((y, i) => (
                <g key={i}>
                  <line
                    x1="40"
                    y1={y}
                    x2="505"
                    y2={y}
                    stroke={isDark ? 'rgba(255,255,255,0.06)' : '#F0F1FA'}
                    strokeWidth="1"
                  />
                  <text
                    x="5"
                    y={y + 4}
                    fill={isDark ? '#9499B7' : '#A098AE'}
                    fontSize="10"
                    fontFamily="Poppins"
                  >
                    {['560k', '480k', '400k', '320k', '240k'][i]}
                  </text>
                </g>
              ))}

              {/* Orange Wave (Last Week) */}
              <path
                d="M 45 45 C 85 45, 105 150, 145 150 C 185 150, 205 70, 245 70 C 285 70, 305 155, 345 155 C 385 155, 405 35, 445 35 C 475 35, 485 140, 505 155 L 505 170 L 45 170 Z"
                fill="url(#orangeWaveGrad)"
              />
              <path
                d="M 45 45 C 85 45, 105 150, 145 150 C 185 150, 205 70, 245 70 C 285 70, 305 155, 345 155 C 385 155, 405 35, 445 35 C 475 35, 485 140, 505 155"
                fill="none"
                stroke="#FB7D5B"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Purple Wave (This Week) */}
              <path
                d="M 45 160 C 85 150, 105 75, 145 75 C 185 75, 205 110, 245 110 C 285 110, 305 75, 345 75 C 385 75, 405 155, 445 155 C 475 155, 485 75, 505 75 L 505 170 L 45 170 Z"
                fill="url(#purpleWaveGrad)"
              />
              <path
                d="M 45 160 C 85 150, 105 75, 145 75 C 185 75, 205 110, 245 110 C 285 110, 305 75, 345 75 C 385 75, 405 155, 445 155 C 475 155, 485 75, 505 75"
                fill="none"
                stroke="#4D44B5"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* X-Axis Labels */}
              {['Week 01', 'Week 02', 'Week 03', 'Week 04', 'Week 05', 'Week 06'].map((w, i) => (
                <text
                  key={w}
                  x={55 + i * 84}
                  y="186"
                  fill={isDark ? '#9499B7' : '#A098AE'}
                  fontSize="10"
                >
                  {w}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Right Chart: School Overview */}
        <div className={`rounded-[20px] border p-6 shadow-sm ${cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">School Overview</h3>
            <div
              className={`flex rounded-xl p-1 text-xs ${
                isDark ? 'bg-[#16171B]' : 'bg-[#F3F4FF]'
              }`}
            >
              {(['Week', 'Month', 'Year', 'All'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setOverviewPeriod(p)}
                  className={`rounded-lg px-3 py-1 font-semibold transition ${
                    overviewPeriod === p
                      ? 'keep-white-text bg-[#4D44B5] text-white shadow-sm'
                      : mutedText
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* 12-Month Mixed Bar & Green Area Overlay SVG */}
          <div className="mt-5">
            <svg viewBox="0 0 520 190" className="h-48 w-full overflow-visible">
              <defs>
                <linearGradient id="greenAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4CBC9A" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#4CBC9A" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[25, 60, 95, 130, 165].map((y, i) => (
                <g key={i}>
                  <line
                    x1="32"
                    y1={y}
                    x2="505"
                    y2={y}
                    stroke={isDark ? 'rgba(255,255,255,0.06)' : '#F0F1FA'}
                    strokeWidth="1"
                  />
                  <text x="4" y={y + 4} fill={isDark ? '#9499B7' : '#A098AE'} fontSize="10">
                    {['100', '75', '50', '25', '0'][i]}
                  </text>
                </g>
              ))}

              {/* Green Area Polygon */}
              <path
                d="M 52 105 L 90 65 L 128 115 L 166 55 L 204 100 L 242 85 L 280 120 L 318 110 L 356 60 L 394 125 L 432 85 L 470 110 L 470 165 L 52 165 Z"
                fill="url(#greenAreaGrad)"
              />
              <path
                d="M 52 105 L 90 65 L 128 115 L 166 55 L 204 100 L 242 85 L 280 120 L 318 110 L 356 60 L 394 125 L 432 85 L 470 110"
                fill="none"
                stroke="#4CBC9A"
                strokeWidth="2"
              />

              {/* Dashed Red Line */}
              <path
                d="M 52 135 L 90 115 L 128 130 L 166 105 L 204 125 L 242 115 L 280 135 L 318 120 L 356 105 L 394 140 L 432 115 L 470 130"
                fill="none"
                stroke="#FB7D5B"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />

              {/* Vertical Purple Bars */}
              {barHeights.map((h, i) => {
                const x = 49 + i * 38;
                const barH = (h / 100) * 140;
                const y = 165 - barH;
                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width="6"
                      height={barH}
                      rx="3"
                      fill="#4D44B5"
                    />
                    <text
                      x={x - 6}
                      y="184"
                      fill={isDark ? '#9499B7' : '#A098AE'}
                      fontSize="10"
                    >
                      {months[i]}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-5 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4D44B5]" />
                <span>Number of Projects (Sổ điểm S3)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4CBC9A]" />
                <span>Revenue (Học phí VNPAY)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FB7D5B]" />
                <span>Active Appeals (Maker-Checker)</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CALENDAR + TEACHER DETAILS ROW */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* School Calendar (4 cols) */}
        <div className={`rounded-[20px] border p-6 shadow-sm xl:col-span-4 ${cardBg}`}>
          <h3 className="text-base font-bold">School Calendar</h3>
          <div className="mt-4 flex items-center justify-between text-xs font-semibold">
            <button
              onClick={() => onNotify('Lịch học vụ', 'Đã chuyển sang tháng trước.')}
              className="rounded-lg p-1.5 hover:bg-[#4D44B5]/10"
            >
              ‹
            </button>
            <span>May 2026 (Khóa sổ S3)</span>
            <button
              onClick={() => onNotify('Lịch học vụ', 'Đã chuyển sang tháng kế tiếp.')}
              className="rounded-lg p-1.5 hover:bg-[#4D44B5]/10"
            >
              ›
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className={`py-1 font-semibold ${mutedText}`}>
                {d}
              </div>
            ))}
            {calendarDays.flat().map((day, idx) => {
              const isHighlighted = day === selectedDay && idx < 25;
              const isMutedMonth = (idx === 0 && day === 30) || idx >= 32;
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDay(day)}
                  className={`flex h-9 w-9 mx-auto items-center justify-center rounded-full text-xs font-semibold transition ${
                    isHighlighted
                      ? 'keep-white-text bg-[#FB7D5B] text-white shadow-md shadow-[#FB7D5B]/40'
                      : isMutedMonth
                      ? 'text-slate-400/50'
                      : 'hover:bg-[#4D44B5]/10'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Teacher Details Table (8 cols) */}
        <div className={`rounded-[20px] border p-6 shadow-sm xl:col-span-8 ${cardBg}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Teacher Details (Phân công & Data Scope)</h3>
            <button
              onClick={() => onNavigateScreen('SCR-ADM-03')}
              className="text-xs font-bold text-[#4D44B5] hover:underline"
            >
              Quản lý Role (SCR-ADM-03) →
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${isDark ? 'border-white/10' : 'border-[#E6E8F8]'} ${mutedText}`}>
                  <th className="pb-3">Name ▴</th>
                  <th className="pb-3">Subject ⇅</th>
                  <th className="pb-3">Qualification ⇅</th>
                  <th className="pb-3">Fees ⇅</th>
                  <th className="pb-3 text-right">Performance ⇅</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-[#F0F1FA]'}`}>
                {teachers.map((t, i) => (
                  <tr
                    key={i}
                    onClick={() => onNavigateScreen(t.code)}
                    className="cursor-pointer transition hover:bg-[#4D44B5]/5"
                  >
                    <td className="py-2.5 font-semibold">{t.name}</td>
                    <td className={`py-2.5 ${mutedText}`}>{t.subject}</td>
                    <td className={`py-2.5 ${mutedText}`}>{t.qual}</td>
                    <td className="py-2.5 font-mono font-semibold">{t.fee}</td>
                    <td className="py-2.5 text-right">
                      <span
                        className={`inline-block rounded-full px-3 py-0.5 text-[11px] font-bold ${
                          t.perf === 'Good'
                            ? 'bg-[#4CBC9A]/15 text-[#4CBC9A]'
                            : 'bg-[#FF4550]/15 text-[#FF4550]'
                        }`}
                      >
                        {t.perf}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs">
            <span className={mutedText}>Showing 1 to 8 of 16 entries</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setTeacherPage(1)}
                className="px-2 py-1 text-slate-400 hover:text-[#4D44B5]"
              >
                ‹
              </button>
              {[1, 2].map((p) => (
                <button
                  key={p}
                  onClick={() => setTeacherPage(p)}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold ${
                    teacherPage === p
                      ? 'keep-white-text bg-[#4D44B5] text-white shadow-sm'
                      : 'text-slate-400 hover:bg-[#4D44B5]/10'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setTeacherPage(2)}
                className="px-2 py-1 text-slate-400 hover:text-[#4D44B5]"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. UNPAID STUDENT INTUITION TABLE */}
      <div className={`rounded-[20px] border p-6 shadow-sm ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">
            Unpaid Student Intuition (Công nợ Học phí & Chốt chặn Anti-IDOR)
          </h3>
          <button
            onClick={() => onNavigateScreen('SCR-STU-06')}
            className="keep-white-text rounded-full bg-[#4D44B5] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#3f379c]"
          >
            Cổng Thanh Toán VNPAY / MoMo (SCR-STU-06)
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr
                className={`rounded-xl ${
                  isDark ? 'bg-[#16171B]' : 'bg-[#F3F4FF]'
                } ${mutedText}`}
              >
                <th className="rounded-l-xl px-4 py-3">Name ▴</th>
                <th className="px-4 py-3">ID ⇅</th>
                <th className="px-4 py-3">Class ⇅</th>
                <th className="px-4 py-3">Fees ⇅</th>
                <th className="px-4 py-3">Rank ⇅</th>
                <th className="rounded-r-xl px-4 py-3 text-right">Action ⇅</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-[#F0F1FA]'}`}>
              {unpaidStudents.map((stu, idx) => (
                <tr key={idx} className="transition hover:bg-[#4D44B5]/5">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`keep-white-text flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white ${stu.avatarBg}`}
                      >
                        {stu.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-bold">{stu.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#4D44B5]">{stu.id}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="keep-white-text flex h-8 w-8 items-center justify-center rounded-full bg-[#FB7D5B] text-xs text-white shadow-sm">
                        👤
                      </span>
                      <div>
                        <div className={`text-[10px] ${mutedText}`}>Class</div>
                        <div className="font-bold">{stu.cls}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-sm font-extrabold">{stu.fees}</td>
                  <td className={`px-4 py-3.5 font-medium ${mutedText}`}>{stu.rank}</td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() =>
                          onNotify(
                            'UC-STU-13 · In Biên lai điện tử',
                            `Đã kết xuất PDF biên lai cho ${stu.name}.`
                          )
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-[#4D44B5]/10 hover:text-[#4D44B5]"
                        title="In biên lai"
                      >
                        🖨️
                      </button>
                      <button
                        onClick={() => onNavigateScreen('SCR-STU-06')}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-[#4D44B5]/10 hover:text-[#4D44B5]"
                      >
                        •••
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
