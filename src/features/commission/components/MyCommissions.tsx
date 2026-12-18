'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type CommissionListItem, type CommissionStatus, listCommissions } from '@/features/commission/lib/commissions';
import { MiniProgress, StatusPill } from './CommissionStatus';
import MemberGate from '@/features/auth/components/MemberGate';

const NEXT_ACTION: Record<CommissionStatus, string> = {
  pending: '관리자가 확인하고 있습니다.',
  accepted: '모드 목록과 꾸미기를 작성해 주세요.',
  in_progress: '작업이 진행 중입니다.',
  payment_pending: '결제 안내를 확인해 주세요.',
  review: '완성본을 확인해 주세요.',
  completed: '완성되었습니다.',
};

function nextStep(item: CommissionListItem): { text: string; todo: boolean } {
  if (item.setupUnlocked && item.status !== 'accepted') {
    return { text: '승인된 수정 사항을 반영해 주세요.', todo: true };
  }
  if (item.status === 'accepted') {
    return item.setupSubmitted
      ? { text: '제출한 설정을 관리자가 확인하고 있습니다.', todo: false }
      : { text: NEXT_ACTION.accepted, todo: true };
  }
  if (item.status === 'review' || item.status === 'completed') {
    if (item.installersAvailable) return { text: '설치 파일을 받을 수 있어요.', todo: true };
    if (item.status === 'review') return { text: '설치 파일을 준비하고 있습니다.', todo: false };
  }
  return { text: NEXT_ACTION[item.status], todo: item.status === 'payment_pending' };
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

function relativeTime(iso: string): string {
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  const format = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });
  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return '방금';
}

type ListState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: CommissionListItem[] };

function Head({ showNew }: { showNew: boolean }) {
  return (
    <div className='page-head'>
      <div>
        <span className='eyebrow'>MY COMMISSIONS</span>
        <h1>내 의뢰</h1>
      </div>
      {showNew && (
        <Link className='btn btn-main' href='/commissions/new'>
          새 의뢰 접수
        </Link>
      )}
    </div>
  );
}

function CommissionList() {
  const [list, setList] = useState<ListState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    listCommissions().then(
      result => alive && setList(result.ok ? { status: 'ready', items: result.data } : { status: 'error' })
    );
    return () => {
      alive = false;
    };
  }, []);

  async function reload() {
    setList({ status: 'loading' });
    const result = await listCommissions();
    setList(result.ok ? { status: 'ready', items: result.data } : { status: 'error' });
  }

  if (list.status === 'loading') {
    return (
      <>
        <Head showNew />
        <section className='panel'>
          <h2>의뢰 목록을 불러오는 중</h2>
        </section>
      </>
    );
  }

  if (list.status === 'error') {
    return (
      <>
        <Head showNew />
        <section className='panel'>
          <p className='muted' role='alert'>
            의뢰 목록을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
          </p>
          <div className='actions-row'>
            <button className='btn btn-ghost' type='button' onClick={reload}>
              다시 시도
            </button>
          </div>
        </section>
      </>
    );
  }

  if (list.items.length === 0) {
    return (
      <>
        <Head showNew={false} />
        <section className='panel'>
          <h2>아직 의뢰가 없습니다</h2>
          <p className='muted'>새 의뢰를 접수해 보세요. 접수하면 Discord에 상담용 티켓이 만들어집니다.</p>
          <div className='actions-row'>
            <Link className='btn btn-main' href='/commissions/new'>
              새 의뢰 접수
            </Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Head showNew />
      <div className='req-grid'>
        {list.items.map(item => {
          const step = nextStep(item);
          return (
            <Link
              key={item.id}
              className={`req-card${step.todo ? ' todo' : ''}`}
              href={`/commissions/view?id=${item.id}`}
            >
              <span className='k'>{item.type.toUpperCase()}</span>
              <h3>{item.title || '이름 없는 의뢰'}</h3>
              <div className='pills'>
                <StatusPill status={item.status} />
                {item.role === 'co' && <span className='pill kind'>부 의뢰자</span>}
              </div>
              <p className='next'>{step.text}</p>
              <MiniProgress status={item.status} />
              <span className='meta'>마지막 업데이트 {relativeTime(item.updatedAt)}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}

export default function MyCommissions() {
  return <MemberGate head={<Head showNew={false} />}>{() => <CommissionList />}</MemberGate>;
}
