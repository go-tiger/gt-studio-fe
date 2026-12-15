import type { Metadata } from 'next';
import AdminLoaders from '@/features/admin/components/AdminLoaders';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '로더 관리 | GT Studio',
};

export default function AdminLoadersPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <AdminLoaders />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
