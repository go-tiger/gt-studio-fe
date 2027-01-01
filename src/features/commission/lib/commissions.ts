import { markSignedOut } from '@/features/auth/lib/auth';
import { API_URL } from '@/shared/lib/site';
import type { LauncherType } from '@/shared/lib/launcher-types';
import type { ModLoader } from '@/shared/lib/minecraft';

export type CommissionInput = {
  minecraftVersion: string;
  modLoader: ModLoader;
  loaderVersion: string;
  launcherName: string;
  folderName: string;
  launcherType: LauncherType;
  deadline: string;
  note?: string;
  coRequesterUsernames?: string[];
};

export type CommissionCreated = {
  id: string;
  status: 'pending';
  launcherName: string;
  ticket: { channelId: string; url: string } | null;
};

export type CommissionStatus = 'pending' | 'accepted' | 'in_progress' | 'payment_pending' | 'review' | 'completed';

export type PillClass = 'wait' | 'accept' | 'work' | 'pay' | 'review' | 'done';

export const COMMISSION_STATUSES: CommissionStatus[] = [
  'pending',
  'accepted',
  'in_progress',
  'payment_pending',
  'review',
  'completed',
];

export const COMMISSION_STATUS_INFO: Record<CommissionStatus, { label: string; pill: PillClass }> = {
  pending: { label: '대기 중', pill: 'wait' },
  accepted: { label: '수락됨', pill: 'accept' },
  in_progress: { label: '작업 중', pill: 'work' },
  payment_pending: { label: '결제 대기', pill: 'pay' },
  review: { label: '검토 중', pill: 'review' },
  completed: { label: '완료', pill: 'done' },
};

export type CommissionSource = 'discord' | 'web';

export type CommissionRole = 'owner' | 'co';

export type CommissionListItem = {
  id: string;
  type: 'launcher';
  title: string;
  status: CommissionStatus;
  role: CommissionRole;
  updatedAt: string;
  ticketUrl: string | null;
  setupSubmitted: boolean;
  setupUnlocked: boolean;
  installersAvailable: boolean;
};

export type CoRequesterRequest = {
  discordUsername: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
};

export type CommissionEventType =
  | 'created'
  | 'status_changed'
  | 'price_set'
  | 'co_requester_requested'
  | 'co_requester_added'
  | 'co_requester_removed'
  | 'setup_submitted'
  | 'change_requested'
  | 'change_approved'
  | 'change_rejected'
  | 'change_canceled'
  | 'installer_uploaded';

export type CommissionEvent = {
  type: CommissionEventType;
  status: CommissionStatus | null;
  price: number | null;
  targetName: string | null;
  createdAt: string;
};

export type CommissionDetail = {
  id: string;
  type: 'launcher';
  source: CommissionSource;
  status: CommissionStatus;
  price: number | null;
  createdAt: string;
  updatedAt: string;
  role: CommissionRole;
  launcher: {
    launcherName: string;
    folderName: string;
    launcherType: LauncherType | null;
    minecraftVersion: string;
    modLoader: ModLoader;
    loaderVersion: string;
    deadline: string;
  } | null;
  note: string | null;
  requester: { name: string; avatarUrl: string };
  coRequesters: { id: string; name: string; avatarUrl: string }[];
  coRequesterRequests: CoRequesterRequest[];
  ticketUrl: string | null;
  events: CommissionEvent[];
  setupSummary: SetupSummary | null;
  changeRequests: ChangeRequest[];
  canRequestChange: boolean;
  setupUnlocked: boolean;
  installers: Installer[];
  installersAvailable: boolean;
};

export type InstallerPlatform = 'windows' | 'macos' | 'linux';

export const INSTALLER_PLATFORMS: InstallerPlatform[] = ['windows'];

export const INSTALLER_PLATFORM_LABEL: Record<InstallerPlatform, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export type Installer = {
  platform: InstallerPlatform;
  version: string;
  fileName: string;
  size: number;
  sha256: string;
  createdAt: string;
};

export type ChangeRequestStatus = 'pending' | 'approved' | 'rejected' | 'done' | 'canceled';

