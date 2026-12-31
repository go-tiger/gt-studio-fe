import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/shared/components/SiteFooter';
import SiteHeader from '@/shared/components/SiteHeader';

export const metadata: Metadata = {
  title: '페이지를 찾을 수 없음 | GT Studio',
};

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id='main' className='appview'>
        <div className='wrap'>
          <section className='panel status-page'>
            <p className='status-code' aria-hidden='true'>
              404
            </p>
            <h1>페이지를 찾을 수 없습니다</h1>
            <p className='muted'>주소가 바뀌었거나 없어진 페이지입니다. 주소를 다시 확인해 주세요.</p>
            <div className='actions-row'>
              <Link className='btn btn-main' href='/'>
                처음으로
              </Link>
              <Link className='btn btn-ghost' href='/commissions'>
                내 의뢰
              </Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
