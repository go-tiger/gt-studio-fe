import type { Metadata } from 'next';
import { Suspense } from 'react';
import ServerCreate from '@/features/servers/components/ServerCreate';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '새 서버 | GT Studio',
};

export default function NewServerPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <Suspense>
            <ServerCreate />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
