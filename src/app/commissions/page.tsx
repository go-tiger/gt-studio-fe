import type { Metadata } from 'next';
import MyCommissions from '@/components/MyCommissions';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '내 의뢰 | GT Studio',
};

export default function CommissionsPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <MyCommissions />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
