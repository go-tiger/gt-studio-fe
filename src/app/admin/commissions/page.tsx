import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminCommissions from '@/components/AdminCommissions';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '의뢰 관리 | GT Studio',
};

export default function AdminCommissionsPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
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
