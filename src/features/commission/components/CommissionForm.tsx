'use client';

import Link from 'next/link';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { rememberAfterLogin } from '@/features/auth/lib/after-login';
import { LOGIN_URL, type Me, useMe } from '@/features/auth/lib/auth';
import {
  type CommissionCreated,
  type CommissionErrorCode,
  type CommissionInput,
  createCommission,
} from '@/features/commission/lib/commissions';
import { LAUNCHER_TYPES, type LauncherType } from '@/shared/lib/launcher-types';
import {
  fetchLoaderVersions,
  fetchMinecraftVersions,
  groupVersions,
  MOD_LOADERS,
  type ModLoader,
  modLoaderLabel,
} from '@/shared/lib/minecraft';
import { DISCORD_INVITE_URL } from '@/shared/lib/site';
import { FOLDER_NAME_MESSAGE, isValidFolderName, suggestFolderName } from '@/features/commission/lib/folder-name';

type Draft = {
  minecraftVersion: string;
  modLoader: ModLoader | '';
  loaderVersion: string;
  launcherName: string;
  folderName: string;
  launcherType: LauncherType | '';
  deadline: string;
  note: string;
  coRequesterUsername: string;
};

export const MAX_CO_REQUESTERS = 3;

const DISCORD_NAME = /^[a-z0-9._]{2,32}$/;

function parseCoRequesters(text: string): string[] {
  const names = text
    .split(/[\s,;]+/)
    .map(name => name.replace(/^@+/, '').toLowerCase())
    .filter(Boolean);
  return [...new Set(names)];
}

type FieldKey =
  | 'coRequesterUsername'
  | 'minecraftVersion'
  | 'modLoader'
  | 'loaderVersion'
  | 'launcherName'
  | 'folderName'
  | 'launcherType'
  | 'deadline';

type VersionList =
  { status: 'idle' } | { status: 'loading' } | { status: 'error' } | { status: 'ready'; versions: string[] };

const EMPTY_DRAFT: Draft = {
  minecraftVersion: '',
  modLoader: '',
  loaderVersion: '',
  launcherName: '',
  folderName: '',
  launcherType: '',
  deadline: '',
  note: '',
  coRequesterUsername: '',
};

const DRAFT_KEY = 'gt-commission-draft';

function readDraft(): Draft | null {
  if (typeof window === 'undefined') return null;
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    const draft = { ...EMPTY_DRAFT };
    for (const key of Object.keys(EMPTY_DRAFT) as (keyof Draft)[]) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === 'string') (draft as Record<string, string>)[key] = value;
    }
    if (!MOD_LOADERS.some(l => l.value === draft.modLoader)) draft.modLoader = '';
    if (!LAUNCHER_TYPES.some(t => t.value === draft.launcherType)) draft.launcherType = '';
    if (!draft.minecraftVersion || !draft.modLoader) draft.loaderVersion = '';
    return draft;
  } catch {
    return null;
  }
}

function saveDraft(draft: Draft): void {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}

function clearDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
}

const REQUIRED_FIELDS: { key: FieldKey; id: string; message: string }[] = [
  { key: 'minecraftVersion', id: 'n-mc', message: '마인크래프트 버전을 골라 주세요.' },
  { key: 'modLoader', id: 'n-loader', message: '모드로더를 골라 주세요.' },
  { key: 'loaderVersion', id: 'n-lv', message: '로더 버전을 골라 주세요.' },
  { key: 'launcherName', id: 'n-name', message: '런처 이름을 입력해 주세요.' },
  { key: 'folderName', id: 'n-folder', message: '폴더명을 입력해 주세요.' },
  { key: 'launcherType', id: 'n-ltype', message: '런처 타입을 골라 주세요.' },
  { key: 'deadline', id: 'n-deadline', message: '희망 기한을 오늘 이후 날짜로 골라 주세요.' },
];

