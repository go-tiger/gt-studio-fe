'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiResult } from '@/features/commission/lib/commissions';
import type { LauncherSetup } from '@/features/setup/lib/setup';
import type { StepProps } from '@/features/setup/lib/types';

export const AUTOSAVE_MS = 800;

const RETRYABLE = ['NETWORK', 'UNKNOWN', 'RATE_LIMITED'];

type Options<T> = {
  id: string;
  save: StepProps['save'];
  setSetup: StepProps['setSetup'];
  send: (id: string, patch: Partial<T>) => Promise<ApiResult<LauncherSetup>>;
  onFail?: (code: string, message?: string) => void;
};

export function useAutosave<T extends object>({ id, save, setSetup, send, onFail }: Options<T>) {
  const pending = useRef<Partial<T>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef(0);
  const [failed, setFailed] = useState(false);
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  });

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    pending.current = {};
    if (Object.keys(patch).length === 0) return;
    inflight.current += 1;
    setFailed(false);
    void save(
      () => send(id, patch),
      data => setSetup(() => data)
    ).then(result => {
      inflight.current -= 1;
      if (result.ok) return;
      if (RETRYABLE.includes(result.code)) {
        pending.current = { ...patch, ...pending.current };
        setFailed(true);
      }
      failRef.current?.(result.code, result.message);
    });
  }, [id, save, send, setSetup]);

  useEffect(() => () => flush(), [flush]);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_MS);
  }, [flush]);

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      const unsaved = Object.keys(pending.current).length > 0 || inflight.current > 0;
      if (!unsaved) return;
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const queue = useCallback(
    (key: keyof T, value: T[keyof T] | undefined) => {
      if (value === undefined) delete pending.current[key];
      else pending.current[key] = value;
      schedule();
    },
    [schedule]
  );

  return { queue, flush, failed };
}

export function SaveRetry({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  if (!failed) return null;
  return (
    <p className='err' role='alert'>
      변경한 내용을 저장하지 못했습니다.{' '}
      <button className='btn btn-ghost' type='button' onClick={onRetry}>
        다시 저장
      </button>
    </p>
  );
}
