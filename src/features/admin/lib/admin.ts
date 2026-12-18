import { markSignedOut } from '@/features/auth/lib/auth';
import { API_URL } from '@/shared/lib/site';
import {
  type ApiResult,
  type CommissionDetail,
  type CommissionSource,
  type ChangeRequest,
  type ChangeRequestStatus,
  type CommissionStatus,
  codeFromResponse,
  type Installer,
  type InstallerPlatform,
  request,
  sendJson,
} from '@/features/commission/lib/commissions';
import type { ModLoader } from '@/shared/lib/minecraft';
import type { LauncherSetup } from '@/features/setup/lib/setup';

export type LoaderModuleState = 'missing' | 'stale' | 'ready';

export type LoaderModuleItem = {
  commissionId: string;
  launcherName: string;
  status: CommissionStatus;
  modLoader: ModLoader;
  minecraftVersion: string;
  loaderVersion: string;
  submittedAt: string | null;
  state: LoaderModuleState;
  savedKey: string | null;
  publishedAt: string | null;
};

export type LoaderModuleDetail = LoaderModuleItem & {
  expectedKey: string;
  module: Record<string, unknown> | null;
  moduleSummary: { id: string; type: string; subModuleCount: number } | null;
  distributionUrl: string | null;
  distributionReady: boolean;
  hasUnsubmittedChanges: boolean;
  warnings: string[];
};

export type PublishOutcome = { result: 'published' | 'skipped' | 'failed'; message?: string };

export type LoaderModulePublished = LoaderModuleDetail & { publish: PublishOutcome };

export const LOADER_STATE_INFO: Record<LoaderModuleState, { label: string; pill: string }> = {
  missing: { label: '등록 필요', pill: 'pay' },
  stale: { label: '버전 바뀜', pill: 'wait' },
  ready: { label: '등록됨', pill: 'done' },
};

function path(id: string): string {
  return `/admin/commissions/${encodeURIComponent(id)}/loader-module`;
}

export function listLoaderModules(state?: LoaderModuleState): Promise<ApiResult<LoaderModuleItem[]>> {
  return request<LoaderModuleItem[]>(`/admin/loader-modules${state ? `?state=${state}` : ''}`);
}

export function getLoaderModule(id: string): Promise<ApiResult<LoaderModuleDetail>> {
  return request<LoaderModuleDetail>(path(id));
}

export function saveLoaderModule(id: string, module: unknown): Promise<ApiResult<LoaderModulePublished>> {
  return sendJson<LoaderModulePublished>('PUT', path(id), module);
}

export function publishDistribution(id: string): Promise<ApiResult<LoaderModulePublished>> {
  return request<LoaderModulePublished>(`/admin/commissions/${encodeURIComponent(id)}/distribution/publish`, {
    method: 'POST',
  });
}

export function clearLoaderModule(id: string): Promise<ApiResult<null>> {
  return request<null>(path(id), { method: 'DELETE' });
}

export type AdminChangeRequest = ChangeRequest & {
  commissionId: string;
  launcherName: string;
  commissionStatus: CommissionStatus;
  resolvedByName: string | null;
};

export function listChangeRequests(status: ChangeRequestStatus): Promise<ApiResult<AdminChangeRequest[]>> {
  return request<AdminChangeRequest[]>(`/admin/requests?status=${status}`);
}

export function approveChangeRequest(id: string): Promise<ApiResult<AdminChangeRequest>> {
  return request<AdminChangeRequest>(`/admin/requests/${encodeURIComponent(id)}/approve`, { method: 'POST' });
}

export function rejectChangeRequest(id: string, reason: string): Promise<ApiResult<AdminChangeRequest>> {
  return sendJson<AdminChangeRequest>('POST', `/admin/requests/${encodeURIComponent(id)}/reject`, { reason });
}

export type CommissionAttention = 'change_request' | 'loader' | 'installer';

export const COMMISSION_ATTENTION_LABELS: Record<CommissionAttention, string> = {
  change_request: '수정 요청 대기',
  loader: '로더 필요',
  installer: '설치 파일 없음',
};

export const COMMISSION_ATTENTION_TASKS: Record<CommissionAttention, string> = {
  change_request: '수정 요청을 처리해 주세요',
  loader: '로더 모듈을 등록해 주세요',
  installer: '설치 파일을 올려 주세요',
};

export type AdminCommissionItem = {
  id: string;
  status: CommissionStatus;
  source: CommissionSource;
  launcherName: string;
  requesterName: string;
  requesterAvatarUrl: string;
  price: number | null;
  createdAt: string;
  updatedAt: string;
  setupSubmittedAt: string | null;
  hasUnsubmittedChanges: boolean;
  openChangeRequest: boolean;
  loaderState: LoaderModuleState | null;
  installerCount: number;
  attention: CommissionAttention[];
};

