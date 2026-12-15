'use client';

import { type ReactNode, useState } from 'react';
import { rememberAfterLogin } from '@/features/auth/lib/after-login';
import { LOGIN_URL, type Me, useMe } from '@/features/auth/lib/auth';
import { DISCORD_INVITE_URL } from '@/shared/lib/site';

type Props = {
  head: ReactNode;
  children: (me: Me) => ReactNode;
};

export default function MemberGate({ head, children }: Props) {
  const { state, refresh } = useMe();
  const [checking, setChecking] = useState(false);
  const [rechecked, setRechecked] = useState(false);

  async function handleRecheck() {
    setChecking(true);
    try {
      const next = await refresh();
      setRechecked(!(next.status === 'user' && next.me.guildMember === true));
    } finally {
      setChecking(false);
    }
  }

  function handleLogin() {
    rememberAfterLogin(window.location.pathname + window.location.search);
  }

  if (state.status === 'user' && state.me.guildMember === true) return <>{children(state.me)}</>;

  let body: ReactNode;
  if (state.status === 'loading') {
    body = (
      <section className='panel'>
        <h2>로그인 상태 확인 중</h2>
      </section>
    );
  } else if (state.status === 'error') {
    body = (
      <section className='panel'>
        <p className='muted' role='alert'>
          서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.
        </p>
        <div className='actions-row'>
          <button className='btn btn-ghost' type='button' onClick={handleRecheck} disabled={checking}>
            {checking ? '확인 중' : '다시 시도'}
          </button>
        </div>
      </section>
    );
  } else if (state.status === 'guest') {
    body = (
      <section className='panel'>
        <h2>Discord로 로그인해 주세요</h2>
        <p className='muted'>내 의뢰를 보려면 Discord로 로그인해 주세요.</p>
        <div className='actions-row'>
          <a className='btn btn-discord' href={LOGIN_URL} onClick={handleLogin}>
            Discord로 로그인
          </a>
        </div>
      </section>
    );
  } else if (state.me.guildMember === false) {
    body = (
      <section className='panel'>
        <h2>Discord 서버에 참여해 주세요</h2>
        <p className='muted'>
          의뢰 상담은 GT Studio Discord 서버의 티켓에서 진행합니다. 서버에 참여한 분만 의뢰를 볼 수 있습니다.
        </p>
        {rechecked && (
          <p className='form-alert' role='alert'>
            아직 서버 참여가 확인되지 않았어요. 방금 참여했다면 잠시 뒤 다시 확인해 주세요.
          </p>
        )}
        <div className='actions-row'>
          <a className='btn btn-discord' href={DISCORD_INVITE_URL} target='_blank' rel='noreferrer'>
            GT Studio 서버 참여하기
          </a>
          <button className='btn btn-ghost' type='button' onClick={handleRecheck} disabled={checking}>
            {checking ? '확인 중' : '참여했어요, 다시 확인'}
          </button>
        </div>
      </section>
    );
  } else {
    body = (
      <section className='panel'>
        <p className='muted' role='alert'>
          Discord 서버 참여 여부를 확인하지 못했어요.
        </p>
        <div className='actions-row'>
          <button className='btn btn-ghost' type='button' onClick={handleRecheck} disabled={checking}>
            {checking ? '확인 중' : '다시 확인'}
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      {head}
      {body}
    </>
  );
}
