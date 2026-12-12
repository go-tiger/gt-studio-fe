import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminLoaderView from '@/components/AdminLoaderView';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '로더 관리 | GT Studio',
};

export default function AdminLoaderViewPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <Suspense>
            <AdminLoaderView />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
