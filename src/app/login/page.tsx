import type { Metadata } from 'next';
import Link from 'next/link';
import LoginPanel from '@/features/auth/components/LoginPanel';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '로그인 | GT Studio',
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='login dark'>
        <div className='wrap'>
          <Link className='back' href='/'>
            ← 처음으로
          </Link>
          <div className='login-card'>
            <LoginPanel />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
