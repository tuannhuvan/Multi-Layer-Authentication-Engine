import React, { useState } from 'react';

interface StepUpS3ModalProps {
  isOpen: boolean;
  targetAcr: 'S2' | 'S3';
  actionContext: string;
  payloadDigestSha256?: string;
  onClose: () => void;
  onConfirmStepUp: (
    targetAcr: 'S2' | 'S3',
    method: 'TOTP_S2' | 'SMS_OTP_S2' | 'SOFT_HSM_S3' | 'FIDO2_PKI_S3',
    pinOrOtp: string
  ) => void;
}

/**
 * PHẦN I (Mục 1.1.4): Hộp thoại Nâng cấp Xác thực & Ký số Điện tử Dùng chung (Global Step-Up S2/S3 Modal — UC-02)
 * - Chế độ Step-Up S2: Ô nhập 6 chữ số TOTP Authenticator hoặc SMS Brandname OTP (kèm nút gửi lại sau 60s).
 * - Chế độ Step-Up S3 (Soft-HSM / PKI FIDO2): Hiển thị bảng tóm tắt giao dịch cần ký,
 *   mã băm kiểm chứng Payload SHA-256 Digest, ô nhập Mã PIN Chứng thư số Soft-HSM hoặc nút "Chạm Khóa Bảo Mật FIDO2 / USB Token".
 */
