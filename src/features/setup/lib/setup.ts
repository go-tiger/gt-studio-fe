import { markSignedOut } from '@/features/auth/lib/auth';
import { API_URL } from '@/shared/lib/site';
import {
  type ApiResult,
  type CommissionStatus,
  codeFromResponse,
  request,
  sendJson,
} from '@/features/commission/lib/commissions';
import type { ModLoader } from '@/shared/lib/minecraft';

export type ItemKind = 'mod' | 'shader' | 'resourcepack';

export type ItemRequirement = 'required' | 'optional_on' | 'optional_off';

export type LinkStatus = 'ok' | 'expiring' | 'not_direct' | 'unreachable' | 'too_large' | 'invalid';

export type BasicField = 'launcherName' | 'minecraftVersion' | 'modLoader' | 'loaderVersion';

export const MEMORY_OPTIONS = [4096, 6144, 8192, 10240, 12288] as const;

export const SETUP_DIRS = ['config', 'mods', 'shaderpacks', 'resourcepacks'];

export type SetupBasic = {
  launcherName: string;
  minecraftVersion: string;
  modLoader: ModLoader;
  loaderVersion: string;
  serverAddress: string;
  serverDescription: string;
  memoryMinMb: number;
  memoryMaxMb: number;
};

export type SetupItem = {
  id: string;
  kind: ItemKind;
  name: string;
  slug: string;
  iconUrl: string | null;
  versionNumber: string;
  fileName: string;
  requirement: ItemRequirement;
  requiredBy: { id: string; name: string } | null;
  compatible: boolean;
};

export type SetupFile = {
  id: string;
  path: string;
  source: 'upload' | 'link';
  size: number | null;
  linkStatus: LinkStatus | null;
};

export type SetupBackground = {
  id: string;
  source: 'upload' | 'link';
  url: string | null;
  size: number;
};

export type SetupDecor = {
  backgrounds: SetupBackground[];
  logoUrl: string;
  logoUploaded: boolean;
  notice: string;
  discordUrl: string;
  homepageUrl: string;
  youtubeUrl: string;
  xUrl: string;
  instagramUrl: string;
  soopUrl: string;
  chzzkUrl: string;
};

export type SetupChecks = {
  incompatibleItems: number;
  jarOutsideMods: number;
  badLinks: number;
  missingBasics: BasicField[];
};

export type LauncherSetup = {
  locked: boolean;
  unlockedByRequest: boolean;
  status: CommissionStatus;
  submittedAt: string | null;
  basic: SetupBasic;
  items: SetupItem[];
  files: SetupFile[];
  decor: SetupDecor;
  checks: SetupChecks;
  limits: { maxFileMb: number; linkMaxFileMb: number; maxTotalMb: number; usedBytes: number };
};

export type ModrinthHit = {
  projectId: string;
  slug: string;
  name: string;
  description: string;
  iconUrl: string | null;
  downloads: number;
};

export type ModrinthSearch = { items: ModrinthHit[]; total: number };

function setupPath(id: string, rest = ''): string {
  return `/commissions/${encodeURIComponent(id)}/setup${rest}`;
}

function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function getSetup(id: string): Promise<ApiResult<LauncherSetup>> {
  return request<LauncherSetup>(setupPath(id));
}

export function updateBasic(id: string, basic: Partial<SetupBasic>): Promise<ApiResult<LauncherSetup>> {
  return sendJson<LauncherSetup>('PATCH', setupPath(id, '/basic'), withoutUndefined(basic));
}

export type DecorFields = Omit<SetupDecor, 'backgrounds' | 'logoUploaded'>;

export function updateDecor(id: string, decor: Partial<DecorFields>): Promise<ApiResult<LauncherSetup>> {
  return sendJson<LauncherSetup>('PATCH', setupPath(id, '/decor'), withoutUndefined(decor));
}

export function searchModrinth(params: {
  kind: ItemKind;
  query?: string;
  minecraftVersion: string;
  loader?: ModLoader;
  offset?: number;
}): Promise<ApiResult<ModrinthSearch>> {
  const search = new URLSearchParams({
    kind: params.kind,
    minecraftVersion: params.minecraftVersion,
    offset: String(params.offset ?? 0),
  });
  if (params.query) search.set('query', params.query);
  if (params.kind === 'mod' && params.loader) search.set('loader', params.loader);
  return request<ModrinthSearch>(`/modrinth/search?${search.toString()}`);
}