export type ChangeRequest = {
  id: string;
  message: string;
  status: ChangeRequestStatus;
  rejectReason: string | null;
  requesterName: string;
  createdAt: string;
  resolvedAt: string | null;
  canCancel: boolean;
};

export const CHANGE_REQUEST_MESSAGE_MAX = 1000;

export const CHANGE_REQUEST_STATUS_INFO: Record<ChangeRequestStatus, { label: string; pill: string }> = {
  pending: { label: '대기 중', pill: 'wait' },
  approved: { label: '승인됨', pill: 'accept' },
  rejected: { label: '거절됨', pill: 'pay' },
  done: { label: '반영됨', pill: 'done' },
  canceled: { label: '취소됨', pill: 'kind' },
};

export type DistroBuildState = 'none' | 'pending' | 'generating' | 'succeeded' | 'failed';

export type DistroBuild = {
  state: DistroBuildState;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  commit: string | null;
  hosting: 'github' | 'garage' | null;
  distributionUrl: string | null;
};

export type SetupSummary = {
  items: { mod: number; shader: number; resourcepack: number };
  files: number;
  submittedAt: string | null;
  decorFilled: boolean;
  hasUnsubmittedChanges: boolean;
  distroBuild: DistroBuild;
};

export type CommissionErrorCode =
  | 'GUILD_REQUIRED'
  | 'GUILD_CHECK_FAILED'
  | 'TOO_MANY_PENDING'
  | 'OWNER_ONLY'
  | 'ALREADY_REQUESTED'
  | 'TOO_MANY_REQUESTS'
  | 'RATE_LIMITED'
  | 'SETUP_LOCKED'
  | 'SETUP_INCOMPLETE'
  | 'ALREADY_ADDED'
  | 'NO_COMPATIBLE_VERSION'
  | 'REQUIRED_BY_OTHER'
  | 'MODRINTH_UNAVAILABLE'
  | 'FILE_TOO_LARGE'
  | 'STORAGE_LIMIT'
  | 'PATH_EXISTS'
  | 'FILE_NAME_REQUIRED'
  | 'CHANGE_REQUEST_NOT_ALLOWED'
  | 'CHANGE_REQUEST_OPEN'
  | 'CHANGE_REQUEST_NOT_PENDING'
  | 'NOT_PAYMENT_PENDING'
  | 'INSTALLER_NOT_READY'
  | 'INVALID_MEMORY_RANGE'
  | 'IMAGE_INVALID'
  | 'IMAGE_LIMIT'
  | 'SERVER_SLUG_TAKEN'
  | 'INVALID_LOADER_VERSION'
  | 'SERVER_HAS_ITEMS'
  | 'ADMIN_ONLY_FIELD'
  | 'ALREADY_STAFF'
  | 'USER_NOT_FOUND'
  | 'STAFF_LIMIT'
  | 'ALREADY_PARTICIPANT'
  | 'PARTICIPANT_LIMIT'
  | 'MINECRAFT_ACCOUNT_NOT_FOUND'
  | 'MINECRAFT_UNAVAILABLE'
  | 'NOTHING_TO_PUBLISH'
  | 'NOTHING_TO_REVERT'
  | 'FILE_UNAVAILABLE'
  | 'LOADER_UNAVAILABLE'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INVALID'
  | 'NOT_FOUND'
  | 'NETWORK'
  | 'UNKNOWN';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: CommissionErrorCode; message?: string };

export type CreateCommissionResult = ApiResult<CommissionCreated>;

