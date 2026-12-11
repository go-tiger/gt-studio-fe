import type { ApiResult } from '@/lib/commissions';
import type { LauncherSetup } from '@/lib/setup';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export type StepProps = {
  id: string;
  setup: LauncherSetup;
  locked: boolean;
  save: <T>(run: () => Promise<ApiResult<T>>, apply: (data: T) => void) => Promise<ApiResult<T>>;
  setSetup: (update: (setup: LauncherSetup) => LauncherSetup) => void;
};
