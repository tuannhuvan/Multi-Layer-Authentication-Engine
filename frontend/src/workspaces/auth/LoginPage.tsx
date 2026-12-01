import React, { useState } from 'react';
import { PRESET_ACCOUNTS, UserSession } from '../../services/api';

interface LoginPageProps {
  onLoginSuccess: (account: UserSession) => void;
}

/**
 * Trang Đăng nhập Tập trung 2 Hướng (Staff & Student | Parents)
 * - Khớp 1:1 thanh 2 nút ngang từ ảnh mẫu:
 *   + Nút đang chọn: Cam nổi bật (#F26722), chữ trắng đậm
 *   + Nút còn lại: Nền trắng, viền mảnh xám nhạt, chữ đen đậm
 * - Khi đăng nhập tài khoản nào sẽ tự động vào đúng trang & chỉ mở menu thuộc quyền tài khoản đó.
 */
export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [portalTab, setPortalTab] = useState<'STAFF_STUDENT' | 'PARENTS'>('STAFF_STUDENT');

  // Staff & Student form state
  const [username, setUsername] = useState<string>('gv_kiem_pho_ht_01');
  const [password, setPassword] = useState<string>('AuthShield@2026');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Parents form state
  const [parentPhone, setParentPhone] = useState<string>('0912345678');
  const [parentOtp, setParentOtp] = useState<string>('682419');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedCount, setFailedCount] = useState<number>(0);

  const staffStudentAccounts = Object.values(PRESET_ACCOUNTS).filter(
    (acc) => acc.login_portal !== 'PARENTS'
  );
  const parentAccount = PRESET_ACCOUNTS.ph_nguyen_van_hai;

  const handleStaffStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const acc = PRESET_ACCOUNTS[username.trim()];
    if (!acc || acc.login_portal === 'PARENTS') {
      setFailedCount((c) => c + 1);
      setErrorMsg('Tên đăng nhập không tồn tại trong hệ thống Staff & Student.');
      return;
    }
    if (password === 'wrong_lockout' || failedCount >= 5) {
      setErrorMsg(
        'HTTP 423 Locked (UC-01): Tài khoản bị khóa lũy tiến 15 phút do nhập sai mật khẩu vượt ngưỡng.'
      );
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Vui lòng nhập mật khẩu SSO.');
      return;
    }
    onLoginSuccess({ ...acc });
  };

  const handleParentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!parentPhone.trim() || parentOtp.trim().length < 6) {
      setErrorMsg('Vui lòng nhập Số điện thoại phụ huynh đã đăng ký và mã OTP 6 chữ số.');
      return;
    }
    onLoginSuccess({ ...parentAccount });
  };

  return (
    <div className="min-h-screen bg-[#F3F4FF] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl overflow-hidden rounded-[28px] bg-white shadow-2xl shadow-[#4D44B5]/10 border border-[#E6E8F8] grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Panel (Akademi Purple #4D44B5) */}
        <div className="lg:col-span-5 bg-[#4D44B5] p-8 sm:p-10 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F26722] text-2xl font-black text-white shadow-lg">
                A
              </div>
              <div>
                <div className="text-2xl font-extrabold tracking-tight">Akademi</div>
                <div className="text-xs text-white/75">AuthShield-LMS · TCVN 11930 L3</div>
              </div>
            </div>

            <h1 className="mt-8 text-2xl font-extrabold leading-snug">
              Cổng Xác Thực Tập Trung SSO-MFA & Quản Trị Học Đường
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-white/80">
              Hệ thống phân tách chặt chẽ không gian làm việc theo đúng tài khoản đăng nhập. Mỗi vai trò chỉ nhìn thấy menu và dữ liệu trong phạm vi được phân quyền (RBAC/ABAC & Anti-IDOR Guard).
            </p>

            <div className="mt-6 space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5">
                <span className="text-base">🔐</span>
                <span>Xác thực đa tầng ACR: S1 / S2 (MFA) / S3 (Soft-HSM)</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5">
                <span className="text-base">🔄</span>
                <span>Workspace Switcher dành riêng cho Người Kiêm Nhiệm</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5">
                <span className="text-base">👨‍👩‍👦</span>
                <span>Cổng Phụ huynh (Parents) tra cứu Sổ điểm & Học phí</span>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-4 text-[11px] text-white/70">
            School Admission & Zero-Trust LMS · OIDC PKCE S256
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div>
            <h2 className="text-2xl font-extrabold text-[#303972]">Đăng nhập hệ thống</h2>
            <p className="mt-1 text-xs text-[#A098AE]">
              Chọn đúng cổng đăng nhập dành cho <b>Cán bộ / Giáo viên / Học sinh</b> hoặc <b>Phụ huynh</b>
            </p>
          </div>

          {/* 2-DIRECTION TAB BAR EXACTLY MATCHING UPLOADED SCREENSHOT */}
          <div className="mt-6 grid grid-cols-2 gap-4 select-none">
            <button
              type="button"
              onClick={() => {
                setPortalTab('STAFF_STUDENT');
                setErrorMsg(null);
              }}
              className={`rounded-lg py-3.5 px-4 text-sm font-bold transition-all duration-150 ${
                portalTab === 'STAFF_STUDENT'
                  ? 'bg-[#F26722] text-white shadow-md shadow-[#F26722]/25'
                  : 'border border-slate-300 bg-white text-black hover:bg-slate-50'
              }`}
            >
              Staff &amp; Student
            </button>

            <button
              type="button"
              onClick={() => {
                setPortalTab('PARENTS');
                setErrorMsg(null);
              }}
              className={`rounded-lg py-3.5 px-4 text-sm font-bold transition-all duration-150 ${
                portalTab === 'PARENTS'
                  ? 'bg-[#F26722] text-white shadow-md shadow-[#F26722]/25'
                  : 'border border-slate-300 bg-white text-black hover:bg-slate-50'
              }`}
            >
              Parents
            </button>
          </div>

          <div className="my-5 border-b border-slate-200" />

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-[#FF4550]/40 bg-[#FF4550]/10 px-4 py-3 text-xs font-semibold text-[#FF4550]">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* DIRECTION 1: STAFF & STUDENT */}
          {portalTab === 'STAFF_STUDENT' ? (
            <form onSubmit={handleStaffStudentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#303972]">
                  Tài khoản SSO (Mã CBGV / Mã HS / Admin ID)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nhập username..."
                  className="mt-1.5 w-full rounded-xl border border-[#D8DCF4] bg-[#F9FAFF] px-4 py-3 font-mono text-sm text-[#303972] focus:border-[#4D44B5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#303972]">Mật khẩu</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu..."
                    className="w-full rounded-xl border border-[#D8DCF4] bg-[#F9FAFF] px-4 py-3 font-mono text-sm text-[#303972] focus:border-[#4D44B5] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="rounded-xl border border-[#D8DCF4] bg-[#F3F4FF] px-4 font-bold text-[#4D44B5]"
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#4D44B5] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#4D44B5]/25 transition hover:bg-[#3f379c]"
              >
                Đăng nhập vào Cổng Staff &amp; Student
              </button>

              {/* Quick Demo Account Chips for testing each role's isolated menu */}
              <div className="pt-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#A098AE]">
                  Chọn nhanh tài khoản mẫu để test menu riêng theo từng vai trò:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {staffStudentAccounts.map((acc) => {
                    const isPicked = username === acc.username;
                    return (
                      <button
                        key={acc.username}
                        type="button"
                        onClick={() => {
                          setUsername(acc.username);
                          setPassword('AuthShield@2026');
                          setErrorMsg(null);
                        }}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          isPicked
                            ? 'border-[#F26722] bg-[#F26722]/10'
                            : 'border-[#E6E8F8] bg-[#F9FAFF] hover:border-[#4D44B5]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[#4D44B5]">{acc.username}</span>
                          <span className="rounded bg-[#4D44B5]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#4D44B5]">
                            {acc.roles.length > 1 ? 'KIÊM NHIỆM' : acc.active_scope}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] font-medium text-[#303972]">
                          {acc.full_name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          ) : (
            /* DIRECTION 2: PARENTS */
            <form onSubmit={handleParentSubmit} className="space-y-4 text-xs">
              <div className="rounded-xl border border-[#F26722]/30 bg-[#F26722]/10 p-3.5 text-[#303972]">
                <b>Cổng Phụ Huynh (Parents Portal)</b>: Xác thực qua Số điện thoại đã đăng ký trên Sổ liên lạc điện tử + mã OTP SMS Brandname / Zalo ZNS (`ACR = S2`). Chỉ hiển thị thông tin học tập, điểm danh, xin nghỉ phép và học phí của con em.
              </div>

              <div>
                <label className="block font-bold text-[#303972]">
                  Số điện thoại Phụ huynh (đã liên kết với HS001 - Nguyễn Hải An)
                </label>
                <input
                  type="text"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D8DCF4] bg-[#F9FAFF] px-4 py-3 font-mono text-sm text-[#303972] focus:border-[#F26722] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#303972]">
                  Mã xác thực OTP 6 chữ số (SMS Brandname / Zalo ZNS)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={parentOtp}
                  onChange={(e) => setParentOtp(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D8DCF4] bg-[#F9FAFF] px-4 py-3 text-center font-mono text-base font-bold tracking-widest text-[#303972] focus:border-[#F26722] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#F26722] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#F26722]/25 transition hover:bg-[#d95819]"
              >
                Đăng nhập Cổng Phụ Huynh (Parents)
              </button>

              <div className="rounded-xl border border-[#E6E8F8] bg-[#F9FAFF] p-3 text-[11px] text-[#7E7791]">
                Tài khoản mẫu Phụ huynh: <b className="text-[#303972]">{parentAccount.full_name}</b> · SĐT:{' '}
                <code className="font-mono text-[#4D44B5]">0912345678</code> · OTP: <code className="font-mono text-[#4D44B5]">682419</code>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
