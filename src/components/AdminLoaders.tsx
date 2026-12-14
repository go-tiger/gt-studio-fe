'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LOADER_STATE_INFO, type LoaderModuleItem, type LoaderModuleState, listLoaderModules } from '@/lib/admin';
import { modLoaderLabel } from '@/lib/minecraft';
import AdminGate, { AdminOnly } from './AdminGate';
import AdminNav from './AdminNav';
import { StatusPill } from './CommissionStatus';

type Tab = LoaderModuleState | 'all';

const TABS: { value: Tab; label: string }[] = [
  { value: 'missing', label: '등록 필요' },
  { value: 'stale', label: '버전 바뀜' },
  { value: 'ready', label: '등록됨' },
  { value: 'all', label: '전체' },
];

type ListState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'forbidden' }
  | { status: 'ready'; items: LoaderModuleItem[] };

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

function Head() {
  return (
    <>
      <AdminNav />
      <div className='page-head'>
        <div>
          <span className='eyebrow'>ADMIN</span>
          <h1>로더 관리</h1>
        </div>
      </div>
    </>
  );
}

function LoaderList() {
  const [list, setList] = useState<ListState>({ status: 'loading' });
  const [tab, setTab] = useState<Tab>('all');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    listLoaderModules().then(result => {
      if (!alive) return;
      if (result.ok) setList({ status: 'ready', items: result.data });
      else setList({ status: result.code === 'FORBIDDEN' ? 'forbidden' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (list.status === 'forbidden') return <AdminOnly />;
  if (list.status === 'loading') {
    return (
      <section className='panel'>
        <h2>목록을 불러오는 중</h2>
      </section>
    );
  }
  if (list.status === 'error') {
    return (
      <section className='panel'>
        <p className='muted' role='alert'>
          목록을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
        </p>
        <div className='actions-row'>
          <button
            className='btn btn-ghost'
            type='button'
            onClick={() => {
              setList({ status: 'loading' });
              setAttempt(n => n + 1);
            }}
          >
            다시 시도
          </button>
        </div>
      </section>
    );
  }

  const count = (value: Tab) =>
    value === 'all' ? list.items.length : list.items.filter(item => item.state === value).length;
  const items = tab === 'all' ? list.items : list.items.filter(item => item.state === tab);

  return (
    <>
      <div className='tabs loader-tabs' role='tablist' aria-label='등록 상태'>
        {TABS.map(t => (
          <button
            key={t.value}
            type='button'
            className='tab'
            role='tab'
            aria-selected={tab === t.value}
            aria-controls='loader-list'
            onClick={() => setTab(t.value)}
          >
            {t.label}
            <span>{count(t.value)}</span>
          </button>
        ))}
      </div>
      <section className='panel' id='loader-list' role='tabpanel'>
        {items.length === 0 ? (
          <p className='muted'>등록할 의뢰가 없습니다.</p>
        ) : (
          <ul className='loader-list'>
            {items.map(item => (
              <li key={item.commissionId}>
                <Link className='loader-row' href={`/admin/loaders/view?id=${item.commissionId}`}>
                  <strong>{item.launcherName || '이름 없는 의뢰'}</strong>
                  <span className='muted'>
                    {modLoaderLabel(item.modLoader)} {item.loaderVersion}, MC {item.minecraftVersion}
                  </span>
                  <span className='pills'>
                    <StatusPill status={item.status} />
                    <span className={`pill ${LOADER_STATE_INFO[item.state].pill}`}>
                      {LOADER_STATE_INFO[item.state].label}
                    </span>
                  </span>
                  {item.submittedAt && (
                    <time className='muted' dateTime={item.submittedAt}>
                      {formatDateTime(item.submittedAt)} 제출
                    </time>
                  )}
                  {item.publishedAt ? (
                    <time className='muted' dateTime={item.publishedAt}>
                      {formatDateTime(item.publishedAt)} 반영
                    </time>
                  ) : (
                    <span className='muted'>반영 전</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function AdminLoaders() {
  return (
    <AdminGate head={<Head />}>
      {() => (
        <>
          <Head />
          <LoaderList />
        </>
      )}
    </AdminGate>
  );
}
