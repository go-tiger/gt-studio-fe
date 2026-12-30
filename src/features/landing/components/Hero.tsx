import Link from 'next/link';
import LauncherCount from '@/features/landing/components/LauncherCount';
import { getStats } from '@/features/landing/data/works';

export default function Hero() {
  const stats = getStats();

  return (
    <section className='hero dark' id='top'>
      <div className='wrap'>
        <div className='hero-copy'>
          <span className='badge'>COMMISSIONS OPEN</span>
          <h1>
            방송에 필요한 마인크래프트,
            <br />
            <em>
              런처부터
              <br />
              서버 구축까지
            </em>
          </h1>
          <p className='lead'>
            커스텀 런처, 방송 콘텐츠용 시스템 개발, 서버 호스팅을 맡습니다. 의뢰 접수와 설정 작성, 진행 확인은 이 웹에서
            하고, 상담은 의뢰마다 만들어지는 Discord 티켓에서 1대1로 진행합니다.
          </p>
          <div className='ctas'>
            <Link className='btn btn-main' href='/commissions/new'>
              의뢰 접수하기
            </Link>
            <Link className='btn btn-line' href='/commissions'>
              내 의뢰 보기
            </Link>
          </div>
          <dl className='stats' aria-label='작업 실적'>
            <div>
              <dt>런처 제작</dt>
              <dd>
                <LauncherCount base={stats.launcher} />
                <small>+</small>
              </dd>
            </div>
            <div>
              <dt>서버 구축</dt>
              <dd>
                <span>{stats.server}</span>
                <small>건</small>
              </dd>
            </div>
            <div>
              <dt>최대 동시 인원</dt>
              <dd>
                <span>{stats.maxPlayers}</span>
                <small>명</small>
              </dd>
            </div>
            <div>
              <dt>함께한 의뢰인</dt>
              <dd>
                <span>{stats.clients}</span>
                <small>팀</small>
              </dd>
            </div>
          </dl>
        </div>
        <div className='flow' aria-label='작업 흐름'>
          <span className='flow-cap'>의뢰가 런처가 되기까지</span>
          <div className='node core'>
            <span className='ic' style={{ background: 'var(--accent)' }}>
              <svg
                width='22'
                height='22'
                viewBox='0 0 24 24'
                fill='none'
                stroke='#ffffff'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
                aria-hidden='true'
              >
                <rect x='3' y='3' width='18' height='18' rx='0'></rect>
                <path d='M3 9h18M9 21V9'></path>
              </svg>
            </span>
            <div>
              <strong>GT Studio 웹</strong>
              <span className='sub'>의뢰 접수, 모드 목록·파일·꾸미기 작성</span>
            </div>
          </div>
          <span className='link' aria-hidden='true'></span>
          <div className='node'>
            <span className='ic' style={{ background: 'var(--discord)' }}>
              <svg
                width='22'
                height='22'
                viewBox='0 0 24 24'
                fill='none'
                stroke='#ffffff'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
                aria-hidden='true'
              >
                <path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'></path>
              </svg>
            </span>
            <div>
              <strong>Discord 티켓</strong>
              <span className='sub'>상담 티켓 자동 생성</span>
            </div>
          </div>
          <span className='link' aria-hidden='true'></span>
          <div className='split'>
            <div className='node'>
              <strong>커스텀 런처</strong>
              <span className='sub'>내 서버 전용, 설치 파일로 전달</span>
            </div>
            <div className='node'>
              <strong>서버와 시스템</strong>
              <span className='sub'>콘텐츠 구현과 서버 구축</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
