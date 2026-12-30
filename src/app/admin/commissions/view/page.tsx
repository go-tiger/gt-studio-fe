import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminCommissionView from '@/features/admin/components/AdminCommissionView';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '의뢰 관리 | GT Studio',
};

export default function AdminCommissionViewPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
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
