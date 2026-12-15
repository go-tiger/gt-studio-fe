'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useState } from 'react';
import {
  type AdminChangeRequest,
  approveChangeRequest,
  listChangeRequests,
  rejectChangeRequest,
} from '@/features/admin/lib/admin';
import { CHANGE_REQUEST_STATUS_INFO, type ChangeRequestStatus } from '@/features/commission/lib/commissions';
import AdminGate, { AdminOnly } from '@/features/auth/components/AdminGate';
import { formatDateTime } from '@/shared/lib/format';
import AdminNav from './AdminNav';
import { StatusPill } from '@/features/commission/components/CommissionStatus';

const REASON_MAX = 500;

const TABS: { value: ChangeRequestStatus; label: string; empty: string }[] = [
  { value: 'pending', label: '처리 필요', empty: '처리할 수정 요청이 없습니다.' },
  { value: 'approved', label: '승인됨', empty: '승인된 요청이 없습니다.' },
  { value: 'rejected', label: '거절됨', empty: '거절된 요청이 없습니다.' },
  { value: 'done', label: '반영됨', empty: '반영된 요청이 없습니다.' },
];

type ListState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'forbidden' }
  | { status: 'ready'; items: AdminChangeRequest[] };

function Head() {
  return (
    <>
      <AdminNav />
      <div className='page-head'>
        <div>
          <span className='eyebrow'>ADMIN</span>
          <h1>수정 요청</h1>
        </div>
      </div>
    </>
  );
}

function RequestCard({ item, onChange }: { item: AdminChangeRequest; onChange: (next: AdminChangeRequest) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const info = CHANGE_REQUEST_STATUS_INFO[item.status];
  const canAct = item.status === 'pending' || item.status === 'approved';

  const fail = (code: string, message?: string) =>
    setError(
      code === 'CHANGE_REQUEST_NOT_PENDING'
        ? '이미 처리된 요청입니다. 목록을 새로 고쳐 주세요.'
        : (message ?? '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
    );

  const approve = async () => {
    setBusy(true);
    setError(null);
    const result = await approveChangeRequest(item.id);
    setBusy(false);
    if (result.ok) onChange(result.data);
    else fail(result.code, result.message);
  };

  const reject = async (event: FormEvent) => {
    event.preventDefault();
    const text = reason.trim();
    if (!text) {
      setError('거절 사유를 적어 주세요.');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await rejectChangeRequest(item.id, text);
    setBusy(false);
    if (result.ok) onChange(result.data);
    else fail(result.code, result.message);
  };

  return (
    <li className='request-card'>
      <div className='request-head'>
        <Link href={`/commissions/view?id=${item.commissionId}`}>
          <strong>{item.launcherName || '이름 없는 의뢰'}</strong>
        </Link>
        <span className='pills'>
          <StatusPill status={item.commissionStatus} />
          <span className={`pill ${info.pill}`}>{info.label}</span>
        </span>
      </div>
      <p className='request-meta muted'>
        {item.requesterName}, <time dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
        {item.resolvedAt && item.resolvedByName && (
          <>
            {' '}
            (처리: {item.resolvedByName}, <time dateTime={item.resolvedAt}>{formatDateTime(item.resolvedAt)}</time>)
          </>
        )}
      </p>
      <p className='change-message'>{item.message}</p>
      {item.rejectReason && <p className='muted'>거절 사유: {item.rejectReason}</p>}
      {canAct && !rejecting && (
        <div className='actions-row'>
          {item.status === 'pending' && (
            <button className='btn btn-main' type='button' disabled={busy} onClick={approve}>
              {busy ? '처리 중' : '승인'}
            </button>
          )}
          <button className='btn btn-ghost' type='button' disabled={busy} onClick={() => setRejecting(true)}>
            {item.status === 'pending' ? '거절' : '승인 취소(거절)'}
          </button>
        </div>
      )}
      {canAct && rejecting && (
        <form className='request-reject' onSubmit={reject}>
          <label htmlFor={`reason-${item.id}`}>거절 사유</label>
          <textarea
            id={`reason-${item.id}`}
            rows={3}
            maxLength={REASON_MAX}
            value={reason}
            onChange={event => setReason(event.target.value)}
          />
          <span className='hint'>{REASON_MAX - reason.length}자 남음</span>
          <div className='actions-row'>
            <button className='btn btn-main' type='submit' disabled={busy}>
              {busy ? '처리 중' : '거절하기'}
            </button>
            <button
              className='btn btn-ghost'
              type='button'
              disabled={busy}
              onClick={() => {
                setRejecting(false);
                setError(null);
              }}
            >
              취소
            </button>
          </div>
        </form>
      )}
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
    </li>
  );
}

function RequestList() {
  const [tab, setTab] = useState<ChangeRequestStatus>('pending');
  const [list, setList] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    listChangeRequests(tab).then(result => {
      if (!alive) return;
      if (result.ok) setList({ status: 'ready', items: result.data });
      else setList({ status: result.code === 'FORBIDDEN' ? 'forbidden' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [tab, attempt]);

  if (list.status === 'forbidden') return <AdminOnly />;

  const current = TABS.find(t => t.value === tab) ?? TABS[0];

  const replace = (next: AdminChangeRequest) =>
    setList(prev =>
      prev.status === 'ready'
        ? {
            status: 'ready',
            items:
              next.status === tab
                ? prev.items.map(item => (item.id === next.id ? next : item))
                : prev.items.filter(item => item.id !== next.id),
          }
        : prev
    );

  let body;
  if (list.status === 'loading') body = <p className='muted'>목록을 불러오는 중</p>;
  else if (list.status === 'error') {
    body = (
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
    );
  } else if (list.items.length === 0) body = <p className='muted'>{current.empty}</p>;
  else {
    body = (
      <ul className='request-list'>
        {list.items.map(item => (
          <RequestCard key={item.id} item={item} onChange={replace} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <div className='tabs loader-tabs' role='tablist' aria-label='요청 상태'>
        {TABS.map(t => (
          <button
            key={t.value}
            type='button'
            className='tab'
            role='tab'
            aria-selected={tab === t.value}
            aria-controls='request-list'
            onClick={() => {
              if (t.value === tab) return;
              setList({ status: 'loading' });
              setTab(t.value);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <section className='panel' id='request-list' role='tabpanel'>
        {body}
      </section>
    </>
  );
}

export default function AdminRequests() {
  return (
    <AdminGate head={<Head />}>
      {() => (
        <>
          <Head />
          <RequestList />
        </>
      )}
    </AdminGate>
  );
}
