import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { callMockerApi, PRESET_ACCOUNTS, UserSession } from '../../services/api';
import { InlineValidationHint } from '../../components/common/StateFeedback';

interface LoginPageProps {
  onLoginSuccess: (account: UserSession, fromLiveServer?: boolean) => void;
}

/**
 * Trang Đăng Nhập Tập Trung (2 Cổng: Cán bộ / GV / HS | Phụ huynh)
 * Chuẩn Light Mode Khoa học 60-30-10: Nền #F8FAFC, Card #FFFFFF (12px), Viền #E2E8F0, 1 nút Primary #2563EB.
 */
export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [portalTab, setPortalTab] = useState<'STAFF_STUDENT' | 'PARENTS'>('STAFF_STUDENT');

  const [username, setUsername] = useState<string>('gv_kiem_pho_ht_01');
  const [password, setPassword] = useState<string>('AuthShield@2026');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [parentPhone, setParentPhone] = useState<string>('0912345678');
  const [parentOtp, setParentOtp] = useState<string>('682419');

  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
    phone?: string;
    otp?: string;
  }>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const staffStudentAccounts = Object.values(PRESET_ACCOUNTS).filter(
    (acc) => acc.login_portal !== 'PARENTS'
  );
  const parentAccount = PRESET_ACCOUNTS.ph_nguyen_van_hai;

  const handleStaffStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    const nextErrors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      nextErrors.username = 'Vui lòng nhập tên tài khoản SSO (ví dụ: gv_kiem_pho_ht_01).';
    }
    if (!password.trim()) {
      nextErrors.password = 'Mật khẩu xác thực không được để trống.';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const res = await callMockerApi<Partial<UserSession>>(
        '/api/auth/login',
        PRESET_ACCOUNTS.gv_kiem_pho_ht_01,
        {
          method: 'POST',
          body: JSON.stringify({ portal: 'STAFF_STUDENT', username: username.trim(), password }),
        }
      );
      if (!res.ok || !res.data) {
        setErrorMsg(
          res.problem ? `HTTP ${res.problem.status}: ${res.problem.detail}` : 'Đăng nhập thất bại.'
        );
        return;
      }
      const preset = PRESET_ACCOUNTS[username.trim()] || PRESET_ACCOUNTS.gv_kiem_pho_ht_01;
      onLoginSuccess(
        {
          ...preset,
          ...res.data,
          access_token: res.data.access_token || '',
        } as UserSession,
        res.fromLiveMocker
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleParentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    const nextErrors: { phone?: string; otp?: string } = {};
    if (!/^0\d{9}$/.test(parentPhone.trim())) {
      nextErrors.phone = 'Số điện thoại phụ huynh phải gồm 10 chữ số bắt đầu bằng số 0.';
    }
    if (!/^\d{6}$/.test(parentOtp.trim())) {
      nextErrors.otp = 'Mã xác thực OTP phải gồm đúng 6 chữ số.';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const res = await callMockerApi<Partial<UserSession>>('/api/auth/login', parentAccount, {
        method: 'POST',
        body: JSON.stringify({
          portal: 'PARENTS',
          phone: parentPhone.trim(),
          otp_code: parentOtp.trim(),
        }),
      });
      if (!res.ok || !res.data) {
        setErrorMsg(
          res.problem
            ? `HTTP ${res.problem.status}: ${res.problem.detail}`
            : 'Xác thực OTP Phụ huynh thất bại.'
        );
        return;
      }
      onLoginSuccess(
        {
          ...parentAccount,
          ...res.data,
          login_portal: 'PARENTS',
          access_token: res.data.access_token || '',
        } as UserSession,
        res.fromLiveMocker
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4 sm:p-6">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-card lg:grid-cols-12">
        {/* Left Academic Overview Column */}
        <div className="flex flex-col justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight text-[#0F172A]">
                  AuthShield-LMS
                </div>
                <div className="text-xs font-medium text-[#64748B]">
                  Hệ thống Học đường & Xác thực Đa tầng
                </div>
              </div>
            </div>

            <h1 className="mt-6 text-2xl font-bold leading-snug tracking-tight text-[#0F172A]">
              Cổng Quản Trị Học Đường & Định Danh Tập Trung
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
              Không gian làm việc phân tách chặt chẽ theo 4 nhóm vai trò cốt lõi. Mỗi tài khoản chỉ truy cập đúng chức năng và dữ liệu thuộc phạm vi được phân công.
            </p>

            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <div>
                  <div className="font-semibold text-[#0F172A]">Xác thực đa cấp ACR S1 / S2 / S3</div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    Hỗ trợ MFA TOTP, SMS Brandname và ký số Soft-HSM / FIDO2
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                <div>
                  <div className="font-semibold text-[#0F172A]">Workspace Switcher Kiêm nhiệm</div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    Chuyển đổi Góc Quản lý và Góc Giảng dạy trên cùng một định danh
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <div>
                  <div className="font-semibold text-[#0F172A]">Kết nối Gia đình & Nhà trường</div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    Cổng Phụ huynh tra cứu sổ điểm, điểm danh và học phí minh bạch
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs font-medium text-[#64748B]">
            <span>Zero Trust · TCVN 11930 Cấp độ 3</span>
            <span className="font-mono">V2.1</span>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="flex flex-col justify-center bg-white p-6 sm:p-8 lg:col-span-7">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">Đăng nhập hệ thống</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Chọn đúng cổng đăng nhập dành cho{' '}
              <span className="font-semibold text-[#1E293B]">Cán bộ / Giáo viên / Học sinh</span>{' '}
              hoặc <span className="font-semibold text-[#1E293B]">Phụ huynh</span>
            </p>
          </div>

          {/* Portal Switcher Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => {
                setPortalTab('STAFF_STUDENT');
                setErrorMsg(null);
                setFieldErrors({});
              }}
              className={`h-10 rounded-md px-3 text-xs font-semibold transition sm:text-sm ${
                portalTab === 'STAFF_STUDENT'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Cán bộ · Giáo viên · Học sinh
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalTab('PARENTS');
                setErrorMsg(null);
                setFieldErrors({});
              }}
              className={`h-10 rounded-md px-3 text-xs font-semibold transition sm:text-sm ${
                portalTab === 'PARENTS'
                  ? 'bg-white text-[#2563EB] shadow-2xs border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Cổng Phụ huynh
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {portalTab === 'STAFF_STUDENT' ? (
            <form onSubmit={handleStaffStudentSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="sso-username-input"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Tài khoản đăng nhập SSO
                </label>
                <input
                  id="sso-username-input"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: undefined }));
                  }}
                  className={`edu-input w-full px-3.5 text-sm font-medium ${
                    fieldErrors.username ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {fieldErrors.username && <InlineValidationHint message={fieldErrors.username} />}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="sso-password-input"
                    className="block text-xs font-semibold text-[#1E293B]"
                  >
                    Mật khẩu xác thực
                  </label>
                  <button
                    type="button"
                    onClick={() => setPassword('wrong_lockout')}
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Thử kịch bản khóa lũy tiến (HTTP 423)
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]" />
                  <input
                    id="sso-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    className={`edu-input w-full pl-10 pr-10 text-sm ${
                      fieldErrors.password ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 rounded p-0.5 text-[#64748B] hover:text-[#0F172A]"
                    aria-label="Hiện hoặc ẩn mật khẩu"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && <InlineValidationHint message={fieldErrors.password} />}
              </div>

              {/* Preset Account Selector */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-2 text-xs font-semibold text-[#64748B]">
                  Tài khoản mẫu kiểm thử phân quyền
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {staffStudentAccounts.map((acc) => {
                    const selected = username === acc.username;
                    return (
                      <button
                        type="button"
                        key={acc.username}
                        onClick={() => {
                          setUsername(acc.username);
                          setPassword('AuthShield@2026');
                          setErrorMsg(null);
                          setFieldErrors({});
                        }}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                          selected
                            ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                            : 'border-[#E2E8F0] bg-white text-[#1E293B] hover:border-blue-300'
                        }`}
                      >
                        <div className="truncate font-semibold">{acc.full_name}</div>
                        <div className="mt-0.5 flex items-center justify-between font-mono text-[11px] text-[#64748B]">
                          <span>{acc.username}</span>
                          <span className="font-semibold text-[#2563EB]">{acc.active_scope}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single Primary CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang xác thực...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập Cổng Học đường</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleParentSubmit} noValidate className="mt-5 space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#1E293B]">
                <div className="font-semibold text-[#0F172A]">
                  Tài khoản Phụ huynh mẫu: {parentAccount.full_name}
                </div>
                <div className="mt-1 text-[#64748B]">
                  Dữ liệu được lọc chặt theo mã học sinh liên kết{' '}
                  <span className="font-mono font-semibold text-[#2563EB]">
                    {parentAccount.linked_student_code}
                  </span>{' '}
                  (Sổ điểm, Điểm danh, Học phí).
                </div>
              </div>

              <div>
                <label
                  htmlFor="parent-phone-input"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Số điện thoại Phụ huynh đã đăng ký
                </label>
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]" />
                  <input
                    id="parent-phone-input"
                    type="tel"
                    value={parentPhone}
                    onChange={(e) => {
                      setParentPhone(e.target.value);
                      if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    className={`edu-input w-full pl-10 pr-3.5 font-mono text-sm tabular-nums ${
                      fieldErrors.phone ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                    }`}
                  />
                </div>
                {fieldErrors.phone && <InlineValidationHint message={fieldErrors.phone} />}
              </div>

              <div>
                <label
                  htmlFor="parent-otp-input"
                  className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                >
                  Mã OTP SMS Brandname (6 chữ số)
                </label>
                <input
                  id="parent-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={parentOtp}
                  onChange={(e) => {
                    setParentOtp(e.target.value);
                    if (fieldErrors.otp) setFieldErrors((p) => ({ ...p, otp: undefined }));
                  }}
                  className={`edu-input w-full px-3.5 text-center font-mono text-base font-semibold tracking-widest tabular-nums ${
                    fieldErrors.otp ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {fieldErrors.otp && <InlineValidationHint message={fieldErrors.otp} />}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-sm font-semibold text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang xác thực OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập Cổng Phụ huynh</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
