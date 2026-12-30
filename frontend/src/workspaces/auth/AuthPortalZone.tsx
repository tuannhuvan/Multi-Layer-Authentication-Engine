import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  PRESET_ACCOUNTS,
  ScreenCode,
  UserSession,
  WorkspaceScope,
} from '../../services/api';
import { useCountdown } from '../../hooks/useCountdown';
import { useAuthShield } from '../../context/AuthShieldContext';
import { EmptyState, InlineValidationHint } from '../../components/common/StateFeedback';
import { StatusPill } from '../../components/common/StatusPill';

interface AuthPortalZoneProps {
  activeScreen: ScreenCode;
  session: UserSession;
  isSubmitting?: boolean;
  onSelectScreen: (code: ScreenCode) => void;
  onLoginSuccess: (username: string) => void;
  onSwitchWorkspace: (target: WorkspaceScope) => void;
  onTriggerLockout423: () => void;
  onOpenStepUpModal: (targetAcr: 'S2' | 'S3', contextLabel: string) => void;
  onNotify: (title: string, detail: string) => void;
}

export const AuthPortalZone: React.FC<AuthPortalZoneProps> = React.memo(
  ({
    activeScreen,
    session,
    isSubmitting = false,
    onSelectScreen,
    onLoginSuccess,
    onSwitchWorkspace,
    onTriggerLockout423,
    onOpenStepUpModal,
    onNotify,
  }) => {
    const { openConfirmModal } = useAuthShield();
    const [loginUser, setLoginUser] = useState(session.username);
    const [loginPass, setLoginPass] = useState('AuthShield@2026');
    const [showPass, setShowPass] = useState(false);
    const [failedCount, setFailedCount] = useState(0);
    const [lockoutBanner, setLockoutBanner] = useState(false);

    // Real-time 15-minute lockout countdown (replaces static fake "14:58s")
    const lockoutTimer = useCountdown({
      durationSeconds: 15 * 60,
      active: activeScreen === 'SCR-AUTH-01' && lockoutBanner,
    });

    // SCR-AUTH-02 state
    const [mfaTab, setMfaTab] = useState<'TOTP' | 'SMS'>('TOTP');
    const [otpInput, setOtpInput] = useState('682419');
    const [otpError, setOtpError] = useState<string | null>(null);

    // SCR-AUTH-03 state
    const [oldPassword, setOldPassword] = useState('Temp@2026');
    const [newPassword, setNewPassword] = useState('NewStrongPass#2026');
    const [pwdError, setPwdError] = useState<string | null>(null);
    const [tempPasswordChanged, setTempPasswordChanged] = useState(false);

    // SCR-AUTH-04 filters
    const [channelFilter, setChannelFilter] = useState<'ALL' | 'WEB_PORTAL' | 'MOBILE_APP'>('ALL');
    const [revokedFilter, setRevokedFilter] = useState<'ALL' | 'ACTIVE' | 'REVOKED'>('ALL');
    const [sessionsList, setSessionsList] = useState([
      {
        session_id: 'SES-WEB-9981',
        channel_type: 'WEB_PORTAL',
        device_label: 'Chrome 131 · Windows 11 Pro (Thiết bị hiện tại)',
        client_ip: '10.24.18.105',
        active_scope: session.active_scope,
        current_acr: session.current_acr,
        is_revoked: false,
        created_at: '25/11/2026 07:30:00',
      },
      {
        session_id: 'SES-MOB-4412',
        channel_type: 'MOBILE_APP',
        device_label: 'Flutter Android App · Pixel 8 Pro',
        client_ip: '10.24.19.44',
        active_scope: 'BOARD',
        current_acr: 'S3',
        is_revoked: false,
        created_at: '25/11/2026 08:15:00',
      },
      {
        session_id: 'SES-WEB-3102',
        channel_type: 'WEB_PORTAL',
        device_label: 'Safari 17 · macOS Sonoma',
        client_ip: '10.24.22.19',
        active_scope: 'TEACHER',
        current_acr: 'S2',
        is_revoked: true,
        created_at: '24/11/2026 19:40:00',
      },
    ]);

    const filteredSessions = useMemo(() => {
      if (activeScreen !== 'SCR-AUTH-04') return [];
      return sessionsList.filter((s) => {
        if (channelFilter !== 'ALL' && s.channel_type !== channelFilter) return false;
        if (revokedFilter === 'ACTIVE' && s.is_revoked) return false;
        if (revokedFilter === 'REVOKED' && !s.is_revoked) return false;
        return true;
      });
    }, [activeScreen, sessionsList, channelFilter, revokedFilter]);

    const handlePasswordUpdate = (e: React.FormEvent) => {
      e.preventDefault();
      if (!oldPassword.trim()) {
        setPwdError('Vui lòng nhập mật khẩu tạm thời hiện tại.');
        return;
      }
      if (newPassword.trim().length < 12) {
        setPwdError('Mật khẩu mới phải có tối thiểu 12 ký tự bao gồm chữ hoa, số và ký tự đặc biệt.');
        return;
      }
      setPwdError(null);
      setTempPasswordChanged(true);
      onNotify(
        'UC-03 · Đã cập nhật mật khẩu thành công',
        'Đã đặt lại cờ users.must_change_password = FALSE và ghi nhận vào nhật ký WORM.'
      );
    };

    return (
      <div className="space-y-6 text-sm">
        {/* Zone 0 Sub-navigation */}
        <div className="edu-card flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="flex items-center gap-2">
            <StatusPill tone="primary" dot>
              PHÂN KHU 0 · CỔNG XÁC THỰC TẬP TRUNG (4 TRANG)
            </StatusPill>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['SCR-AUTH-01', 'SCR-AUTH-02', 'SCR-AUTH-03', 'SCR-AUTH-04'] as ScreenCode[]).map(
              (code) => (
                <button
                  type="button"
                  key={code}
                  onClick={() => onSelectScreen(code)}
                  className={`h-9 rounded-lg px-3 text-xs font-semibold transition ${
                    activeScreen === code
                      ? 'bg-[#2563EB] text-white'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] hover:bg-slate-100'
                  }`}
                >
                  {code}
                </button>
              )
            )}
          </div>
        </div>

        {/* 1. SCR-AUTH-01 */}
        {activeScreen === 'SCR-AUTH-01' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="edu-card p-6">
              <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
                SCR-AUTH-01 · /auth/login · UC-01
              </span>
              <h2 className="mt-2 text-lg font-bold text-[#0F172A]">
                Cổng Đăng Nhập Tập Trung SSO (OIDC + PKCE S256)
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Kiểm soát mật khẩu BCrypt/Argon2id, bật cảnh báo chống bot khi nhập sai từ 2 lần, và kích hoạt Khóa lũy tiến (HTTP 423 Locked) khi sai từ 5 lần.
              </p>

              {lockoutBanner && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-[#FEF2F2] p-4 text-xs text-red-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#DC2626]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <span>HTTP 423 LOCKED — TÀI KHOẢN ĐANG BỊ KHÓA LŨY TIẾN</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-0.5 font-mono text-sm font-semibold text-red-700 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{lockoutTimer.formattedMs}</span>
                    </span>
                  </div>
                  <p className="mt-2 leading-relaxed text-red-800">
                    Tài khoản <b>{loginUser}</b> đã nhập sai mật khẩu vượt ngưỡng (
                    <code className="font-mono">failed_login_count = 5</code>). Chu kỳ khóa lũy tiến:{' '}
                    <b>5m → 15m → 60m → 24 giờ</b>. Vui lòng chờ đồng hồ về 00:00 hoặc liên hệ Quản trị viên (
                    <code className="font-mono">SCR-ADM-03</code>).
                  </p>
                </div>
              )}

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="auth01-user-select"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Tài khoản đăng nhập SSO (Mã CBGV / Mã HS / Email)
                  </label>
                  <select
                    id="auth01-user-select"
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                    className="edu-input w-full px-3 font-mono text-sm"
                  >
                    {Object.values(PRESET_ACCOUNTS).map((u) => (
                      <option key={u.username} value={u.username}>
                        {u.username} — {u.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="auth01-pass-input"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Mật khẩu xác thực SSO
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="auth01-pass-input"
                      type={showPass ? 'text' : 'password'}
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      className="edu-input w-full px-3 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="h-10 shrink-0 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#1E293B] hover:bg-slate-50"
                    >
                      {showPass ? 'Ẩn' : 'Hiện'}
                    </button>
                  </div>
                </div>

                {failedCount >= 2 && (
                  <div className="rounded-lg border border-amber-200 bg-[#FFFBEB] p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                      <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                      <span>Cảnh báo đăng nhập sai {failedCount} lần liên tiếp</span>
                    </div>
                    <p className="mt-1 text-amber-900">
                      Hệ thống đã ghi nhận cảnh báo bảo mật phiên. Sai đủ 5 lần sẽ kích hoạt khóa tạm thời HTTP 423.
                    </p>
                  </div>
                )}

                {/* Single Primary CTA + Secondary VNeID Outline */}
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setFailedCount(0);
                      setLockoutBanner(false);
                      onLoginSuccess(loginUser);
                    }}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    <Lock className="h-4 w-4" />
                    <span>Đăng nhập SSO (OIDC)</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      onLoginSuccess(loginUser);
                      onNotify(
                        'Đăng nhập Định danh Quốc gia VNeID (Mức độ 2)',
                        `Đã đối chiếu định danh qua trục NDXP (${PRESET_ACCOUNTS[loginUser]?.vneid_identifier}).`
                      );
                    }}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#1E293B] transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                    <span>Liên kết VNeID Mức 2</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setFailedCount((c) => c + 1)}
                    className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 font-medium text-[#1E293B] hover:bg-slate-100"
                  >
                    Mô phỏng nhập sai MK ({failedCount} lần)
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setFailedCount(5);
                      setLockoutBanner(true);
                      lockoutTimer.restart(15 * 60);
                      onTriggerLockout423();
                    }}
                    className="h-9 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 font-semibold text-red-700 hover:bg-red-100/80 disabled:opacity-60"
                  >
                    Kích hoạt HTTP 423 Khóa Lũy Tiến
                  </button>
                </div>
              </div>
            </div>

            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Đặc tả Bảo mật SCR-AUTH-01
              </h2>
              <div className="edu-inset space-y-2.5 p-4 text-sm text-[#1E293B]">
                <div>
                  • <b>Luồng OIDC PKCE (S256):</b> Sinh <code className="font-mono">code_verifier</code> &{' '}
                  <code className="font-mono">code_challenge</code>, chống đánh cắp Authorization Code.
                </div>
                <div>
                  • <b>Liên kết VNeID Mức độ 2:</b> Đối chiếu định danh đã che PII theo Nghị định 13/2023/NĐ-CP.
                </div>
                <div>
                  • <b>Khóa Lũy Tiến (Progressive Lockout):</b> Tự động cập nhật{' '}
                  <code className="font-mono">failed_login_count</code> và{' '}
                  <code className="font-mono">locked_until</code> (<code className="font-mono">5m → 15m → 60m → 24h</code>) kèm header{' '}
                  <code className="font-mono">Retry-After</code>.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. SCR-AUTH-02 */}
        {activeScreen === 'SCR-AUTH-02' && (
          <div className="edu-card space-y-5 p-6">
            <div>
              <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
                SCR-AUTH-02 · /auth/mfa-challenge · UC-02, UC-04
              </span>
              <h2 className="mt-2 text-lg font-bold text-[#0F172A]">
                Xác Thực Đa Yếu Tố MFA (ACR = S2) & Chọn Góc Làm Việc Mặc Định
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="edu-inset space-y-4 p-4">
                <div className="text-sm font-semibold text-[#0F172A]">
                  1. Phương thức xác thực MFA (ACR = S2)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setMfaTab('TOTP')}
                    className={`flex items-center gap-2 rounded-lg border p-3 text-left text-xs font-semibold transition ${
                      mfaTab === 'TOTP'
                        ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                        : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    <span>Ứng dụng Authenticator (TOTP)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaTab('SMS')}
                    className={`flex items-center gap-2 rounded-lg border p-3 text-left text-xs font-semibold transition ${
                      mfaTab === 'SMS'
                        ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                        : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 shrink-0 text-[#0D9488]" />
                    <span>SMS Brandname / Zalo ZNS</span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="auth02-otp-input"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Mã xác thực OTP 6 chữ số
                  </label>
                  <input
                    id="auth02-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value);
                      if (otpError) setOtpError(null);
                    }}
                    className={`edu-input w-full px-3 text-center font-mono text-base font-bold tracking-widest tabular-nums ${
                      otpError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                    }`}
                  />
                  {otpError && <InlineValidationHint message={otpError} />}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!/^\d{6}$/.test(otpInput.trim())) {
                      setOtpError('Mã OTP phải gồm đúng 6 chữ số.');
                      return;
                    }
                    onOpenStepUpModal('S3', 'STEP_UP_S3_FROM_AUTH02');
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Mở Hộp thoại Ký số Step-Up S3 (Soft-HSM / FIDO2)</span>
                </button>
              </div>

              <div className="edu-inset space-y-4 p-4">
                <div className="text-sm font-semibold text-[#0F172A]">
                  2. Chọn Góc làm việc cho Người kiêm nhiệm (ROLE_BOARD + ROLE_TEACHER)
                </div>
                <p className="text-xs text-[#64748B]">
                  Tài khoản <b>{session.full_name}</b> sở hữu đồng thời 2 vai trò. Chọn không gian làm việc cần kích hoạt:
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onSwitchWorkspace('BOARD')}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition hover:border-[#2563EB] hover:bg-blue-50/40"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-[#2563EB]">
                      <Building2 className="h-4 w-4 shrink-0" />
                      <span>Góc Quản lý (BOARD)</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                      Dashboard toàn trường, Phê duyệt mở khóa sửa điểm 24h (Checker S3) & Ký số Học bạ.
                    </p>
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onSwitchWorkspace('TEACHER')}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition hover:border-[#0D9488] hover:bg-teal-50/40"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0D9488]">
                      <BookOpenCheck className="h-4 w-4 shrink-0" />
                      <span>Góc Giảng dạy (TEACHER)</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                      Thu hẹp phạm vi về Sổ điểm lớp được phân công, Điểm danh tiết học & Chủ nhiệm.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. SCR-AUTH-03 */}
        {activeScreen === 'SCR-AUTH-03' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={handlePasswordUpdate} noValidate className="edu-card space-y-4 p-6">
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-[#F0FDF4] px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700">
                SCR-AUTH-03 · /auth/self-service · UC-03
              </span>
              <h2 className="text-lg font-bold text-[#0F172A]">
                Đổi Mật Khẩu Tạm Thời (must_change_password = TRUE)
              </h2>
              <p className="text-xs text-[#64748B]">
                Khi Quản trị viên cấp lại mật khẩu tạm thời (UC-ADM-07), người dùng bắt buộc thiết lập mật khẩu mới trước khi thao tác nghiệp vụ.
              </p>

              <div>
                <label
                  htmlFor="auth03-old-pwd"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Mật khẩu tạm thời hiện tại
                </label>
                <input
                  id="auth03-old-pwd"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => {
                    setOldPassword(e.target.value);
                    if (pwdError) setPwdError(null);
                  }}
                  className="edu-input w-full px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="auth03-new-pwd"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Mật khẩu mới (tối thiểu 12 ký tự)
                </label>
                <input
                  id="auth03-new-pwd"
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (pwdError) setPwdError(null);
                  }}
                  className={`edu-input w-full px-3 text-sm ${
                    pwdError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {pwdError && <InlineValidationHint message={pwdError} />}
              </div>

              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                {tempPasswordChanged ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Đã cập nhật mật khẩu thành công</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    <span>Cập nhật mật khẩu mới</span>
                  </>
                )}
              </button>
            </form>

            <div className="edu-card space-y-4 p-6">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Thiết Lập MFA TOTP S2 & Chứng Thư Số Soft-HSM
              </h2>
              <div className="edu-inset space-y-1.5 p-4 text-xs">
                <div className="font-semibold text-[#0F172A]">
                  1. Định danh URI TOTP S2 (AES-256-GCM Encrypted)
                </div>
                <div className="break-all font-mono text-[#2563EB]">
                  otpauth://totp/AuthShield-LMS:{session.username}?issuer=AuthShield
                </div>
              </div>
              <div className="edu-inset space-y-3 p-4 text-xs">
                <div className="font-semibold text-[#0F172A]">
                  2. Chứng thư số Soft-HSM / PKI (ACR = S3)
                </div>
                <div className="text-[#1E293B]">
                  HSM Key Alias:{' '}
                  <code className="font-mono font-semibold text-[#2563EB]">
                    {session.hsm_key_alias || 'Chưa cấp HSM (Vai trò Học sinh)'}
                  </code>{' '}
                  · Chuẩn FIPS 140-2 Level 3 · Hiệu lực đến: <b>31/12/2028</b>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNotify(
                      'Đã đăng ký Khóa bảo mật FIDO2 / Passkey',
                      'Khóa công khai FIDO2 đã được lưu vào hồ sơ xác thực người dùng.'
                    )
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#1E293B] transition hover:bg-slate-50"
                >
                  <KeyRound className="h-4 w-4 text-[#2563EB]" />
                  <span>Đăng ký khóa bảo mật FIDO2 / Passkey mới</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4. SCR-AUTH-04 */}
        {activeScreen === 'SCR-AUTH-04' && (
          <div className="edu-card space-y-4 p-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
                  SCR-AUTH-04 · /auth/sessions · UC-03, UC-04
                </span>
                <h2 className="mt-2 text-lg font-bold text-[#0F172A]">
                  Quản Lý Thiết Bị Tin Cậy, Thu Hồi Phiên & Nhật Ký Workspace Switcher
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Lọc theo kênh truy cập"
                  value={channelFilter}
                  onChange={(e) =>
                    setChannelFilter(e.target.value as 'ALL' | 'WEB_PORTAL' | 'MOBILE_APP')
                  }
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Kênh truy cập: Tất cả</option>
                  <option value="WEB_PORTAL">Web Portal (React 18)</option>
                  <option value="MOBILE_APP">Mobile App (iOS/Android)</option>
                </select>
                <select
                  aria-label="Lọc theo trạng thái phiên"
                  value={revokedFilter}
                  onChange={(e) => setRevokedFilter(e.target.value as 'ALL' | 'ACTIVE' | 'REVOKED')}
                  className="edu-input px-3 text-xs font-medium"
                >
                  <option value="ALL">Trạng thái phiên: Tất cả</option>
                  <option value="ACTIVE">Đang hoạt động</option>
                  <option value="REVOKED">Đã thu hồi</option>
                </select>
              </div>
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState
                title="Không có phiên đăng nhập phù hợp bộ lọc"
                description="Không tìm thấy thiết bị nào khớp với điều kiện kênh truy cập và trạng thái đã chọn."
                actionLabel="Xóa bộ lọc"
                onAction={() => {
                  setChannelFilter('ALL');
                  setRevokedFilter('ALL');
                }}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                    <tr className="border-b border-[#E2E8F0] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-3 py-3">Mã Phiên</th>
                      <th className="px-3 py-3">Thiết bị / Trình duyệt</th>
                      <th className="px-3 py-3">Địa chỉ IP</th>
                      <th className="px-3 py-3 text-center">Góc làm việc</th>
                      <th className="px-3 py-3 text-center">ACR</th>
                      <th className="px-3 py-3 text-right">Thời điểm đăng nhập</th>
                      <th className="px-3 py-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredSessions.map((s) => (
                      <tr key={s.session_id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-mono font-semibold text-[#2563EB]">
                          {s.session_id}
                        </td>
                        <td className="px-3 py-3 text-[#0F172A]">{s.device_label}</td>
                        <td className="px-3 py-3 font-mono text-xs text-[#64748B] tabular-nums">
                          {s.client_ip}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <StatusPill tone="primary">{s.active_scope}</StatusPill>
                        </td>
                        <td className="px-3 py-3 text-center font-mono font-semibold text-[#1E293B]">
                          {s.current_acr}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-[#64748B] tabular-nums">
                          {s.created_at}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {s.is_revoked ? (
                            <StatusPill tone="danger">Đã thu hồi</StatusPill>
                          ) : (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                openConfirmModal({
                                  title: `Thu hồi phiên đăng nhập ${s.session_id}`,
                                  description: `Bạn có chắc chắn muốn đăng xuất từ xa thiết bị "${s.device_label}" (${s.client_ip})?`,
                                  consequenceNote:
                                    'JTI của Access Token sẽ bị đưa vào danh sách thu hồi ngay lập tức và thiết bị phải đăng nhập lại từ đầu.',
                                  confirmLabel: 'Xác nhận thu hồi phiên',
                                  tone: 'danger',
                                  onConfirmAction: () => {
                                    setSessionsList((prev) =>
                                      prev.map((item) =>
                                        item.session_id === s.session_id
                                          ? { ...item, is_revoked: true }
                                          : item
                                      )
                                    );
                                    onNotify(
                                      `Đã thu hồi phiên ${s.session_id}`,
                                      'JTI của Access Token đã được đưa vào danh sách thu hồi tức thời.'
                                    );
                                  },
                                })
                              }
                              className="inline-flex h-9 items-center rounded-lg border border-red-200 bg-[#FEF2F2] px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                            >
                              Thu hồi phiên
                            </button>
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
      </div>
    );
  }
);

AuthPortalZone.displayName = 'AuthPortalZone';
