'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import type { ApiResult } from '@/features/commission/lib/commissions';
import { getSetup, type LauncherSetup, submitSetup } from '@/features/setup/lib/setup';
import { StatusPill } from '@/features/commission/components/CommissionStatus';
import MemberGate from '@/features/auth/components/MemberGate';
import StepBasic from './StepBasic';
import StepConfirm, { canSubmit } from './StepConfirm';
import StepDecor from './StepDecor';
import StepFiles from './StepFiles';
import StepItems from './StepItems';
import type { SaveState, StepProps } from '@/features/setup/lib/types';

const STEPS = ['기본 정보', '모드, 쉐이더', '파일', '런처 꾸미기', '확인, 제출'];

const SAVE_TEXT: Record<SaveState, string> = {
  idle: '',
  saving: '저장 중',
  saved: '저장됨',
  error: '저장하지 못했습니다. 다시 시도해 주세요.',
};

type ViewState =
  { status: 'loading' } | { status: 'not_found' } | { status: 'error' } | { status: 'ready'; setup: LauncherSetup };

function parseStep(value: string | null): number {
  const step = Number(value);
  return Number.isInteger(step) && step >= 1 && step <= STEPS.length ? step : 1;
}

function viewHref(id: string, admin = false): string {
  const q = encodeURIComponent(id);
  return admin ? `/admin/commissions/view?id=${q}` : `/commissions/view?id=${q}`;
}

function PlainHead({ id, admin = false }: { id: string | null; admin?: boolean }) {
  return (
    <div className='page-head'>
      <div>
        <Link className='back-light' href={id ? viewHref(id, admin) : '/commissions'}>
          ← {id ? '의뢰' : '내 의뢰'}
        </Link>
        <h1>설정 작성</h1>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <>
      <PlainHead id={null} />
      <section className='panel'>
        <h2>의뢰를 찾을 수 없습니다.</h2>
        <div className='actions-row'>
          <Link className='btn btn-main' href='/commissions'>
            내 의뢰
          </Link>
        </div>
      </section>
    </>
  );
}