const ERROR_MESSAGES: Partial<Record<CommissionErrorCode, string>> = {
  GUILD_CHECK_FAILED: 'Discord 서버 참여 여부를 확인하지 못했어요. 잠시 뒤 다시 접수해 주세요.',
  TOO_MANY_PENDING: '아직 확인을 기다리는 의뢰가 3개 있어요. 관리자가 확인한 뒤 다시 접수해 주세요.',
  INVALID: '입력한 내용을 다시 확인해 주세요.',
};

const FALLBACK_ERROR = '접수하지 못했어요. 잠시 뒤 다시 시도해 주세요.';

function todayInSeoul(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}

function validate(draft: Draft): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};
  for (const field of REQUIRED_FIELDS) {
    const value = draft[field.key].trim();
    if (!value || (field.key === 'deadline' && value < todayInSeoul())) errors[field.key] = field.message;
  }
  if (!errors.folderName && !isValidFolderName(draft.folderName)) errors.folderName = FOLDER_NAME_MESSAGE;
  const coNames = parseCoRequesters(draft.coRequesterUsername);
  if (coNames.length > MAX_CO_REQUESTERS) {
    errors.coRequesterUsername = `함께할 분은 ${MAX_CO_REQUESTERS}명까지 적을 수 있습니다.`;
  } else if (coNames.some(name => !DISCORD_NAME.test(name))) {
    errors.coRequesterUsername = 'Discord 사용자 이름은 영문 소문자, 숫자, 밑줄(_), 마침표(.) 2~32자입니다.';
  }
  return errors;
}

function toInput(draft: Draft): CommissionInput {
  return {
    minecraftVersion: draft.minecraftVersion,
    modLoader: draft.modLoader as ModLoader,
    loaderVersion: draft.loaderVersion,
    launcherName: draft.launcherName.trim(),
    folderName: draft.folderName.trim(),
    launcherType: draft.launcherType as LauncherType,
    deadline: draft.deadline,
    note: draft.note.trim(),
    coRequesterUsernames: parseCoRequesters(draft.coRequesterUsername),
  };
}

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  const list = ids.filter(Boolean);
  return list.length ? list.join(' ') : undefined;
}

function PageHead({ title }: { title: string }) {
  return (
    <div className='page-head'>
      <div>
        <Link className='back-light' href='/'>
          ← 처음으로
        </Link>
        <h1>{title}</h1>
      </div>
    </div>
  );
}

function NextStepsPanel() {
  return (
    <section className='panel'>
      <h2>접수하면 이렇게 진행됩니다</h2>
      <ol className='next-steps'>
        <li>
          <span>Discord에 이 의뢰 전용 상담 티켓이 만들어집니다. 의뢰자와 관리자만 볼 수 있습니다.</span>
        </li>
        <li>
          <span>관리자가 의뢰를 확인하고 수락하면 상태가 &ldquo;수락됨&rdquo;으로 바뀝니다.</span>
        </li>
        <li>
          <span>
            수락된 뒤 웹에서 모드, 파일, 꾸미기를 작성합니다. 접수할 때 고른 버전과 모드로더는 미리 채워져 있습니다.
          </span>
        </li>
        <li>
          <span>상담은 티켓에서, 진행 상황은 웹과 티켓에서 확인합니다.</span>
        </li>
      </ol>
    </section>
  );
}

function JoinPanel({ me, joined }: { me: Me; joined: boolean }) {
  return (
    <section className='panel'>
      <h2>Discord 서버 참여</h2>
      <div>{joined ? <span className='pill work'>확인됨</span> : <span className='pill pay'>참여 필요</span>}</div>
      <p className='muted'>
        {joined
          ? `${me.name}님이 GT Studio 서버에 참여한 것이 확인되었습니다.`
          : '서버에 참여한 뒤 다시 확인해 주세요.'}
      </p>
    </section>
  );
}

function Layout({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className='detail'>
      <div className='col'>{children}</div>
      <aside className='col'>{aside}</aside>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span className='err' id={`${id}-err`} role='alert'>
      {message}
    </span>
  );
}

