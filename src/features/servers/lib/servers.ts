import {
  type ApiResult,
  type CommissionErrorCode,
  codeFromResponse,
  postJson,
  request,
  sendJson,
} from '@/features/commission/lib/commissions';
import { markSignedOut } from '@/features/auth/lib/auth';
import { API_URL } from '@/shared/lib/site';
import type { ModLoader } from '@/shared/lib/minecraft';

export type ServerVisibility = 'public' | 'members_only';

export const VISIBILITY_OPTIONS: { value: ServerVisibility; label: string; hint: string }[] = [
  { value: 'public', label: '공개', hint: '런처를 쓰는 누구나 서버 목록에서 볼 수 있습니다.' },
  {
    value: 'members_only',
    label: '참가자 전용',
    hint: '참가자로 등록된 마인크래프트 계정으로 로그인한 사람에게만 보입니다.',
  },
];

export function visibilityLabel(visibility: ServerVisibility): string {
  return VISIBILITY_OPTIONS.find(option => option.value === visibility)?.label ?? visibility;
}

export type ServerSummary = {
  id: string;
  slug: string;
  name: string;
  visibility: ServerVisibility;
  minecraftVersion: string;
  modLoader: ModLoader;
  latestRevision: number;
  publishedAt: string | null;
  iconUrl?: string | null;
};

export type Server = ServerSummary & {
  description: string | null;
  notice: string | null;
  iconUrl: string | null;
  backgroundUrl: string | null;
  address: string | null;
  discordUrl: string | null;
  homepageUrl: string | null;
  loaderVersion: string;
  memoryMinMb: number | null;
  memoryMaxMb: number | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
};

export type ServerCreateInput = {
  slug: string;
  name: string;
  minecraftVersion: string;
  modLoader: ModLoader;
  loaderVersion: string;
  visibility: ServerVisibility;
};

export type ServerUpdateInput = Partial<{
  name: string;
  description: string | null;
  notice: string | null;
  iconUrl: string | null;
  backgroundUrl: string | null;
  address: string | null;
  discordUrl: string | null;
  homepageUrl: string | null;
  visibility: ServerVisibility;
  minecraftVersion: string;
  modLoader: ModLoader;
  loaderVersion: string;
  memoryMinMb: number | null;
  memoryMaxMb: number | null;
}>;

export type ServerStaff = {
  userId: string;
  name: string;
  username: string | null;
  avatarUrl: string;
  addedAt: string;
};

export const SERVER_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const ERROR_MESSAGES: Partial<Record<CommissionErrorCode, string>> = {
  SERVER_SLUG_TAKEN: '이미 쓰고 있는 주소 이름입니다. 지운 서버의 이름도 다시 쓸 수 없습니다.',
  INVALID_LOADER_VERSION: '선택한 게임 버전에 없는 로더 버전입니다.',
  LOADER_UNAVAILABLE: '로더 버전을 확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  SERVER_HAS_ITEMS: '모드나 파일을 담은 서버는 게임 버전과 로더를 바꿀 수 없습니다.',
  ADMIN_ONLY_FIELD: '이름, 공개 범위, 게임 버전, 로더는 총관리자만 바꿀 수 있습니다.',
  ALREADY_STAFF: '이미 운영진입니다.',
  USER_NOT_FOUND: 'GT Studio 웹에 로그인한 적이 없는 사용자입니다. 한 번 로그인하게 한 뒤 다시 시도해 주세요.',
  STAFF_LIMIT: '운영진은 더 추가할 수 없습니다.',
  ALREADY_PARTICIPANT: '이미 참가자입니다.',
  PARTICIPANT_LIMIT: '참가자는 더 추가할 수 없습니다.',
  MINECRAFT_ACCOUNT_NOT_FOUND: '그 닉네임의 마인크래프트 계정을 찾지 못했습니다.',
  MINECRAFT_UNAVAILABLE: '마인크래프트 계정 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  NOTHING_TO_PUBLISH: '게시할 변경 사항이 없습니다.',
  NOTHING_TO_REVERT: '되돌릴 변경 사항이 없습니다.',
  FILE_UNAVAILABLE: '파일을 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  INVALID_MEMORY_RANGE: '최소 메모리는 최대 메모리보다 클 수 없습니다.',
  ALREADY_ADDED: '이미 담은 항목입니다.',
  PATH_EXISTS: '같은 경로에 이미 파일이 있습니다.',
  NO_COMPATIBLE_VERSION: '이 서버의 게임 버전과 로더에 맞는 파일이 없습니다.',
  REQUIRED_BY_OTHER: '다른 항목에 필요해서 뺄 수 없습니다.',
  MODRINTH_UNAVAILABLE: 'Modrinth에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  FILE_TOO_LARGE: '파일이 너무 큽니다.',
  STORAGE_LIMIT: '이 서버에 올릴 수 있는 총 용량을 넘었습니다.',
  FORBIDDEN: '권한이 없습니다.',
  NOT_FOUND: '없거나 접근할 수 없는 서버입니다.',
  UNAUTHORIZED: '로그인이 필요합니다.',
  NETWORK: '서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  INVALID: '입력한 값을 확인해 주세요.',
};

