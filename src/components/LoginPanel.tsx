'use client';

import { useState } from 'react';
import { LOGIN_URL, logout, useMe } from '@/lib/auth';
import { DISCORD_INVITE_URL } from '@/lib/site';

export default function LoginPanel() {
  const { state, refresh } = useMe();
  const [failed] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('error')
  );
  const [loggingOut, setLoggingOut] = useState(false);
  const [checking, setChecking] = useState(false);
  const [rechecked, setRechecked] = useState(false);

  async function handleRecheck() {
    setChecking(true);
    try {
      await refresh();
      setRechecked(true);
    } finally {
      setChecking(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      window.location.replace('/login');
    }
  }

  if (state.status === 'loading') {
    return (
      <div className='login-state'>
        <span className='eyebrow'>LOGIN</span>
        <h1>로그인 상태 확인 중</h1>
      </div>
    );
  }

  if (state.status === 'user') {
    const { me } = state;
    return (
      <div className='login-state'>
        <span className='eyebrow'>LOGIN</span>
        <div className='login-user'>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={me.avatarUrl} alt='' width={56} height={56} />
          <h1>{me.name}님, 반가워요</h1>
        </div>
        {me.guildMember === true && <p>의뢰는 GT&nbsp;Studio Discord 서버의 티켓으로 받고 있어요.</p>}
        {me.guildMember === false && (
          <>
            <p className='login-note' role='status'>
              {rechecked
                ? '아직 서버 참여가 확인되지 않았어요. 방금 참여했다면 잠시 뒤 다시 확인해 주세요.'
                : '아직 GT\u00a0Studio Discord 서버에 참여하지 않았어요.'}
            </p>
            <p>의뢰는 서버의 티켓으로 받고 있어요. 서버에 참여한 뒤 티켓을 열어 주세요.</p>
          </>
        )}
        {me.guildMember === null && (
          <p className='login-note' role='status'>
            Discord 서버 참여 여부를 확인하지 못했어요. 잠시 뒤 다시 확인해 주세요.
          </p>
        )}
        <div className='login-actions'>
          <a className='btn btn-discord' href={DISCORD_INVITE_URL}>
            {me.guildMember === false ? 'GT Studio 서버 참여하기' : 'Discord 서버로 가기'}
          </a>
          {me.guildMember !== true && (
            <button className='btn btn-line' type='button' onClick={handleRecheck} disabled={checking}>
              {checking ? '확인 중' : me.guildMember === false ? '참여했어요, 다시 확인' : '다시 확인'}
            </button>
          )}
          <button className='btn btn-line' type='button' onClick={handleLogout} disabled={loggingOut}>
            로그아웃
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='login-state'>
      <span className='eyebrow'>LOGIN</span>
      <h1>Discord로 로그인</h1>
      {failed && <p className='login-note'>로그인하지 못했어요. 다시 시도해 주세요.</p>}
      {state.status === 'error' && <p className='login-note'>서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>}
      <p>GT&nbsp;Studio는 Discord 계정으로 로그인해요. 이름과 프로필 사진만 받아요.</p>
      <div className='login-actions'>
        <a className='btn btn-discord' href={LOGIN_URL}>
          Discord로 로그인
        </a>
      </div>
      <div className='login-help'>
        <span>아직 서버에 없다면</span>
        <a href={DISCORD_INVITE_URL}>GT Studio 서버 참여하기</a>
      </div>
    </div>
  );
}
