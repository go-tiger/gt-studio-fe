import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminLoaderView from '@/features/admin/components/AdminLoaderView';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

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
