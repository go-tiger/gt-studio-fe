import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommissionView from '@/features/commission/components/CommissionView';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '의뢰 상세 | GT Studio',
};

export default function CommissionViewPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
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
