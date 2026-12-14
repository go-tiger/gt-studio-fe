'use client';

import Image from 'next/image';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

const SCREEN_WIDTH = 980;

type Props = {
  name: string;
  logoUrl: string | null;
  backgroundUrl: string | null;
  notice: string;
  discordUrl: string | null;
  homepageUrl: string | null;
  serverDescription: string;
  minecraftVersion: string;
  modLoaderLabel: string;
  onLogoError?: () => void;
};

const dateFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

const SettingsIcon = () => (
  <svg viewBox='0 0 24 24' width='20' height='20' aria-hidden='true'>
    <path
      d='M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8.6 4.9-.1-2.8 2-1.6-2-3.4-2.4.9a8 8 0 0 0-2.4-1.4L15.3 2h-4l-.4 2.5a8 8 0 0 0-2.4 1.4l-2.4-.9-2 3.4 2 1.6a8 8 0 0 0 0 2.8l-2 1.6 2 3.4 2.4-.9a8 8 0 0 0 2.4 1.4l.4 2.5h4l.4-2.5a8 8 0 0 0 2.4-1.4l2.4.9 2-3.4Z'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinejoin='round'
    />
  </svg>
);

const ScreenshotIcon = () => (
  <svg viewBox='0 0 24 24' width='20' height='20' aria-hidden='true'>
    <rect x='3' y='6' width='18' height='14' rx='2' fill='none' stroke='currentColor' strokeWidth='1.6' />
    <path d='M9 6l1.5-2h3L15 6' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinejoin='round' />
    <circle cx='12' cy='13' r='3.5' fill='none' stroke='currentColor' strokeWidth='1.6' />
  </svg>
);

const LinkIcon = () => (
  <svg viewBox='0 0 24 24' width='20' height='20' aria-hidden='true'>
    <path
      d='M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
    />
  </svg>
);

const DiscordIcon = () => (
  <svg viewBox='0 0 24 24' width='20' height='20' aria-hidden='true'>
    <path
      d='M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.7 16.7a16.8 16.8 0 0 0 5 2.6l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11 0l.4.3a10.8 10.8 0 0 1-1.7.8l1.1 1.7a16.8 16.8 0 0 0 5-2.6c.4-4.3-.7-8.1-3-11.4ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z'
      fill='currentColor'
    />
  </svg>
);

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
  serverDescription,
  minecraftVersion,
  modLoaderLabel,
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
  const hasLinks = Boolean(homepageUrl || discordUrl);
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
            <span className='lp-dots' aria-hidden='true'>
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className={`lp-stack${newsOpen ? ' news' : ''}`}>
            <div className='lp-landing'>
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
                  </div>
                </div>
              </div>
              <div className='lp-lower'>
                <div className='lp-cell lp-status'>
                  <span className='lp-label'>서버</span>
                  <span className='lp-offline'>오프라인</span>
                  <span className='lp-vline' aria-hidden='true' />
                  <span className='lp-label'>모장 상태</span>
                  <span className='lp-ok' aria-hidden='true'>
                    •
                  </span>
                </div>
                <div className='lp-cell lp-center'>
                  <button
                    type='button'
                    className='lp-news-btn'
                    aria-label='공지사항 열기'
                    aria-expanded={newsOpen}
                    onClick={() => setNewsOpen(true)}
                  >
                    <svg viewBox='0 0 24 12' width='24' height='12' aria-hidden='true'>
                      <polyline points='2,10 12,2 22,10' fill='none' stroke='currentColor' strokeWidth='2' />
                    </svg>
                    <span>
                      공지사항
                      {hasNotice && <i className='lp-alert' aria-hidden='true' />}
                    </span>
                  </button>
                </div>
                <div className='lp-cell lp-play'>
                  <button type='button' className='lp-play-btn'>
                    플레이
                  </button>
                  <span className='lp-vline' aria-hidden='true' />
                  <span className='lp-label'>• {name}</span>
                </div>
              </div>
            </div>
            <div className='lp-news'>
              <div className='lp-news-head'>
                <div>
                  <strong>{name}</strong>
                  <span>{dateFormat.format(new Date())}</span>
                </div>
                <span>1 / 1</span>
              </div>
              <div className='lp-news-body'>{hasNotice ? notice : '공지사항 없음'}</div>
              <button
                type='button'
                className='lp-news-btn lp-news-close'
                aria-label='공지사항 닫기'
                aria-expanded={newsOpen}
                onClick={() => setNewsOpen(false)}
              >
                <svg viewBox='0 0 24 12' width='24' height='12' aria-hidden='true'>
                  <polyline points='2,2 12,10 22,2' fill='none' stroke='currentColor' strokeWidth='2' />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
      <p className='hint'>{serverDescription || `Minecraft ${minecraftVersion} (${modLoaderLabel})`}</p>
    </>
  );
}
