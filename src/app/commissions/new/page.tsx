import type { Metadata } from 'next';
import CommissionForm from '@/features/commission/components/CommissionForm';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '새 의뢰 접수 | GT Studio',
};

export default function NewCommissionPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <CommissionForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
