import type { Metadata } from 'next';
import CommissionForm from '@/components/CommissionForm';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '새 의뢰 접수 | GT Studio',
};

export default function NewCommissionPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <CommissionForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
