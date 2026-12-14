import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminCommissionView from '@/components/AdminCommissionView';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '의뢰 관리 | GT Studio',
};

export default function AdminCommissionViewPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <Suspense>
            <AdminCommissionView />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
