'use client';

import ConfirmButton from '@/shared/components/ConfirmButton';
import Image from 'next/image';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { CommissionErrorCode, PillClass } from '@/features/commission/lib/commissions';
import { modLoaderLabel } from '@/shared/lib/minecraft';
import {
  addItem,
  addLink,
  type ItemKind,
  type ItemRequirement,
  type LauncherSetup,
  type ModrinthHit,
  removeItem,
  searchModrinth,
  type SetupItem,
  updateItem,
} from '@/features/setup/lib/setup';
import { FILE_NAME_RULE, linkMessage } from '@/features/setup/lib/link-status';
import type { StepProps } from '@/features/setup/lib/types';

const KINDS: { value: ItemKind; label: string; dir: string }[] = [
  { value: 'mod', label: '모드', dir: 'mods' },
  { value: 'shader', label: '쉐이더', dir: 'shaderpacks' },
  { value: 'resourcepack', label: '리소스팩', dir: 'resourcepacks' },
];

export const REQUIREMENTS: { value: ItemRequirement; label: string }[] = [
  { value: 'required', label: '필수' },
  { value: 'optional_on', label: '선택(기본 켜짐)' },
  { value: 'optional_off', label: '선택(기본 꺼짐)' },
];

const ADD_ERRORS: Partial<Record<CommissionErrorCode, string>> = {
  NO_COMPATIBLE_VERSION: '선택한 버전과 로더에 맞는 파일이 없습니다.',
  MODRINTH_UNAVAILABLE: 'Modrinth에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  ALREADY_ADDED: '이미 담은 항목입니다.',
  SETUP_LOCKED: '설정이 잠겨서 고칠 수 없습니다.',
};

const LINK_ERRORS: Partial<Record<CommissionErrorCode, string>> = {
  PATH_EXISTS: '같은 이름의 파일이 이미 있습니다.',
  INVALID: FILE_NAME_RULE,
  SETUP_LOCKED: '설정이 잠겨서 고칠 수 없습니다.',
};

const FALLBACK = '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.';

type HitList = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: ModrinthHit[]; total: number };

const RETRY_COOLDOWN_SECONDS = 5;

