'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type ChangeEvent, useEffect, useState } from 'react';
import {
  clearLoaderModule,
  getLoaderModule,
  LOADER_STATE_INFO,
  type LoaderModuleDetail,
  type LoaderModulePublished,
  type PublishOutcome,
  publishDistribution,
  saveLoaderModule,
} from '@/features/admin/lib/admin';
import { modLoaderLabel } from '@/shared/lib/minecraft';
import AdminGate, { AdminOnly } from '@/features/auth/components/AdminGate';
import DistributionPanel from '@/features/commission/components/DistributionPanel';

const MAX_BYTES = 1024 * 1024;
const LOADER_TYPES = ['ForgeHosted', 'Forge', 'NeoForge'];

type Candidate = { server: string; module: Record<string, unknown> };

type ViewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'forbidden' }
  | { status: 'not_found' }
  | { status: 'ready'; detail: LoaderModuleDetail };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function findCandidates(servers: unknown[]): Candidate[] {
  return servers.flatMap(server => {
    if (!isRecord(server) || !Array.isArray(server.modules)) return [];
    const name = typeof server.name === 'string' ? server.name : typeof server.id === 'string' ? server.id : '서버';
    return server.modules
      .filter(
        (module): module is Record<string, unknown> =>
          isRecord(module) && typeof module.type === 'string' && LOADER_TYPES.includes(module.type)
      )
      .map(module => ({ server: name, module }));
  });
}

function Head({ detail }: { detail?: LoaderModuleDetail }) {
  return (
    <div className='page-head'>
      <div>
        <Link className='back-light' href='/admin/loaders'>
          ← 로더 관리
        </Link>
        <h1>{detail ? detail.launcherName || '이름 없는 의뢰' : '로더 모듈'}</h1>
      </div>
      {detail && (
        <div className='pills'>
          <span className={`pill ${LOADER_STATE_INFO[detail.state].pill}`}>
            {LOADER_STATE_INFO[detail.state].label}
          </span>
        </div>
      )}
    </div>
  );
}

