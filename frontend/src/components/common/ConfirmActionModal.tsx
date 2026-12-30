import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, X } from 'lucide-react';

export interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  consequenceNote?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'primary' | 'warning' | 'danger';
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * UI-03: Standardized Confirmation Modal before destructive/irreversible actions
 * (S3 Grade Sheet Lock, 24h Grade Appeal Approval, VNPAY Tuition Payment).
 * Features 1 Primary action button, Secondary Ghost Cancel, and double-submit protection.
 */
export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  isOpen,
  title,
  description,
  consequenceNote,
  confirmLabel,
  cancelLabel = 'Hủy bỏ',
  tone = 'primary',
  isSubmitting = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const toneStyles = {
    primary: {
      badgeBg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      buttonBg: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
      noteBox: 'border-blue-200 bg-blue-50/70 text-slate-700',
      icon: <CheckCircle2 className="h-5 w-5 text-[#2563EB]" />,
    },
    warning: {
      badgeBg: 'bg-amber-50 text-[#D97706] border-amber-200',
      buttonBg: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
      noteBox: 'border-amber-200 bg-[#FFFBEB] text-amber-900',
      icon: <AlertTriangle className="h-5 w-5 text-[#D97706]" />,
    },
    danger: {
      badgeBg: 'bg-red-50 text-[#DC2626] border-red-200',
      buttonBg: 'bg-[#DC2626] hover:bg-red-700 text-white',
      noteBox: 'border-red-200 bg-[#FEF2F2] text-red-900',
      icon: <ShieldAlert className="h-5 w-5 text-[#DC2626]" />,
    },
  }[tone];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${toneStyles.badgeBg}`}>
              {toneStyles.icon}
            </div>
            <h3 id="confirm-modal-title" className="text-lg font-bold text-[#0F172A]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            aria-label="Đóng hộp thoại xác nhận"
            className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#1E293B]">{description}</p>

        {consequenceNote && (
          <div className={`mt-4 rounded-lg border p-3 text-xs leading-relaxed ${toneStyles.noteBox}`}>
            {consequenceNote}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#1E293B] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${toneStyles.buttonBg}`}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isSubmitting ? 'Đang xử lý...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
