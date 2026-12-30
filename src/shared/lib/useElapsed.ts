import { useEffect, useState } from 'react';

const TICK_MS = 1000;

export function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}분 ${String(seconds).padStart(2, '0')}초` : `${seconds}초`;
}

export function useElapsed(startedAt: string | null | undefined, active: boolean): string | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [active]);
  if (!active || !startedAt) return null;
  return formatElapsed(Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)));
}
