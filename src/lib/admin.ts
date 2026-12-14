import { API_URL } from './auth';
import {
  type ApiResult,
  type CommissionDetail,
  type CommissionSource,
  type ChangeRequest,
  type ChangeRequestStatus,
  type CommissionStatus,
  request,
  sendJson,
} from './commissions';
import type { ModLoader } from './minecraft';
import type { LauncherSetup } from './setup';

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
  return request<AdminChangeRequest[]>(`/admin/change-requests?status=${status}`);
}

export function approveChangeRequest(id: string): Promise<ApiResult<AdminChangeRequest>> {
  return request<AdminChangeRequest>(`/admin/change-requests/${encodeURIComponent(id)}/approve`, { method: 'POST' });
}

export function rejectChangeRequest(id: string, reason: string): Promise<ApiResult<AdminChangeRequest>> {
  return sendJson<AdminChangeRequest>('POST', `/admin/change-requests/${encodeURIComponent(id)}/reject`, { reason });
}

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
};

export type AdminCommissionList = {
  items: AdminCommissionItem[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<CommissionStatus, number>;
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
  allowedStatuses: CommissionStatus[];
  warnings: string[];
};

export type AdminCommissionQuery = { status?: CommissionStatus; q?: string; page?: number };

function commissionPath(id: string, rest = ''): string {
  return `/admin/commissions/${encodeURIComponent(id)}${rest}`;
}

export function listAdminCommissions(query: AdminCommissionQuery): Promise<ApiResult<AdminCommissionList>> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.q) params.set('q', query.q);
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

export function adminFileDownloadUrl(id: string, fileId: string): string {
  return `${API_URL}${commissionPath(id, `/files/${encodeURIComponent(fileId)}/download`)}`;
}
