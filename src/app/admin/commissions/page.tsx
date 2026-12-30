import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminCommissions from '@/features/admin/components/AdminCommissions';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '의뢰 관리 | GT Studio',
};

export default function AdminCommissionsPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <Suspense>
            <AdminCommissions />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
