'use client';

import Link from 'next/link';
import { useState } from 'react';
import { clearSavedMe, LOGIN_SWITCH_URL, LOGIN_URL, logout, useMe } from '@/features/auth/lib/auth';
import { DISCORD_INVITE_URL } from '@/shared/lib/site';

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
        {me.guildMember === true && <p>의뢰는 웹이나 Discord에서 접수하고, 상담은 Discord 티켓에서 진행해요.</p>}
        {me.guildMember === false && (
          <>
            <p className='login-note' role='status'>
              {rechecked
                ? '아직 서버 참여가 확인되지 않았어요. 방금 참여했다면 잠시 뒤 다시 확인해 주세요.'
                : '아직 GT\u00a0Studio Discord 서버에 참여하지 않았어요.'}
            </p>
            <p>
              의뢰는 웹이나 Discord에서 접수하고, 상담은 Discord 티켓에서 진행해요. 서버에 참여한 뒤 의뢰를 접수해
              주세요.
            </p>
          </>
        )}
        {me.guildMember === null && (
          <p className='login-note' role='status'>
            Discord 서버 참여 여부를 확인하지 못했어요. 잠시 뒤 다시 확인해 주세요.
          </p>
        )}
        <div className='login-actions'>
          {me.guildMember === true ? (
            <>
              <Link className='btn btn-main' href='/commissions/new'>
                의뢰 접수하기
              </Link>
              <Link className='btn btn-line' href='/commissions'>
                내 의뢰 보기
              </Link>
            </>
          ) : (
            <>
              <a className='btn btn-discord' href={DISCORD_INVITE_URL}>
                {me.guildMember === false ? 'GT Studio 서버 참여하기' : 'Discord 서버로 가기'}
              </a>
              <button className='btn btn-line' type='button' onClick={handleRecheck} disabled={checking}>
                {checking ? '확인 중' : me.guildMember === false ? '참여했어요, 다시 확인' : '다시 확인'}
              </button>
            </>
          )}
        </div>
        <div className='login-help'>
          {me.guildMember === true && (
            <span className='login-help-row'>
              <a href={DISCORD_INVITE_URL}>Discord 서버로 가기</a>
            </span>
          )}
          <span className='login-help-row'>
            <a href={LOGIN_SWITCH_URL} target='_blank' rel='noopener noreferrer'>
              다른 계정으로 로그인
            </a>
            <button className='login-link' type='button' onClick={handleLogout} disabled={loggingOut}>
              로그아웃
            </button>
          </span>
          <p className='login-help-note'>
            <span className='sentence'>다른 계정으로 로그인하면 새 탭에서 Discord 계정을 바꿀 수 있어요.</span>{' '}
            <span className='sentence'>계정을 바꾼 뒤 이 탭으로 돌아와 로그아웃하고 다시 로그인해 주세요.</span>
          </p>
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
      <p>
        <span className='sentence'>GT&nbsp;Studio는 Discord 계정으로 로그인해요.</span>{' '}
        <span className='sentence'>이름과 프로필 사진만 받아요.</span>
      </p>
      <div className='login-actions'>
        <a className='btn btn-discord' href={LOGIN_URL} onClick={clearSavedMe}>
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
