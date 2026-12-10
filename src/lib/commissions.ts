import { API_URL } from './auth';
import type { LauncherType } from './launcher-types';
import type { ModLoader } from './minecraft';

export type CommissionInput = {
  minecraftVersion: string;
  modLoader: ModLoader;
  loaderVersion: string;
  launcherName: string;
  folderName: string;
  launcherType: LauncherType;
  deadline: string;
  note?: string;
  coRequesterUsername?: string;
};

export type CommissionCreated = {
  id: string;
  status: 'pending';
  launcherName: string;
  ticket: { channelId: string; url: string } | null;
};

export type CommissionErrorCode =
  'GUILD_REQUIRED' | 'GUILD_CHECK_FAILED' | 'TOO_MANY_PENDING' | 'UNAUTHORIZED' | 'INVALID' | 'NETWORK' | 'UNKNOWN';

export type CreateCommissionResult = { ok: true; data: CommissionCreated } | { ok: false; code: CommissionErrorCode };

const SERVER_CODES: CommissionErrorCode[] = ['GUILD_REQUIRED', 'GUILD_CHECK_FAILED', 'TOO_MANY_PENDING'];

function withoutEmpty(input: CommissionInput): Record<string, string> {
  return Object.fromEntries(
    Object.entries(input).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== ''
    )
  );
}

function codeFromResponse(status: number, body: unknown): CommissionErrorCode {
  const code = (body as { code?: unknown } | null)?.code;
  if (typeof code === 'string' && SERVER_CODES.includes(code as CommissionErrorCode)) {
    return code as CommissionErrorCode;
  }
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 400) return 'INVALID';
  return 'UNKNOWN';
}

export async function createCommission(input: CommissionInput): Promise<CreateCommissionResult> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/commissions`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(withoutEmpty(input)),
    });
  } catch {
    return { ok: false, code: 'NETWORK' };
  }

  const body: unknown = await res.json().catch(() => null);
  if (res.ok) return { ok: true, data: body as CommissionCreated };
  return { ok: false, code: codeFromResponse(res.status, body) };
}
