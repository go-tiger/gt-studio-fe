'use client';

import Link from 'next/link';
import { useMe } from '@/lib/auth';

export default function HeaderAuth() {
  const { state } = useMe();

  return (
    <Link className='btn btn-line' href='/login'>
      {state.status === 'user' ? state.me.name : 'Discord로 로그인'}
    </Link>
  );
}
