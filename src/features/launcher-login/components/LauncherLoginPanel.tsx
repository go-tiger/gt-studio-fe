'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearSavedMe, LOGIN_SWITCH_URL, LOGIN_URL, useMe } from '@/features/auth/lib/auth';
import { API_URL } from '@/shared/lib/site';

const CODE_PATTERN = /^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/;

type Phase = 'checking' | 'ready' | 'invalid' | 'approving' | 'done' | 'error';

function formatCode(raw: string): string {
  const clean = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return `${clean.slice(0, 4)}-${clean.slice(4)}`;
}

export default function LauncherLoginPanel() {
  const params = useSearchParams();
  const raw = params.get('code') ?? '';
  const valid = CODE_PATTERN.test(raw);
  const code = valid ? formatCode(raw) : '';
  const { state } = useMe();
  const [phase, setPhase] = useState<Phase>('checking');
  const signedIn = state.status === 'user';

  useEffect(() => {
    if (!valid || !signedIn) return;
    const controller = new AbortController();
    fetch(`${API_URL}/launcher/studio/pending?code=${encodeURIComponent(code)}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(res => setPhase(res.ok ? 'ready' : res.status === 400 ? 'invalid' : 'error'))
      .catch(() => {
        if (!controller.signal.aborted) setPhase('error');
      });
    return () => controller.abort();
  }, [valid, signedIn, code]);

  async function approve() {
    setPhase('approving');
    try {
      const res = await fetch(`${API_URL}/launcher/studio/approve`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userCode: code }),
      });
      setPhase(res.status === 204 ? 'done' : res.status === 400 ? 'invalid' : 'error');
    } catch {
      setPhase('error');
    }
  }

  if (!valid) {
    return (
      <div className='login-state'>
        <h1>런처에서 다시 시작해 주세요</h1>
        <p>로그인 코드가 없거나 올바르지 않아요. 런처에서 Discord 로그인을 다시 눌러 주세요.</p>
      </div>
    );
  }

  if (state.status === 'loading') {
    return (
      <div className='login-state'>
        <h1>로그인 상태 확인 중</h1>
      </div>
    );
  }

  if (state.status !== 'user') {
    const next = encodeURIComponent(`/launcher/login?code=${code}`);
    return (
      <div className='login-state'>
        <h1>런처 로그인</h1>
        {state.status === 'error' && (
          <p className='login-note'>서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>
        )}
        <p>런처에 표시된 코드와 같은지 확인한 뒤 Discord로 로그인해 주세요.</p>
        <p className='login-code' aria-label={`로그인 코드 ${code}`}>
          {code}
        </p>
        <div className='login-actions'>
          <a className='btn btn-discord' href={`${LOGIN_URL}?next=${next}`} onClick={clearSavedMe}>
            Discord로 로그인
          </a>
        </div>
        <div className='login-help'>
          <span>GT Studio는 이름과 프로필 사진만 받아요.</span>
        </div>
      </div>
    );
  }

  const { me } = state;

  if (phase === 'done') {
    return (
      <div className='login-state' role='status'>
        <h1>런처로 돌아가 주세요</h1>
        <p>{me.name} 계정으로 런처 로그인을 승인했어요. 이 창은 닫아도 돼요.</p>
      </div>
    );
  }

  if (phase === 'invalid') {
    return (
      <div className='login-state'>
        <h1>코드가 만료되었어요</h1>
        <p>런처에서 Discord 로그인을 다시 눌러 새 코드를 받아 주세요.</p>
      </div>
    );
  }

  return (
    <div className='login-state'>
      <div className='login-user'>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={me.avatarUrl} alt='' width={56} height={56} />
        <h1>{me.name}</h1>
      </div>
      <p>이 계정으로 런처에 로그인할까요? 런처에 표시된 코드와 같은지 꼭 확인해 주세요.</p>
      <p className='login-code' aria-label={`로그인 코드 ${code}`}>
        {code}
      </p>
      {phase === 'error' && <p className='login-note'>처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>}
      <div className='login-actions'>
        <button
          className='btn btn-main'
          type='button'
          onClick={approve}
          disabled={phase === 'checking' || phase === 'approving'}
        >
          {phase === 'approving' ? '승인 중' : phase === 'checking' ? '확인 중' : '런처에 로그인'}
        </button>
      </div>
      <div className='login-help'>
        <span className='login-help-row'>
          <a href={`${LOGIN_SWITCH_URL}&next=${encodeURIComponent(`/launcher/login?code=${code}`)}`}>
            다른 계정으로 로그인
          </a>
        </span>
      </div>
    </div>
  );
}
