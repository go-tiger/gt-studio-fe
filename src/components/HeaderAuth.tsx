'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { takeAfterLogin } from '@/lib/after-login';
import { useMe } from '@/lib/auth';

export default function HeaderAuth() {
  const { state } = useMe();
  const router = useRouter();

  useEffect(() => {
    if (state.status !== 'user') return;
    const path = takeAfterLogin();
    if (path && path !== window.location.pathname) router.replace(path);
  }, [state.status, router]);

  return (
    <Link className='btn btn-line' href='/login'>
      {state.status === 'user' ? state.me.name : 'Discord로 로그인'}
    </Link>
  );
}