function SavedModule({ detail, onCleared }: { detail: LoaderModuleDetail; onCleared: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const summary = detail.moduleSummary;

  async function handleClear() {
    setBusy(true);
    setError('');
    const result = await clearLoaderModule(detail.commissionId);
    setBusy(false);
    setConfirming(false);
    if (result.ok) onCleared();
    else setError(result.message ?? '지우지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  return (
    <section className='panel'>
      <h2>저장된 모듈</h2>
      {summary ? (
        <>
          <dl className='kv'>
            <dt>모듈 id</dt>
            <dd className='mono-break'>{summary.id}</dd>
            <dt>종류</dt>
            <dd>{summary.type}</dd>
            <dt>하위 모듈</dt>
            <dd>{summary.subModuleCount}개</dd>
          </dl>
          {error && (
            <p className='form-alert' role='alert'>
              {error}
            </p>
          )}
          <div className='actions-row'>
            {confirming ? (
              <>
                <span className='muted confirm-text'>정말 지울까요?</span>
                <button className='btn btn-main sm' type='button' onClick={handleClear} disabled={busy}>
                  확인
                </button>
                <button className='btn btn-ghost sm' type='button' onClick={() => setConfirming(false)} disabled={busy}>
                  취소
                </button>
              </>
            ) : (
              <button className='btn btn-ghost sm' type='button' onClick={() => setConfirming(true)}>
                지우기
              </button>
            )}
          </div>
        </>
      ) : (
        <p className='muted'>저장된 모듈이 없습니다.</p>
      )}
    </section>
  );
}

function RegisterPanel({
  detail,
  onSaved,
}: {
  detail: LoaderModuleDetail;
  onSaved: (detail: LoaderModulePublished) => void;
}) {
  const [text, setText] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [choice, setChoice] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError('파일이 너무 큽니다(1MB까지).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setText(typeof reader.result === 'string' ? reader.result : '');
      setCandidates([]);
      setError('');
    };
    reader.readAsText(file);
  }

  async function send(module: Record<string, unknown>) {
    setBusy(true);
    const result = await saveLoaderModule(detail.commissionId, module);
    setBusy(false);
    if (!result.ok) {
      setError(
        result.code === 'FORBIDDEN'
          ? '관리자만 볼 수 있습니다.'
          : (result.message ?? '등록하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
      );
      return;
    }
    setText('');
    setCandidates([]);
    onSaved(result.data);
  }

  async function handleSubmit() {
    setError('');
    if (candidates.length > 0) {
      await send(candidates[choice].module);
      return;
    }
    if (new Blob([text]).size > MAX_BYTES) {
      setError('파일이 너무 큽니다(1MB까지).');
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError('JSON 형식이 아닙니다.');
      return;
    }
    if (isRecord(parsed) && Array.isArray(parsed.servers)) {
      const found = findCandidates(parsed.servers);
      if (found.length === 0) setError('로더 모듈을 찾지 못했습니다.');
      else if (found.length === 1) await send(found[0].module);
      else {
        setCandidates(found);
        setChoice(0);
      }
      return;
    }
    if (!isRecord(parsed)) {
      setError('로더 모듈을 찾지 못했습니다.');
      return;
    }
    await send(parsed);
  }

  return (
    <section className='panel'>
      <h2>모듈 등록</h2>
      <p className='muted'>
        Nebula로 이 버전의 서버를 만든 뒤 나온 distribution.json을 통째로 붙여 넣거나 파일을 고르세요. 로더 모듈만 붙여
        넣어도 됩니다.
      </p>
      <textarea
        className='textarea loader-json'
        rows={10}
        spellCheck={false}
        aria-label='distribution.json 또는 로더 모듈 JSON'
        value={text}
        onChange={event => {
          setText(event.target.value);
          setCandidates([]);
        }}
      />
      {candidates.length > 0 && (
        <fieldset className='loader-choice'>
          <legend className='lbl'>로더 모듈이 여러 개입니다. 하나를 고르세요.</legend>
          {candidates.map((candidate, index) => (
            <label key={index}>
              <input type='radio' name='loader-choice' checked={choice === index} onChange={() => setChoice(index)} />
              <span>
                {candidate.server}, <span className='mono-break'>{String(candidate.module.id)}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
      <div className='actions-row'>
        <label className='btn btn-ghost'>
          파일 고르기
          <input type='file' accept='.json,application/json' hidden onChange={handleFile} />
        </label>
        <button className='btn btn-main' type='button' onClick={handleSubmit} disabled={busy || !text.trim()}>
          {busy ? '등록 중' : '등록'}
        </button>
      </div>
    </section>
  );
}

function outcomeText(outcome: PublishOutcome): string {
  if (outcome.result === 'published') return '런처에 반영했습니다.';
  if (outcome.result === 'skipped') return '아직 반영 안 됨: 의뢰자가 설정을 고치는 중입니다.';
  return `반영하지 못했습니다: ${outcome.message ?? '잠시 뒤 다시 시도해 주세요.'}`;
}

function PublishPanel({
  detail,
  outcome,
  onPublished,
}: {
  detail: LoaderModuleDetail;
  outcome: PublishOutcome | null;
  onPublished: (next: LoaderModulePublished) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handlePublish() {
    setBusy(true);
    setError('');
    const result = await publishDistribution(detail.commissionId);
    setBusy(false);
    if (result.ok) onPublished(result.data);
    else setError(result.message ?? '반영하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  return (
    <section className='panel'>
      <h2>런처 반영</h2>
      {outcome && (
        <p className={outcome.result === 'published' ? 'muted' : 'form-alert'} role='status'>
          {outcomeText(outcome)}
        </p>
      )}
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
      <p className='muted'>지금 설정으로 런처에 내려 줄 사본을 다시 만듭니다.</p>
      <div className='actions-row'>
        <button className='btn btn-ghost' type='button' onClick={handlePublish} disabled={busy}>
          {busy ? '반영 중' : '런처에 다시 반영'}
        </button>
      </div>
    </section>
  );
}

function Detail({ detail, onChange }: { detail: LoaderModuleDetail; onChange: (next?: LoaderModuleDetail) => void }) {
  const [outcome, setOutcome] = useState<PublishOutcome | null>(null);
  const applyPublished = (next: LoaderModulePublished) => {
    setOutcome(next.publish);
    onChange(next);
  };

  return (
    <>
      <Head detail={detail} />
      <div className='col'>
        <section className='panel'>
          <dl className='kv'>
            <dt>의뢰 번호</dt>
            <dd>{detail.commissionId}</dd>
            <dt>로더</dt>
            <dd>{modLoaderLabel(detail.modLoader)}</dd>
            <dt>MC</dt>
            <dd>{detail.minecraftVersion}</dd>
            <dt>로더 버전</dt>
            <dd>{detail.loaderVersion}</dd>
            <dt>필요한 키</dt>
            <dd className='mono-break'>{detail.expectedKey}</dd>
            <dt>저장된 키</dt>
            <dd className='mono-break'>{detail.savedKey ?? '없음'}</dd>
          </dl>
          {detail.warnings.length > 0 && (
            <ul className='warn-box'>
              {detail.warnings.map(warning => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </section>
        <SavedModule detail={detail} onCleared={() => onChange()} />
        <RegisterPanel detail={detail} onSaved={applyPublished} />
        {detail.distributionUrl && (
          <>
            <DistributionPanel
              url={detail.distributionUrl}
              ready={detail.distributionReady}
              publishedAt={detail.publishedAt}
              hasUnsubmittedChanges={detail.hasUnsubmittedChanges}
            />
            <PublishPanel detail={detail} outcome={outcome} onPublished={applyPublished} />
          </>
        )}
      </div>
    </>
  );
}

function Loader({ id }: { id: string }) {
  const [view, setView] = useState<ViewState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    getLoaderModule(id).then(result => {
      if (!alive) return;
      if (result.ok) setView({ status: 'ready', detail: result.data });
      else if (result.code === 'FORBIDDEN') setView({ status: 'forbidden' });
      else setView({ status: result.code === 'NOT_FOUND' || result.code === 'INVALID' ? 'not_found' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  if (view.status === 'ready') {
    return (
      <Detail
        detail={view.detail}
        onChange={next => (next ? setView({ status: 'ready', detail: next }) : setAttempt(n => n + 1))}
      />
    );
  }

  return (
    <>
      <Head />
      {view.status === 'forbidden' ? (
        <AdminOnly />
      ) : (
        <section className='panel'>
          {view.status === 'loading' && <h2>불러오는 중</h2>}
          {view.status === 'not_found' && <h2>로더를 등록할 의뢰를 찾을 수 없습니다.</h2>}
          {view.status === 'error' && (
            <>
              <p className='muted' role='alert'>
                불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
              </p>
              <div className='actions-row'>
                <button
                  className='btn btn-ghost'
                  type='button'
                  onClick={() => {
                    setView({ status: 'loading' });
                    setAttempt(n => n + 1);
                  }}
                >
                  다시 시도
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}

export default function AdminLoaderView() {
  const id = useSearchParams().get('id') ?? '';

  return (
    <AdminGate head={<Head />}>
      {() =>
        /^[1-9]\d{0,17}$/.test(id) ? (
          <Loader key={id} id={id} />
        ) : (
          <>
            <Head />
            <section className='panel'>
              <h2>로더를 등록할 의뢰를 찾을 수 없습니다.</h2>
            </section>
          </>
        )
      }
    </AdminGate>
  );
}
