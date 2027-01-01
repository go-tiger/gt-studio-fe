'use client';

import { useEffect, useState } from 'react';
import ServerEntryList from './ServerEntryList';
import ServerEnvironment, { EnvironmentSummary } from './ServerEnvironment';
import ServerModrinthAdd from './ServerModrinthAdd';
import ServerFileTree from './ServerFileTree';
import {
  getServer,
  listEntries,
  type Server,
  type ServerEntry,
  serverErrorMessage,
} from '@/features/servers/lib/servers';

const KIND_LABEL = { mod: '모드', shader: '셰이더', resourcepack: '리소스팩' } as const;

export type EntriesView = 'environment' | 'mods' | 'shaders' | 'resourcepacks' | 'upload';

type Props = {
  server: Server;
  isAdmin: boolean;
  view: EntriesView;
  onChange: (server: Server) => void;
};

type EntriesState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; entries: ServerEntry[] };

export default function ServerEntries({ server, isAdmin, view, onChange }: Props) {
  const [state, setState] = useState<EntriesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    listEntries(server.id).then(result => {
      if (!alive) return;
      setState(
        result.ok
          ? { status: 'ready', entries: result.data }
          : { status: 'error', message: serverErrorMessage(result.code, result.message) }
      );
    });
    return () => {
      alive = false;
    };
  }, [server.id, attempt]);

  async function entriesChanged(entries: ServerEntry[]) {
    setState({ status: 'ready', entries });
    const fresh = await getServer(server.id);
    if (fresh.ok) onChange(fresh.data);
  }

  if (state.status === 'loading') {
    return (
      <section className='panel' role='status'>
        <h2>담은 목록을 불러오는 중…</h2>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className='panel'>
        <p className='err' role='alert'>
          {state.message}
        </p>
        <div className='actions-row'>
          <button
            className='btn btn-ghost'
            type='button'
            onClick={() => {
              setState({ status: 'loading' });
              setAttempt(value => value + 1);
            }}
          >
            다시 시도
          </button>
        </div>
      </section>
    );
  }

  const { entries } = state;

  if (view === 'environment') {
    return <ServerEnvironment server={server} isAdmin={isAdmin} entryCount={entries.length} onChange={onChange} />;
  }

  if (view === 'mods' || view === 'shaders' || view === 'resourcepacks') {
    const kind = view === 'mods' ? 'mod' : view === 'shaders' ? 'shader' : 'resourcepack';
    const label = KIND_LABEL[kind];
    const shown = entries.filter(
      entry =>
        entry.source === 'modrinth' &&
        (kind === 'mod' ? entry.kind !== 'shader' && entry.kind !== 'resourcepack' : entry.kind === kind)
    );
    return (
      <>
        {kind === 'mod' && <EnvironmentSummary server={server} />}
        <ServerEntryList
          serverId={server.id}
          entries={shown}
          title={`담은 ${label}`}
          empty={`아직 담은 ${label}이 없습니다.`}
          note={
            kind === 'mod'
              ? '필수 의존 모드는 같이 담기고, 그 모드를 빼면 다른 항목이 필요로 하지 않는 의존 모드도 같이 빠집니다.'
              : undefined
          }
          onEntries={entriesChanged}
        />
        <ServerModrinthAdd
          serverId={server.id}
          kind={kind}
          minecraftVersion={server.minecraftVersion}
          modLoader={server.modLoader}
          entries={entries}
          onEntries={entriesChanged}
        />
      </>
    );
  }

  return (
    <ServerFileTree
      serverId={server.id}
      entries={entries.filter(entry => entry.source === 'upload')}
      onEntries={entriesChanged}
    />
  );
}
