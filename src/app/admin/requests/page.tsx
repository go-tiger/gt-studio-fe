import type { Metadata } from 'next';
import AdminRequests from '@/components/AdminRequests';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: '수정 요청 | GT Studio',
};

export default function AdminRequestsPage() {
  return (
    <>
      <SiteHeader />
      <main className='appview'>
        <div className='wrap'>
          <AdminRequests />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
