import type { Metadata } from 'next';
import { Suspense } from 'react';
import SetupWizard from '@/features/setup/components/SetupWizard';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '설정 작성 | GT Studio',
};

export default function CommissionSetupPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview wide'>
        <div className='wrap'>
          <Suspense>
            <SetupWizard />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
