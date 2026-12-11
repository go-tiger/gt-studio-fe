'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import type { ApiResult } from '@/lib/commissions';
import { getSetup, type LauncherSetup } from '@/lib/setup';
import { StatusPill } from '../CommissionStatus';
import MemberGate from '../MemberGate';
import StepBasic from './StepBasic';
import StepFiles from './StepFiles';
import StepItems from './StepItems';
import type { SaveState, StepProps } from './types';

const STEPS = ['기본 정보', '모드·쉐이더', '파일', '런처 꾸미기', '확인·제출'];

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

function viewHref(id: string): string {
  return `/commissions/view?id=${id}`;
}

function PlainHead({ id }: { id: string | null }) {
  return (
    <div className='page-head'>
      <div>
        <Link className='back-light' href={id ? viewHref(id) : '/commissions'}>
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

function Wizard({ id, step }: { id: string; step: number }) {
  const router = useRouter();
  const [view, setView] = useState<ViewState>({ status: 'loading' });
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [attempt, setAttempt] = useState(0);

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

  function goTo(next: number) {
    router.replace(`/commissions/setup?id=${id}&step=${next}`, { scroll: false });
    window.scrollTo({ top: 0 });
  }

  if (view.status === 'not_found') return <NotFound />;
  if (view.status !== 'ready') {
    return (
      <>
        <PlainHead id={id} />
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
          <Link className='back-light' href={viewHref(id)}>
            ← {setup.basic.launcherName || '이름 없는 의뢰'}
          </Link>
          <h1>설정 작성</h1>
        </div>
        <div className='pills'>
          <StatusPill status={setup.status} />
        </div>
      </div>

      {locked && (
        <section className='panel callout warn lock-note' role='status'>
          <p>
            {setup.status === 'pending'
              ? '의뢰가 수락된 뒤에 설정을 작성할 수 있습니다.'
              : '작업이 시작되어 설정이 잠겼습니다.'}
          </p>
        </section>
      )}

      <ol className='stepper five' aria-label='설정 작성 단계'>
        {STEPS.map((label, index) => {
          const n = index + 1;
          return (
            <li key={label} className={n < step ? 'done' : n === step ? 'now' : ''} data-n={n}>
              <a
                href={`/commissions/setup?id=${id}&step=${n}`}
                aria-current={n === step ? 'step' : undefined}
                onClick={event => {
                  event.preventDefault();
                  goTo(n);
                }}
              >
                {label}
              </a>
            </li>
          );
        })}
      </ol>

      {body}

      <div className='wiz-foot'>
        <div className='wiz-nav'>
          <Link className='btn btn-ghost' href={viewHref(id)}>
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
          <button className='btn btn-main' type='button' disabled>
            제출하기
          </button>
        )}
      </div>
    </>
  );
}

export default function SetupWizard() {
  const params = useSearchParams();
  const id = params.get('id') ?? '';
  const step = parseStep(params.get('step'));

  return (
    <MemberGate head={<PlainHead id={null} />}>
      {() => (/^[1-9]\d{0,17}$/.test(id) ? <Wizard key={id} id={id} step={step} /> : <NotFound />)}
    </MemberGate>
  );
}
