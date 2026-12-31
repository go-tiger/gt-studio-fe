'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { takeAfterLogin } from '@/features/auth/lib/after-login';
import { useMe } from '@/features/auth/lib/auth';

export default function HeaderAuth() {
  const { state } = useMe();
  const router = useRouter();

  useEffect(() => {
    if (state.status !== 'user') return;
    const path = takeAfterLogin();
    if (path && path !== window.location.pathname) router.replace(path);
  }, [state.status, router]);

  if (state.status !== 'user') {
    return (
      <Link className='btn btn-line' href='/login'>
        Discord로 로그인
      </Link>
    );
  }

  return (
    <div className='header-auth'>
      <Link className='header-link' href='/commissions'>
        내 의뢰
      </Link>
      {(state.me.role === 'admin' || state.me.managesServers) && (
        <Link className='header-link' href='/launcher'>
          런처 서버
        </Link>
      )}
      {state.me.role === 'admin' && (
        <Link className='header-link' href='/admin/commissions'>
          관리
        </Link>
      )}
      <Link className='btn btn-line' href='/login'>
        {state.me.name}
      </Link>
    </div>
  );
}