export function addItem(
  id: string,
  projectId: string,
  requirement: ItemRequirement = 'required'
): Promise<ApiResult<SetupItem[]>> {
  return sendJson<SetupItem[]>('POST', setupPath(id, '/items'), { projectId, requirement });
}

export function updateItem(id: string, itemId: string, requirement: ItemRequirement): Promise<ApiResult<SetupItem[]>> {
  return sendJson<SetupItem[]>('PATCH', setupPath(id, `/items/${encodeURIComponent(itemId)}`), { requirement });
}

export function removeItem(id: string, itemId: string): Promise<ApiResult<SetupItem[]>> {
  return request<SetupItem[]>(setupPath(id, `/items/${encodeURIComponent(itemId)}`), { method: 'DELETE' });
}

export function addLink(
  id: string,
  input: { dir: string; url: string; fileName?: string }
): Promise<ApiResult<LauncherSetup>> {
  return sendJson<LauncherSetup>('POST', setupPath(id, '/files/link'), withoutUndefined(input));
}

export function removeFile(id: string, fileId: string): Promise<ApiResult<LauncherSetup>> {
  return request<LauncherSetup>(setupPath(id, `/files/${encodeURIComponent(fileId)}`), { method: 'DELETE' });
}

export function fileDownloadUrl(id: string, fileId: string): string {
  return `${API_URL}${setupPath(id, `/files/${encodeURIComponent(fileId)}/download`)}`;
}

export function submitSetup(id: string): Promise<ApiResult<LauncherSetup>> {
  return request<LauncherSetup>(setupPath(id, '/submit'), { method: 'POST' });
}

export type UploadHandle = {
  done: Promise<ApiResult<LauncherSetup>>;
  abort: () => void;
};

export function uploadFile(
  id: string,
  dir: string,
  file: File,
  onProgress: (loaded: number, total: number) => void
): UploadHandle {
  const xhr = new XMLHttpRequest();
  const done = new Promise<ApiResult<LauncherSetup>>(resolve => {
    xhr.open('POST', `${API_URL}${setupPath(id, '/files/upload')}`);
    xhr.withCredentials = true;
    xhr.responseType = 'json';
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(event.loaded, event.total);
    };
    xhr.onload = () => {
      const body: unknown = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300) resolve({ ok: true, data: body as LauncherSetup });
      else {
        if (xhr.status === 401) markSignedOut();
        resolve({ ok: false, code: codeFromResponse(xhr.status, body) });
      }
    };
    xhr.onerror = () => resolve({ ok: false, code: 'NETWORK' });
    xhr.onabort = () => resolve({ ok: false, code: 'NETWORK' });

    const form = new FormData();
    form.append('dir', dir);
    form.append('file', file);
    xhr.send(form);
  });
  return { done, abort: () => xhr.abort() };
}

function sendImage(id: string, path: string, file: File): Promise<ApiResult<LauncherSetup>> {
  const form = new FormData();
  form.append('file', file);
  return request<LauncherSetup>(setupPath(id, path), { method: 'POST', body: form });
}

export function uploadLogo(id: string, file: File): Promise<ApiResult<LauncherSetup>> {
  return sendImage(id, '/logo', file);
}

export function removeLogo(id: string): Promise<ApiResult<LauncherSetup>> {
  return request<LauncherSetup>(setupPath(id, '/logo'), { method: 'DELETE' });
}

export function uploadBackground(id: string, file: File): Promise<ApiResult<LauncherSetup>> {
  return sendImage(id, '/backgrounds/upload', file);
}

export function addBackgroundLink(id: string, url: string): Promise<ApiResult<LauncherSetup>> {
  return sendJson<LauncherSetup>('POST', setupPath(id, '/backgrounds/link'), { url });
}

export function removeBackground(id: string, backgroundId: string): Promise<ApiResult<LauncherSetup>> {
  return request<LauncherSetup>(setupPath(id, `/backgrounds/${encodeURIComponent(backgroundId)}`), {
    method: 'DELETE',
  });
}

export function logoImageUrl(id: string): string {
  return `${API_URL}${setupPath(id, '/logo')}`;
}

export function backgroundImageUrl(id: string, backgroundId: string): string {
  return `${API_URL}${setupPath(id, `/backgrounds/${encodeURIComponent(backgroundId)}/image`)}`;
}

export function backgroundSrc(id: string, background: SetupBackground): string {
  return background.source === 'upload' || !background.url ? backgroundImageUrl(id, background.id) : background.url;
}
