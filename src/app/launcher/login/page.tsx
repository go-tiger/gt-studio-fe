import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import LauncherLoginPanel from '@/features/launcher-login/components/LauncherLoginPanel';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '런처 로그인 | GT Studio',
  robots: { index: false, follow: false },
};

export default function LauncherLoginPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='login dark'>
        <div className='wrap'>
          <Link className='back' href='/'>
            ← 처음으로
          </Link>
          <div className='login-card'>
            <Suspense>
              <LauncherLoginPanel />
            </Suspense>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
