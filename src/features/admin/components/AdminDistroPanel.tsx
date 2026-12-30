'use client';

import { type FormEvent, useEffect, useState } from 'react';
import {
  type AdminCommissionDetail,
  approveDistribution,
  createDistroRepo,
  getAdminCommission,
} from '@/features/admin/lib/admin';
import type { ApiResult, DistroBuildState } from '@/features/commission/lib/commissions';
import { formatDateTime } from '@/shared/lib/format';
import { safeHttpUrl } from '@/shared/lib/safe-url';
import { useElapsed } from '@/shared/lib/useElapsed';

export const DISTRO_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9]{1,38}$/;
export const DISTRO_NAME_HINT = '영문으로 시작하고 영문과 숫자만 써서 2~39자로 입력해 주세요.';

const POLL_MS = 4000;

const BUILD_STATE: Record<DistroBuildState, { label: string; pill: string }> = {
  none: { label: '설정 제출 전', pill: 'kind' },
  pending: { label: '승인 대기', pill: 'wait' },
  generating: { label: '생성 중', pill: 'accept' },
  succeeded: { label: '완료', pill: 'done' },
  failed: { label: '실패', pill: 'pay' },
};

const ERROR_MESSAGE: Record<string, string> = {
  DISTRO_NAME_TAKEN: '이미 쓰고 있는 영문 이름입니다. 다른 이름을 입력해 주세요.',
  DISTRO_NAME_INVALID: DISTRO_NAME_HINT,
  DISTRO_NAME_REQUIRED: '영문 이름을 입력해 주세요.',
  DISTRO_NAME_LOCKED: '저장소를 만든 뒤에는 영문 이름을 바꿀 수 없습니다.',
  DISTRO_REPO_MISSING: '배포 저장소가 아직 없습니다. 영문 이름을 정해 저장소부터 만들어 주세요.',
  DISTRO_NOT_SUBMITTED: '제출된 설정이 없거나 제출한 뒤 고친 내용이 있습니다.',
  DISTRO_GENERATING: '이미 생성 중입니다.',
  SETUP_INCOMPLETE: '설정에 확인할 항목이 남아 있습니다.',
  GITHUB_UNAVAILABLE: 'GitHub에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  WORKER_UNAVAILABLE: '배포 파일 생성기에 연결하지 못했습니다.',
};

type Props = {
  detail: AdminCommissionDetail;
  onUpdated: (next: AdminCommissionDetail) => void;
};

export default function AdminDistroPanel({ detail, onUpdated }: Props) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copy, setCopy] = useState<'idle' | 'done' | 'fail'>('idle');

  const build = detail.distroBuild;
  const generating = build?.state === 'generating';
  const elapsed = useElapsed(build?.startedAt, generating);

  useEffect(() => {
    if (!generating) return;
    const timer = setInterval(async () => {
      const result = await getAdminCommission(detail.id);
      if (result.ok) onUpdated(result.data);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [generating, detail.id, onUpdated]);

  useEffect(() => {
    if (copy === 'idle') return;
    const timer = setTimeout(() => setCopy('idle'), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  if (!detail.setup) return null;

  async function run(action: () => Promise<ApiResult<AdminCommissionDetail>>) {
    setBusy(true);
    setError('');
    const result = await action();
    setBusy(false);
    if (result.ok) {
      onUpdated(result.data);
      return;
    }
    setError(
      (result.code && ERROR_MESSAGE[result.code]) || result.message || '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
    );
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!DISTRO_NAME_PATTERN.test(value)) {
      setError(DISTRO_NAME_HINT);
      return;
    }
    void run(() => createDistroRepo(detail.id, value));
  }

  async function onCopy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('done');
    } catch {
      setCopy('fail');
    }
  }

  const state = build?.state ?? 'none';
  const info = BUILD_STATE[state];
  const repo = detail.distroRepo;
  const canApprove = Boolean(repo) && (state === 'pending' || state === 'failed' || state === 'succeeded');

  return (
    <section className='panel' id='distro'>
      <h2>배포 파일</h2>
      {repo ? (
        <p>
          저장소:{' '}
          <a href={safeHttpUrl(repo.repositoryUrl)} target='_blank' rel='noopener noreferrer'>
            {repo.name}
          </a>
        </p>
      ) : (
        <form className='field' onSubmit={handleCreate}>
          <label className='lbl' htmlFor='distro-name'>
            영문 이름 (배포 저장소 이름)
          </label>
          <div className='row-inline'>
            <input
              autoComplete='off'
              name='distro-name'
              spellCheck={false}
              id='distro-name'
              className='input'
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder='예: carrotGame'
              maxLength={39}
              disabled={busy}
            />
            <button className='btn btn-ghost' type='submit' disabled={busy}>
              {busy ? '만드는 중' : '저장소 만들기'}
            </button>
          </div>
          <p className='muted'>의뢰를 수락할 때 만들지 못한 의뢰용입니다. 만든 뒤에는 이름을 바꿀 수 없습니다.</p>
        </form>
      )}
      <p>
        생성 상태: <span className={`pill ${info.pill}`}>{info.label}</span>
        {elapsed && ` (경과 ${elapsed})`}
      </p>
      {build?.error && state !== 'generating' && (
        <p className='form-alert' role='alert'>
          {build.error}
        </p>
      )}
      {build?.finishedAt && (
        <p className='muted'>
          마지막 생성: <time dateTime={build.finishedAt}>{formatDateTime(build.finishedAt)}</time>
          {build.hosting && `, 에셋 위치 ${build.hosting === 'garage' ? 'Garage' : 'GitHub'}`}
          {build.commit && `, 커밋 ${build.commit.slice(0, 7)}`}
        </p>
      )}
      {state === 'pending' && <p className='muted'>제출된 설정을 확인한 뒤 승인하면 배포 파일이 만들어집니다.</p>}
      <div className='actions-row'>
        <button
          className='btn btn-main'
          type='button'
          disabled={busy || generating || !canApprove}
          onClick={() => run(() => approveDistribution(detail.id))}
        >
          {state === 'pending' ? '확인하고 승인' : '다시 생성'}
        </button>
      </div>
      {build?.distributionUrl && state === 'succeeded' && (
        <div className='row-inline dist-row'>
          <code className='dist-url' title={build.distributionUrl}>
            {build.distributionUrl}
          </code>
          <button type='button' className='btn btn-ghost sm' onClick={() => onCopy(build.distributionUrl!)}>
            {copy === 'done' ? '복사됨' : copy === 'fail' ? '복사 실패' : '복사'}
          </button>
        </div>
      )}
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
    </section>
  );
}
