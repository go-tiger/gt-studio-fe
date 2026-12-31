'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id='main' className='appview'>
      <div className='wrap'>
        <section className='panel status-page' role='alert'>
          <p className='status-code' aria-hidden='true'>
            !
          </p>
          <h1>문제가 생겼습니다</h1>
          <p className='muted'>
            화면을 불러오는 중 오류가 났습니다. 다시 시도해도 같으면 잠시 뒤에 다시 들어와 주세요.
          </p>
          <div className='actions-row'>
            <button className='btn btn-main' type='button' onClick={reset}>
              다시 시도
            </button>
            <Link className='btn btn-ghost' href='/'>
              처음으로
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