export type AdminCommissionList = {
  items: AdminCommissionItem[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<CommissionStatus, number>;
  attentionCount: number;
};

export type AdminPerson = { id: string; name: string; discordId: string; avatarUrl: string };

export type AdminDistribution = {
  distributionUrl: string | null;
  distributionReady: boolean;
  publishedAt: string | null;
  hasUnsubmittedChanges: boolean;
};

export type AdminCommissionDetail = Omit<CommissionDetail, 'requester'> & {
  requester: AdminPerson;
  members: AdminPerson[];
  setup: LauncherSetup | null;
  distribution: AdminDistribution | null;
  installers: Installer[];
  allowedStatuses: CommissionStatus[];
  warnings: string[];
  attention: CommissionAttention[];
  neighbors: { prev: string | null; next: string | null };
};

export type AdminCommissionQuery = {
  status?: CommissionStatus;
  q?: string;
  attention?: boolean;
  page?: number;
};

function commissionPath(id: string, rest = ''): string {
  return `/admin/commissions/${encodeURIComponent(id)}${rest}`;
}

export function listAdminCommissions(query: AdminCommissionQuery): Promise<ApiResult<AdminCommissionList>> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.q) params.set('q', query.q);
  if (query.attention) params.set('attention', 'true');
  if (query.page && query.page > 1) params.set('page', String(query.page));
  const search = params.toString();
  return request<AdminCommissionList>(`/admin/commissions${search ? `?${search}` : ''}`);
}

export function getAdminCommission(id: string): Promise<ApiResult<AdminCommissionDetail>> {
  return request<AdminCommissionDetail>(commissionPath(id));
}

export function changeCommissionStatus(
  id: string,
  status: CommissionStatus
): Promise<ApiResult<AdminCommissionDetail>> {
  return sendJson<AdminCommissionDetail>('PATCH', commissionPath(id, '/status'), { status });
}

export function setCommissionPrice(id: string, price: number): Promise<ApiResult<AdminCommissionDetail>> {
  return sendJson<AdminCommissionDetail>('PATCH', commissionPath(id, '/price'), { price });
}

export function confirmPayment(id: string): Promise<ApiResult<AdminCommissionDetail>> {
  return request<AdminCommissionDetail>(commissionPath(id, '/confirm-payment'), { method: 'POST' });
}

export function reopenTicket(id: string): Promise<ApiResult<AdminCommissionDetail>> {
  return request<AdminCommissionDetail>(commissionPath(id, '/reopen-ticket'), { method: 'POST' });
}

export function adminFileDownloadUrl(id: string, fileId: string): string {
  return `${API_URL}${commissionPath(id, `/files/${encodeURIComponent(fileId)}/download`)}`;
}

export const INSTALLER_EXTENSIONS: Record<InstallerPlatform, string[]> = {
  windows: ['.exe', '.msi'],
  macos: ['.dmg', '.pkg', '.zip'],
  linux: ['.AppImage', '.deb', '.rpm', '.tar.gz'],
};

export const INSTALLER_MAX_MB = 300;

export const INSTALLER_VERSION_PATTERN = /^[0-9A-Za-z.+-]{1,32}$/;

export function installerExtensionOk(platform: InstallerPlatform, fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return INSTALLER_EXTENSIONS[platform].some(ext => lower.endsWith(ext.toLowerCase()) && lower.length > ext.length);
}

export function uploadInstaller(
  id: string,
  platform: InstallerPlatform,
  version: string,
  file: File,
  onProgress: (percent: number) => void
): Promise<ApiResult<Installer[]>> {
  return new Promise(resolve => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}${commissionPath(id, '/installers')}`);
    xhr.withCredentials = true;
    xhr.responseType = 'json';
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      const body: unknown = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ok: true, data: body as Installer[] });
        return;
      }
      if (xhr.status === 401) markSignedOut();
      const message = (body as { message?: unknown } | null)?.message;
      resolve({
        ok: false,
        code: xhr.status === 413 ? 'FILE_TOO_LARGE' : codeFromResponse(xhr.status, body),
        ...(typeof message === 'string' ? { message } : {}),
      });
    };
    xhr.onerror = () => resolve({ ok: false, code: 'NETWORK' });
    const form = new FormData();
    form.append('platform', platform);
    form.append('version', version);
    form.append('file', file);
    xhr.send(form);
  });
}

export function deleteInstaller(id: string, platform: InstallerPlatform): Promise<ApiResult<null>> {
  return request<null>(commissionPath(id, `/installers/${platform}`), { method: 'DELETE' });
}

export function adminInstallerDownloadUrl(id: string, platform: InstallerPlatform): string {
  return `${API_URL}${commissionPath(id, `/installers/${platform}/download`)}`;
}
