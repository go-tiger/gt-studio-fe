'use client';

import { useEffect, useState } from 'react';
import EntryIcon from './EntryIcon';
import { addModrinthEntry, type ServerEntry, serverErrorMessage } from '@/features/servers/lib/servers';
import { type ItemKind, type ModrinthHit, searchModrinth } from '@/features/setup/lib/setup';
import type { ModLoader } from '@/shared/lib/minecraft';

type Props = {
  serverId: string;
  minecraftVersion: string;
  modLoader: ModLoader;
  entries: ServerEntry[];
  onEntries: (entries: ServerEntry[]) => void;
};

const KINDS: { value: ItemKind; label: string }[] = [
  { value: 'mod', label: '모드' },
  { value: 'shader', label: '셰이더' },
  { value: 'resourcepack', label: '리소스팩' },
];

type Results = { key: string; status: 'error' } | { key: string; status: 'ready'; items: ModrinthHit[]; total: number };

const nf = new Intl.NumberFormat('ko-KR');

export default function ServerModrinthAdd({ serverId, minecraftVersion, modLoader, entries, onEntries }: Props) {
  const [kind, setKind] = useState<ItemKind>('mod');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Results | null>(null);
  const [retry, setRetry] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [adding, setAdding] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const key = `${kind}|${query}|${minecraftVersion}|${modLoader}|${retry}`;
  const loading = results?.key !== key;
  const picked = new Set(entries.map(entry => entry.modrinthProjectId).filter(Boolean));
  const label = KINDS.find(item => item.value === kind)?.label ?? '';

  useEffect(() => {
    let alive = true;
    searchModrinth({ kind, query: query || undefined, minecraftVersion, loader: modLoader }).then(result => {
      if (!alive) return;
      setResults(
        result.ok
          ? { key, status: 'ready', items: result.data.items, total: result.data.total }
          : { key, status: 'error' }
      );
    });
    return () => {
      alive = false;
    };
  }, [key, kind, query, minecraftVersion, modLoader]);

  async function more() {
    if (results?.status !== 'ready') return;
    setLoadingMore(true);
    const result = await searchModrinth({
      kind,
      query: query || undefined,
      minecraftVersion,
      loader: modLoader,
      offset: results.items.length,
    });
    setLoadingMore(false);
    if (result.ok) {
      const added = result.data.items;
      setResults(current =>
        current?.key === key && current.status === 'ready'
          ? { ...current, items: [...current.items, ...added], total: result.data.total }
          : current
      );
    }
  }

  async function add(hit: ModrinthHit) {
    setAdding(current => new Set(current).add(hit.projectId));
    setNotice(null);
    setErrors(current => {
      const next = { ...current };
      delete next[hit.projectId];
      return next;
    });
    const result = await addModrinthEntry(serverId, hit.projectId);
    setAdding(current => {
      const next = new Set(current);
      next.delete(hit.projectId);
      return next;
    });
    if (result.ok) {
      onEntries(result.data);
      setNotice(`담았습니다: ${hit.name}`);
    } else setErrors(current => ({ ...current, [hit.projectId]: serverErrorMessage(result.code, result.message) }));
  }

  return (
    <section className='panel'>
      <h2>Modrinth에서 담기</h2>
      <div className='chips-row' role='group' aria-label='종류'>
        {KINDS.map(item => (
          <button
            key={item.value}
            type='button'
            className='chip'
            aria-pressed={kind === item.value}
            onClick={() => {
              setKind(item.value);
              setText('');
              setQuery('');
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {notice && (
        <p className='muted' role='status'>
          {notice}
        </p>
      )}
      <p className='muted'>
        {minecraftVersion}
        {kind === 'mod' ? `, ${modLoader}` : ''}에 맞는 것만 보여 줍니다. 필수 의존 모드는 같이 담깁니다.
      </p>
      <form
        className='field'
        role='search'
        onSubmit={event => {
          event.preventDefault();
          setQuery(text.trim());
        }}
      >
        <label htmlFor='mr-search'>검색어</label>
        <div className='row-inline'>
          <input
            id='mr-search'
            name='mr-search'
            type='search'
            className='input'
            autoComplete='off'
            value={text}
            maxLength={100}
            placeholder={`${label} 이름을 입력하세요`}
            onChange={event => setText(event.target.value)}
          />
          <button type='submit' className='btn btn-ghost'>
            검색
          </button>
        </div>
        <span className='hint'>비워서 검색하면 많이 쓰는 {label} 목록이 나옵니다.</span>
      </form>

      {loading && (
        <p className='muted' role='status'>
          불러오는 중…
        </p>
      )}
      {!loading && results?.status === 'error' && (
        <>
          <p className='err' role='alert'>
            Modrinth에 연결하지 못했습니다.
          </p>
          <div className='actions-row'>
            <button type='button' className='btn btn-ghost' onClick={() => setRetry(value => value + 1)}>
              다시 시도
            </button>
          </div>
        </>
      )}
      {!loading && results?.status === 'ready' && results.items.length === 0 && (
        <p className='muted'>맞는 {label} 검색 결과가 없습니다.</p>
      )}
      {!loading && results?.status === 'ready' && results.items.length > 0 && (
        <>
          <ul className='entry-list'>
            {results.items.map(hit => {
              const done = picked.has(hit.projectId);
              return (
                <li key={hit.projectId} className='entry-row'>
                  <EntryIcon url={hit.iconUrl} />
                  <div className='entry-main'>
                    <strong>{hit.name}</strong>
                    <span className='muted entry-path'>{hit.description}</span>
                    <span className='muted entry-path'>다운로드 {nf.format(hit.downloads)}</span>
                    {errors[hit.projectId] && (
                      <span className='err' role='alert'>
                        {errors[hit.projectId]}
                      </span>
                    )}
                  </div>
                  <div className='entry-ctl'>
                    <button
                      type='button'
                      className='btn btn-ghost sm'
                      disabled={done || adding.has(hit.projectId)}
                      aria-label={`${hit.name} 담기`}
                      onClick={() => add(hit)}
                    >
                      {done ? '담음' : adding.has(hit.projectId) ? '담는 중…' : '담기'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {results.items.length < results.total && (
            <div className='actions-row'>
              <button type='button' className='btn btn-ghost' disabled={loadingMore} onClick={more}>
                {loadingMore ? '불러오는 중…' : '더 보기'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
