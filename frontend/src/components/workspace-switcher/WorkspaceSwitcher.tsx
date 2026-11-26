import React from 'react';
import {
  PRESET_ACCOUNTS,
  ScreenCode,
  UserSession,
  WorkspaceScope,
} from '../../services/api';

interface WorkspaceSwitcherProps {
  session: UserSession;
  academicContext: string;
  activeScreen: ScreenCode;
  onChangeAcademicContext: (ctx: string) => void;
  onSwitchWorkspace: (target: WorkspaceScope) => void;
  onSelectPresetAccount: (username: string) => void;
  onOpenStepUpModal: (targetAcr: 'S2' | 'S3', contextLabel: string) => void;
  onOpenAuthZoneScreen: (code: ScreenCode) => void;
}

/**
 * PHẦN I (Mục 1.1): Thanh Header Trên cùng (Top Bar) với 04 Component Toàn cục Đặc trưng:
 * 1. Global Academic Context Selector (`academic_years`, `semesters`)
 * 2. Workspace Switcher (`UC-04`, Hình 7 — Chỉ hiển thị cho Người kiêm nhiệm >= 2 roles, đổi màu Xanh Navy/Tím <-> Xanh Ngọc)
 * 3. ACR Security Level Badge (`⚪ ACR: S1` / `🔵 ACR: S2` / `🟡 ACR: S3 - Còn 04:30s`)
 * 4. Trigger cho Global Step-Up S2/S3 Modal (`UC-02`) & Truy cập nhanh Phân khu 0 (`SCR-AUTH-01..04`)
 */
export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({
  session,
  academicContext,
  activeScreen,
  onChangeAcademicContext,
  onSwitchWorkspace,
  onSelectPresetAccount,
  onOpenStepUpModal,
  onOpenAuthZoneScreen,
}) => {
  const isDualRoleUser = session.roles.length >= 2;

  // Đổi tông màu Header theo active_scope đúng đặc tả Phần I Mục 1.1.2
  const headerThemeClass =
    session.active_scope === 'BOARD'
      ? 'border-purple-500/40 bg-gradient-to-r from-slate-950 via-indigo-950/90 to-purple-950/80'
      : session.active_scope === 'TEACHER'
      ? 'border-emerald-500/40 bg-gradient-to-r from-slate-950 via-teal-950/90 to-emerald-950/80'
      : session.active_scope === 'ADMIN'
      ? 'border-sky-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-sky-950/70'
      : 'border-amber-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/70';

  return (
    <header className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-300 ${headerThemeClass}`}>
      <div className="mx-auto max-w-[1600px] px-4 py-2.5 sm:px-6">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
          {/* Left: Brand & Global Component #1 (Academic Context Selector) */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 font-black text-white shadow-lg">
                AS
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-tight text-white">
                    AuthShield-LMS
                  </span>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                    28 Screens · TCVN 11930 L3
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Global App Shell · <code className="text-sky-300">{activeScreen}</code> · Scope:{' '}
                  <b className="text-white">{session.active_scope}</b>
                </p>
              </div>
            </div>

            {/* Component 1: Global Academic Context Selector */}
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-xs">
              <span className="font-semibold text-slate-400">📅 Kỳ học:</span>
              <select
                aria-label="Bộ chọn Năm học & Học kỳ Toàn cục"
                value={academicContext}
                onChange={(e) => onChangeAcademicContext(e.target.value)}
                className="bg-transparent font-bold text-amber-300 focus:outline-none"
              >
                <option value="2026-2027-HK1" className="bg-slate-900 text-white">
                  Năm học: 2026 - 2027 | Học kỳ I (Đang mở sổ — Khóa sổ sau 14 ngày)
                </option>
                <option value="2026-2027-HK2" className="bg-slate-900 text-white">
                  Năm học: 2026 - 2027 | Học kỳ II (Sắp tới — UPCOMING)
                </option>
                <option value="2025-2026-ALL" className="bg-slate-900 text-white">
                  Năm học: 2025 - 2026 | Cả năm (Đã lưu trữ khóa sổ — ARCHIVED_LOCKED)
                </option>
              </select>
            </div>
          </div>

          {/* Right: Component #2 (Workspace Switcher), Component #3 (ACR Badge), Persona Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Component 2: Workspace Switcher (UC-04 - Chỉ hiển thị cho Người kiêm nhiệm >= 2 roles) */}
            {isDualRoleUser ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-slate-950/90 p-1">
                <span className="px-2 text-[11px] font-bold text-slate-300">
                  UC-04 Switcher:
                </span>
                <button
                  onClick={() => onSwitchWorkspace('BOARD')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    session.active_scope === 'BOARD'
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/40'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  🟣 Góc Quản Lý (BOARD)
                </button>
                <button
                  onClick={() => onSwitchWorkspace('TEACHER')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    session.active_scope === 'TEACHER'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/40'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  🟢 Góc Giảng Dạy (TEACHER)
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-400">
                Vai trò đơn: <b className="text-white">{session.roles[0]}</b> (Ẩn Switcher)
              </div>
            )}

            {/* Component 3: ACR Security Level Badge */}
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                session.current_acr === 'S3'
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : session.current_acr === 'S2'
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  : 'border-slate-600 bg-slate-800 text-slate-200'
              }`}
            >
              <span>
                {session.current_acr === 'S3'
                  ? '🟡 ACR: S3 (Ký số HSM/FIDO2 Active - Còn 04:30s)'
                  : session.current_acr === 'S2'
                  ? '🔵 ACR: S2 (Đã xác thực MFA TOTP/SMS)'
                  : '⚪ ACR: S1 (Mật khẩu)'}
              </span>
              {session.current_acr === 'S1' && (
                <button
                  onClick={() => onOpenStepUpModal('S2', 'STEP_UP_MFA_S2')}
                  className="rounded-md bg-sky-600 px-2 py-0.5 text-[11px] text-white hover:bg-sky-500"
                >
                  Nâng S2
                </button>
              )}
              {session.current_acr !== 'S3' && (
                <button
                  onClick={() => onOpenStepUpModal('S3', 'STEP_UP_HSM_S3')}
                  className="rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-extrabold text-slate-950 hover:bg-amber-400"
                >
                  Step-Up S3
                </button>
              )}
            </div>

            {/* Persona / Role Selector to test all 5 Zones */}
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5">
              <span className="text-[11px] text-slate-400">Tài khoản:</span>
              <select
                aria-label="Chọn tài khoản mô phỏng"
                value={session.username}
                onChange={(e) => onSelectPresetAccount(e.target.value)}
                className="bg-transparent text-xs font-bold text-sky-300 focus:outline-none"
              >
                {Object.values(PRESET_ACCOUNTS).map((acc) => (
                  <option key={acc.username} value={acc.username} className="bg-slate-900 text-white">
                    {acc.full_name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => onOpenAuthZoneScreen('SCR-AUTH-01')}
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
            >
              🔑 Cổng SSO (Z0)
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
