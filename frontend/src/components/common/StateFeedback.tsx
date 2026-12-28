import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Inbox, RotateCcw, ShieldAlert, X } from 'lucide-react';

interface AlertFeedbackBannerProps {
  type: 'success' | 'error';
  title: string;
  detail: string;
  traceId?: string;
  errorCode?: string;
  durationMs?: number;
  onDismiss: () => void;
  onRetry?: () => void;
}

/**
 * UI-002 Compact Top-Right Floating Toast Notification (auto-dismiss ~2s)
 * Displays clear message, optional traceId & errorCode, and dismiss/retry actions.
 */
export const AlertFeedbackBanner: React.FC<AlertFeedbackBannerProps> = ({
  type,
  title,
  detail,
  traceId,
  errorCode,
  durationMs = 2200,
  onDismiss,
  onRetry,
}) => {
  const isError = type === 'error';
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (hovered) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [type, title, detail, traceId, errorCode, durationMs, hovered, onDismiss]);

  return (
    <div
      role="alert"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`fixed right-4 top-4 z-[90] flex w-[360px] max-w-[calc(100vw-2rem)] items-start justify-between gap-2.5 rounded-xl border bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-sm transition-all duration-200 ${
        isError
          ? 'border-rose-200 border-l-4 border-l-rose-500'
          : 'border-emerald-200 border-l-4 border-l-emerald-500'
      }`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <div
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
            isError ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
          }`}
        >
          {isError ? <ShieldAlert className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        </div>
        <div className="min-w-0 space-y-0.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`font-semibold leading-snug ${isError ? 'text-rose-800' : 'text-emerald-800'}`}>
              {title}
            </span>
            {errorCode && (
              <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-700">
                {errorCode}
              </span>
            )}
          </div>
          <p className="line-clamp-2 text-[11px] leading-snug text-slate-600">{detail}</p>
          {traceId && (
            <p className="truncate font-mono text-[10px] text-slate-400">traceId: {traceId}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFF] px-6 py-10 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DCE7F5] bg-white text-sky-600 shadow-sm">
      <Inbox className="h-5 w-5" />
    </div>
    <h4 className="mt-3 text-sm font-semibold text-slate-900">{title}</h4>
    <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#1D4ED8]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="edu-card p-5 space-y-3" aria-busy="true" aria-label="Đang tải dữ liệu">
    <div className="h-4 w-48 animate-pulse rounded bg-slate-200/80" />
    <div className="space-y-2.5 pt-2">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="grid grid-cols-12 gap-3">
          <div className="col-span-2 h-8 animate-pulse rounded-lg bg-slate-100" />
          <div className="col-span-4 h-8 animate-pulse rounded-lg bg-slate-100" />
          <div className="col-span-3 h-8 animate-pulse rounded-lg bg-slate-100" />
          <div className="col-span-3 h-8 animate-pulse rounded-lg bg-slate-100" />
        </div>
      ))}
    </div>
  </div>
);

export const InlineValidationHint: React.FC<{ message: string }> = ({ message }) => (
  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-rose-600">
    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
    <span>{message}</span>
  </p>
);
