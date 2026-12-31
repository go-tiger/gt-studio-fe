import type { Metadata } from 'next';
import { Suspense } from 'react';
import ServerDetail from '@/features/servers/components/ServerDetail';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '서버 관리 | GT Studio',
};

export default function ServerViewPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <Suspense>
            <ServerDetail />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
