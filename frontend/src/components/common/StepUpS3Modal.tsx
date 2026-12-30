import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, ShieldCheck, Smartphone, Usb, X } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { InlineValidationHint } from './StateFeedback';

interface StepUpS3ModalProps {
  isOpen: boolean;
  targetAcr: 'S2' | 'S3';
  actionContext: string;
  payloadDigestSha256?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmStepUp: (
    targetAcr: 'S2' | 'S3',
    method: 'TOTP_S2' | 'SMS_OTP_S2' | 'SOFT_HSM_S3' | 'FIDO2_PKI_S3',
    pinOrOtp: string
  ) => void;
}

/**
 * Global Step-Up S2/S3 Modal (UC-02)
 * - Scientific Light Mode: #FFFFFF card (12px), #E2E8F0 hairline border, 1 Primary Confirm button.
 * - Live OTP cooldown timer via useCountdown, inline validation, and double-submit protection.
 */
export const StepUpS3Modal: React.FC<StepUpS3ModalProps> = ({
  isOpen,
  targetAcr,
  actionContext,
  payloadDigestSha256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  isSubmitting = false,
  onClose,
  onConfirmStepUp,
}) => {
  const [modeAcr, setModeAcr] = useState<'S2' | 'S3'>(targetAcr);
  const [s2Method, setS2Method] = useState<'TOTP_S2' | 'SMS_OTP_S2'>('TOTP_S2');
  const [s3Method, setS3Method] = useState<'SOFT_HSM_S3' | 'FIDO2_PKI_S3'>('SOFT_HSM_S3');
  const [otpOrPin, setOtpOrPin] = useState<string>('888888');
  const [pinError, setPinError] = useState<string | null>(null);

  const otpTimer = useCountdown({ durationSeconds: 60, active: isOpen && modeAcr === 'S2' });

  useEffect(() => {
    setModeAcr(targetAcr);
    setPinError(null);
  }, [targetAcr, isOpen]);

  if (!isOpen) return null;

  const activeAcr = modeAcr || targetAcr;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (activeAcr === 'S3' && s3Method === 'FIDO2_PKI_S3') {
      setPinError(null);
      onConfirmStepUp('S3', 'FIDO2_PKI_S3', otpOrPin.trim() || 'FIDO2_TOUCH_OK');
      return;
    }

    const trimmed = otpOrPin.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setPinError('Vui lòng nhập mã số gồm đúng 6 chữ số (0–9).');
      return;
    }
    setPinError(null);
    if (activeAcr === 'S2') {
      onConfirmStepUp('S2', s2Method, trimmed);
    } else {
      onConfirmStepUp('S3', s3Method, trimmed);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stepup-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
                <ShieldCheck className="h-3.5 w-3.5" />
                UC-02 · Step-Up Auth
              </span>
              <div className="flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setModeAcr('S2');
                    setPinError(null);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    activeAcr === 'S2'
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Cấp S2 (MFA)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModeAcr('S3');
                    setPinError(null);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    activeAcr === 'S3'
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Cấp S3 (Ký số)
                </button>
              </div>
            </div>
            <h3 id="stepup-modal-title" className="mt-2 text-lg font-bold text-[#0F172A]">
              {activeAcr === 'S2'
                ? 'Xác thực Đa yếu tố MFA (ACR = S2)'
                : 'Ký số Điện tử Soft-HSM / FIDO2 (ACR = S3)'}
            </h3>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
          {activeAcr === 'S2' ? (
            <>
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-[#1E293B]">
                Giao dịch <code className="font-mono font-semibold text-[#2563EB]">{actionContext}</code> yêu cầu xác thực OTP 6 chữ số mức <b>ACR = S2</b>.
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setS2Method('TOTP_S2')}
                  className={`rounded-lg border p-3 text-left transition ${
                    s2Method === 'TOTP_S2'
                      ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                    <Smartphone className="h-4 w-4 text-[#2563EB]" />
                    <span>Ứng dụng Authenticator</span>
                  </div>
                  <div className="mt-1 text-xs text-[#64748B]">Mã TOTP 6 chữ số (RFC 6238)</div>
                </button>
                <button
                  type="button"
                  onClick={() => setS2Method('SMS_OTP_S2')}
                  className={`rounded-lg border p-3 text-left transition ${
                    s2Method === 'SMS_OTP_S2'
                      ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                    <Smartphone className="h-4 w-4 text-[#0D9488]" />
                    <span>SMS Brandname / Zalo ZNS</span>
                  </div>
                  <div className="mt-1 text-xs text-[#64748B]">SĐT đã che theo NĐ 13/2023</div>
                </button>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="stepup-otp-input" className="font-semibold text-[#1E293B]">
                    Mã xác thực OTP 6 chữ số
                  </label>
                  <button
                    type="button"
                    disabled={!otpTimer.isExpired}
                    onClick={() => otpTimer.restart(60)}
                    className="font-mono font-semibold text-[#2563EB] tabular-nums hover:underline disabled:cursor-not-allowed disabled:text-[#64748B] disabled:no-underline"
                  >
                    {otpTimer.isExpired
                      ? 'Gửi lại mã OTP'
                      : `Gửi lại sau (${otpTimer.remainingSeconds}s)`}
                  </button>
                </div>
                <input
                  id="stepup-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpOrPin}
                  onChange={(e) => {
                    setOtpOrPin(e.target.value);
                    if (pinError) setPinError(null);
                  }}
                  className={`edu-input w-full px-3 text-center font-mono text-base font-bold tracking-widest tabular-nums ${
                    pinError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                  }`}
                />
                {pinError && <InlineValidationHint message={pinError} />}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0F172A]">Tóm tắt giao dịch ký số S3</span>
                  <span className="rounded border border-emerald-200 bg-[#F0FDF4] px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                    FIPS 140-2 Level 3
                  </span>
                </div>
                <div className="text-[#64748B]">
                  Ngữ cảnh hành động:{' '}
                  <code className="font-mono font-semibold text-[#2563EB]">{actionContext}</code>
                </div>
                <div>
                  <div className="text-[#64748B]">Mã băm Payload SHA-256 Digest:</div>
                  <div className="mt-1 truncate rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-mono text-xs text-emerald-700">
                    {payloadDigestSha256}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setS3Method('SOFT_HSM_S3')}
                  className={`rounded-lg border p-3 text-left transition ${
                    s3Method === 'SOFT_HSM_S3'
                      ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                    <KeyRound className="h-4 w-4 text-[#2563EB]" />
                    <span>Chứng thư số Soft-HSM</span>
                  </div>
                  <div className="mt-1 text-xs text-[#64748B]">Xác thực bằng PIN 6 chữ số</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setS3Method('FIDO2_PKI_S3');
                    setPinError(null);
                  }}
                  className={`rounded-lg border p-3 text-left transition ${
                    s3Method === 'FIDO2_PKI_S3'
                      ? 'border-[#2563EB] bg-blue-50 text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                    <Usb className="h-4 w-4 text-[#0D9488]" />
                    <span>Khóa vật lý FIDO2</span>
                  </div>
                  <div className="mt-1 text-xs text-[#64748B]">Chạm khóa phần cứng YubiKey</div>
                </button>
              </div>

              {s3Method === 'SOFT_HSM_S3' && (
                <div>
                  <label
                    htmlFor="stepup-hsm-pin"
                    className="mb-1.5 block text-xs font-semibold text-[#1E293B]"
                  >
                    Mã PIN Chứng thư số Soft-HSM (6 chữ số)
                  </label>
                  <input
                    id="stepup-hsm-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpOrPin}
                    onChange={(e) => {
                      setOtpOrPin(e.target.value);
                      if (pinError) setPinError(null);
                    }}
                    className={`edu-input w-full px-3 font-mono text-sm tabular-nums ${
                      pinError ? 'border-[#DC2626] bg-[#FEF2F2]' : ''
                    }`}
                  />
                  {pinError && <InlineValidationHint message={pinError} />}
                </div>
              )}
            </>
          )}

          {/* Single Primary Button + Secondary Ghost Cancel */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#1E293B] transition hover:bg-slate-50 disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {activeAcr === 'S2'
                  ? 'Xác thực OTP S2'
                  : s3Method === 'FIDO2_PKI_S3'
                    ? 'Xác nhận Chạm khóa FIDO2 (S3)'
                    : 'Ký số Soft-HSM (S3)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
