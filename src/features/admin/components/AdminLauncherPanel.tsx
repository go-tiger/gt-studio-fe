'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  type AdminCommissionDetail,
  generateLauncher,
  getLauncherBuild,
  importLauncherInstaller,
  type LauncherBuild,
  launcherAssetUrl,
  type LauncherBuildState,
} from '@/features/admin/lib/admin';
import { formatDateTime } from '@/shared/lib/format';
import { safeHttpUrl } from '@/shared/lib/safe-url';
import { useElapsed } from '@/shared/lib/useElapsed';

const GENERATING_POLL_MS = 4000;
const BUILDING_POLL_MS = 15000;

const BUILD_STATE: Record<LauncherBuildState, { label: string; pill: string }> = {
  none: { label: '아직 만들지 않음', pill: 'kind' },
  generating: { label: '저장소 준비 중', pill: 'accept' },
  building: { label: '설치 파일 빌드 중', pill: 'wait' },
  built: { label: '설치 파일 준비됨', pill: 'done' },
  build_failed: { label: '빌드 실패', pill: 'pay' },
  failed: { label: '생성 실패', pill: 'pay' },
};

const ERROR_MESSAGE: Record<string, string> = {
  LAUNCHER_DISTRO_NOT_READY: '배포 파일을 먼저 만들어 주세요.',
  LAUNCHER_GENERATING: '이미 런처를 만드는 중입니다.',
  LAUNCHER_NOT_BUILT: '설치 파일이 아직 만들어지지 않았습니다.',
  LAUNCHER_NAME_TAKEN: '같은 이름의 런처 저장소가 이미 있습니다.',
  GITHUB_UNAVAILABLE: 'GitHub에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  WORKER_UNAVAILABLE: '배포 파일 생성기에 연결하지 못했습니다.',
};

function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

type Props = {
  detail: AdminCommissionDetail;
  onInstallersChanged: () => void;
};

export default function AdminLauncherPanel({ detail, onInstallersChanged }: Props) {
  const [build, setBuild] = useState<LauncherBuild | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const distroReady = detail.distroBuild?.state === 'succeeded' && Boolean(detail.distroRepo);
  const id = detail.id;

  const load = useCallback(async () => {
    const result = await getLauncherBuild(id);
    if (result.ok) {
      setBuild(result.data);
    } else {
      setError((result.code && ERROR_MESSAGE[result.code]) || result.message || '상태를 불러오지 못했어요.');
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    void getLauncherBuild(id).then(result => {
      if (!alive) return;
      if (result.ok) {
        setBuild(result.data);
      } else {
        setError((result.code && ERROR_MESSAGE[result.code]) || result.message || '상태를 불러오지 못했어요.');
      }
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const state = build?.state ?? 'none';
  const waiting = state === 'generating' || state === 'building';
  const elapsed = useElapsed(build?.startedAt, waiting);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void load(), state === 'generating' ? GENERATING_POLL_MS : BUILDING_POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, state, load]);

  if (!detail.setup) return null;

  async function handleGenerate() {
    setBusy(true);
    setError('');
    setNotice('');
    const result = await generateLauncher(id);
    setBusy(false);
    if (result.ok) {
      setBuild(result.data);
      return;
    }
    setError(
      (result.code && ERROR_MESSAGE[result.code]) || result.message || '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
    );
  }

  async function handleImport() {
    setBusy(true);
    setError('');
    setNotice('');
    const result = await importLauncherInstaller(id);
    setBusy(false);
    if (result.ok) {
      setNotice('설치 파일을 이 의뢰의 Windows 설치 파일로 가져왔습니다.');
      onInstallersChanged();
      return;
    }
    setError(
      (result.code && ERROR_MESSAGE[result.code]) || result.message || '가져오지 못했어요. 잠시 뒤 다시 시도해 주세요.'
    );
  }

  const info = BUILD_STATE[state];
  const generated = state !== 'none';

  return (
    <section className='panel' id='launcher'>
      <h2>런처 설치 파일</h2>
      <p>
        상태: <span className={`pill ${info.pill}`}>{info.label}</span>
        {elapsed && ` (경과 ${elapsed})`}
        {build?.version && ` v${build.version}`}
      </p>
      {build?.repositoryUrl && (
        <p>
          저장소:{' '}
          <a href={safeHttpUrl(build.repositoryUrl)} target='_blank' rel='noopener noreferrer'>
            {build.repositoryUrl.replace('https://github.com/', '')}
          </a>
          {build.releaseUrl && (
            <>
              {', '}
              <a href={safeHttpUrl(build.releaseUrl)} target='_blank' rel='noopener noreferrer'>
                {build.released ? '릴리즈' : '릴리즈 초안'}
              </a>
            </>
          )}
          {build.buildUrl && (
            <>
              {', '}
              <a href={safeHttpUrl(build.buildUrl)} target='_blank' rel='noopener noreferrer'>
                빌드 기록
              </a>
            </>
          )}
        </p>
      )}
      {!distroReady && !generated && <p className='muted'>배포 파일을 먼저 만들어야 런처를 만들 수 있습니다.</p>}
      {state === 'generating' && <p className='muted'>원본을 받아 의뢰 값으로 바꾸고 저장소에 올리는 중입니다.</p>}
      {state === 'building' && (
        <p className='muted'>
          저장소에 올렸고 GitHub에서 설치 파일을 만드는 중입니다. 보통 몇 분 걸리고, 파일이 모두 올라오면 릴리즈가
          자동으로 게시됩니다.
        </p>
      )}
      {build?.error && (state === 'failed' || state === 'build_failed') && (
        <p className='form-alert' role='alert'>
          {build.error}
        </p>
      )}
      {state === 'build_failed' && (
        <p className='form-alert' role='alert'>
          설치 파일을 만들지 못했습니다. 빌드 기록을 확인해 주세요.
        </p>
      )}
      {build?.warnings.map(warning => (
        <p className='muted' key={warning}>
          {warning}
        </p>
      ))}
      {build?.assets.length ? (
        <ul className='muted'>
          {build.assets.map(asset => (
            <li key={asset.id}>
              <a href={launcherAssetUrl(detail.id, asset.id)} download={asset.name}>
                {asset.name}
              </a>{' '}
              ({formatSize(asset.size)})
            </li>
          ))}
        </ul>
      ) : null}
      {build?.finishedAt && state !== 'generating' && (
        <p className='muted'>
          마지막 생성: <time dateTime={build.finishedAt}>{formatDateTime(build.finishedAt)}</time>
          {build.templateRef && `, 원본 ${build.templateRef}`}
          {build.commit && `, 커밋 ${build.commit.slice(0, 7)}`}
        </p>
      )}
      <div className='actions-row'>
        <button
          className='btn btn-main'
          type='button'
          disabled={busy || waiting || !distroReady}
          onClick={() => void handleGenerate()}
        >
          {generated ? '새 버전으로 다시 만들기' : '런처 만들기'}
        </button>
        {build?.installerImportable && (
          <button className='btn btn-ghost' type='button' disabled={busy} onClick={() => void handleImport()}>
            설치 파일로 가져오기
          </button>
        )}
      </div>
      {!build?.released && state === 'built' && (
        <p className='muted'>
          릴리즈는 아직 초안입니다. 곧 자동으로 게시됩니다. 계속 초안이면 경고를 확인하고 GitHub에서 직접 게시해 주세요.
          게시하면 설치된 런처가 새 버전을 알게 됩니다.
        </p>
      )}
      {notice && <p className='muted'>{notice}</p>}
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
    </section>
  );
}
