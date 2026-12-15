'use client';

import type { ReactNode } from 'react';
import { rememberAfterLogin } from '@/features/auth/lib/after-login';
import { LOGIN_URL, type Me, useMe } from '@/features/auth/lib/auth';

type Props = {
  head: ReactNode;
  children: (me: Me) => ReactNode;
};

export function AdminOnly() {
  return (
    <section className='panel'>
      <h2>관리자만 볼 수 있습니다.</h2>
    </section>
  );
}

export default function AdminGate({ head, children }: Props) {
  const { state, refresh } = useMe();

  if (state.status === 'user' && state.me.role === 'admin') return <>{children(state.me)}</>;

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
          <button className='btn btn-ghost' type='button' onClick={() => refresh()}>
            다시 시도
          </button>
        </div>
      </section>
    );
  } else if (state.status === 'guest') {
    body = (
      <section className='panel'>
        <h2>Discord로 로그인해 주세요</h2>
        <div className='actions-row'>
          <a
            className='btn btn-discord'
            href={LOGIN_URL}
            onClick={() => rememberAfterLogin(window.location.pathname + window.location.search)}
          >
            Discord로 로그인
          </a>
        </div>
      </section>
    );
  } else {
    body = <AdminOnly />;
  }

  return (
    <>
      {head}
      {body}
    </>
  );
}
