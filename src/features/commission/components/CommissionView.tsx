'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import {
  COMMISSION_STATUS_INFO,
  COMMISSION_STATUSES,
  type CommissionDetail,
  type CommissionErrorCode,
  type CommissionStatus,
  type CoRequesterRequest,
  type InstallerPlatform,
  CHANGE_REQUEST_MESSAGE_MAX,
  type ChangeRequest,
  CHANGE_REQUEST_STATUS_INFO,
  cancelChangeRequest,
  getCommission,
  requestCoRequester,
  sendChangeRequest,
} from '@/features/commission/lib/commissions';
import { eventText } from '@/features/commission/lib/events';
import { modLoaderLabel } from '@/shared/lib/minecraft';
import { StatusPill } from './CommissionStatus';
import { TicketButton } from './TicketButton';
import DistributionPanel from './DistributionPanel';
import InstallerDownloads, { detectPlatform } from './InstallerDownloads';
import MemberGate from '@/features/auth/components/MemberGate';
import { formatDateTime as formatFullDateTime } from '@/shared/lib/format';

const CALLOUT: Record<CommissionStatus, { title: string; body: string }> = {
  pending: {
    title: '관리자가 확인하고 있습니다',
    body: '수락되면 알려 드립니다. 그동안 상담은 Discord 티켓에서 이어집니다.',
  },
  accepted: {
    title: '설정을 작성해 주세요',
    body: '모드 목록과 꾸미기를 채워 주시면 작업을 시작합니다. 아직 정해지지 않은 항목은 비워 두고 상담에서 함께 정해도 됩니다.',
  },
  in_progress: {
    title: '작업이 진행 중입니다',
    body: '진행 상황은 이 화면의 진행 기록에 쌓이고, 상담은 Discord 티켓에서 이어집니다.',
  },
  payment_pending: { title: '결제를 진행해 주세요', body: '이 의뢰의 Discord 티켓에서 결제 방법을 안내드립니다.' },
  review: { title: '완성본을 확인해 주세요', body: '상담 티켓에서 완성본을 확인하고 의견을 남겨 주세요.' },
  completed: { title: '런처가 완성되었습니다', body: '설치 파일과 사용 방법은 상담 티켓에서 안내드립니다.' },
};

const SUBMITTED_CALLOUT = {
  title: '설정을 제출했습니다',
  body: '관리자가 확인하면 작업이 시작됩니다. 그 전까지 고칠 수 있습니다.',
};

const LOCK_MESSAGE = '작업이 시작되어 설정을 바꿀 수 없습니다. 바꾸고 싶은 내용은 수정 요청으로 보내 주세요.';
const DONE_LOCK_MESSAGE = '작업이 끝나 설정이 잠겨 있습니다. 변경이 필요하면 수정 요청으로 보내 주세요.';

const REQUEST_ERRORS: Partial<Record<CommissionErrorCode, string>> = {
  ALREADY_REQUESTED: '이미 요청했거나 의뢰자로 등록된 사용자입니다.',
  TOO_MANY_REQUESTS: '확인을 기다리는 요청이 너무 많습니다. 관리자가 확인한 뒤 다시 요청해 주세요.',
  INVALID: 'Discord 사용자 이름을 확인해 주세요.',
  OWNER_ONLY: '부 의뢰자는 의뢰자 추가를 요청할 수 없습니다.',
};

const UNLOCKED_CALLOUT = {
  title: '수정 요청이 승인되었습니다',
  body: '설정을 고친 뒤 다시 제출하면 런처에 반영됩니다.',
};

const CHANGE_ERRORS: Partial<Record<CommissionErrorCode, string>> = {
  CHANGE_REQUEST_NOT_ALLOWED: '지금은 수정 요청을 보낼 수 없습니다.',
  CHANGE_REQUEST_OPEN: '처리 중인 수정 요청이 있습니다.',
  CHANGE_REQUEST_NOT_PENDING: '이미 처리된 요청입니다.',
  INVALID: '바꿀 내용을 1000자 안으로 적어 주세요.',
  OWNER_ONLY: '직접 보낸 요청이나 정 의뢰자만 취소할 수 있습니다.',
};