function RetryButton({ onRetry }: { onRetry: () => void }) {
  const [left, setLeft] = useState(RETRY_COOLDOWN_SECONDS);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(n => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return (
    <button className='btn btn-ghost sm' type='button' disabled={left > 0} onClick={onRetry}>
      {left > 0 ? `다시 시도 (${left})` : '다시 시도'}
    </button>
  );
}

type LinkResult = { text: string; pill: PillClass } | { error: string } | null;

function kindLabel(kind: ItemKind): string {
  return KINDS.find(k => k.value === kind)?.label ?? kind;
}

function withItems(setup: LauncherSetup, items: SetupItem[]): LauncherSetup {
  return {
    ...setup,
    items,
    checks: { ...setup.checks, incompatibleItems: items.filter(item => !item.compatible).length },
  };
}

export default function StepItems({ id, setup, locked, save, setSetup }: StepProps) {
  const [tab, setTab] = useState<ItemKind>('mod');
  const [popular, setPopular] = useState<Partial<Record<ItemKind, HitList>>>({});
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<(HitList & { query: string }) | null>(null);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [itemError, setItemError] = useState<string | null>(null);
  const [link, setLink] = useState('');
  const [linkResult, setLinkResult] = useState<LinkResult>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const tabRefs = useRef<Partial<Record<ItemKind, HTMLButtonElement | null>>>({});

  const { minecraftVersion, modLoader } = setup.basic;
  const label = kindLabel(tab);
  const picked = new Set(setup.items.map(item => item.slug));

  useEffect(() => {
    if (popular[tab]) return;
    let alive = true;
    searchModrinth({ kind: tab, minecraftVersion, loader: modLoader }).then(result => {
      if (!alive) return;
      setPopular(prev => ({
        ...prev,
        [tab]: result.ok
          ? { status: 'ready', items: result.data.items, total: result.data.total }
          : { status: 'error' },
      }));
    });
    return () => {
      alive = false;
    };
  }, [tab, popular, minecraftVersion, modLoader]);

  function selectTab(next: ItemKind, focus = false) {
    setTab(next);
    setResults(null);
    setLinkResult(null);
    setPopular(prev => (prev[next]?.status === 'error' ? { ...prev, [next]: undefined } : prev));
    if (focus) tabRefs.current[next]?.focus();
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const move = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!move) return;
    event.preventDefault();
    selectTab(KINDS[(index + move + KINDS.length) % KINDS.length].value, true);
  }

  async function runSearch(offset: number, again?: string) {
    const text = (again ?? (offset === 0 ? query : (results?.query ?? query))).trim();
    if (!text) return;
    const previous = offset > 0 && results?.status === 'ready' ? results.items : [];
    if (offset === 0) setResults({ status: 'loading', query: text });
    const result = await searchModrinth({ kind: tab, query: text, minecraftVersion, loader: modLoader, offset });
    setResults(
      result.ok
        ? { status: 'ready', query: text, items: [...previous, ...result.data.items], total: result.data.total }
        : { status: 'error', query: text }
    );
  }

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSearch(0);
  }

  async function onAdd(hit: ModrinthHit) {
    setBusy(prev => new Set(prev).add(hit.projectId));
    setAddErrors(prev => {
      const next = { ...prev };
      delete next[hit.projectId];
      return next;
    });
    const result = await save(
      () => addItem(id, hit.projectId),
      items => setSetup(prev => withItems(prev, items))
    );
    setBusy(prev => {
      const next = new Set(prev);
      next.delete(hit.projectId);
      return next;
    });
    if (!result.ok) setAddErrors(prev => ({ ...prev, [hit.projectId]: ADD_ERRORS[result.code] ?? FALLBACK }));
  }

  async function onRequirement(item: SetupItem, requirement: ItemRequirement) {
    setItemError(null);
    const result = await save(
      () => updateItem(id, item.id, requirement),
      items => setSetup(prev => withItems(prev, items))
    );
    if (!result.ok) setItemError(ADD_ERRORS[result.code] ?? FALLBACK);
  }

  async function onRemove(item: SetupItem) {
    setItemError(null);
    const result = await save(
      () => removeItem(id, item.id),
      items => setSetup(prev => withItems(prev, items))
    );
    if (!result.ok) {
      setItemError(
        result.code === 'REQUIRED_BY_OTHER'
          ? `${item.name}은 다른 항목에 필요해서 뺄 수 없습니다.`
          : (ADD_ERRORS[result.code] ?? FALLBACK)
      );
    }
  }

  async function onLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = link.trim();
    if (!url) {
      setLinkResult({ error: '링크를 입력해 주세요.' });
      return;
    }
    const dir = KINDS.find(k => k.value === tab)?.dir ?? 'mods';
    const before = new Set(setup.files.map(file => file.id));
    setLinkBusy(true);
    setLinkResult(null);
    const result = await save(
      () => addLink(id, { dir, url }),
      data => setSetup(() => data)
    );
    setLinkBusy(false);
    if (!result.ok) {
      setLinkResult({ error: LINK_ERRORS[result.code] ?? FALLBACK });
      return;
    }
    const added = result.data.files.find(file => !before.has(file.id));
    if (added?.linkStatus) setLinkResult(linkMessage(added.linkStatus, result.data.limits.linkMaxFileMb));
    setLink('');
  }

  function hitRow(hit: ModrinthHit) {
    const on = picked.has(hit.slug);
    const adding = busy.has(hit.projectId);
    const error = addErrors[hit.projectId];
    return (
      <li key={hit.projectId} className='mod'>
        {hit.iconUrl ? (
          <Image className='mod-icon' src={hit.iconUrl} alt='' width={40} height={40} unoptimized />
        ) : (
          <span className='mod-icon' aria-hidden='true' />
        )}
        <div>
          <h3>{hit.name}</h3>
          {error && (
            <span className='err' role='alert'>
              {error}
            </span>
          )}
        </div>
        <button
          type='button'
          className={`btn sm ${on ? 'btn-ghost' : 'btn-main'}`}
          disabled={on || adding}
          aria-label={`${hit.name} ${on ? '담김' : '추가'}`}
          onClick={() => onAdd(hit)}
        >
          {on ? '담김' : adding ? '추가 중' : '추가'}
        </button>
      </li>
    );
  }

  function retryPopular() {
    setPopular(prev => ({ ...prev, [tab]: undefined }));
  }

  function retrySearch() {
    if (results) void runSearch(0, results.query);
  }

  function hitList(list: HitList | undefined, empty: string, onRetry: () => void) {
    if (!list || list.status === 'loading') return <p className='muted'>불러오는 중</p>;
    if (list.status === 'error') {
      return (
        <div className='retry-row'>
          <p className='err' role='alert'>
            {ADD_ERRORS.MODRINTH_UNAVAILABLE}
          </p>
          <RetryButton onRetry={onRetry} />
        </div>
      );
    }
    if (list.items.length === 0) return <p className='muted'>{empty}</p>;
    return <ul className='mod-grid'>{list.items.map(hitRow)}</ul>;
  }

  const popularList = popular[tab];
  const versionText = tab === 'mod' ? `${minecraftVersion}, ${modLoaderLabel(modLoader)}` : minecraftVersion;

  return (
    <fieldset className='plain' disabled={locked}>
      <div className='detail'>
        <div className='col'>
          <section className='panel'>
            <div className='tabs' role='tablist' aria-label='종류'>
              {KINDS.map((kind, index) => (
                <button
                  key={kind.value}
                  ref={node => {
                    tabRefs.current[kind.value] = node;
                  }}
                  type='button'
                  className='tab'
                  role='tab'
                  id={`items-tab-${kind.value}`}
                  aria-selected={tab === kind.value}
                  aria-controls='items-panel'
                  tabIndex={tab === kind.value ? 0 : -1}
                  onClick={() => selectTab(kind.value)}
                  onKeyDown={event => onTabKey(event, index)}
                >
                  {kind.label}
                  <span>{setup.items.filter(item => item.kind === kind.value).length}</span>
                </button>
              ))}
            </div>
            <div id='items-panel' role='tabpanel' aria-labelledby={`items-tab-${tab}`} className='col'>
              <h2>많이 쓰는 {label}</h2>
              <p className='muted'>선택한 {versionText}에 맞는 것만 보여 줍니다.</p>
              {hitList(popularList, `선택한 버전에 맞는 ${label}가 없습니다.`, retryPopular)}
            </div>
          </section>

          <section className='panel'>
            <h2>{label} 검색</h2>
            <form className='field' onSubmit={onSearch} role='search'>
              <label htmlFor='items-search'>검색어</label>
              <div className='row-inline'>
                <input
                  autoComplete='off'
                  name='items-search'
                  className='input'
                  id='items-search'
                  value={query}
                  maxLength={100}
                  placeholder={`${label} 이름을 입력하세요`}
                  onChange={event => setQuery(event.target.value)}
                />
                <button type='submit' className='btn btn-ghost'>
                  검색
                </button>
              </div>
              <span className='hint'>위 목록에 없는 것을 Modrinth에서 찾습니다.</span>
            </form>
            {results && (
              <>
                {hitList(results, '검색 결과가 없습니다.', retrySearch)}
                {results.status === 'ready' && results.items.length < results.total && (
                  <div className='actions-row'>
                    <button type='button' className='btn btn-ghost' onClick={() => runSearch(results.items.length)}>
                      더 보기
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          <section className='panel'>
            <h2>링크로 직접 추가</h2>
            <form className='field' onSubmit={onLink}>
              <label htmlFor='items-link'>링크</label>
              <div className='row-inline'>
                <input
                  name='items-link'
                  className='input'
                  id='items-link'
                  type='url'
                  value={link}
                  maxLength={2048}
                  placeholder='https://github.com/…/releases/download/…'
                  autoComplete='off'
                  spellCheck={false}
                  aria-invalid={linkResult && 'error' in linkResult ? true : undefined}
                  aria-describedby={
                    linkResult && 'error' in linkResult ? 'items-link-hint items-link-err' : 'items-link-hint'
                  }
                  onChange={event => setLink(event.target.value)}
                />
                <button type='submit' className='btn btn-ghost' disabled={linkBusy}>
                  {linkBusy ? '확인 중' : '추가'}
                </button>
              </div>
              <span className='hint' id='items-link-hint'>
                Modrinth에 없는 것은 링크로 추가합니다. {KINDS.find(k => k.value === tab)?.dir} 폴더에 들어갑니다.
                파일은 3단계에서도 추가할 수 있습니다.
                {linkBusy && ' 링크에서 파일을 받아 확인하는 중입니다. 큰 파일은 몇 분 걸릴 수 있습니다.'}
              </span>
              {linkResult &&
                ('error' in linkResult ? (
                  <span className='err' id='items-link-err' role='alert'>
                    {linkResult.error}
                  </span>
                ) : (
                  <span className='hint' role='status'>
                    <span className={`pill ${linkResult.pill}`}>{linkResult.text}</span>
                  </span>
                ))}
            </form>
          </section>
        </div>

        <aside className='col'>
          <section className='panel'>
            <h2>담은 목록</h2>
            {itemError && (
              <p className='err' role='alert'>
                {itemError}
              </p>
            )}
            <ul className='picked'>
              {setup.items.length === 0 && <li className='muted'>아직 담은 항목이 없습니다.</li>}
              {setup.items.map(item => (
                <li key={item.id} className='pick'>
                  <div className='pills'>
                    <strong>{item.name}</strong>
                    <span className='pill kind'>{kindLabel(item.kind)}</span>
                    {item.requiredBy && (
                      <span className='pill accept'>{item.requiredBy.name}에 필요해서 자동 추가됨</span>
                    )}
                    {!item.compatible && <span className='pill pay'>호환 안 됨</span>}
                  </div>
                  <div className='pick-ctl'>
                    {item.kind === 'mod' && (
                      <select
                        autoComplete='off'
                        name='requirement'
                        className='select sm'
                        aria-label={`${item.name} 필수 여부`}
                        value={item.requirement}
                        onChange={event => onRequirement(item, event.target.value as ItemRequirement)}
                      >
                        {REQUIREMENTS.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <ConfirmButton
                      label='빼기'
                      confirmLabel='빼기'
                      ariaLabel={`${item.name} 빼기`}
                      question={`${item.name} 뺄까요?`}
                      disabled={Boolean(item.requiredBy)}
                      title={item.requiredBy ? '다른 항목에 필요해서 뺄 수 없습니다' : undefined}
                      onConfirm={() => void onRemove(item)}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className='muted'>
              쉐이더를 담으면 Iris가, Iris를 담으면 Sodium이 필요해서 자동으로 추가되고 이유가 표시됩니다.
            </p>
          </section>
        </aside>
      </div>
    </fieldset>
  );
}
