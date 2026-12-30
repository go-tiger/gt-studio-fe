import type { Metadata } from 'next';
import { Suspense } from 'react';
import ServerList from '@/features/servers/components/ServerList';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '런처 서버 | GT Studio',
};

export default function ServersPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <Suspense>
            <ServerList />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