export default function CommissionForm() {
  const { state, refresh } = useMe();
  const [draft, setDraft] = useState<Draft>(() => readDraft() ?? EMPTY_DRAFT);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formErrorTick, setFormErrorTick] = useState(0);
  const formErrorRef = useRef<HTMLParagraphElement>(null);
  const [needsGuild, setNeedsGuild] = useState(false);
  const [checking, setChecking] = useState(false);
  const [rechecked, setRechecked] = useState(false);
  const [created, setCreated] = useState<{ data: CommissionCreated; draft: Draft } | null>(null);
  const [mcVersions, setMcVersions] = useState<VersionList>({ status: 'loading' });
  const [loaderVersions, setLoaderVersions] = useState<VersionList>(() =>
    draft.minecraftVersion && draft.modLoader ? { status: 'loading' } : { status: 'idle' }
  );
  const loaderRequest = useRef('');
  const initialDraft = useRef(draft);
  const [folderAuto, setFolderAuto] = useState(() => !draft.folderName);

  useEffect(() => {
    let alive = true;
    clearDraft();
    fetchMinecraftVersions().then(
      result => alive && setMcVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' })
    );
    const { modLoader, minecraftVersion } = initialDraft.current;
    if (modLoader && minecraftVersion) {
      const key = `${modLoader}:${minecraftVersion}`;
      loaderRequest.current = key;
      fetchLoaderVersions(modLoader, minecraftVersion).then(result => {
        if (!alive || loaderRequest.current !== key) return;
        setLoaderVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' });
      });
    }
    return () => {
      alive = false;
    };
  }, []);

  function handleLogin() {
    saveDraft(draft);
    rememberAfterLogin('/commissions/new');
  }

  async function reloadMinecraftVersions() {
    setMcVersions({ status: 'loading' });
    const result = await fetchMinecraftVersions();
    setMcVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' });
  }

  async function loadLoaderVersions(loader: ModLoader | '', minecraftVersion: string) {
    if (!loader || !minecraftVersion) {
      loaderRequest.current = '';
      setLoaderVersions({ status: 'idle' });
      return;
    }
    const key = `${loader}:${minecraftVersion}`;
    loaderRequest.current = key;
    setLoaderVersions({ status: 'loading' });
    const result = await fetchLoaderVersions(loader, minecraftVersion);
    if (loaderRequest.current !== key) return;
    setLoaderVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' });
  }

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(prev => ({ ...prev, [key]: value }));
    if (key in errors && String(value).trim()) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[key as FieldKey];
        return next;
      });
    }
  }

  function changeLauncherName(value: string) {
    if (folderAuto) setDraft(prev => ({ ...prev, launcherName: value, folderName: suggestFolderName(value) }));
    else update('launcherName', value);
    if (folderAuto) clearFieldError('folderName');
    clearFieldError('launcherName', value);
  }

  function changeFolderName(value: string) {
    setFolderAuto(!value.trim());
    update('folderName', value);
  }

  function clearFieldError(key: FieldKey, value = 'x') {
    if (!value.trim()) return;
    setErrors(prev => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function changeEnvironment(key: 'minecraftVersion' | 'modLoader', value: string) {
    const next = { ...draft, [key]: value, loaderVersion: '' } as Draft;
    setDraft(next);
    setErrors(prev => {
      const copy = { ...prev };
      if (value) delete copy[key];
      delete copy.loaderVersion;
      return copy;
    });
    void loadLoaderVersions(next.modLoader, next.minecraftVersion);
  }

  function pickType(value: LauncherType, focus: boolean) {
    update('launcherType', value);
    if (focus) document.querySelector<HTMLElement>(`[data-ltype='${value}']`)?.focus();
  }

  function handleTypeKey(event: KeyboardEvent<HTMLDivElement>, index: number) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      pickType(LAUNCHER_TYPES[index].value, true);
      return;
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      pickType(LAUNCHER_TYPES[(index + step + LAUNCHER_TYPES.length) % LAUNCHER_TYPES.length].value, true);
    }
  }

  async function handleRecheck() {
    setChecking(true);
    try {
      const next = await refresh();
      if (next.status === 'user' && next.me.guildMember === true) {
        setNeedsGuild(false);
        setRechecked(false);
      } else {
        setRechecked(true);
      }
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    const alert = formErrorRef.current;
    if (formErrorTick === 0 || !alert) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    alert.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    alert.focus({ preventScroll: true });
  }, [formErrorTick]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const found = validate(draft);
    setErrors(found);
    const first = REQUIRED_FIELDS.find(field => found[field.key]);
    if (!first && found.coRequesterUsername) {
      document.getElementById('n-co')?.focus();
      return;
    }
    if (first) {
      const target =
        first.key === 'launcherType'
          ? document.querySelector<HTMLElement>("[data-ltype][tabindex='0']")
          : document.getElementById(first.id);
      target?.focus();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await createCommission(toInput(draft));
      if (result.ok) {
        setCreated({ data: result.data, draft });
        window.scrollTo(0, 0);
        return;
      }
      if (result.code === 'GUILD_REQUIRED') {
        setNeedsGuild(true);
        setRechecked(false);
        window.scrollTo(0, 0);
        return;
      }
      if (result.code === 'UNAUTHORIZED') {
        await refresh();
        window.scrollTo(0, 0);
        return;
      }
      setFormError(ERROR_MESSAGES[result.code] ?? FALLBACK_ERROR);
      setFormErrorTick(tick => tick + 1);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (created) {
    const { data, draft: sent } = created;
    const input = toInput(sent);
    return (
      <>
        <PageHead title='의뢰가 접수되었습니다' />
        <Layout aside={<NextStepsPanel />}>
          <section className='panel callout'>
            <h2>접수가 끝났습니다</h2>
            <p className='muted'>
              {data.ticket
                ? 'Discord에 이 의뢰 전용 상담 티켓이 만들어졌습니다. 관리자가 확인하고 수락하면 알려 드립니다.'
                : 'Discord 티켓을 아직 만들지 못했어요. 잠시 뒤에도 보이지 않으면 관리자에게 알려 주세요.'}
            </p>
            <div className='actions-row'>
              {data.ticket ? (
                <a className='btn btn-discord' href={data.ticket.url} target='_blank' rel='noreferrer'>
                  상담 티켓 열기
                </a>
              ) : (
                <a className='btn btn-discord' href={DISCORD_INVITE_URL} target='_blank' rel='noreferrer'>
                  GT Studio 서버로 가기
                </a>
              )}
              <Link className='btn btn-ghost' href={`/commissions/view?id=${data.id}`}>
                의뢰 보기
              </Link>
              <Link className='btn btn-ghost' href='/commissions'>
                내 의뢰 목록
              </Link>
            </div>
          </section>
          <section className='panel'>
            <h2>접수 내용</h2>
            <dl className='kv'>
              <dt>의뢰 종류</dt>
              <dd>커스텀 런처</dd>
              <dt>상태</dt>
              <dd>
                <span className='pill wait'>대기 중</span>
              </dd>
              <dt>런처 이름</dt>
              <dd>{data.launcherName}</dd>
              <dt>폴더명</dt>
              <dd>{input.folderName}</dd>
              <dt>마인크래프트</dt>
              <dd>{input.minecraftVersion}</dd>
              <dt>모드로더</dt>
              <dd>
                {modLoaderLabel(input.modLoader)} {input.loaderVersion}
              </dd>
              <dt>런처 타입</dt>
              <dd>{LAUNCHER_TYPES.find(t => t.value === input.launcherType)?.name}</dd>
              <dt>희망 기한</dt>
              <dd>{input.deadline.replaceAll('-', '/')}</dd>
              {input.note && (
                <>
                  <dt>추가 요청사항</dt>
                  <dd>{input.note}</dd>
                </>
              )}
              {input.coRequesterUsernames && input.coRequesterUsernames.length > 0 && (
                <>
                  <dt>함께할 분</dt>
                  <dd>{input.coRequesterUsernames.join(', ')} (관리자 확인 후 추가)</dd>
                </>
              )}
            </dl>
          </section>
        </Layout>
      </>
    );
  }

  if (state.status === 'loading') {
    return (
      <>
        <PageHead title='커스텀 런처 의뢰 접수' />
        <section className='panel'>
          <h2>로그인 상태 확인 중</h2>
        </section>
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        <PageHead title='커스텀 런처 의뢰 접수' />
        <Layout aside={<NextStepsPanel />}>
          <section className='panel'>
            <p className='muted' role='alert'>
              서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.
            </p>
            <div className='actions-row'>
              <button className='btn btn-ghost' type='button' onClick={handleRecheck} disabled={checking}>
                {checking ? '확인 중' : '다시 시도'}
              </button>
            </div>
          </section>
        </Layout>
      </>
    );
  }

  if (state.status === 'guest') {
    return (
      <>
        <PageHead title='커스텀 런처 의뢰 접수' />
        <Layout aside={<NextStepsPanel />}>
          <section className='panel'>
            <h2>Discord로 로그인해 주세요</h2>
            <p className='muted'>의뢰를 접수하려면 Discord로 로그인해 주세요.</p>
            <div className='actions-row'>
              <a className='btn btn-discord' href={LOGIN_URL} onClick={handleLogin}>
                Discord로 로그인
              </a>
            </div>
          </section>
        </Layout>
      </>
    );
  }

  const { me } = state;

  if (me.guildMember === false || needsGuild) {
    return (
      <>
        <PageHead title='커스텀 런처 의뢰 접수' />
        <Layout
          aside={
            <>
              <JoinPanel me={me} joined={false} />
              <NextStepsPanel />
            </>
          }
        >
          <section className='panel'>
            <h2>Discord 서버에 참여해 주세요</h2>
            <p className='muted'>
              의뢰를 접수하면 이 의뢰 전용 상담 티켓이 GT Studio Discord 서버에 만들어집니다. 티켓은 서버에 참여한 분만
              사용할 수 있어서, 접수하기 전에 서버 참여가 필요합니다.
            </p>
            {rechecked && (
              <p className='form-alert' role='alert'>
                아직 서버 참여가 확인되지 않았어요. 방금 참여했다면 잠시 뒤 다시 확인해 주세요.
              </p>
            )}
            <div className='actions-row'>
              <a className='btn btn-discord' href={DISCORD_INVITE_URL} target='_blank' rel='noreferrer'>
                GT Studio 서버 참여하기
              </a>
              <button className='btn btn-ghost' type='button' onClick={handleRecheck} disabled={checking}>
                {checking ? '확인 중' : '참여했어요, 다시 확인'}
              </button>
            </div>
          </section>
        </Layout>
      </>
    );
  }

  if (me.guildMember === null) {
    return (
      <>
        <PageHead title='커스텀 런처 의뢰 접수' />
        <Layout aside={<NextStepsPanel />}>
          <section className='panel'>
            <p className='muted' role='alert'>
              Discord 서버 참여 여부를 확인하지 못했어요.
            </p>
            <div className='actions-row'>
              <button className='btn btn-ghost' type='button' onClick={handleRecheck} disabled={checking}>
                {checking ? '확인 중' : '다시 확인'}
              </button>
            </div>
          </section>
        </Layout>
      </>
    );
  }

  const lvReady = Boolean(draft.minecraftVersion && draft.modLoader);
  const lvOptions = loaderVersions.status === 'ready' ? loaderVersions.versions : [];
  const lvEmpty = loaderVersions.status === 'ready' && lvOptions.length === 0;
  const lvPlaceholder = !lvReady
    ? '먼저 위 두 항목을 골라 주세요'
    : loaderVersions.status === 'loading'
      ? '로더 버전을 불러오는 중'
      : lvEmpty
        ? '맞는 로더 버전이 없습니다'
        : '로더 버전 선택';
  const lvHint = !lvReady
    ? '마인크래프트 버전과 모드로더를 고르면 맞는 로더 버전 목록이 열립니다.'
    : lvEmpty
      ? '이 조합에 맞는 로더 버전이 없습니다. 다른 마인크래프트 버전이나 모드로더를 골라 주세요.'
      : `${draft.minecraftVersion}, ${modLoaderLabel(draft.modLoader as ModLoader)}에 맞는 버전만 보여 줍니다.`;
  const typeFocusIndex = Math.max(
    0,
    LAUNCHER_TYPES.findIndex(t => t.value === draft.launcherType)
  );

  return (
    <>
      <PageHead title='커스텀 런처 의뢰 접수' />
      <form onSubmit={handleSubmit} noValidate>
        <Layout aside={<NextStepsPanel />}>
          {formError && (
            <p
              key={formErrorTick}
              ref={formErrorRef}
              className={formErrorTick > 0 ? 'form-alert flash' : 'form-alert'}
              role='alert'
              tabIndex={-1}
            >
              {formError}
            </p>
          )}

          <section className='panel'>
            <h2>마인크래프트 환경</h2>
            <div className='form-grid'>
              <div className='field'>
                <label htmlFor='n-mc'>
                  마인크래프트 버전 <span className='req'>필수</span>
                </label>
                <select
                  autoComplete='off'
                  name='n-mc'
                  className='select'
                  id='n-mc'
                  value={draft.minecraftVersion}
                  disabled={mcVersions.status !== 'ready'}
                  aria-required='true'
                  aria-invalid={Boolean(errors.minecraftVersion)}
                  aria-describedby={describedBy('n-mc-hint', errors.minecraftVersion && 'n-mc-err')}
                  onChange={event => changeEnvironment('minecraftVersion', event.target.value)}
                >
                  <option value=''>
                    {mcVersions.status === 'loading'
                      ? '버전 목록을 불러오는 중'
                      : mcVersions.status === 'error'
                        ? '버전 목록을 불러오지 못했습니다'
                        : '버전 선택'}
                  </option>
                  {mcVersions.status === 'ready' &&
                    groupVersions(mcVersions.versions).map(group => (
                      <optgroup key={group.label} label={group.label}>
                        {group.versions.map(version => (
                          <option key={version} value={version}>
                            {version}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                </select>
                <span className='hint' id='n-mc-hint'>
                  정식 릴리스를 최신순으로 모두 보여 줍니다.
                </span>
                {mcVersions.status === 'error' && (
                  <span className='err' role='alert'>
                    버전 목록을 불러오지 못했어요.{' '}
                    <button className='link-btn' type='button' onClick={reloadMinecraftVersions}>
                      다시 불러오기
                    </button>
                  </span>
                )}
                <FieldError id='n-mc' message={errors.minecraftVersion} />
              </div>

              <div className='field'>
                <label htmlFor='n-loader'>
                  모드로더 <span className='req'>필수</span>
                </label>
                <select
                  autoComplete='off'
                  name='n-loader'
                  className='select'
                  id='n-loader'
                  value={draft.modLoader}
                  aria-required='true'
                  aria-invalid={Boolean(errors.modLoader)}
                  aria-describedby={describedBy(errors.modLoader && 'n-loader-err')}
                  onChange={event => changeEnvironment('modLoader', event.target.value)}
                >
                  <option value=''>모드로더 선택</option>
                  {MOD_LOADERS.map(loader => (
                    <option key={loader.value} value={loader.value}>
                      {loader.label}
                    </option>
                  ))}
                </select>
                <FieldError id='n-loader' message={errors.modLoader} />
              </div>

              <div className='field span2'>
                <label htmlFor='n-lv'>
                  로더 버전 <span className='req'>필수</span>
                </label>
                <select
                  autoComplete='off'
                  name='n-lv'
                  className='select'
                  id='n-lv'
                  value={draft.loaderVersion}
                  disabled={!lvReady || loaderVersions.status !== 'ready' || lvEmpty}
                  aria-required='true'
                  aria-invalid={Boolean(errors.loaderVersion)}
                  aria-describedby={describedBy('n-lv-hint', errors.loaderVersion && 'n-lv-err')}
                  onChange={event => update('loaderVersion', event.target.value)}
                >
                  <option value=''>{lvPlaceholder}</option>
                  {lvOptions.map(version => (
                    <option key={version} value={version}>
                      {version}
                    </option>
                  ))}
                </select>
                <span className='hint' id='n-lv-hint'>
                  {lvHint}
                </span>
                {lvReady && loaderVersions.status === 'error' && (
                  <span className='err' role='alert'>
                    로더 버전 목록을 불러오지 못했어요.{' '}
                    <button
                      className='link-btn'
                      type='button'
                      onClick={() => loadLoaderVersions(draft.modLoader, draft.minecraftVersion)}
                    >
                      다시 불러오기
                    </button>
                  </span>
                )}
                <FieldError id='n-lv' message={errors.loaderVersion} />
              </div>
            </div>
          </section>

          <section className='panel'>
            <h2>런처 정보</h2>
            <div className='form-grid'>
              <div className='field'>
                <label htmlFor='n-name'>
                  런처 이름 <span className='req'>필수</span>
                </label>
                <input
                  autoComplete='off'
                  name='n-name'
                  className='input'
                  id='n-name'
                  value={draft.launcherName}
                  maxLength={50}
                  placeholder='예: MyLauncher'
                  aria-required='true'
                  aria-invalid={Boolean(errors.launcherName)}
                  aria-describedby={describedBy('n-name-hint', errors.launcherName && 'n-name-err')}
                  onChange={event => changeLauncherName(event.target.value)}
                />
                <span className='hint' id='n-name-hint'>
                  런처 화면과 설치 파일 이름에 쓰입니다.
                </span>
                <FieldError id='n-name' message={errors.launcherName} />
              </div>

              <div className='field'>
                <label htmlFor='n-folder'>
                  폴더명 <span className='req'>필수</span>
                </label>
                <input
                  name='n-folder'
                  spellCheck={false}
                  className='input'
                  id='n-folder'
                  value={draft.folderName}
                  maxLength={50}
                  placeholder='예: .mylauncher'
                  autoComplete='off'
                  aria-required='true'
                  aria-invalid={Boolean(errors.folderName)}
                  aria-describedby={describedBy('n-folder-hint', errors.folderName && 'n-folder-err')}
                  onChange={event => changeFolderName(event.target.value)}
                />
                <span className='hint' id='n-folder-hint'>
                  {folderAuto && draft.folderName
                    ? '런처 이름에 맞춰 채웠어요. 원하면 바꿔도 됩니다.'
                    : '런처가 게임 파일을 설치할 폴더 이름입니다.'}
                </span>
                <FieldError id='n-folder' message={errors.folderName} />
              </div>

              <div className='field span2'>
                <span className='lbl' id='n-ltype-lbl'>
                  런처 타입 <span className='req'>필수</span>
                </span>
                <div
                  className='type-grid'
                  role='radiogroup'
                  id='n-ltype'
                  aria-labelledby='n-ltype-lbl'
                  aria-required='true'
                  aria-invalid={Boolean(errors.launcherType)}
                  aria-describedby={describedBy('n-ltype-hint', errors.launcherType && 'n-ltype-err')}
                >
                  {LAUNCHER_TYPES.map((type, index) => {
                    const checked = draft.launcherType === type.value;
                    return (
                      <div
                        key={type.value}
                        className='type-card'
                        role='radio'
                        data-ltype={type.value}
                        aria-checked={checked}
                        tabIndex={index === typeFocusIndex ? 0 : -1}
                        onClick={() => pickType(type.value, true)}
                        onKeyDown={event => handleTypeKey(event, index)}
                      >
                        {checked ? <span className='pill done'>선택됨</span> : <span className='pill wait'>선택</span>}
                        <strong>{type.name}</strong>
                      </div>
                    );
                  })}
                </div>
                <span className='hint' id='n-ltype-hint'>
                  자세한 기능과 포함 항목은 Discord 안내 채널에서 볼 수 있습니다. 금액은 상담하며 확정됩니다.
                </span>
                <FieldError id='n-ltype' message={errors.launcherType} />
              </div>

              <div className='field'>
                <label htmlFor='n-deadline'>
                  희망 기한 <span className='req'>필수</span>
                </label>
                <input
                  autoComplete='off'
                  name='n-deadline'
                  className='input'
                  id='n-deadline'
                  type='date'
                  min={todayInSeoul()}
                  value={draft.deadline}
                  aria-required='true'
                  aria-invalid={Boolean(errors.deadline)}
                  aria-describedby={describedBy('n-deadline-hint', errors.deadline && 'n-deadline-err')}
                  onChange={event => update('deadline', event.target.value)}
                />
                <span className='hint' id='n-deadline-hint'>
                  오늘(한국 시간) 이후 날짜만 고를 수 있습니다.
                </span>
                <FieldError id='n-deadline' message={errors.deadline} />
              </div>

              <div className='field span2'>
                <label htmlFor='n-note'>추가 요청사항</label>
                <textarea
                  autoComplete='off'
                  name='n-note'
                  className='textarea'
                  id='n-note'
                  rows={4}
                  maxLength={1000}
                  value={draft.note}
                  placeholder='런처에 포함할 파일, 특별 요청 등'
                  aria-describedby='n-note-hint'
                  onChange={event => update('note', event.target.value)}
                />
                <span className='hint' id='n-note-hint'>
                  최대 1000자까지 적을 수 있습니다.
                </span>
              </div>
            </div>
          </section>

          <section className='panel'>
            <h2>함께 의뢰할 분 (선택)</h2>
            <div className='field'>
              <label htmlFor='n-co'>Discord 사용자 이름</label>
              <input
                name='n-co'
                className='input'
                id='n-co'
                value={draft.coRequesterUsername}
                maxLength={130}
                placeholder='예: example_user, other_user'
                autoComplete='off'
                aria-invalid={Boolean(errors.coRequesterUsername)}
                aria-describedby={describedBy('n-co-hint', errors.coRequesterUsername && 'n-co-err')}
                onChange={event => {
                  update('coRequesterUsername', event.target.value);
                  clearFieldError('coRequesterUsername');
                }}
              />
              <span className='hint' id='n-co-hint'>
                여러 명이면 쉼표나 띄어쓰기로 나눠 {MAX_CO_REQUESTERS}명까지 적을 수 있습니다. 관리자가 확인한 뒤 부
                의뢰자로 추가됩니다. 그분들도 GT Studio Discord 서버에 참여해야 합니다.
              </span>
              {errors.coRequesterUsername && (
                <span className='err' id='n-co-err' role='alert'>
                  {errors.coRequesterUsername}
                </span>
              )}
            </div>
          </section>

          <div className='actions-row'>
            <button className='btn btn-main' type='submit' disabled={submitting}>
              {submitting ? '접수 중' : '의뢰 접수하기'}
            </button>
            <span className='muted form-progress'>
              필수 {REQUIRED_FIELDS.filter(field => draft[field.key].trim()).length}/{REQUIRED_FIELDS.length}
            </span>
            <Link className='btn btn-ghost' href='/'>
              취소
            </Link>
          </div>
          <p className='muted'>
            Discord에서도 접수할 수 있어요. GT Studio 서버의 의뢰 채널에서 &ldquo;Discord에서 의뢰하기&rdquo;를 눌러
            주세요.
          </p>
        </Layout>
      </form>
    </>
  );
}