const won = new Intl.NumberFormat('ko-KR');

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .formatToParts(new Date(iso))
    .filter(part => part.type !== 'literal')
    .map(part => part.value)
    .join('/');
}

function stepClass(index: number, current: number): string {
  if (current === COMMISSION_STATUSES.length - 1 || index < current) return 'done';
  return index === current ? 'now' : '';
}

function BackHead({ title }: { title?: string }) {
  return (
    <div className='page-head'>
      <div>
        <Link className='back-light' href='/commissions'>
          ← 내 의뢰
        </Link>
        <h1>{title ?? '의뢰 상세'}</h1>
      </div>
    </div>
  );
}

function CoRequesterPanel({ detail }: { detail: CommissionDetail }) {
  const [username, setUsername] = useState('');
  const [requests, setRequests] = useState<CoRequesterRequest[]>(detail.coRequesterRequests);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const pending = requests.filter(request => request.status === 'pending');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim()) {
      setError('Discord 사용자 이름을 입력해 주세요.');
      return;
    }
    setSending(true);
    setError(null);
    const result = await requestCoRequester(detail.id, username);
    setSending(false);
    if (result.ok) {
      setRequests(result.data);
      setUsername('');
      return;
    }
    setError(REQUEST_ERRORS[result.code] ?? '요청을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  return (
    <section className='panel'>
      <h2>의뢰자</h2>
      <dl className='kv'>
        <dt>정 의뢰자</dt>
        <dd>{detail.requester.name}</dd>
        <dt>부 의뢰자</dt>
        <dd>
          {detail.coRequesters.length === 0 ? (
            '없음'
          ) : (
            <ul className='member-list'>
              {detail.coRequesters.map(member => (
                <li key={member.id}>{member.name}</li>
              ))}
            </ul>
          )}
        </dd>
      </dl>
      <p className='muted'>
        정 의뢰자가 요청하면 관리자가 부 의뢰자를 추가합니다. 부 의뢰자는 결제 확인, 의뢰자 추가, 취소를 할 수 없습니다.
        모든 의뢰자는 GT Studio Discord 서버에 참여해야 합니다.
      </p>
      {detail.role === 'owner' ? (
        <form className='request-form' onSubmit={handleSubmit} noValidate>
          <div className='field'>
            <label htmlFor='co-username'>Discord 사용자 이름</label>
            <input
              name='co-username'
              className='input'
              id='co-username'
              value={username}
              onChange={event => setUsername(event.target.value)}
              autoComplete='off'
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'co-username-err' : undefined}
            />
            {error && (
              <span className='err' id='co-username-err' role='alert'>
                {error}
              </span>
            )}
          </div>
          <button className='btn btn-ghost' type='submit' disabled={sending}>
            {sending ? '요청 보내는 중' : '의뢰자 추가 요청'}
          </button>
          {pending.length > 0 && (
            <ul className='member-list muted'>
              {pending.map(request => (
                <li key={request.discordUsername}>{request.discordUsername}, 관리자 확인 중</li>
              ))}
            </ul>
          )}
        </form>
      ) : (
        <p className='muted'>부 의뢰자는 의뢰자 추가를 요청할 수 없습니다.</p>
      )}
    </section>
  );
}

