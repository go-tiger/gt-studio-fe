'use client';

import Image from 'next/image';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import {
  ChzzkIcon,
  DiscordIcon,
  InstagramIcon,
  LinkIcon,
  ScreenshotIcon,
  SettingsIcon,
  SoopIcon,
  XIcon,
  YouTubeIcon,
} from './launcherIcons';

const SCREEN_WIDTH = 980;

type Props = {
  name: string;
  logoUrl: string | null;
  backgroundUrl: string | null;
  notice: string;
  discordUrl: string | null;
  homepageUrl: string | null;
  youtubeUrl: string | null;
  xUrl: string | null;
  instagramUrl: string | null;
  soopUrl: string | null;
  chzzkUrl: string | null;
  onLogoError?: () => void;
};

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
});

const PersonIcon = () => (
  <svg viewBox='0 0 24 24' width='40' height='40' aria-hidden='true'>
    <circle cx='12' cy='8.5' r='4' fill='currentColor' />
    <path d='M4 21a8 8 0 0 1 16 0Z' fill='currentColor' />
  </svg>
);

export default function LauncherPreview({
  name,
  logoUrl,
  backgroundUrl,
  notice,
  discordUrl,
  homepageUrl,
  youtubeUrl,
  xUrl,
  instagramUrl,
  soopUrl,
  chzzkUrl,
  onLogoError,
}: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [newsOpen, setNewsOpen] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? 0;
      setScale(width / SCREEN_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const hasNotice = notice.trim() !== '';
  const showNews = newsOpen && hasNotice;
  const hasLinks = Boolean(homepageUrl || discordUrl || youtubeUrl || xUrl || instagramUrl || soopUrl || chzzkUrl);
  const screenStyle: CSSProperties = {
    transform: `scale(${scale})`,
    backgroundImage: backgroundUrl ? `url("${encodeURI(backgroundUrl)}")` : undefined,
  };

  return (
    <>
      <section className='lp-frame' aria-label='런처 미리보기' ref={frame}>
        <div className='lp-screen' style={screenStyle}>
          <div className='lp-titlebar'>
            <span>{name}</span>
            <span className='lp-frame-btns' aria-hidden='true'>
              <i>
                <svg viewBox='0 0 12 12'>
                  <rect fill='#fff' width='10' height='1' x='1' y='6' />
                </svg>
              </i>
              <i>
                <svg viewBox='0 0 12 12'>
                  <rect width='9' height='9' x='1.5' y='1.5' fill='none' stroke='#fff' strokeWidth='1.4' />
                </svg>
              </i>
              <i>
                <svg viewBox='0 0 12 12'>
                  <polygon
                    fill='#fff'
                    points='11 1.576 6.583 6 11 10.424 10.424 11 6 6.583 1.576 11 1 10.424 5.417 6 1 1.576 1.576 1 6 5.417 10.424 1'
                  />
                </svg>
              </i>
            </span>
          </div>
          <div className={`lp-stack${showNews ? ' news' : ''}`}>
            <div className='lp-landing' inert={showNews}>
              <div className='lp-upper'>
                <div className='lp-left'>
                  {logoUrl ? (
                    <Image
                      className='lp-logo'
                      src={logoUrl}
                      alt={`${name} 로고`}
                      width={70}
                      height={70}
                      unoptimized
                      onError={onLogoError}
                    />
                  ) : (
                    <span className='lp-logo' aria-hidden='true'>
                      {name.charAt(0)}
                    </span>
                  )}
                </div>
                <div className='lp-content' />
                <div className='lp-right'>
                  <div className='lp-user'>
                    <span className='lp-username'>사용자 이름</span>
                    <span className='lp-avatar'>
                      <PersonIcon />
                    </span>
                  </div>
                  <div className='lp-media'>
                    <button type='button' className='lp-icon' aria-label='설정'>
                      <SettingsIcon />
                    </button>
                    <button type='button' className='lp-icon' aria-label='스크린샷'>
                      <ScreenshotIcon />
                    </button>
                    {hasLinks && <span className='lp-divider' aria-hidden='true' />}
                    {homepageUrl && (
                      <a
                        className='lp-icon'
                        href={homepageUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label='홈페이지'
                      >
                        <LinkIcon />
                      </a>
                    )}
                    {discordUrl && (
                      <a
                        className='lp-icon'
                        href={discordUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label='Discord'
                      >
                        <DiscordIcon />
                      </a>
                    )}
                    {youtubeUrl && (
                      <a
                        className='lp-icon'
                        href={youtubeUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label='유튜브'
                      >
                        <YouTubeIcon />
                      </a>
                    )}
                    {xUrl && (
                      <a className='lp-icon' href={xUrl} target='_blank' rel='noopener noreferrer' aria-label='X'>
                        <XIcon />
                      </a>
                    )}
                    {instagramUrl && (
                      <a
                        className='lp-icon'
                        href={instagramUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label='인스타그램'
                      >
                        <InstagramIcon />
                      </a>
                    )}
                    {soopUrl && (
                      <a className='lp-icon' href={soopUrl} target='_blank' rel='noopener noreferrer' aria-label='SOOP'>
                        <SoopIcon />
                      </a>
                    )}
                    {chzzkUrl && (
                      <a
                        className='lp-icon'
                        href={chzzkUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label='치지직'
                      >
                        <ChzzkIcon />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className='lp-lower'>
                <div className='lp-cell lp-status'>
                  <div>
                    <div className='lp-status-row'>
                      <span className='lp-server-status'>
                        <span className='lp-label'>서버</span>
                        <span className='lp-offline'>오프라인</span>
                      </span>
                      <span className='lp-vline' aria-hidden='true' />
                      <span className='lp-label'>모장 상태</span>
                      <span className='lp-ok' aria-hidden='true' />
                    </div>
                    <label className='lp-resolution'>
                      해상도 설정:{' '}
                      <select name='resolution' autoComplete='off' defaultValue='1280x720'>
                        <option>1280x720</option>
                        <option>1920x1080</option>
                      </select>
                    </label>
                  </div>
                </div>
                <div className='lp-cell lp-center'>
                  {hasNotice && (
                    <button
                      type='button'
                      className='lp-news-btn'
                      aria-label='공지사항 열기'
                      aria-expanded={newsOpen}
                      onClick={() => setNewsOpen(true)}
                    >
                      <svg className='lp-arrow' viewBox='0 0 24.87 13.97' aria-hidden='true'>
                        <polyline points='0.71 13.26 12.56 1.41 24.16 13.02' />
                      </svg>
                      <span>
                        공지사항
                        {hasNotice && <i className='lp-alert' aria-hidden='true' />}
                      </span>
                    </button>
                  )}
                </div>
                <div className='lp-cell lp-play'>
                  <div className='lp-launch'>
                    <button type='button' className='lp-play-btn'>
                      플레이
                    </button>
                    <span className='lp-vline' aria-hidden='true' />
                    <span className='lp-label lp-server-btn'>&#8226; {name}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className='lp-news' inert={!showNews}>
              <div className='lp-news-content'>
                <div className='lp-news-status'>
                  <div className='lp-news-meta'>
                    <span className='lp-news-title'>공지</span>
                    <span className='lp-news-date'>{dateFormat.format(new Date())}</span>
                    <span className='lp-news-author'>by GT Studio</span>
                  </div>
                  <div className='lp-news-nav' aria-hidden='true'>
                    <svg className='lp-arrow left' viewBox='0 0 24.87 13.97'>
                      <polyline points='0.71 13.26 12.56 1.41 24.16 13.02' />
                    </svg>
                    <span>1 / 1</span>
                    <svg className='lp-arrow right' viewBox='0 0 24.87 13.97'>
                      <polyline points='0.71 13.26 12.56 1.41 24.16 13.02' />
                    </svg>
                  </div>
                </div>
                <div className='lp-news-body'>{notice}</div>
              </div>
              <button
                type='button'
                className='lp-news-btn lp-news-close'
                aria-label='공지사항 닫기'
                aria-expanded={newsOpen}
                onClick={() => setNewsOpen(false)}
              >
                <svg className='lp-arrow down' viewBox='0 0 24.87 13.97' aria-hidden='true'>
                  <polyline points='0.71 13.26 12.56 1.41 24.16 13.02' />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
      <p className='hint'>미리보기는 실제 런처와 다를 수 있습니다.</p>
    </>
  );
}
