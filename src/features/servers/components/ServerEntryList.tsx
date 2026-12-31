'use client';

import { useRef, useState } from 'react';
import EntryIcon from './EntryIcon';
import ConfirmButton from '@/shared/components/ConfirmButton';
import {
  ENTRY_OVERWRITES,
  ENTRY_REQUIREMENTS,
  type EntryOverwrite,
  type EntryRequirement,
  removeEntry,
  type ServerEntry,
  serverErrorMessage,
  updateEntry,
} from '@/features/servers/lib/servers';

type Props = {
  serverId: string;
  entries: ServerEntry[];
  onEntries: (entries: ServerEntry[]) => void;
};

const KIND_LABELS: Record<ServerEntry['kind'], string> = {
  mod: '모드',
  shader: '셰이더',
  resourcepack: '리소스팩',
  datapack: '데이터팩',
  plugin: '플러그인',
  other: '파일',
};

export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function ServerEntryList({ serverId, entries, onEntries }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const byId = new Map(entries.map(entry => [entry.id, entry]));

  async function change(
    entry: ServerEntry,
    patch: Partial<{ requirement: EntryRequirement; overwrite: EntryOverwrite }>
  ) {
    setBusy(entry.id);
    setError(null);
    const result = await updateEntry(serverId, entry.id, patch);
    setBusy(null);
    if (result.ok) onEntries(result.data);
    else setError(serverErrorMessage(result.code, result.message));
  }

  async function remove(entry: ServerEntry) {
    setBusy(entry.id);
    setError(null);
    setNotice(null);
    const result = await removeEntry(serverId, entry.id);
    setBusy(null);
    if (result.ok) {
      onEntries(result.data);
      setNotice(`뺐습니다: ${entry.name}`);
      headingRef.current?.focus();
    } else setError(serverErrorMessage(result.code, result.message));
  }

  return (
    <section className='panel'>
      <h2 ref={headingRef} tabIndex={-1}>
        담은 목록 ({entries.length})
      </h2>
      {notice && (
        <p className='muted' role='status'>
          {notice}
        </p>
      )}
      {error && (
        <p className='err' role='alert'>
          {error}
        </p>
      )}
      {entries.length === 0 && <p className='muted'>아직 담은 항목이 없습니다.</p>}
      {entries.length > 0 && (
        <ul className='entry-list'>
          {entries.map(entry => {
            const parent = entry.requiredById ? byId.get(entry.requiredById) : undefined;
            return (
              <li key={entry.id} className='entry-row'>
                <EntryIcon url={entry.iconUrl} />
                <div className='entry-main'>
                  <div className='pills'>
                    <strong>{entry.name}</strong>
                    <span className='pill kind'>{KIND_LABELS[entry.kind]}</span>
                    <span className='pill kind'>{entry.source === 'modrinth' ? 'Modrinth' : '직접 올림'}</span>
                    {entry.requiredById && (
                      <span className='pill accept'>
                        {parent ? `${parent.name}에 필요해서 자동 추가됨` : '자동 추가됨'}
                      </span>
                    )}
                  </div>
                  <span className='muted entry-path'>
                    {entry.path}, {formatSize(entry.size)}
                    {entry.versionNumber ? `, ${entry.versionNumber}` : ''}
                  </span>
                </div>
                <div className='entry-ctl'>
                  {entry.kind === 'mod' && !entry.requiredById && (
                    <select
                      name='requirement'
                      className='select sm'
                      autoComplete='off'
                      aria-label={`${entry.name} 필수 여부`}
                      value={entry.requirement}
                      disabled={busy === entry.id}
                      onChange={event => change(entry, { requirement: event.target.value as EntryRequirement })}
                    >
                      {ENTRY_REQUIREMENTS.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {entry.source === 'upload' && (
                    <select
                      name='overwrite'
                      className='select sm'
                      autoComplete='off'
                      aria-label={`${entry.name} 덮어쓰기 방식`}
                      value={entry.overwrite}
                      disabled={busy === entry.id}
                      onChange={event => change(entry, { overwrite: event.target.value as EntryOverwrite })}
                    >
                      {ENTRY_OVERWRITES.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <ConfirmButton
                    label='빼기'
                    confirmLabel='빼기'
                    ariaLabel={`${entry.name} 빼기`}
                    question={`${entry.name} 뺄까요?`}
                    disabled={busy === entry.id || Boolean(entry.requiredById)}
                    title={entry.requiredById ? '다른 항목에 필요해서 뺄 수 없습니다' : undefined}
                    onConfirm={() => void remove(entry)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className='muted'>
        필수 의존 모드는 같이 담기고, 그 모드를 빼면 다른 항목이 필요로 하지 않는 의존 모드도 같이 빠집니다. 직접 올린
        파일의 &quot;처음 한 번만&quot;은 플레이어가 고친 뒤에는 다시 덮어쓰지 않습니다.
      </p>
    </section>
  );
}