export function serverErrorMessage(code: CommissionErrorCode, message?: string): string {
  if (code === 'INVALID' && message) return message;
  return ERROR_MESSAGES[code] ?? message ?? '처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
}

export function listServers(): Promise<ApiResult<ServerSummary[]>> {
  return request<ServerSummary[]>('/servers');
}

export function getServer(id: string): Promise<ApiResult<Server>> {
  return request<Server>(`/servers/${encodeURIComponent(id)}`);
}

export function createServer(input: ServerCreateInput): Promise<ApiResult<Server>> {
  return postJson<Server>('/servers', input);
}

export function updateServer(id: string, input: ServerUpdateInput): Promise<ApiResult<Server>> {
  return sendJson<Server>('PATCH', `/servers/${encodeURIComponent(id)}`, input);
}

export async function deleteServer(id: string): Promise<ApiResult<null>> {
  const result = await request<unknown>(`/servers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return result.ok ? { ok: true, data: null } : result;
}

export function listStaff(id: string): Promise<ApiResult<ServerStaff[]>> {
  return request<ServerStaff[]>(`/servers/${encodeURIComponent(id)}/staff`);
}

export function addStaff(id: string, discordUsername: string): Promise<ApiResult<ServerStaff[]>> {
  return postJson<ServerStaff[]>(`/servers/${encodeURIComponent(id)}/staff`, { discordUsername });
}

export function removeStaff(id: string, userId: string): Promise<ApiResult<ServerStaff[]>> {
  return request<ServerStaff[]>(`/servers/${encodeURIComponent(id)}/staff/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

export type ServerRevision = {
  revision: number;
  publishedAt: string;
  publishedByName: string;
  fileCount: number;
};

export type ManifestFile = {
  path: string;
  storePath: string;
  fileName: string;
  size: number;
  sha1: string;
  url: string;
  requirement: 'required' | 'optional_on' | 'optional_off';
  overwrite: 'always' | 'once';
};

export type ServerManifest = {
  formatVersion: number;
  revision: number;
  publishedAt: string;
  server: {
    slug: string;
    name: string;
    description: string | null;
    notice: string | null;
    iconUrl: string | null;
    backgroundUrl: string | null;
    address: string | null;
    discordUrl: string | null;
    homepageUrl: string | null;
  };
  game: { minecraftVersion: string; loader: { type: ModLoader; version: string } };
  memory: { minMb: number | null; maxMb: number | null };
  managedDirs: string[];
  files: ManifestFile[];
};

export const SERVER_ADDRESS_PATTERN =
  /^(?=.{1,255}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*(?::(?:[1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5]))?$/;
export const SERVER_MEMORY_MIN_MB = 1024;
export const SERVER_MEMORY_MAX_MB = 32768;

export function listRevisions(id: string): Promise<ApiResult<ServerRevision[]>> {
  return request<ServerRevision[]>(`/servers/${encodeURIComponent(id)}/revisions`);
}

export function publishServer(id: string): Promise<ApiResult<ServerRevision>> {
  return postJson<ServerRevision>(`/servers/${encodeURIComponent(id)}/publish`, {});
}

export function revertServer(id: string): Promise<ApiResult<ServerRevision>> {
  return postJson<ServerRevision>(`/servers/${encodeURIComponent(id)}/revert`, {});
}

export function getManifestPreview(id: string): Promise<ApiResult<ServerManifest>> {
  return request<ServerManifest>(`/servers/${encodeURIComponent(id)}/manifest-preview`);
}

export type EntryRequirement = 'required' | 'optional_on' | 'optional_off';
export type EntryOverwrite = 'always' | 'once';

export const ENTRY_REQUIREMENTS: { value: EntryRequirement; label: string }[] = [
  { value: 'required', label: '필수' },
  { value: 'optional_on', label: '선택(기본 켜짐)' },
  { value: 'optional_off', label: '선택(기본 꺼짐)' },
];

export const ENTRY_OVERWRITES: { value: EntryOverwrite; label: string }[] = [
  { value: 'always', label: '매번 맞춤' },
  { value: 'once', label: '처음 한 번만' },
];

export const UPLOAD_DIRS = ['config', 'mods', 'shaderpacks', 'resourcepacks'];

export type ServerEntry = {
  id: string;
  kind: 'mod' | 'shader' | 'resourcepack' | 'datapack' | 'plugin' | 'other';
  source: 'modrinth' | 'upload';
  name: string;
  fileName: string;
  versionNumber: string | null;
  slug: string | null;
  iconUrl: string | null;
  modrinthProjectId: string | null;
  path: string;
  storePath: string;
  size: number;
  sha1: string;
  md5: string | null;
  requirement: EntryRequirement;
  overwrite: EntryOverwrite;
  requiredById: string | null;
};

function entriesPath(id: string, rest = ''): string {
  return `/servers/${encodeURIComponent(id)}/entries${rest}`;
}

export function listEntries(id: string): Promise<ApiResult<ServerEntry[]>> {
  return request<ServerEntry[]>(entriesPath(id));
}

export function addModrinthEntry(id: string, projectId: string): Promise<ApiResult<ServerEntry[]>> {
  return postJson<ServerEntry[]>(entriesPath(id, '/modrinth'), { projectId });
}

export function updateEntry(
  id: string,
  entryId: string,
  patch: Partial<{ requirement: EntryRequirement; overwrite: EntryOverwrite }>
): Promise<ApiResult<ServerEntry[]>> {
  return sendJson<ServerEntry[]>('PATCH', entriesPath(id, `/${encodeURIComponent(entryId)}`), patch);
}

export function removeEntry(id: string, entryId: string): Promise<ApiResult<ServerEntry[]>> {
  return request<ServerEntry[]>(entriesPath(id, `/${encodeURIComponent(entryId)}`), { method: 'DELETE' });
}

export type EntryUploadHandle = {
  done: Promise<ApiResult<ServerEntry[]>>;
  abort: () => void;
};

export function uploadEntry(
  id: string,
  input: { dir: string; label: string; file: File },
  onProgress: (loaded: number, total: number) => void
): EntryUploadHandle {
  const xhr = new XMLHttpRequest();
  const done = new Promise<ApiResult<ServerEntry[]>>(resolve => {
    xhr.open('POST', `${API_URL}${entriesPath(id, '/files')}`);
    xhr.withCredentials = true;
    xhr.responseType = 'json';
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(event.loaded, event.total);
    };
    xhr.onload = () => {
      const body: unknown = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ok: true, data: body as ServerEntry[] });
        return;
      }
      if (xhr.status === 401) markSignedOut();
      const message = (body as { message?: unknown } | null)?.message;
      const code = codeFromResponse(xhr.status, body);
      resolve({
        ok: false,
        code: xhr.status === 413 && code === 'UNKNOWN' ? 'FILE_TOO_LARGE' : code,
        ...(typeof message === 'string' ? { message } : {}),
      });
    };
    xhr.onerror = () => resolve({ ok: false, code: 'NETWORK' });
    xhr.onabort = () => resolve({ ok: false, code: 'NETWORK' });

    const form = new FormData();
    form.append('dir', input.dir);
    form.append('label', input.label);
    form.append('file', input.file);
    xhr.send(form);
  });
  return { done, abort: () => xhr.abort() };
}

