import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommissionView from '@/components/CommissionView';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '의뢰 상세 | GT Studio',
};

export default function CommissionViewPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <Suspense>
            <CommissionView />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
