import {
  type ApiResult,
  type ChangeRequest,
  type ChangeRequestStatus,
  type CommissionStatus,
  request,
  sendJson,
} from './commissions';
import type { ModLoader } from './minecraft';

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
