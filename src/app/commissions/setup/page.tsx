import type { Metadata } from 'next';
import { Suspense } from 'react';
import SetupWizard from '@/components/setup/SetupWizard';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '설정 작성 | GT Studio',
};

export default function CommissionSetupPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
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
