import React, { Suspense, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpenCheck,
  Building2,
  ChevronRight,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  Settings,
  ShieldCheck,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { WorkspaceScope } from '../services/api';
import { useAuthShield } from '../context/AuthShieldContext';
import { WorkspaceSwitcher } from '../components/workspace-switcher/WorkspaceSwitcher';
import { StatusPill } from '../components/common/StatusPill';
import { AlertFeedbackBanner } from '../components/common/StateFeedback';
import { ConfirmActionModal } from '../components/common/ConfirmActionModal';

const AkademiRightDrawer = React.lazy(() =>
  import('../components/common/AkademiRightDrawer').then((m) => ({
    default: m.AkademiRightDrawer,
  }))
);
const StepUpS3Modal = React.lazy(() =>
  import('../components/common/StepUpS3Modal').then((m) => ({ default: m.StepUpS3Modal }))
);

const RECENT_STUDENTS = [
  { name: 'Nguyễn Hải An', cls: 'HS001 · Lớp 12A1', initials: 'HA' },
  { name: 'Trần Minh Châu', cls: 'HS002 · Lớp 12A1', initials: 'MC' },
  { name: 'Lê Quốc Bảo', cls: 'HS003 · Lớp 12A1', initials: 'QB' },
  { name: 'Phạm Hoàng Long', cls: 'HS004 · Lớp 12A1', initials: 'HL' },
  { name: 'Hoàng Minh Tuấn', cls: 'HS005 · Lớp 10A1', initials: 'MT' },
];

const AUDIT_ACTIVITY_MESSAGES = [
  { name: 'Nguyễn Hải An', time: '12:45', msg: 'Đã nộp bài tập Tích phân #45 (SHA-256)' },
  { name: 'TS. Nguyễn Văn Minh', time: '12:30', msg: 'Đơn phúc khảo GA-2026-089 chờ duyệt S3' },
  { name: 'Đồng bộ CSDL Ngành', time: '11:15', msg: 'Đã đồng bộ 1,240 học bạ điện tử' },
  { name: 'VNPAY Webhook', time: '10:50', msg: 'Gạch nợ học phí HK1 mã EREC-8812' },
];

/**
 * CLEAN-03, CLEAN-06, UI-02, UI-04: Scientific Light Mode Shell (60-30-10, 8pt Grid).
 * - Collapsible Left Sidebar (256px <-> 72px icon-rail)
 * - 60px Sticky Topbar with Breadcrumb, WorkspaceSwitcher, StatusPill, Profile menu
 * - Mobile Drawer (390px) including Academic Year/Semester Selector
 * - Explicit Offline Fallback Warning Banner when backend is unreachable
 */
export const AppShellLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    session,
    academicContext,
    setAcademicContext,
    viewMode,
    activeScreen,
    currentScreenDef,
    allowedWorkspaceScreens,
    allowedSelfServiceScreens,
    canSeeAkademiDashboard,
    isParentPortal,
    isOfflineFallback,
    isSubmitting,
    alertBanner,
    dismissAlert,
    notifySuccess,
    handleLogout,
    handleSelectPresetAccount,
    handleSwitchWorkspace,
    navigateToScreen,
    openDashboardView,
    openProfileView,
    openStepUpModal,
    stepUpModalOpen,
    stepUpTargetAcr,
    stepUpContext,
    closeStepUpModal,
    handleConfirmStepUp,
    confirmModal,
    closeConfirmModal,
    executeConfirmModal,
  } = useAuthShield();

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [showRightPanel, setShowRightPanel] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);

  const activeRoleMeta = useMemo(() => {
    const map: Record<WorkspaceScope, { label: string; badge: string; icon: React.ReactNode }> = {
      ADMIN: {
        label: 'Quản trị & WORM',
        badge: 'Quản trị Hệ thống',
        icon: <Settings className="h-4 w-4 shrink-0" />,
      },
      BOARD: {
        label: 'Ban Giám hiệu',
        badge: 'Ban Giám hiệu',
        icon: <Building2 className="h-4 w-4 shrink-0" />,
      },
      TEACHER: {
        label: 'Giảng dạy',
        badge: 'Giáo viên',
        icon: <BookOpenCheck className="h-4 w-4 shrink-0" />,
      },
      STUDENT: isParentPortal
        ? {
            label: 'Phụ huynh',
            badge: 'Phụ huynh Học sinh',
            icon: <Users className="h-4 w-4 shrink-0" />,
          }
        : {
            label: 'Học sinh',
            badge: 'Học sinh',
            icon: <GraduationCap className="h-4 w-4 shrink-0" />,
          },
    };
    return map[session.active_scope];
  }, [session.active_scope, isParentPortal]);

  const renderSidebarNavigation = (collapsed: boolean, isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand Row + Collapse / Close Button */}
        <div
          className={`flex items-center pb-4 border-b border-[#E2E8F0] ${
            collapsed ? 'justify-center' : 'justify-between px-1'
          }`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold tracking-tight text-[#0F172A]">
                  AuthShield-LMS
                </div>
                <div className="truncate text-xs font-medium text-[#64748B]">
                  TCVN 11930 Cấp độ 3
                </div>
              </div>
            </div>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
              aria-label="Đóng ngăn điều hướng"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition hover:bg-slate-50 hover:text-[#0F172A]"
              aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              title={collapsed ? 'Mở rộng thanh bên (256px)' : 'Thu gọn thanh bên (72px)'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Mobile Drawer Academic Context & Workspace Switcher */}
        {isMobileDrawer && (
          <div className="mt-4">
            <WorkspaceSwitcher
              variant="drawer"
              session={session}
              academicContext={academicContext}
              activeScreen={activeScreen}
              onChangeAcademicContext={setAcademicContext}
              onSwitchWorkspace={(ws) => {
                void handleSwitchWorkspace(ws);
                setMobileMenuOpen(false);
              }}
              onSelectPresetAccount={(u) => {
                void handleSelectPresetAccount(u);
                setMobileMenuOpen(false);
              }}
              onOpenStepUpModal={(acr, ctx) => {
                setMobileMenuOpen(false);
                openStepUpModal(acr, ctx);
              }}
            />
          </div>
        )}

        {/* Active User Summary Card */}
        <button
          type="button"
          onClick={() => {
            openProfileView();
            setMobileMenuOpen(false);
          }}
          className={`mt-4 mb-4 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-left transition hover:border-blue-300 hover:bg-blue-50/50 ${
            collapsed ? 'flex justify-center' : ''
          }`}
          title="Xem Hồ sơ cá nhân"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
              {session.full_name.slice(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-[#0F172A]">
                  {session.full_name.split('(')[0].trim()}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <StatusPill tone="primary" className="px-2 py-0 text-[11px]">
                    {activeRoleMeta.badge}
                  </StatusPill>
                </div>
              </div>
            )}
          </div>
        </button>

        {/* Primary Navigation */}
        <nav aria-label="Điều hướng phân hệ" className="space-y-1 text-sm">
          {canSeeAkademiDashboard && (
            <button
              type="button"
              onClick={() => {
                openDashboardView();
                setMobileMenuOpen(false);
              }}
              title="Tổng quan Điều hành"
              className={`flex h-10 w-full items-center rounded-lg px-3 font-semibold transition ${
                collapsed ? 'justify-center' : 'justify-between'
              } ${
                viewMode === 'AKADEMI_DASHBOARD'
                  ? 'bg-blue-50 text-[#2563EB] border border-blue-200'
                  : 'text-[#1E293B] hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Tổng quan Điều hành</span>}
              </span>
            </button>
          )}

          {/* Role-Scoped Screens */}
          <div className="pt-2">
            {!collapsed && (
              <div className="flex items-center gap-2 px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <span className="text-[#2563EB]">{activeRoleMeta.icon}</span>
                <span>
                  {activeRoleMeta.label} ({allowedWorkspaceScreens.length})
                </span>
              </div>
            )}

            <div className="space-y-1">
              {allowedWorkspaceScreens.map((scr) => {
                const isCurrent = viewMode === 'SCREEN_DETAIL' && activeScreen === scr.code;
                const shortIdx = scr.code.split('-')[2];
                return (
                  <button
                    type="button"
                    key={scr.code}
                    title={`${scr.code} · ${scr.shortTitle}`}
                    onClick={() => {
                      navigateToScreen(scr.code);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[40px] w-full items-center rounded-lg px-3 py-2 text-left text-sm transition ${
                      collapsed ? 'justify-center' : 'justify-between'
                    } ${
                      isCurrent
                        ? 'bg-blue-50 font-semibold text-[#2563EB] border border-blue-200'
                        : 'text-[#1E293B] hover:bg-slate-100'
                    }`}
                  >
                    {collapsed ? (
                      <span className="font-mono text-xs font-bold tabular-nums">{shortIdx}</span>
                    ) : (
                      <>
                        <span className="truncate">{scr.shortTitle}</span>
                        <span className="ml-2 shrink-0 font-mono text-xs text-[#64748B] tabular-nums">
                          {shortIdx}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Self-Service Security Screens */}
          <div className="pt-4">
            {!collapsed && (
              <div className="flex items-center gap-2 px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <KeyRound className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Tài khoản & Bảo mật</span>
              </div>
            )}
            <div className="space-y-1">
              {allowedSelfServiceScreens.map((scr) => {
                const isCurrent = viewMode === 'SCREEN_DETAIL' && activeScreen === scr.code;
                const shortIdx = scr.code.split('-')[2];
                return (
                  <button
                    type="button"
                    key={scr.code}
                    title={`${scr.code} · ${scr.shortTitle}`}
                    onClick={() => {
                      navigateToScreen(scr.code);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[40px] w-full items-center rounded-lg px-3 py-2 text-left text-sm transition ${
                      collapsed ? 'justify-center' : 'justify-between'
                    } ${
                      isCurrent
                        ? 'bg-blue-50 font-semibold text-[#2563EB] border border-blue-200'
                        : 'text-[#1E293B] hover:bg-slate-100'
                    }`}
                  >
                    {collapsed ? (
                      <span className="font-mono text-xs font-bold tabular-nums">A{shortIdx}</span>
                    ) : (
                      <>
                        <span className="truncate">{scr.shortTitle}</span>
                        <span className="ml-2 shrink-0 font-mono text-xs text-[#64748B] tabular-nums">
                          {shortIdx}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      {/* Footer Compliance Indicator */}
      <div className="mt-6 border-t border-[#E2E8F0] pt-3 px-1 text-xs text-[#64748B]">
        {collapsed ? (
          <div className="flex justify-center" title="Chuẩn TCVN 11930 L3">
            <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#1E293B]">Zero Trust V2.1</span>
            <StatusPill tone="success" dot>
              L3 Ready
            </StatusPill>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Desktop Collapsible Left Sidebar (256px <-> 72px) */}
        <aside
          className={`hidden lg:block shrink-0 border-r border-[#E2E8F0] bg-white select-none transition-all duration-150 ${
            sidebarCollapsed ? 'w-[72px]' : 'w-64'
          }`}
        >
          <div className="sticky top-0 h-screen overflow-y-auto">
            {renderSidebarNavigation(sidebarCollapsed, false)}
          </div>
        </aside>

        {/* Mobile Drawer Overlay (390px friendly) */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[86vw] overflow-y-auto border-r border-[#E2E8F0] bg-white shadow-xl">
              {renderSidebarNavigation(false, true)}
            </aside>
          </div>
        )}

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* 60px Sticky Topbar */}
          <header className="sticky top-0 z-20 min-h-[60px] border-b border-[#E2E8F0] bg-white/95 px-4 py-2.5 backdrop-blur-md sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Mobile Trigger + Breadcrumb & Current Title */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-slate-50 lg:hidden"
                  aria-label="Mở menu điều hướng"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <div className="min-w-0">
                  <nav
                    aria-label="Breadcrumb"
                    className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]"
                  >
                    <span className="font-medium text-[#1E293B]">
                      {isParentPortal ? 'Cổng Phụ huynh' : activeRoleMeta.badge}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-mono font-semibold text-[#2563EB]">
                      {viewMode === 'USER_PROFILE'
                        ? '/profile'
                        : viewMode === 'AKADEMI_DASHBOARD'
                          ? '/dashboard'
                          : currentScreenDef.route}
                    </span>
                  </nav>
                  <h1 className="truncate text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
                    {viewMode === 'USER_PROFILE'
                      ? 'Hồ sơ Định danh Cá nhân'
                      : viewMode === 'AKADEMI_DASHBOARD' && canSeeAkademiDashboard
                        ? 'Tổng quan Điều hành Trường học'
                        : `${currentScreenDef.code} · ${currentScreenDef.shortTitle}`}
                  </h1>
                </div>
              </div>

              {/* Right: WorkspaceSwitcher + Right Panel + Notifications + Avatar */}
              <div className="flex flex-wrap items-center gap-2">
                <WorkspaceSwitcher
                  variant="topbar"
                  session={session}
                  academicContext={academicContext}
                  activeScreen={activeScreen}
                  onChangeAcademicContext={setAcademicContext}
                  onSwitchWorkspace={(ws) => void handleSwitchWorkspace(ws)}
                  onSelectPresetAccount={(u) => void handleSelectPresetAccount(u)}
                  onOpenStepUpModal={(acr, ctx) => openStepUpModal(acr, ctx)}
                />

                <button
                  type="button"
                  onClick={() => setShowRightPanel((v) => !v)}
                  className={`hidden xl:flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                    showRightPanel
                      ? 'border-blue-300 bg-blue-50 text-[#2563EB]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                  aria-label="Ẩn hoặc hiện ngăn hoạt động bên phải"
                  title="Ngăn hoạt động & kiểm toán nhanh"
                >
                  <PanelRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    notifySuccess(
                      'Trạng thái bảo mật phiên',
                      `Phiên JWT hợp lệ · Cấp xác thực ACR=${session.current_acr} · Múi giờ chuẩn UTC.`
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition hover:bg-slate-50 hover:text-[#0F172A]"
                  aria-label="Thông báo hệ thống"
                  title="Thông báo hệ thống"
                >
                  <Bell className="h-4 w-4" />
                </button>

                {/* User Menu Dropdown */}
                <div className="relative select-none">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((v) => !v)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-xs font-bold text-[#2563EB] transition hover:bg-blue-100"
                    aria-label="Tài khoản & Đăng xuất"
                    title="Tài khoản & Đăng xuất"
                  >
                    {session.full_name.slice(0, 2).toUpperCase()}
                  </button>

                  {profileMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setProfileMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-12 z-40 w-60 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white py-1.5 text-[#0F172A] shadow-lg">
                        <div className="border-b border-[#E2E8F0] px-4 py-2.5">
                          <div className="truncate text-sm font-semibold text-[#0F172A]">
                            {session.username}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-[#64748B]">
                            {activeRoleMeta.badge} · ACR:{session.current_acr}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            openProfileView();
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-[#1E293B] hover:bg-slate-50"
                        >
                          <User className="h-4 w-4 text-[#2563EB]" />
                          <span>Hồ sơ cá nhân</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            handleLogout();
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Offline Contract Fallback Warning Banner (UI-03) */}
          {isOfflineFallback && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-[#FFFBEB] px-4 py-2.5 text-xs text-amber-900 sm:px-6"
            >
              <div className="flex items-center gap-2 font-medium">
                <WifiOff className="h-4 w-4 shrink-0 text-[#D97706]" />
                <span>
                  <b>Chế độ Offline Contract Fallback:</b> Máy chủ Spring Boot (cổng 8080) hiện chưa phản hồi. Dữ liệu đang hiển thị từ bộ mô phỏng hợp đồng cục bộ — thao tác chưa ghi bền vững lên máy chủ.
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="h-3 w-3 text-[#D97706]" />
                OFFLINE_FALLBACK
              </span>
            </div>
          )}

          {/* Main Content Padding (8pt Grid: 16px mobile, 24px desktop) */}
          <main className="flex-1 p-4 sm:p-6">
            {canSeeAkademiDashboard && viewMode !== 'USER_PROFILE' && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1 text-xs shadow-2xs">
                  <button
                    type="button"
                    onClick={openDashboardView}
                    className={`h-8 rounded-lg px-3.5 font-semibold transition ${
                      viewMode === 'AKADEMI_DASHBOARD'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Bảng điều khiển Tổng quan
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToScreen(activeScreen)}
                    className={`h-8 rounded-lg px-3.5 font-semibold transition ${
                      viewMode === 'SCREEN_DETAIL'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    Nghiệp vụ chi tiết ({activeScreen})
                  </button>
                </div>
              </div>
            )}

            {alertBanner && (
              <AlertFeedbackBanner
                type={alertBanner.type}
                title={alertBanner.title}
                detail={alertBanner.detail}
                traceId={alertBanner.traceId}
                errorCode={alertBanner.errorCode}
                onDismiss={dismissAlert}
              />
            )}

            {children}
          </main>
        </div>

        {/* Optional Right Activity Drawer (Lazy-Loaded) */}
        {showRightPanel && (
          <Suspense fallback={null}>
            <AkademiRightDrawer
              students={RECENT_STUDENTS}
              messages={AUDIT_ACTIVITY_MESSAGES}
              onNavigateScreen={navigateToScreen}
            />
          </Suspense>
        )}
      </div>

      {/* Global Step-Up S2 / S3 Modal (Lazy-Loaded) */}
      {stepUpModalOpen && (
        <Suspense fallback={null}>
          <StepUpS3Modal
            isOpen={stepUpModalOpen}
            targetAcr={stepUpTargetAcr}
            actionContext={stepUpContext}
            isSubmitting={isSubmitting}
            onClose={closeStepUpModal}
            onConfirmStepUp={(acr, method, pin) => void handleConfirmStepUp(acr, method, pin)}
          />
        </Suspense>
      )}

      {/* Global Confirmation Modal before Critical Operations */}
      <ConfirmActionModal
        isOpen={confirmModal !== null}
        title={confirmModal?.title || ''}
        description={confirmModal?.description || ''}
        consequenceNote={confirmModal?.consequenceNote}
        confirmLabel={confirmModal?.confirmLabel || 'Xác nhận'}
        tone={confirmModal?.tone || 'primary'}
        isSubmitting={isSubmitting}
        onCancel={closeConfirmModal}
        onConfirm={() => void executeConfirmModal()}
      />
    </div>
  );
};
