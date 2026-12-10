import { API_URL } from './auth';

export type ExpectedPlayers = 'unknown' | 'up_to_20' | 'from_21_to_50' | 'from_51_to_100' | 'over_100';

export const EXPECTED_PLAYERS_OPTIONS: { value: ExpectedPlayers; label: string }[] = [
  { value: 'unknown', label: '아직 모르겠어요' },
  { value: 'up_to_20', label: '20명 이하' },
  { value: 'from_21_to_50', label: '21~50명' },
  { value: 'from_51_to_100', label: '51~100명' },
  { value: 'over_100', label: '100명 이상' },
];

export type CommissionInput = {
  type: 'launcher';
  launcherName: string;
  description?: string;
  targetDate?: string;
  expectedPlayers: ExpectedPlayers;
  references?: string;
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