function Wizard({ id, step, admin }: { id: string; step: number; admin: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<ViewState>({ status: 'loading' });
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [resubmitted, setResubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getSetup(id).then(result => {
      if (!alive) return;
      if (result.ok) setView({ status: 'ready', setup: result.data });
      else setView({ status: result.code === 'NOT_FOUND' || result.code === 'INVALID' ? 'not_found' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const setSetup = useCallback((update: (setup: LauncherSetup) => LauncherSetup) => {
    setView(prev => (prev.status === 'ready' ? { status: 'ready', setup: update(prev.setup) } : prev));
  }, []);

  const save = useCallback(
    async <T,>(run: () => Promise<ApiResult<T>>, apply: (data: T) => void): Promise<ApiResult<T>> => {
      setSaveState('saving');
      const result = await run();
      if (result.ok) {
        apply(result.data);
        setSaveState('saved');
      } else {
        setSaveState('error');
        if (result.code === 'SETUP_LOCKED') setAttempt(n => n + 1);
      }
      return result;
    },
    []
  );

  async function submit() {
    setSubmitting(true);
    setSubmitError(null);
    const changing = view.status === 'ready' && view.setup.unlockedByRequest;
    const result = await submitSetup(id);
    setSubmitting(false);
    if (result.ok) {
      const fresh = changing ? await getSetup(id) : null;
      setSetup(() => (fresh?.ok ? fresh.data : result.data));
      setResubmitted(changing);
      setJustSubmitted(true);
      window.scrollTo({ top: 0 });
      return;
    }
    if (result.code === 'SETUP_INCOMPLETE') {
      const fresh = await getSetup(id);
      if (fresh.ok) setSetup(() => fresh.data);
      setSubmitError('제출하기 전에 확인할 항목이 있습니다. 위 목록을 확인해 주세요.');
    } else if (result.code === 'SETUP_LOCKED') {
      setAttempt(n => n + 1);
    } else {
      setSubmitError('제출하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    }
  }

  function goTo(next: number) {
    setJustSubmitted(false);
    setSubmitError(null);
    router.replace(`/commissions/setup?id=${encodeURIComponent(id)}&step=${next}`, { scroll: false });
    window.scrollTo({ top: 0 });
  }

  if (view.status === 'not_found') return <NotFound />;
  if (view.status !== 'ready') {
    return (
      <>
        <PlainHead id={id} admin={admin} />
        <section className='panel'>
          {view.status === 'loading' ? (
            <h2>설정을 불러오는 중</h2>
          ) : (
            <>
              <p className='muted' role='alert'>
                설정을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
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
      </>
    );
  }

  const { setup } = view;
  const locked = setup.locked;
  const props: StepProps = { id, setup, locked, save, setSetup };
  let body: ReactNode;
  switch (step) {
    case 1:
      body = <StepBasic {...props} />;
      break;
    case 2:
      body = <StepItems {...props} />;
      break;
    case 3:
      body = <StepFiles {...props} />;
      break;
    case 4:
      body = <StepDecor {...props} />;
      break;
    case 5:
      body = <StepConfirm {...props} justSubmitted={justSubmitted} resubmitted={resubmitted} submitError={submitError} />;
      break;
    default:
      body = (
        <section className='panel'>
          <h2>{STEPS[step - 1]}</h2>
        </section>
      );
  }

  return (
    <>
      <div className='page-head'>
        <div>
          <Link className='back-light' href={viewHref(id, admin)}>
            ← {setup.basic.launcherName || '이름 없는 의뢰'}
          </Link>
          <h1>설정 작성</h1>
        </div>
        <div className='pills'>
          <StatusPill status={setup.status} />
        </div>
      </div>

      {admin && (
        <section className='panel callout warn' role='status'>
          <p>관리자 권한으로 의뢰자 대신 설정을 고치고 있습니다. 고친 뒤에는 5단계에서 제출해야 승인할 수 있습니다.</p>
        </section>
      )}

      {locked && (
        <section className='panel callout warn lock-note' role='status'>
          <p>
            {setup.status === 'pending'
              ? '의뢰가 수락된 뒤에 설정을 작성할 수 있습니다.'
              : '작업이 시작되어 설정이 잠겼습니다.'}
          </p>
        </section>
      )}

      {setup.unlockedByRequest && (
        <section className='panel callout lock-note' role='status'>
          <p>수정 요청이 승인되어 설정을 고칠 수 있습니다. 다 고친 뒤 확인 단계에서 다시 제출해 주세요.</p>
        </section>
      )}

      <ol className='stepper five' aria-label='설정 작성 단계'>
        {STEPS.map((label, index) => {
          const n = index + 1;
          return (
            <li key={label} className={n < step ? 'done' : n === step ? 'now' : ''} data-n={n}>
              <a
                href={`/commissions/setup?id=${encodeURIComponent(id)}&step=${n}`}
                aria-current={n === step ? 'step' : undefined}
                onClick={event => {
                  event.preventDefault();
                  goTo(n);
                }}
              >
                <span className='step-n'>{n}</span>
                {label}
              </a>
            </li>
          );
        })}
      </ol>

      {body}

      {!(step === STEPS.length && justSubmitted) && (
        <div className='wiz-foot'>
          <div className='wiz-nav'>
            <Link className='btn btn-ghost' href={viewHref(id, admin)}>
              의뢰로 돌아가기
            </Link>
            {step > 1 && (
              <button className='btn btn-ghost' type='button' onClick={() => goTo(step - 1)}>
                이전
              </button>
            )}
          </div>
          <span className={saveState === 'error' ? 'err' : 'muted'} role='status' aria-live='polite'>
            {SAVE_TEXT[saveState]}
          </span>
          {step < STEPS.length ? (
            <button className='btn btn-main' type='button' onClick={() => goTo(step + 1)}>
              다음
            </button>
          ) : (
            <button className='btn btn-main' type='button' disabled={!canSubmit(setup) || submitting} onClick={submit}>
              {submitting
                ? '제출 중'
                : setup.unlockedByRequest
                  ? '수정 내용 제출'
                  : setup.submittedAt
                    ? '다시 제출하기'
                    : '제출하기'}
            </button>
          )}
        </div>
      )}
    </>
  );
}

export default function SetupWizard() {
  const params = useSearchParams();
  const id = params.get('id') ?? '';
  const step = parseStep(params.get('step'));

  return (
    <MemberGate head={<PlainHead id={null} />}>
      {me =>
        /^[1-9]\d{0,17}$/.test(id) ? <Wizard key={id} id={id} step={step} admin={me.role === 'admin'} /> : <NotFound />
      }
    </MemberGate>
  );
}
