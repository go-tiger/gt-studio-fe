import type { Metadata } from 'next';
import AdminRequests from '@/features/admin/components/AdminRequests';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '수정 요청 | GT Studio',
};

export default function AdminRequestsPage() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <AdminRequests />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