export const StepUpS3Modal: React.FC<StepUpS3ModalProps> = ({
  isOpen,
  targetAcr,
  actionContext,
  payloadDigestSha256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  onClose,
  onConfirmStepUp,
}) => {
  const [modeAcr, setModeAcr] = useState<'S2' | 'S3'>(targetAcr);
  const [s2Method, setS2Method] = useState<'TOTP_S2' | 'SMS_OTP_S2'>('TOTP_S2');
  const [s3Method, setS3Method] = useState<'SOFT_HSM_S3' | 'FIDO2_PKI_S3'>('SOFT_HSM_S3');
  const [otpOrPin, setOtpOrPin] = useState('888888');
  const [resendCooldown, setResendCooldown] = useState(60);

  if (!isOpen) return null;

  const activeAcr = targetAcr || modeAcr;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg akademi-card p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6E8F8] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-[#D97706]">
                UC-02 · Global Step-Up Authentication Modal
              </span>
              <div className="flex rounded-lg border border-[#D5D9F2] bg-[#F3F4FF] text-[#303972] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setModeAcr('S2')}
                  className={`rounded px-2 py-0.5 font-bold ${
                    activeAcr === 'S2' ? 'bg-[#4D44B5] text-white' : 'text-[#7E7791]'
                  }`}
                >
                  Chế độ S2
                </button>
                <button
                  type="button"
                  onClick={() => setModeAcr('S3')}
                  className={`rounded px-2 py-0.5 font-bold ${
                    activeAcr === 'S3' ? 'bg-amber-500 text-slate-950' : 'text-[#7E7791]'
                  }`}
                >
                  Chế độ S3
                </button>
              </div>
            </div>
            <h3 className="mt-1.5 text-lg font-bold text-[#303972]">
              {activeAcr === 'S2'
                ? '🔵 Nâng Cấp Xác Thực Đa Yếu Tố MFA (ACR = S2)'
                : '🟡 Ký Số Điện Tử Bảo Mật Phần Cứng (ACR = S3 · Soft-HSM / FIDO2)'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7E7791] hover:bg-[#E6E8F8] text-[#4D44B5] hover:text-white"
          >
            ✕
          </button>
        </div>

        {activeAcr === 'S2' ? (
          <div className="mt-4 space-y-4 text-xs">
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sky-200">
              Giao dịch <code className="font-mono font-bold">{actionContext}</code> (như Thanh toán học phí trực tuyến `SCR-STU-06` hoặc Thao tác học vụ) yêu cầu xác thực OTP 6 chữ số mức <b>ACR = S2</b>.
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setS2Method('TOTP_S2')}
                className={`rounded-xl border p-3 text-left font-bold ${
                  s2Method === 'TOTP_S2'
                    ? 'border-sky-500 bg-sky-500/20 text-white'
                    : 'border-[#E6E8F8] bg-[#F3F4FF] text-[#303972] text-[#7E7791]'
                }`}
              >
                <div>📱 Ứng dụng Authenticator</div>
                <div className="mt-0.5 text-[11px] font-normal opacity-80">Mã TOTP 6 chữ số (RFC 6238)</div>
              </button>
              <button
                type="button"
                onClick={() => setS2Method('SMS_OTP_S2')}
                className={`rounded-xl border p-3 text-left font-bold ${
                  s2Method === 'SMS_OTP_S2'
                    ? 'border-sky-500 bg-sky-500/20 text-white'
                    : 'border-[#E6E8F8] bg-[#F3F4FF] text-[#303972] text-[#7E7791]'
                }`}
              >
                <div>💬 SMS Brandname / Zalo ZNS</div>
                <div className="mt-0.5 text-[11px] font-normal opacity-80">Gửi tới SĐT 098***456</div>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="font-bold uppercase text-[#7E7791]">Nhập mã OTP 6 chữ số:</label>
                <button
                  type="button"
                  onClick={() => setResendCooldown(60)}
                  className="text-[#4D44B5] hover:underline"
                >
                  Gửi lại mã ({resendCooldown}s)
                </button>
              </div>
              <input
                type="text"
                maxLength={6}
                value={otpOrPin}
                onChange={(e) => setOtpOrPin(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D5D9F2] bg-[#F3F4FF] text-[#303972] px-3 py-2.5 text-center font-mono text-base font-bold tracking-widest text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#D5D9F2] px-4 py-2 font-semibold text-[#4A517D]"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => onConfirmStepUp('S2', s2Method, otpOrPin)}
                className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white hover:bg-sky-500"
              >
                Xác Thực OTP S2
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4 text-xs">
            {/* Transaction Summary & Payload SHA-256 Digest */}
            <div className="akademi-inset border-[#FB7D5B]/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#D97706]">Tóm tắt giao dịch cần ký số S3:</span>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] text-[#B45309]">
                  FIPS 140-2 Level 3
                </span>
              </div>
              <div className="text-[#4A517D]">
                Ngữ cảnh hành động: <code className="font-mono font-bold text-[#303972]">{actionContext}</code>
              </div>
              <div>
                <div className="text-[11px] text-[#7E7791]">Mã băm kiểm chứng (Payload SHA-256 Digest):</div>
                <div className="mt-1 truncate rounded-lg border border-[#E6E8F8] bg-[#EEF0FF] text-[#303972] px-2.5 py-1.5 font-mono text-[11px] text-[#178A68]">
                  {payloadDigestSha256}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setS3Method('SOFT_HSM_S3')}
                className={`rounded-xl border p-3 text-left font-bold ${
                  s3Method === 'SOFT_HSM_S3'
                    ? 'border-amber-500 bg-amber-500/20 text-white'
                    : 'border-[#E6E8F8] bg-[#F3F4FF] text-[#303972] text-[#7E7791]'
                }`}
              >
                <div>🔐 Chứng thư số Soft-HSM / PKI</div>
                <div className="mt-0.5 text-[11px] font-normal opacity-80">Nhập Mã PIN Chứng thư số</div>
              </button>
              <button
                type="button"
                onClick={() => setS3Method('FIDO2_PKI_S3')}
                className={`rounded-xl border p-3 text-left font-bold ${
                  s3Method === 'FIDO2_PKI_S3'
                    ? 'border-amber-500 bg-amber-500/20 text-white'
                    : 'border-[#E6E8F8] bg-[#F3F4FF] text-[#303972] text-[#7E7791]'
                }`}
              >
                <div>🔑 Khóa Bảo Mật FIDO2 / USB Token</div>
                <div className="mt-0.5 text-[11px] font-normal opacity-80">Chạm khóa vật lý YubiKey</div>
              </button>
            </div>

            <div>
              <label className="block font-bold uppercase text-[#7E7791]">
                Mã PIN Chứng thư số Soft-HSM (6 chữ số):
              </label>
              <input
                type="password"
                value={otpOrPin}
                onChange={(e) => setOtpOrPin(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D5D9F2] bg-[#F3F4FF] text-[#303972] px-3 py-2 font-mono text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#D5D9F2] px-4 py-2 font-semibold text-[#4A517D]"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => onConfirmStepUp('S3', 'FIDO2_PKI_S3', otpOrPin)}
                className="rounded-xl border border-purple-500/50 bg-purple-600/20 px-3.5 py-2 font-bold text-[#4D44B5] hover:bg-purple-600/30"
              >
                👆 Chạm Khóa FIDO2 / USB Token
              </button>
              <button
                type="button"
                onClick={() => onConfirmStepUp('S3', s3Method, otpOrPin)}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 font-extrabold text-slate-950 shadow-lg hover:from-amber-400 hover:to-orange-400"
              >
                ✍️ Ký Số Soft-HSM (S3)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
