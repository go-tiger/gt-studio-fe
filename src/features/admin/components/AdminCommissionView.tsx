'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import {
  type AdminCommissionDetail,
  adminFileDownloadUrl,
  COMMISSION_ATTENTION_TASKS,
  changeCommissionStatus,
  confirmPayment,
  getAdminCommission,
  reopenTicket,
  setCommissionPrice,
} from '@/features/admin/lib/admin';
import {
  type ApiResult,
  CHANGE_REQUEST_STATUS_INFO,
  COMMISSION_STATUS_INFO,
  type CommissionStatus,
} from '@/features/commission/lib/commissions';
import { eventText } from '@/features/commission/lib/events';
import { modLoaderLabel } from '@/shared/lib/minecraft';
import { backgroundSrc, type LauncherSetup, logoImageUrl } from '@/features/setup/lib/setup';
import AdminGate, { AdminOnly } from '@/features/auth/components/AdminGate';
import AdminInstallerPanel from './AdminInstallerPanel';
import { formatDateTime } from '@/shared/lib/format';
import AdminNav from './AdminNav';
import { TicketButton } from '@/features/commission/components/TicketButton';
import { StatusPill } from '@/features/commission/components/CommissionStatus';
import AdminDistroPanel, { DISTRO_NAME_HINT, DISTRO_NAME_PATTERN } from './AdminDistroPanel';
import AdminLauncherPanel from './AdminLauncherPanel';
import { LINK_TAG } from '@/features/setup/lib/link-status';

const PRICE_MAX = 2_147_483_647;
const won = new Intl.NumberFormat('ko-KR');

const KIND_LABEL = { mod: '모드', shader: '쉐이더', resourcepack: '리소스팩' } as const;
const REQUIREMENT_LABEL = { required: '필수', optional_on: '선택(켜짐)', optional_off: '선택(꺼짐)' } as const;

type ViewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'forbidden' }
  | { status: 'not_found' }
  | { status: 'ready'; detail: AdminCommissionDetail };

type Pending = { kind: 'status'; status: CommissionStatus } | { kind: 'payment' } | null;

