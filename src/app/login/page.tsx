import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { DISCORD_INVITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: '로그인 | GT Studio',
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className='login dark'>
        <div className='wrap'>
          <Link className='back' href='/'>
            ← 처음으로
          </Link>
          <div className='login-card'>
            <div className='login-state'>
              <span className='eyebrow'>LOGIN</span>
              <h1>Discord로 로그인</h1>
              <p>웹 로그인은 준비 중입니다. 지금은 GT&nbsp;Studio Discord 서버의 티켓으로 의뢰해 주세요.</p>
              <div className='login-actions'>
                <a className='btn btn-discord' href={DISCORD_INVITE_URL}>
                  GT Studio 서버 참여하기
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
