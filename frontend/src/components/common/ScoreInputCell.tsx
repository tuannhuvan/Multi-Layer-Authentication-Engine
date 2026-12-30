import React, { useEffect, useState } from 'react';
import { InlineValidationHint } from './StateFeedback';

interface ScoreInputCellProps {
  cellKey: string;
  ariaLabel: string;
  value: number;
  disabled?: boolean;
  onCommitValidScore: (nextScore: number) => void;
  onValidityChange?: (cellKey: string, isValid: boolean) => void;
}

/**
 * UI-03: Controlled local-draft numeric score cell for SCR-TCH-02 Gradebook.
 * - Allows clearing input ("") or typing decimals ("8.") without snapping back to 0.
 * - Immediately validates [0.0, 10.0], highlights border #DC2626 + InlineValidationHint,
 *   and reports invalid cells so parent disables Save / S3 Lock actions.
 */
export const ScoreInputCell: React.FC<ScoreInputCellProps> = React.memo(
  ({ cellKey, ariaLabel, value, disabled = false, onCommitValidScore, onValidityChange }) => {
    const [draft, setDraft] = useState<string>(() => String(value));
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isFocused, setIsFocused] = useState<boolean>(false);

    useEffect(() => {
      if (!isFocused && errorMsg === null) {
        setDraft(String(value));
      }
    }, [value, isFocused, errorMsg]);

    useEffect(() => {
      if (disabled && errorMsg !== null) {
        setErrorMsg(null);
        setDraft(String(value));
        onValidityChange?.(cellKey, true);
      }
    }, [disabled, errorMsg, value, cellKey, onValidityChange]);

    const validateAndHandleChange = (raw: string) => {
      setDraft(raw);
      const trimmed = raw.trim();
      if (trimmed === '') {
        setErrorMsg('Nhập 0.0–10.0');
        onValidityChange?.(cellKey, false);
        return;
      }
      const normalized = trimmed.replace(',', '.');
      if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
        setErrorMsg('Số không hợp lệ');
        onValidityChange?.(cellKey, false);
        return;
      }
      const parsed = Number(normalized);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) {
        setErrorMsg('Điểm từ 0.0–10.0');
        onValidityChange?.(cellKey, false);
        return;
      }
      setErrorMsg(null);
      onValidityChange?.(cellKey, true);
      onCommitValidScore(Math.round(parsed * 100) / 100);
    };

    const handleBlur = () => {
      setIsFocused(false);
      if (errorMsg === null && draft.trim() !== '') {
        const parsed = Number(draft.trim().replace(',', '.'));
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 10) {
          setDraft(String(Math.round(parsed * 100) / 100));
        }
      }
    };

    return (
      <div className="inline-flex flex-col items-end">
        <input
          type="text"
          inputMode="decimal"
          aria-label={ariaLabel}
          aria-invalid={errorMsg !== null}
          disabled={disabled}
          value={disabled ? (Number.isFinite(value) ? value.toFixed(1) : '0.0') : draft}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          onChange={(e) => validateAndHandleChange(e.target.value)}
          className={`h-10 w-20 rounded-lg border px-2.5 text-right font-mono text-sm font-medium tabular-nums transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
            errorMsg
              ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] focus:border-[#DC2626] focus:ring-red-200'
              : 'border-[#E2E8F0] bg-white text-[#0F172A] focus:border-[#2563EB] focus:ring-blue-100'
          }`}
        />
        {errorMsg && <InlineValidationHint message={errorMsg} />}
      </div>
    );
  }
);

ScoreInputCell.displayName = 'ScoreInputCell';
