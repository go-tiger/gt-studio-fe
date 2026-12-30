'use client';

import { useState } from 'react';
import { sortedWorks, WORKS, type Work, type WorkKind } from '@/features/landing/data/works';

const PAGE = 4;
const GROUP = { key: 'yangtti', label: '양띵TV/가내수공업팀', note: '2019~2024' };
const LABEL: Record<WorkKind, string> = { launcher: 'LAUNCHER', server: 'SERVER' };
const SORTED: Record<WorkKind, Work[]> = { launcher: sortedWorks('launcher'), server: sortedWorks('server') };

function groupKey(kind: WorkKind, w: Work): string {
  if (kind === 'server' && w.client.includes('양띵TV')) return GROUP.key;
  return w.date.slice(0, 4);
}

function youtubeThumb(id: string, quality: 'maxresdefault' | 'hqdefault'): string {
  return `https://img.youtube.com/vi/${encodeURIComponent(id)}/${quality}.jpg`;
}

function Card({ kind, w }: { kind: WorkKind; w: Work }) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [quality, setQuality] = useState<'maxresdefault' | 'hqdefault' | null>('maxresdefault');
  const yt = w.youtubeId ? `https://www.youtube.com/watch?v=${encodeURIComponent(w.youtubeId)}` : '';
  const src = w.thumb && !thumbFailed ? w.thumb : w.youtubeId && quality ? youtubeThumb(w.youtubeId, quality) : '';
  function onImageError() {
    if (w.thumb && !thumbFailed) setThumbFailed(true);
    else setQuality(current => (current === 'maxresdefault' ? 'hqdefault' : null));
  }
  const inner = src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={w.title} width={640} height={360} loading='lazy' onError={onImageError} />
  ) : (
    <span className='ph'>
      <b>{LABEL[kind]}</b>이미지 준비 중
    </span>
  );
  const meta = [w.client, w.date].filter(Boolean).join(', ');
  const showGame = w.game && w.game !== '마인크래프트';

  return (
    <article className='card'>
      {yt ? (
        <a className='thumb' href={yt} aria-label={`${w.title} 영상 보기`}>
          {inner}
        </a>
      ) : (
        <div className='thumb'>{inner}</div>
      )}
      <div className='card-body'>
        <h3>
          {w.title}
          {w.subtitle && <small>{w.subtitle}</small>}
        </h3>
        <span className='meta'>{meta}</span>
        {(w.players || showGame) && (
          <div className='tags'>
            {w.players && <span className='g'>{w.players}</span>}
            {showGame && <span>{w.game}</span>}
          </div>
        )}
        {yt && (
          <a className='vlink' href={yt}>
            영상 보기
          </a>
        )}
      </div>
    </article>
  );
}

export default function Works() {
  const [kind, setKind] = useState<WorkKind>('launcher');
  const [year, setYear] = useState('all');
  const [all, setAll] = useState(false);

  const works = SORTED[kind];
  const years: string[] = [];
  for (const w of works) {
    const y = groupKey(kind, w);
    if (y && !years.includes(y)) years.push(y);
  }
  const rows = works.filter(w => year === 'all' || groupKey(kind, w) === year);
  const shown = all || year !== 'all' ? rows : rows.slice(0, PAGE);
  const moreHidden = year !== 'all' || rows.length <= PAGE;

  function selectKind(k: WorkKind) {
    setKind(k);
    setYear('all');
    setAll(false);
  }

  function onTabKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next: WorkKind = kind === 'launcher' ? 'server' : 'launcher';
    selectKind(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  function selectYear(y: string) {
    setYear(y);
    setAll(false);
  }

  return (
    <section className='sec work' id='works'>
      <div className='wrap'>
        <div className='work-top'>
          <div className='sec-head'>
            <span className='eyebrow'>작업물</span>
            <h2>지금까지 만든 것</h2>
            <p>
              지금까지 만든 커스텀 런처 <strong>{WORKS.launcher.length}</strong>개, 게임 서버{' '}
              <strong>{WORKS.server.length}</strong>개입니다.
            </p>
          </div>
          <div className='tabs' role='tablist' aria-label='작업 종류' onKeyDown={onTabKey}>
            {(['launcher', 'server'] as const).map(k => (
              <button
                key={k}
                type='button'
                className='tab'
                role='tab'
                id={`tab-${k}`}
                aria-selected={kind === k}
                tabIndex={kind === k ? 0 : -1}
                aria-controls='works-list'
                onClick={() => selectKind(k)}
              >
                {k === 'launcher' ? '커스텀 런처' : '게임 서버'}
                <span>{WORKS[k].length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className='years' aria-label='연도'>
          {['all', ...years].map(y => (
            <button key={y} type='button' className='chip' aria-pressed={y === year} onClick={() => selectYear(y)}>
              {y === 'all' ? (
                '전체'
              ) : y === GROUP.key ? (
                <>
                  {GROUP.label}
                  <small>{GROUP.note}</small>
                </>
              ) : (
                y
              )}
            </button>
          ))}
        </div>
        <div className='portfolio-grid' id='works-list' role='tabpanel' aria-labelledby={`tab-${kind}`}>
          {shown.length ? (
            shown.map((w, i) => <Card key={`${w.title}-${w.date}-${i}`} kind={kind} w={w} />)
          ) : (
            <p className='empty'>이 해에 등록된 작업이 없습니다.</p>
          )}
        </div>
        <div className='more' hidden={moreHidden}>
          <span>
            {all ? (
              <>
                전체 <strong>{rows.length}</strong>개를 보고 있습니다
              </>
            ) : (
              <>
                전체 <strong>{rows.length}</strong>개 중 {PAGE}개 표시
              </>
            )}
          </span>
          <button type='button' onClick={() => setAll(v => !v)}>
            {all ? '접기' : '전체 보기'}
          </button>
        </div>
      </div>
    </section>
  );
}
