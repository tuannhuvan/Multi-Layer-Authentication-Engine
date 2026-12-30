import { useCallback, useEffect, useMemo, useState } from 'react';

interface UseCountdownOptions {
  /** Target UTC/ISO timestamp (e.g. unlock_expires_at, locked_until, deadline) */
  targetIso?: string | null;
  /** Or fixed duration in seconds from mount/restart (e.g. OTP 60s, Quiz 900s) */
  durationSeconds?: number;
  /** Pause countdown when false */
  active?: boolean;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

/**
 * UI-02 & UI-03: Real-time 1-second countdown hook replacing static fake timer strings.
 */
export function useCountdown({
  targetIso,
  durationSeconds = 0,
  active = true,
}: UseCountdownOptions) {
  const computeInitialRemaining = useCallback(() => {
    if (targetIso) {
      const parsed = Date.parse(targetIso);
      if (!Number.isNaN(parsed)) {
        return Math.max(0, Math.floor((parsed - Date.now()) / 1000));
      }
    }
    return Math.max(0, Math.floor(durationSeconds));
  }, [targetIso, durationSeconds]);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(computeInitialRemaining);

  useEffect(() => {
    setRemainingSeconds(computeInitialRemaining());
  }, [computeInitialRemaining]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (targetIso) {
        const parsed = Date.parse(targetIso);
        if (!Number.isNaN(parsed)) {
          setRemainingSeconds(Math.max(0, Math.floor((parsed - Date.now()) / 1000)));
          return;
        }
      }
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, targetIso]);

  const restart = useCallback(
    (overrideSeconds?: number) => {
      if (typeof overrideSeconds === 'number') {
        setRemainingSeconds(Math.max(0, Math.floor(overrideSeconds)));
      } else {
        setRemainingSeconds(computeInitialRemaining());
      }
    },
    [computeInitialRemaining]
  );

  const formatted = useMemo(() => {
    const days = Math.floor(remainingSeconds / 86400);
    const hoursTotal = Math.floor(remainingSeconds / 3600);
    const hoursInDay = Math.floor((remainingSeconds % 86400) / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = remainingSeconds % 60;

    return {
      formattedMs: `${pad2(Math.floor(remainingSeconds / 60))}:${pad2(seconds)}`,
      formattedHms: `${pad2(hoursTotal)}:${pad2(minutes)}:${pad2(seconds)}`,
      formattedDaysHms: `${pad2(days)} Ngày : ${pad2(hoursInDay)} Giờ : ${pad2(minutes)} Phút : ${pad2(seconds)}s`,
    };
  }, [remainingSeconds]);

  return {
    remainingSeconds,
    isExpired: remainingSeconds <= 0,
    ...formatted,
    restart,
  };
}
