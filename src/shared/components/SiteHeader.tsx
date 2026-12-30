import Link from 'next/link';
import HeaderAuth from '@/features/auth/components/HeaderAuth';

export default function SiteHeader() {
  return (
    <>
      <a className='skip-link' href='#main'>
        본문으로 건너뛰기
      </a>
      <header className='site-header'>
        <div className='wrap'>
          <Link className='logo' href='/#top'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className='logo-img' src='/logo.png' alt='' width={36} height={36} />
            GT Studio
          </Link>
          <nav className='site-nav' aria-label='주 메뉴'>
            <Link href='/#services'>서비스</Link>
            <Link href='/#process'>진행 과정</Link>
            <Link href='/#works'>작업물</Link>
          </nav>
          <HeaderAuth />
        </div>
      </header>
    </>
  );
}
