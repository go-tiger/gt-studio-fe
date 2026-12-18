'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  type AdminCommissionItem,
  type AdminCommissionList,
  COMMISSION_ATTENTION_LABELS,
  listAdminCommissions,
} from '@/features/admin/lib/admin';
import {
  COMMISSION_STATUS_INFO,
  COMMISSION_STATUSES,
  type CommissionStatus,
} from '@/features/commission/lib/commissions';
import AdminGate, { AdminOnly } from '@/features/auth/components/AdminGate';
import AdminNav from './AdminNav';
import { StatusPill } from '@/features/commission/components/CommissionStatus';

const QUERY_MAX = 50;
const won = new Intl.NumberFormat('ko-KR');

type ListState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'forbidden' }
  | { status: 'ready'; list: AdminCommissionList };

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

function parseStatus(value: string | null): CommissionStatus | undefined {
  return COMMISSION_STATUSES.find(status => status === value);
}

function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 1 ? page : 1;
}

function Head() {
  return (
    <>
      <AdminNav />
      <div className='page-head'>
        <div>
          <span className='eyebrow'>ADMIN</span>
          <h1>의뢰 관리</h1>
        </div>
      </div>
    </>
  );
}

function getBadges(item: AdminCommissionItem): { action: string[]; info: string[] } {
  const action = item.attention.map(reason => COMMISSION_ATTENTION_LABELS[reason]);
  const info: string[] = [];
  const isLauncher = item.launcherName !== '';
  if (isLauncher && !item.setupSubmittedAt) info.push('설정 미제출');
  if (item.hasUnsubmittedChanges) info.push('미제출 변경');
  return { action, info };
}

function Badges({ action, info }: { action: string[]; info: string[] }) {
  if (action.length === 0 && info.length === 0) return null;
  return (
    <span className='admin-badges'>
      {action.map(label => (
        <span key={label} className='pill pay attn'>
          {label}
        </span>
      ))}
      {info.map(label => (
        <span key={label} className='muted admin-info'>
          {label}
        </span>
      ))}
    </span>
  );
}

function CommissionList() {
  const router = useRouter();
  const params = useSearchParams();
  const status = parseStatus(params.get('status'));
  const q = (params.get('q') ?? '').slice(0, QUERY_MAX);
  const attention = params.get('attention') === '1';
  const page = parsePage(params.get('page'));
  const [text, setText] = useState(q);
  const [list, setList] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  function go(next: { status?: CommissionStatus; q?: string; attention?: boolean; page?: number }) {
    const search = new URLSearchParams();
    if (next.status) search.set('status', next.status);
    if (next.q) search.set('q', next.q);
    if (next.attention) search.set('attention', '1');
    if (next.page && next.page > 1) search.set('page', String(next.page));
    const query = search.toString();
    router.replace(`/admin/commissions${query ? `?${query}` : ''}`, { scroll: false });
  }

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === q) return;
    const timer = setTimeout(() => go({ status, q: trimmed, attention }), 300);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    let alive = true;
    listAdminCommissions({ status, q: q || undefined, attention, page }).then(result => {
      if (!alive) return;
      if (result.ok) setList({ status: 'ready', list: result.data });
      else setList({ status: result.code === 'FORBIDDEN' ? 'forbidden' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [status, q, attention, page, attempt]);

  if (list.status === 'forbidden') return <AdminOnly />;

  const data = list.status === 'ready' ? list.list : null;
  const counts = data?.counts;
  const all = counts ? Object.values(counts).reduce((sum, n) => sum + n, 0) : null;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className='admin-filter'>
        <button
          type='button'
          className='attn-chip'
          aria-pressed={attention}
          onClick={() => go({ status, q, attention: !attention })}
        >
          처리 필요
          {data && <span>{data.attentionCount}</span>}
        </button>
        <div className='tabs admin-status-tabs' role='tablist' aria-label='의뢰 상태'>
          <button
            type='button'
            className='tab'
            role='tab'
            aria-selected={!status}
            aria-controls='commission-list'
            onClick={() => go({ q, attention })}
          >
            전체
            {all !== null && <span>{all}</span>}
          </button>
          {COMMISSION_STATUSES.map(s => (
            <button
              key={s}
              type='button'
              className='tab'
              role='tab'
              aria-selected={status === s}
              aria-controls='commission-list'
              onClick={() => go({ status: s, q, attention })}
            >
              {COMMISSION_STATUS_INFO[s].label}
              {counts && <span>{counts[s]}</span>}
            </button>
          ))}
        </div>
        <input
          className='input admin-search'
          type='search'
          placeholder='런처 이름, 의뢰자, 의뢰 번호'
          aria-label='의뢰 검색'
          maxLength={QUERY_MAX}
          value={text}
          onChange={event => setText(event.target.value)}
        />
      </div>
      <section className='panel' id='commission-list' role='tabpanel'>
        {list.status === 'loading' && <p className='muted'>목록을 불러오는 중</p>}
        {list.status === 'error' && (
          <>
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
          </>
        )}
        {data && data.items.length === 0 && (
          <p className='muted'>{attention ? '처리할 의뢰가 없습니다.' : '의뢰가 없습니다.'}</p>
        )}
        {data && data.items.length > 0 && (
          <ul className='admin-list'>
            {data.items.map(item => {
              const badges = getBadges(item);
              return (
                <li key={item.id}>
                  <Link
                    className={`admin-row${badges.action.length > 0 ? ' attn' : ''}`}
                    href={`/admin/commissions/view?id=${item.id}`}
                  >
                    <span className='admin-row-main'>
                      <span className='admin-row-title'>
                        <span className='muted'>#{item.id.padStart(3, '0')}</span>
                        <strong>{item.launcherName || '이름 없는 의뢰'}</strong>
                        <StatusPill status={item.status} />
                      </span>
                      <Badges {...badges} />
                    </span>
                    <span className='admin-person'>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className='avatar-sm' src={item.requesterAvatarUrl} alt='' width={24} height={24} />
                      {item.requesterName}
                    </span>
                    <span className='admin-price'>{item.price === null ? '미정' : `${won.format(item.price)}원`}</span>
                    <time className='muted admin-date' dateTime={item.createdAt}>
                      {formatDate(item.createdAt)}
                    </time>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {data && pages > 1 && (
          <div className='actions-row admin-pager'>
            <button
              className='btn btn-ghost sm'
              type='button'
              disabled={page <= 1}
              onClick={() => go({ status, q, attention, page: page - 1 })}
            >
              이전
            </button>
            <span className='muted confirm-text'>
              {page} / {pages}
            </span>
            <button
              className='btn btn-ghost sm'
              type='button'
              disabled={page >= pages}
              onClick={() => go({ status, q, attention, page: page + 1 })}
            >
              다음
            </button>
          </div>
        )}
      </section>
    </>
  );
}

export default function AdminCommissions() {
  return (
    <AdminGate head={<Head />}>
      {() => (
        <>
          <Head />
          <CommissionList />
        </>
      )}
    </AdminGate>
  );
}
