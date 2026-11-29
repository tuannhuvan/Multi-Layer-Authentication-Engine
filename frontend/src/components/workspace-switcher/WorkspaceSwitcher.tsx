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
 * DESIGN TRINITY (Impeccable + Hallmark + Taste-Skill):
 * - Hallmark Surface Hierarchy: 1px hairline border (`border-white/[0.07]`), deep obsidian backdrop (`#090D16/95`)
 * - Impeccable `quieter` & `typeset`: Restrained enterprise status indicators, tabular numerals on countdowns
 * - Preserves all 4 mandatory security components from Google Docs Spec §1.1:
 *   1. Global Academic Context Selector
 *   2. Workspace Switcher (UC-04 — Navy/Indigo accent for BOARD, Emerald/Teal accent for TEACHER)
 *   3. ACR Security Level Badge (S1 / S2 / S3)
 *   4. Global Step-Up S2/S3 Modal Trigger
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

  const scopeAccentBorder =
    session.active_scope === 'BOARD'
      ? 'border-indigo-500/30 bg-[#0A0E1A]/95'
      : session.active_scope === 'TEACHER'
        ? 'border-emerald-500/30 bg-[#081214]/95'
        : session.active_scope === 'ADMIN'
          ? 'border-sky-500/25 bg-[#090D16]/95'
          : 'border-amber-500/25 bg-[#090D16]/95';

  const scopeIndicatorDot =
    session.active_scope === 'BOARD'
      ? 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.6)]'
      : session.active_scope === 'TEACHER'
        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
        : session.active_scope === 'ADMIN'
          ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]'
          : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]';

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-colors duration-200 ${scopeAccentBorder}`}
    >
      <div className="mx-auto flex max-w-[1640px] flex-col gap-2.5 px-4 py-2.5 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
        {/* Left Group: Brand Identity + Component #1 (Global Academic Context Selector) */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 pr-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] font-mono text-xs font-bold tracking-tighter text-white shadow-inner">
              AS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-white">
                  AuthShield-LMS
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300">
                  <span className={`h-1.5 w-1.5 rounded-full ${scopeIndicatorDot}`} />
                  TCVN 11930 · L3
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                <span>{activeScreen}</span>
                <span className="text-slate-600">/</span>
                <span className="text-slate-300">{session.active_scope}</span>
              </div>
            </div>
          </div>

          <div className="h-5 w-px bg-white/[0.08] hidden sm:block" />

          {/* Component 1: Global Academic Context Selector */}
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#05070C] px-2.5 py-1.5 text-xs">
            <span className="text-[11px] font-medium text-slate-400">Kỳ học</span>
            <select
              aria-label="Bộ chọn Năm học & Học kỳ Toàn cục"
              value={academicContext}
              onChange={(e) => onChangeAcademicContext(e.target.value)}
              className="bg-transparent font-medium text-slate-100 focus:outline-none"
            >
              <option value="2026-2027-HK1" className="bg-[#0C111D] text-slate-100">
                2026–2027 · Học kỳ I (Đang mở sổ — Khóa sau 14 ngày)
              </option>
              <option value="2026-2027-HK2" className="bg-[#0C111D] text-slate-100">
                2026–2027 · Học kỳ II (UPCOMING)
              </option>
              <option value="2025-2026-ALL" className="bg-[#0C111D] text-slate-100">
                2025–2026 · Cả năm (ARCHIVED_LOCKED)
              </option>
            </select>
          </div>
        </div>

        {/* Right Group: Component #2 (Workspace Switcher), Component #3 (ACR Badge), Persona & SSO Trigger */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Component 2: Workspace Switcher (UC-04 — Only for Multi-Role users) */}
          {isDualRoleUser ? (
            <div className="flex items-center rounded-lg border border-white/[0.09] bg-[#05070C] p-0.5 text-xs">
              <span className="px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                UC-04
              </span>
              <button
                onClick={() => onSwitchWorkspace('BOARD')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all duration-150 ${session.active_scope === 'BOARD'
                  ? 'bg-indigo-600/90 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-300" />
                Góc Quản Lý (BOARD)
              </button>
              <button
                onClick={() => onSwitchWorkspace('TEACHER')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-all duration-150 ${session.active_scope === 'TEACHER'
                  ? 'bg-emerald-600/90 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Góc Giảng Dạy (TEACHER)
              </button>
            </div>
          ) : (
            <div className="rounded-lg border border-white/[0.07] bg-[#05070C] px-2.5 py-1.5 font-mono text-[11px] text-slate-400">
              Role: <span className="text-slate-200">{session.roles[0]}</span>
            </div>
          )}

          {/* Component 3: ACR Security Level Badge */}
          <div
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium ${session.current_acr === 'S3'
              ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
              : session.current_acr === 'S2'
                ? 'border-sky-500/35 bg-sky-500/10 text-sky-200'
                : 'border-white/[0.1] bg-white/[0.03] text-slate-300'
              }`}
          >
            <span className="font-mono text-[11px] font-semibold">
              {session.current_acr === 'S3'
                ? 'ACR:S3 · HSM Active (04:30s)'
                : session.current_acr === 'S2'
                  ? 'ACR:S2 · MFA TOTP/SMS'
                  : 'ACR:S1 · Password'}
            </span>
            {session.current_acr === 'S1' && (
              <button
                onClick={() => onOpenStepUpModal('S2', 'STEP_UP_MFA_S2')}
                className="rounded border border-sky-400/30 bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/30"
              >
                +S2
              </button>
            )}
            {session.current_acr !== 'S3' && (
              <button
                onClick={() => onOpenStepUpModal('S3', 'STEP_UP_HSM_S3')}
                className="rounded border border-amber-400/40 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
              >
                Step-Up S3
              </button>
            )}
          </div>

          {/* Account Persona Switcher */}
          <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#05070C] px-2.5 py-1.5">
            <span className="text-[11px] text-slate-400">Phiên:</span>
            <select
              aria-label="Chọn tài khoản mô phỏng"
              value={session.username}
              onChange={(e) => onSelectPresetAccount(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none"
            >
              {Object.values(PRESET_ACCOUNTS).map((acc) => (
                <option key={acc.username} value={acc.username} className="bg-[#0C111D] text-slate-100">
                  {acc.full_name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => onOpenAuthZoneScreen('SCR-AUTH-01')}
            className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08]"
          >
            Cổng SSO (Z0)
          </button>
        </div>
      </div>
    </header>
  );
};
