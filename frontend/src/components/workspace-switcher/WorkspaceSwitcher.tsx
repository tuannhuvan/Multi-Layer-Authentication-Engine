import React from 'react';
import { Layers, Shield } from 'lucide-react';
import {
  PRESET_ACCOUNTS,
  ScreenCode,
  UserSession,
  WorkspaceScope,
} from '../../services/api';

interface WorkspaceSwitcherProps {
  session: UserSession;
  academicContext: string;
  activeScreen?: ScreenCode;
  variant?: 'topbar' | 'drawer';
  onChangeAcademicContext: (ctx: string) => void;
  onSwitchWorkspace: (target: WorkspaceScope) => void;
  onSelectPresetAccount?: (username: string) => void;
  onOpenStepUpModal: (targetAcr: 'S2' | 'S3', contextLabel: string) => void;
  onOpenAuthZoneScreen?: (code: ScreenCode) => void;
}

/**
 * UC-04 Modular Academic Context, Dual-Role Workspace Switcher & ACR Step-Up Trigger.
 * Rendered directly inside AppShellLayout Topbar (Desktop) and Mobile Navigation Drawer (390px).
 */
export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = React.memo(
  ({
    session,
    academicContext,
    variant = 'topbar',
    onChangeAcademicContext,
    onSwitchWorkspace,
    onSelectPresetAccount,
    onOpenStepUpModal,
  }) => {
    const isDualRoleUser =
      session.roles.includes('ROLE_BOARD') && session.roles.includes('ROLE_TEACHER');
    const isDrawer = variant === 'drawer';

    return (
      <div
        className={
          isDrawer
            ? 'flex flex-col gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3'
            : 'flex flex-wrap items-center gap-2'
        }
      >
        {/* Academic Year & Semester Context Selector */}
        <div className={isDrawer ? 'w-full' : 'hidden md:block'}>
          {isDrawer && (
            <label
              htmlFor="drawer-academic-context"
              className="mb-1 block text-xs font-semibold text-[#64748B]"
            >
              Năm học & Học kỳ làm việc
            </label>
          )}
          <select
            id={isDrawer ? 'drawer-academic-context' : 'topbar-academic-context'}
            aria-label="Chọn Năm học và Học kỳ"
            value={academicContext}
            onChange={(e) => onChangeAcademicContext(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="2026-2027-HK1">2026–2027 · Học kỳ I (Mở sổ)</option>
            <option value="2026-2027-HK2">2026–2027 · Học kỳ II (Sắp tới)</option>
            <option value="2025-2026-ALL">2025–2026 · Cả năm (Đã khóa)</option>
          </select>
        </div>

        {/* Dual-Role Workspace Switcher (BOARD <-> TEACHER) */}
        {isDualRoleUser && (
          <div
            role="group"
            aria-label="Chuyển đổi góc làm việc kiêm nhiệm"
            className={`flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs ${
              isDrawer ? 'w-full justify-between' : ''
            }`}
          >
            <span className="hidden xl:inline-flex items-center gap-1 px-2 font-medium text-[#64748B]">
              <Layers className="h-3.5 w-3.5" />
              <span>Góc:</span>
            </span>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('BOARD')}
              className={`h-8 flex-1 rounded-md px-3 font-semibold transition ${
                session.active_scope === 'BOARD'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Quản lý (BGH)
            </button>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('TEACHER')}
              className={`h-8 flex-1 rounded-md px-3 font-semibold transition ${
                session.active_scope === 'TEACHER'
                  ? 'bg-[#0D9488] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Giảng dạy (GV)
            </button>
          </div>
        )}

        {/* Quick Persona Switcher in Demo/Sandbox Mode */}
        {onSelectPresetAccount && (
          <div className={isDrawer ? 'w-full' : 'hidden 2xl:block'}>
            {isDrawer && (
              <label
                htmlFor="drawer-persona-select"
                className="mb-1 block text-xs font-semibold text-[#64748B]"
              >
                Chuyển nhanh tài khoản kiểm thử
              </label>
            )}
            <select
              id={isDrawer ? 'drawer-persona-select' : 'topbar-persona-select'}
              aria-label="Chuyển nhanh tài khoản kiểm thử"
              value={session.username}
              onChange={(e) => onSelectPresetAccount(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
            >
              {Object.values(PRESET_ACCOUNTS).map((acc) => (
                <option key={acc.username} value={acc.username}>
                  {acc.username} ({acc.active_scope})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* ACR Step-Up S2 / S3 Security Trigger */}
        <button
          type="button"
          onClick={() =>
            onOpenStepUpModal(
              session.current_acr === 'S1' ? 'S2' : 'S3',
              session.current_acr === 'S1' ? 'STEP_UP_MFA_S2' : 'STEP_UP_HSM_S3'
            )
          }
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
            isDrawer ? 'w-full' : ''
          } ${
            session.current_acr === 'S3'
              ? 'border-emerald-200 bg-[#F0FDF4] text-emerald-700 hover:bg-emerald-100/70'
              : session.current_acr === 'S2'
                ? 'border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100/80'
                : 'border-amber-200 bg-[#FFFBEB] text-amber-700 hover:bg-amber-100/70'
          }`}
          title="Nâng cấp mức xác thực phiên (Step-Up S2/S3)"
        >
          <Shield className="h-3.5 w-3.5 shrink-0" />
          <span className="font-mono tabular-nums">
            ACR:{session.current_acr}
            {session.current_acr !== 'S3' ? ' · Nâng cấp' : ' · HSM'}
          </span>
        </button>
      </div>
    );
  }
);

WorkspaceSwitcher.displayName = 'WorkspaceSwitcher';