function formatSize(bytes: number | null): string {
  if (bytes === null) return '크기 모름';
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

function Head({ detail }: { detail?: AdminCommissionDetail }) {
  return (
    <>
      <AdminNav />
      <div className='page-head'>
        <div>
          <Link className='back-light' href='/admin/commissions'>
            ← 의뢰 관리
          </Link>
          <h1>{detail ? detail.launcher?.launcherName || '이름 없는 의뢰' : '의뢰'}</h1>
          {detail && (
            <p className='muted admin-person'>
              #{detail.id.padStart(3, '0')}, {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className='avatar-sm' src={detail.requester.avatarUrl} alt='' width={24} height={24} />
              {detail.requester.name}
            </p>
          )}
        </div>
        {detail && (
          <div className='pills'>
            <StatusPill status={detail.status} />
            {detail.ticketUrl && <TicketButton url={detail.ticketUrl} />}
          </div>
        )}
      </div>
    </>
  );
}

function ManagePanel({
  detail,
  onUpdated,
}: {
  detail: AdminCommissionDetail;
  onUpdated: (next: AdminCommissionDetail) => void;
}) {
  const [nextStatus, setNextStatus] = useState<CommissionStatus>(detail.allowedStatuses[0] ?? detail.status);
  const [price, setPrice] = useState(detail.price === null ? '' : String(detail.price));
  const [pending, setPending] = useState<Pending>(null);
  const [distroName, setDistroName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function run(action: () => Promise<ApiResult<AdminCommissionDetail>>, done: string) {
    setBusy(true);
    setError('');
    setNotice('');
    const result = await action();
    setBusy(false);
    setPending(null);
    if (result.ok) {
      onUpdated(result.data);
      setNotice(done);
      return;
    }
    if (result.code === 'NOT_PAYMENT_PENDING') setError('결제 대기 중인 의뢰가 아닙니다. 새로 고쳐 주세요.');
    else if (result.code === 'FORBIDDEN') setError('관리자만 바꿀 수 있습니다.');
    else setError(result.message ?? '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  function handlePrice(event: FormEvent) {
    event.preventDefault();
    const value = Number(price);
    if (price === '' || !Number.isInteger(value) || value < 0 || value > PRICE_MAX) {
      setError('금액은 0 이상 정수로 입력해 주세요.');
      return;
    }
    void run(() => setCommissionPrice(detail.id, value), '금액을 저장했습니다.');
  }

  const needsDistroName = Boolean(detail.setup) && !detail.distroRepo;
  const current = COMMISSION_STATUS_INFO[detail.status].label;
  const selected = detail.allowedStatuses.includes(nextStatus) ? nextStatus : detail.allowedStatuses[0];

  return (
    <section className='panel'>
      <h2>관리</h2>
      {detail.warnings.length > 0 && (
        <ul className='warn-box'>
          {detail.warnings.map(warning => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {!detail.ticketUrl && (
        <div className='admin-pay'>
          <p className='muted'>상담 티켓이 없습니다. 만들기에 실패했거나 아직 만들어지지 않았어요.</p>
          <div className='actions-row'>
            <button
              className='btn btn-main'
              type='button'
              disabled={busy}
              onClick={() => run(() => reopenTicket(detail.id), '티켓을 만들었습니다.')}
            >
              {busy ? '만드는 중' : '티켓 다시 만들기'}
            </button>
          </div>
        </div>
      )}
      {detail.status === 'payment_pending' && (
        <div className='admin-pay'>
          {pending?.kind === 'payment' ? (
            <>
              <p className='confirm-text'>결제를 확인하고 검토 중으로 바꿀까요? 의뢰자에게 알림이 갑니다.</p>
              <div className='actions-row'>
                <button
                  className='btn btn-main'
                  type='button'
                  disabled={busy}
                  onClick={() => run(() => confirmPayment(detail.id), '결제를 확인했습니다.')}
                >
                  {busy ? '처리 중' : '확인'}
                </button>
                <button className='btn btn-ghost' type='button' disabled={busy} onClick={() => setPending(null)}>
                  취소
                </button>
              </div>
            </>
          ) : (
            <button className='btn btn-main' type='button' onClick={() => setPending({ kind: 'payment' })}>
              결제 확인
            </button>
          )}
        </div>
      )}
      <div className='field'>
        <label className='lbl' htmlFor='admin-status'>
          상태 변경
        </label>
        <div className='row-inline'>
          <select
            autoComplete='off'
            name='admin-status'
            id='admin-status'
            className='input'
            value={selected ?? ''}
            onChange={event => setNextStatus(event.target.value as CommissionStatus)}
            disabled={busy}
          >
            {detail.allowedStatuses.map(status => (
              <option key={status} value={status}>
                {COMMISSION_STATUS_INFO[status].label}
              </option>
            ))}
          </select>
          <button
            className='btn btn-ghost'
            type='button'
            disabled={busy || detail.allowedStatuses.length === 0}
            onClick={() => selected && setPending({ kind: 'status', status: selected })}
          >
            변경
          </button>
        </div>
        {pending?.kind === 'status' && (
          <div className='admin-confirm'>
            <p className='confirm-text'>
              <strong>{current}</strong> → <strong>{COMMISSION_STATUS_INFO[pending.status].label}</strong>(으)로
              바꿀까요? 의뢰자에게 알림이 갑니다.
            </p>
            {pending.status === 'completed' && <p className='confirm-text'>티켓 채널이 보관됩니다.</p>}
            {needsDistroName && pending.status === 'accepted' && (
              <div className='field'>
                <label className='lbl' htmlFor='accept-distro-name'>
                  영문 이름 (배포 저장소 이름)
                </label>
                <input
                  autoComplete='off'
                  name='accept-distro-name'
                  spellCheck={false}
                  id='accept-distro-name'
                  className='input'
                  value={distroName}
                  onChange={event => setDistroName(event.target.value)}
                  placeholder='예: carrotGame'
                  maxLength={39}
                  disabled={busy}
                />
                <p className='muted'>{DISTRO_NAME_HINT} 저장소를 만든 뒤에는 바꿀 수 없습니다.</p>
              </div>
            )}
            <div className='actions-row'>
              <button
                className='btn btn-main sm'
                type='button'
                disabled={
                  busy ||
                  (needsDistroName && pending.status === 'accepted' && !DISTRO_NAME_PATTERN.test(distroName.trim()))
                }
                onClick={() =>
                  run(
                    () =>
                      changeCommissionStatus(
                        detail.id,
                        pending.status,
                        needsDistroName && pending.status === 'accepted' ? distroName.trim() : undefined
                      ),
                    '상태를 바꿨습니다.'
                  )
                }
              >
                {busy ? '처리 중' : '확인'}
              </button>
              <button className='btn btn-ghost sm' type='button' disabled={busy} onClick={() => setPending(null)}>
                취소
              </button>
            </div>
          </div>
        )}
      </div>
      <form className='field' onSubmit={handlePrice}>
        <label className='lbl' htmlFor='admin-price'>
          금액(원)
        </label>
        <div className='row-inline'>
          <input
            autoComplete='off'
            name='admin-price'
            id='admin-price'
            className='input'
            inputMode='numeric'
            value={price === '' ? '' : won.format(Number(price))}
            onChange={event =>
              setPrice(
                event.target.value
                  .replace(/\D/g, '')
                  .replace(/^0+(?=\d)/, '')
                  .slice(0, 10)
              )
            }
            placeholder='예: 150,000'
            disabled={busy}
          />
          <button className='btn btn-ghost' type='submit' disabled={busy}>
            저장
          </button>
        </div>
      </form>
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
      {notice && (
        <p className='muted' role='status'>
          {notice}
        </p>
      )}
    </section>
  );
}

function SetupPanel({ id, setup }: { id: string; setup: LauncherSetup }) {
  const { basic, items, files, decor } = setup;
  return (
    <section className='panel'>
      <h2>설정</h2>
      <div className='actions-row'>
        <Link className='btn btn-ghost sm' href={`/commissions/setup?id=${encodeURIComponent(id)}`}>
          설정 대신 고치기
        </Link>
      </div>
      <dl className='kv'>
        <dt>제출</dt>
        <dd>{setup.submittedAt ? formatDateTime(setup.submittedAt) : '제출 전'}</dd>
        <dt>런처 이름</dt>
        <dd>{basic.launcherName}</dd>
        <dt>마인크래프트</dt>
        <dd>{basic.minecraftVersion}</dd>
        <dt>로더</dt>
        <dd>
          {modLoaderLabel(basic.modLoader)} {basic.loaderVersion}
        </dd>
        <dt>서버 주소</dt>
        <dd>{basic.serverAddress || '없음'}</dd>
        <dt>서버 설명</dt>
        <dd>{basic.serverDescription || '없음'}</dd>
        <dt>메모리</dt>
        <dd>
          {basic.memoryMinMb / 1024}GB ~ {basic.memoryMaxMb / 1024}GB
        </dd>
      </dl>

      <h3 className='admin-sub'>담은 항목 {items.length}개</h3>
      {items.length === 0 ? (
        <p className='muted'>없음</p>
      ) : (
        <ul className='admin-table admin-items'>
          {items.map(item => (
            <li key={item.id}>
              <span className='muted'>{KIND_LABEL[item.kind]}</span>
              <strong>{item.name}</strong>
              <span className='muted'>{item.versionNumber}</span>
              <span className='pills'>
                {item.kind === 'mod' && <span className='pill kind'>{REQUIREMENT_LABEL[item.requirement]}</span>}
                {!item.compatible && <span className='pill pay'>호환 안 됨</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h3 className='admin-sub'>파일 {files.length}개</h3>
      {files.length === 0 ? (
        <p className='muted'>없음</p>
      ) : (
        <ul className='admin-table'>
          {files.map(file => (
            <li key={file.id}>
              <span className='mono-break'>{file.path}</span>
              <span className='muted'>{formatSize(file.size)}</span>
              <span className='pills'>
                {file.linkStatus && (
                  <span className={`pill ${LINK_TAG[file.linkStatus].pill}`}>{LINK_TAG[file.linkStatus].label}</span>
                )}
              </span>
              {file.source === 'upload' ? (
                <a className='link-btn' href={adminFileDownloadUrl(id, file.id)}>
                  받기
                </a>
              ) : (
                <span className='muted'>링크</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <h3 className='admin-sub'>꾸미기</h3>
      <dl className='kv'>
        <dt>배경 ({decor.backgrounds.length}장)</dt>
        <dd>
          {decor.backgrounds.length > 0 ? (
            <>
              {decor.backgrounds.map((background, index) => (
                <span key={background.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className='admin-preview'
                    src={backgroundSrc(id, background)}
                    alt={`배경 ${index + 1} 미리보기`}
                    loading='lazy'
                  />
                </span>
              ))}
            </>
          ) : (
            '없음(기본 배경 사용)'
          )}
        </dd>
        <dt>로고</dt>
        <dd>
          {decor.logoUploaded || decor.logoUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className='admin-preview'
                src={decor.logoUploaded ? logoImageUrl(id) : decor.logoUrl}
                alt='로고 미리보기'
                loading='lazy'
              />
            </>
          ) : (
            '없음'
          )}
        </dd>
        <dt>Discord</dt>
        <dd className='mono-break'>{decor.discordUrl || '없음'}</dd>
        <dt>홈페이지</dt>
        <dd className='mono-break'>{decor.homepageUrl || '없음'}</dd>
        <dt>유튜브</dt>
        <dd className='mono-break'>{decor.youtubeUrl || '없음'}</dd>
        <dt>X</dt>
        <dd className='mono-break'>{decor.xUrl || '없음'}</dd>
        <dt>인스타그램</dt>
        <dd className='mono-break'>{decor.instagramUrl || '없음'}</dd>
        <dt>SOOP</dt>
        <dd className='mono-break'>{decor.soopUrl || '없음'}</dd>
        <dt>치지직</dt>
        <dd className='mono-break'>{decor.chzzkUrl || '없음'}</dd>
        <dt>공지</dt>
        <dd className='pre'>{decor.notice || '없음'}</dd>
      </dl>
    </section>
  );
}

function AttentionStrip({ detail }: { detail: AdminCommissionDetail }) {
  const { prev, next } = detail.neighbors;
  if (detail.attention.length === 0 && !prev && !next) return null;
  const href = {
    change_request: '/admin/requests',
    approval: '#distro',
    installer: '#installers',
  } as const;
  const hasTasks = detail.attention.length > 0;
  return (
    <section className={`attention-strip${hasTasks ? '' : ' plain'}`} aria-label='처리할 일'>
      {hasTasks && (
        <>
          <strong>처리할 일 {detail.attention.length}건</strong>
          <ul>
            {detail.attention.map(reason => (
              <li key={reason}>
                <a href={href[reason]}>{COMMISSION_ATTENTION_TASKS[reason]}</a>
              </li>
            ))}
          </ul>
        </>
      )}
      <nav className='neighbor-nav' aria-label='이웃 의뢰'>
        {prev ? (
          <Link href={`/admin/commissions/view?id=${prev}`}>이전 의뢰</Link>
        ) : (
          <span className='muted'>이전 의뢰</span>
        )}
        {next ? (
          <Link href={`/admin/commissions/view?id=${next}`}>다음 의뢰</Link>
        ) : (
          <span className='muted'>다음 의뢰</span>
        )}
      </nav>
    </section>
  );
}

function Detail({
  detail,
  onUpdated,
}: {
  detail: AdminCommissionDetail;
  onUpdated: (next: AdminCommissionDetail) => void;
}) {
  const openRequest = detail.changeRequests.some(r => r.status === 'pending');

  async function refresh() {
    const result = await getAdminCommission(detail.id);
    if (result.ok) onUpdated(result.data);
  }

  return (
    <>
      <Head detail={detail} />
      <AttentionStrip detail={detail} />
      <div className='detail admin-detail'>
        <div className='col'>
          {detail.setup ? (
            <SetupPanel id={detail.id} setup={detail.setup} />
          ) : (
            <section className='panel'>
              <h2>설정</h2>
              <p className='muted'>런처 의뢰가 아닙니다.</p>
            </section>
          )}
          <section className='panel'>
            <h2>진행 기록</h2>
            <ol className='timeline timeline-datetime'>
              {[...detail.events].reverse().map((event, index) => (
                <li key={`${event.createdAt}-${index}`}>
                  <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                  <span>{eventText(event)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className='col'>
          <ManagePanel detail={detail} onUpdated={onUpdated} />
          <section className='panel'>
            <h2>수정 요청</h2>
            {detail.changeRequests.length === 0 ? (
              <p className='muted'>수정 요청이 없습니다.</p>
            ) : (
              <ul className='change-list'>
                {detail.changeRequests.map(request => (
                  <li key={request.id}>
                    <div className='change-meta'>
                      <span className={`pill ${CHANGE_REQUEST_STATUS_INFO[request.status].pill}`}>
                        {CHANGE_REQUEST_STATUS_INFO[request.status].label}
                      </span>
                      <span>{request.requesterName}</span>
                      <time className='muted' dateTime={request.createdAt}>
                        {formatDateTime(request.createdAt)}
                      </time>
                    </div>
                    <p className='change-message'>{request.message}</p>
                    {request.rejectReason && <p className='muted'>거절 사유: {request.rejectReason}</p>}
                  </li>
                ))}
              </ul>
            )}
            {openRequest && (
              <Link className='link-btn' href='/admin/requests'>
                대기 중인 요청 처리하러 가기
              </Link>
            )}
          </section>
          <AdminDistroPanel detail={detail} onUpdated={onUpdated} />
          <AdminLauncherPanel detail={detail} onInstallersChanged={refresh} />
          {detail.setup && (
            <AdminInstallerPanel
              id={detail.id}
              status={detail.status}
              installers={detail.installers}
              onChanged={refresh}
            />
          )}
        </aside>
      </div>
    </>
  );
}

function Loader({ id }: { id: string }) {
  const [view, setView] = useState<ViewState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    getAdminCommission(id).then(result => {
      if (!alive) return;
      if (result.ok) setView({ status: 'ready', detail: result.data });
      else if (result.code === 'FORBIDDEN') setView({ status: 'forbidden' });
      else setView({ status: result.code === 'NOT_FOUND' || result.code === 'INVALID' ? 'not_found' : 'error' });
    });
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  if (view.status === 'ready') {
    return <Detail detail={view.detail} onUpdated={next => setView({ status: 'ready', detail: next })} />;
  }

  return (
    <>
      <Head />
      {view.status === 'forbidden' ? (
        <AdminOnly />
      ) : (
        <section className='panel'>
          {view.status === 'loading' && <h2>불러오는 중</h2>}
          {view.status === 'not_found' && <h2>의뢰를 찾을 수 없습니다.</h2>}
          {view.status === 'error' && (
            <>
              <p className='muted' role='alert'>
                불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.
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
      )}
    </>
  );
}

export default function AdminCommissionView() {
  const id = useSearchParams().get('id') ?? '';

  return (
    <AdminGate head={<Head />}>
      {() =>
        /^[1-9]\d{0,17}$/.test(id) ? (
          <Loader key={id} id={id} />
        ) : (
          <>
            <Head />
            <section className='panel'>
              <h2>의뢰를 찾을 수 없습니다.</h2>
            </section>
          </>
        )
      }
    </AdminGate>
  );
}
