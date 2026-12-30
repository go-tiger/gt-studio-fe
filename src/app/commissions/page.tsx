import type { Metadata } from 'next';
import MyCommissions from '@/features/commission/components/MyCommissions';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '내 의뢰 | GT Studio',
};

export default function CommissionsPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <MyCommissions />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