function ChangeRequestForm({
  id,
  onSent,
  onClose,
}: {
  id: string;
  onSent: (requests: ChangeRequest[]) => void;
  onClose: () => void;
}) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text) {
      setError('바꿀 내용을 적어 주세요.');
      return;
    }
    setSending(true);
    setError('');
    const result = await sendChangeRequest(id, text);
    setSending(false);
    if (result.ok) onSent(result.data);
    else setError(CHANGE_ERRORS[result.code] ?? '보내지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  return (
    <form className='request-form' onSubmit={handleSubmit} noValidate>
      <div className='field'>
        <label htmlFor='change-message'>바꿀 내용</label>
        <textarea
          autoComplete='off'
          name='change-message'
          className='textarea'
          id='change-message'
          rows={5}
          maxLength={CHANGE_REQUEST_MESSAGE_MAX}
          value={message}
          onChange={event => setMessage(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby='change-message-count'
        />
        <span className='hint' id='change-message-count'>
          {CHANGE_REQUEST_MESSAGE_MAX - message.length}자 남음
        </span>
      </div>
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
      <div className='actions-row'>
        <button className='btn btn-main' type='submit' disabled={sending}>
          {sending ? '보내는 중' : '보내기'}
        </button>
        <button className='btn btn-ghost' type='button' onClick={onClose} disabled={sending}>
          취소
        </button>
      </div>
    </form>
  );
}

function ChangeRequestItem({
  id,
  request,
  onChange,
}: {
  id: string;
  request: ChangeRequest;
  onChange: (requests: ChangeRequest[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const info = CHANGE_REQUEST_STATUS_INFO[request.status];
  const long = request.message.split('\n').length > 3 || request.message.length > 180;

  async function handleCancel() {
    setBusy(true);
    setError('');
    const result = await cancelChangeRequest(id, request.id);
    setBusy(false);
    setConfirming(false);
    if (result.ok) onChange(result.data);
    else setError(CHANGE_ERRORS[result.code] ?? '취소하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  return (
    <li>
      <div className='change-meta'>
        <span className={`pill ${info.pill}`}>{info.label}</span>
        <span>{request.requesterName}</span>
        <time className='muted' dateTime={request.createdAt}>
          {formatDateTime(request.createdAt)}
        </time>
      </div>
      <p className={`change-message${long && !expanded ? ' clamp' : ''}`}>{request.message}</p>
      {long && (
        <button className='link-btn' type='button' onClick={() => setExpanded(v => !v)} aria-expanded={expanded}>
          {expanded ? '접기' : '더 보기'}
        </button>
      )}
      {request.status === 'rejected' && request.rejectReason && (
        <p className='muted'>거절 사유: {request.rejectReason}</p>
      )}
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
      {request.status === 'pending' && request.canCancel && (
        <div className='actions-row'>
          {confirming ? (
            <>
              <span className='muted confirm-text'>취소할까요?</span>
              <button className='btn btn-main sm' type='button' onClick={handleCancel} disabled={busy}>
                확인
              </button>
              <button className='btn btn-ghost sm' type='button' onClick={() => setConfirming(false)} disabled={busy}>
                아니오
              </button>
            </>
          ) : (
            <button className='btn btn-ghost sm' type='button' onClick={() => setConfirming(true)}>
              요청 취소
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function Detail({ detail: initial }: { detail: CommissionDetail }) {
  const [detail, setDetail] = useState(initial);
  const [requestOpen, setRequestOpen] = useState(false);
  const [installersOpen, setInstallersOpen] = useState(false);
  const [device, setDevice] = useState<InstallerPlatform | null>(null);

  function updateRequests(changeRequests: ChangeRequest[]) {
    const open = changeRequests.some(r => r.status === 'pending' || r.status === 'approved');
    setDetail(prev => ({ ...prev, changeRequests, canRequestChange: !open }));
    getCommission(detail.id).then(result => result.ok && setDetail(result.data));
  }

  const current = COMMISSION_STATUSES.indexOf(detail.status);
  const launcher = detail.launcher;
  const summary = detail.setupSummary;
  const submitted = Boolean(summary?.submittedAt);
  const accepted = detail.status === 'accepted';
  const unlocked = detail.setupUnlocked && !accepted;
  const callout = unlocked ? UNLOCKED_CALLOUT : accepted && submitted ? SUBMITTED_CALLOUT : CALLOUT[detail.status];
  const title = launcher?.launcherName || '이름 없는 의뢰';
  const locked = current > COMMISSION_STATUSES.indexOf('accepted') && !unlocked;
  const canEdit = accepted || unlocked;
  const showRequestButton = locked && detail.canRequestChange && !requestOpen;
  const installerStage = detail.status === 'review' || detail.status === 'completed';
  const showInstallerButton = detail.installersAvailable && !installersOpen;

  function openInstallers() {
    setDevice(detectPlatform());
    setInstallersOpen(true);
  }
  const lockMessage = detail.status === 'completed' ? DONE_LOCK_MESSAGE : LOCK_MESSAGE;
  const blank =
    !summary || (!submitted && accepted && !summary.items.mod && !summary.items.shader && !summary.decorFilled);
  const count = (n: number) => (blank ? '작성 전' : `${n}개`);
  const events = [...detail.events].reverse();

  return (
    <>
      <div className='page-head'>
        <div>
          <Link className='back-light' href='/commissions'>
            ← 내 의뢰
          </Link>
          <h1>{title}</h1>
        </div>
        <div className='pills'>
          <span className='pill kind'>커스텀 런처</span>
          <StatusPill status={detail.status} />
        </div>
      </div>
      <ol className='stepper boxed' aria-label='의뢰 진행 상태'>
        {COMMISSION_STATUSES.map((status, index) => (
          <li
            key={status}
            className={stepClass(index, current)}
            data-n={index + 1}
            aria-current={index === current ? 'step' : undefined}
          >
            <span className='step-box'>
              <span className='step-n'>{index + 1}</span>
              {COMMISSION_STATUS_INFO[status].label}
            </span>
          </li>
        ))}
      </ol>
      <div className='detail'>
        <div className='col'>
          <section className={`panel callout${detail.status === 'payment_pending' ? ' warn' : ''}`}>
            <h2>{callout.title}</h2>
            <p className='muted'>{callout.body}</p>
            {installerStage && !detail.installersAvailable && (
              <p className='muted'>설치 파일을 준비하고 있습니다. 올라오면 티켓으로 알려 드립니다.</p>
            )}
            {(canEdit || detail.ticketUrl || showRequestButton || showInstallerButton) && (
              <div className='actions-row'>
                {showInstallerButton && (
                  <button className='btn btn-main' type='button' onClick={openInstallers}>
                    설치 파일 받기
                  </button>
                )}
                {canEdit && (
                  <Link className='btn btn-main' href={`/commissions/setup?id=${encodeURIComponent(detail.id)}&step=1`}>
                    {submitted || unlocked ? '설정 고치기' : '설정 작성하기'}
                  </Link>
                )}
                {detail.ticketUrl && <TicketButton url={detail.ticketUrl} />}
                {showRequestButton && (
                  <button className='btn btn-ghost' type='button' onClick={() => setRequestOpen(true)}>
                    수정 요청 보내기
                  </button>
                )}
              </div>
            )}
            {installersOpen && <InstallerDownloads id={detail.id} installers={detail.installers} device={device} />}
            {requestOpen && (
              <ChangeRequestForm
                id={detail.id}
                onSent={requests => {
                  updateRequests(requests);
                  setRequestOpen(false);
                }}
                onClose={() => setRequestOpen(false)}
              />
            )}
          </section>
          <section className='panel'>
            <div className='panel-head'>
              <h2>설정 요약</h2>
              {locked && <span className='pill lock'>잠김</span>}
            </div>
            <dl className='kv'>
              <dt>마인크래프트</dt>
              <dd>{launcher?.minecraftVersion || '작성 전'}</dd>
              <dt>로더</dt>
              <dd>{launcher ? `${modLoaderLabel(launcher.modLoader)} ${launcher.loaderVersion}` : '작성 전'}</dd>
              <dt>모드</dt>
              <dd>{count(summary?.items.mod ?? 0)}</dd>
              <dt>쉐이더</dt>
              <dd>{count(summary?.items.shader ?? 0)}</dd>
              <dt>꾸미기</dt>
              <dd>{summary?.decorFilled ? '등록됨' : '작성 전'}</dd>
            </dl>
            {locked && <p className='muted'>{lockMessage}</p>}
            {detail.status === 'pending' && <p className='muted'>의뢰가 수락된 뒤에 작성할 수 있습니다.</p>}
          </section>
          {summary && summary.submittedAt && (
            <DistributionPanel
              build={summary.distroBuild}
              hasUnsubmittedChanges={summary.hasUnsubmittedChanges}
              editHref={canEdit ? `/commissions/setup?id=${encodeURIComponent(detail.id)}&step=5` : undefined}
            />
          )}
          {detail.changeRequests.length > 0 && (
            <section className='panel'>
              <h2>수정 요청</h2>
              <ul className='change-list'>
                {detail.changeRequests.map(request => (
                  <ChangeRequestItem key={request.id} id={detail.id} request={request} onChange={updateRequests} />
                ))}
              </ul>
            </section>
          )}
          <section className='panel'>
            <h2>진행 기록</h2>
            <ol className='timeline timeline-datetime'>
              {events.map((event, index) => (
                <li key={`${event.createdAt}-${index}`}>
                  <time dateTime={event.createdAt}>{formatFullDateTime(event.createdAt)}</time>
                  <span>{eventText(event)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className='col'>
          <section className='panel'>
            <h2>1대1 상담</h2>
            <p className='muted'>이 의뢰 전용 Discord 티켓에서 상담합니다. 의뢰자와 관리자만 볼 수 있습니다.</p>
            {detail.ticketUrl ? (
              <TicketButton url={detail.ticketUrl} />
            ) : (
              <p className='muted'>
                상담 티켓이 아직 만들어지지 않았습니다. 잠시 뒤에도 보이지 않으면 관리자에게 알려 주세요.
              </p>
            )}
          </section>
          <CoRequesterPanel detail={detail} />
          <section className='panel'>
            <h2>의뢰 정보</h2>
            <dl className='kv'>
              <dt>의뢰 종류</dt>
              <dd>커스텀 런처</dd>
              <dt>접수일</dt>
              <dd>{formatDate(detail.createdAt)}</dd>
              <dt>의뢰 번호</dt>
              <dd>#{detail.id.padStart(3, '0')}</dd>
              <dt>금액</dt>
              <dd>{detail.price === null ? '상담 후 정해집니다' : `${won.format(detail.price)}원`}</dd>
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}

type ViewState =
  { status: 'loading' } | { status: 'not_found' } | { status: 'error' } | { status: 'ready'; detail: CommissionDetail };

function CommissionLoader({ id }: { id: string }) {
  const [view, setView] = useState<ViewState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    getCommission(id).then(result => {
      if (!alive) return;
      if (result.ok) setView({ status: 'ready', detail: result.data });
      else setView({ status: result.code === 'NOT_FOUND' || result.code === 'INVALID' ? 'not_found' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  if (view.status === 'ready') return <Detail detail={view.detail} />;

  return (
    <>
      <BackHead />
      <section className='panel'>
        {view.status === 'loading' && <h2>의뢰를 불러오는 중</h2>}
        {view.status === 'not_found' && <NotFoundBody />}
        {view.status === 'error' && (
          <>
            <p className='muted' role='alert'>
              의뢰를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
            </p>
            <div className='actions-row'>
              <button
                className='btn btn-ghost'
                type='button'
                onClick={() => {
                  setView({ status: 'loading' });
                  setAttempt(n => n + 1);
                }}
              >
                다시 시도
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function NotFoundBody() {
  return (
    <>
      <h2>의뢰를 찾을 수 없습니다.</h2>
      <div className='actions-row'>
        <Link className='btn btn-main' href='/commissions'>
          내 의뢰
        </Link>
      </div>
    </>
  );
}

export default function CommissionView() {
  const id = useSearchParams().get('id') ?? '';

  return (
    <MemberGate head={<BackHead />}>
      {() =>
        /^[1-9]\d{0,17}$/.test(id) ? (
          <CommissionLoader key={id} id={id} />
        ) : (
          <>
            <BackHead />
            <section className='panel'>
              <NotFoundBody />
            </section>
          </>
        )
      }
    </MemberGate>
  );
}