const SERVER_CODES: CommissionErrorCode[] = [
  'GUILD_REQUIRED',
  'GUILD_CHECK_FAILED',
  'TOO_MANY_PENDING',
  'OWNER_ONLY',
  'ALREADY_REQUESTED',
  'TOO_MANY_REQUESTS',
  'SETUP_LOCKED',
  'SETUP_INCOMPLETE',
  'ALREADY_ADDED',
  'NO_COMPATIBLE_VERSION',
  'REQUIRED_BY_OTHER',
  'MODRINTH_UNAVAILABLE',
  'FILE_TOO_LARGE',
  'STORAGE_LIMIT',
  'PATH_EXISTS',
  'FILE_NAME_REQUIRED',
  'CHANGE_REQUEST_NOT_ALLOWED',
  'CHANGE_REQUEST_OPEN',
  'CHANGE_REQUEST_NOT_PENDING',
  'NOT_PAYMENT_PENDING',
  'INSTALLER_NOT_READY',
  'INVALID_MEMORY_RANGE',
  'IMAGE_INVALID',
  'IMAGE_LIMIT',
  'SERVER_SLUG_TAKEN',
  'INVALID_LOADER_VERSION',
  'SERVER_HAS_ITEMS',
  'ADMIN_ONLY_FIELD',
  'ALREADY_STAFF',
  'USER_NOT_FOUND',
  'STAFF_LIMIT',
  'ALREADY_PARTICIPANT',
  'PARTICIPANT_LIMIT',
  'MINECRAFT_ACCOUNT_NOT_FOUND',
  'MINECRAFT_UNAVAILABLE',
  'NOTHING_TO_PUBLISH',
  'NOTHING_TO_REVERT',
  'FILE_UNAVAILABLE',
  'LOADER_UNAVAILABLE',
];

function withoutEmpty(input: CommissionInput): Record<string, string | string[]> {
  return Object.fromEntries(
    Object.entries(input).filter((entry): entry is [string, string | string[]] =>
      Array.isArray(entry[1]) ? entry[1].length > 0 : typeof entry[1] === 'string' && entry[1].trim() !== ''
    )
  );
}

export const RATE_LIMITED_MESSAGE = '요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.';

export function codeFromResponse(status: number, body: unknown): CommissionErrorCode {
  const code = (body as { code?: unknown } | null)?.code;
  if (typeof code === 'string' && SERVER_CODES.includes(code as CommissionErrorCode)) {
    return code as CommissionErrorCode;
  }
  if (status === 429) return 'RATE_LIMITED';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 400) return 'INVALID';
  if (status === 404) return 'NOT_FOUND';
  return 'UNKNOWN';
}

export async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { credentials: 'include', ...init });
  } catch {
    return { ok: false, code: 'NETWORK' };
  }

  const body: unknown = await res.json().catch(() => null);
  if (res.ok) return { ok: true, data: body as T };
  if (res.status === 401) markSignedOut();
  const code = codeFromResponse(res.status, body);
  const message = code === 'RATE_LIMITED' ? RATE_LIMITED_MESSAGE : (body as { message?: unknown } | null)?.message;
  return {
    ok: false,
    code,
    ...(typeof message === 'string' ? { message } : {}),
  };
}

export function postJson<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  return sendJson<T>('POST', path, body);
}

export function sendJson<T>(method: 'POST' | 'PATCH' | 'PUT', path: string, body: unknown): Promise<ApiResult<T>> {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function createCommission(input: CommissionInput): Promise<CreateCommissionResult> {
  return postJson<CommissionCreated>('/commissions', withoutEmpty(input));
}

export async function listCommissions(): Promise<ApiResult<CommissionListItem[]>> {
  const result = await request<{ items: CommissionListItem[] }>('/commissions');
  return result.ok ? { ok: true, data: result.data.items } : result;
}

export function getCommission(id: string): Promise<ApiResult<CommissionDetail>> {
  return request<CommissionDetail>(`/commissions/${encodeURIComponent(id)}`);
}

export function requestCoRequester(id: string, username: string): Promise<ApiResult<CoRequesterRequest[]>> {
  return postJson<CoRequesterRequest[]>(`/commissions/${encodeURIComponent(id)}/members`, {
    discordUsername: username.replace(/\s+/g, '').replace(/^@+/, '').toLowerCase(),
  });
}

export function sendChangeRequest(id: string, message: string): Promise<ApiResult<ChangeRequest[]>> {
  return postJson<ChangeRequest[]>(`/commissions/${encodeURIComponent(id)}/requests`, { message });
}

export function cancelChangeRequest(id: string, requestId: string): Promise<ApiResult<ChangeRequest[]>> {
  return request<ChangeRequest[]>(
    `/commissions/${encodeURIComponent(id)}/requests/${encodeURIComponent(requestId)}/cancel`,
    { method: 'POST' }
  );
}

export function installerDownloadUrl(id: string, platform: InstallerPlatform): string {
  return `${API_URL}/commissions/${encodeURIComponent(id)}/installers/${platform}/download`;
}