export type ServerParticipant = {
  id: string;
  minecraftUuid: string;
  minecraftName: string;
  addedAt: string;
};

export const MINECRAFT_NAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;
export const DISCORD_USERNAME_PATTERN = /^[a-z0-9._]{2,32}$/;

export function normalizeDiscordUsername(value: string): string {
  return value.trim().replace(/^@/, '').trim().toLowerCase();
}

export function listParticipants(id: string): Promise<ApiResult<ServerParticipant[]>> {
  return request<ServerParticipant[]>(`/servers/${encodeURIComponent(id)}/participants`);
}

export function addParticipant(id: string, minecraftName: string): Promise<ApiResult<ServerParticipant[]>> {
  return postJson<ServerParticipant[]>(`/servers/${encodeURIComponent(id)}/participants`, { minecraftName });
}

export function removeParticipant(id: string, participantId: string): Promise<ApiResult<ServerParticipant[]>> {
  return request<ServerParticipant[]>(
    `/servers/${encodeURIComponent(id)}/participants/${encodeURIComponent(participantId)}`,
    { method: 'DELETE' }
  );
}

export type ServerStatusValue = 'open' | 'preparing' | 'closed';

export type ServerStatus = {
  status: ServerStatusValue;
  message: string | null;
};

export const STATUS_OPTIONS: { value: ServerStatusValue; label: string; hint: string }[] = [
  { value: 'open', label: '운영 중', hint: '정상적으로 목록에 보이고 플레이할 수 있습니다.' },
  {
    value: 'preparing',
    label: '준비 중',
    hint: '런처에서 사용하는 계정을 연결한 운영자만 런처에서 볼 수 있습니다. 공개 전에 확인할 때 씁니다.',
  },
  {
    value: 'closed',
    label: '종료',
    hint: '목록에는 안내와 함께 보이지만 플레이할 수 없습니다.',
  },
];

export function getServerStatus(id: string): Promise<ApiResult<ServerStatus>> {
  return request<ServerStatus>(`/servers/${encodeURIComponent(id)}/status`);
}

export function setServerStatus(id: string, input: ServerStatus): Promise<ApiResult<ServerStatus>> {
  return sendJson<ServerStatus>('PUT', `/servers/${encodeURIComponent(id)}/status`, input);
}

export type StaffAccount = { minecraftUuid: string; minecraftName: string };

export function getStaffAccount(): Promise<ApiResult<StaffAccount | null>> {
  return request<StaffAccount | null>('/launcher/account');
}

export function setStaffAccount(minecraftName: string): Promise<ApiResult<StaffAccount>> {
  return sendJson<StaffAccount>('PUT', '/launcher/account', { minecraftName });
}

export async function clearStaffAccount(): Promise<ApiResult<null>> {
  const result = await request<unknown>('/launcher/account', { method: 'DELETE' });
  return result.ok ? { ok: true, data: null } : result;
}
