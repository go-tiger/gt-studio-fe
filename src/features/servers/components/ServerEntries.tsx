'use client';

import { useEffect, useState } from 'react';
import ServerEntryList from './ServerEntryList';
import ServerEnvironment from './ServerEnvironment';
import ServerModrinthAdd from './ServerModrinthAdd';
import ServerUpload from './ServerUpload';
import {
  getServer,
  listEntries,
  type Server,
  type ServerEntry,
  serverErrorMessage,
} from '@/features/servers/lib/servers';

type Props = {
  server: Server;
  isAdmin: boolean;
  onChange: (server: Server) => void;
};

type EntriesState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; entries: ServerEntry[] };

export default function ServerEntries({ server, isAdmin, onChange }: Props) {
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

  return (
    <>
      <ServerEnvironment server={server} isAdmin={isAdmin} entryCount={entries.length} onChange={onChange} />
      <ServerEntryList serverId={server.id} entries={entries} onEntries={entriesChanged} />
      <ServerModrinthAdd
        serverId={server.id}
        minecraftVersion={server.minecraftVersion}
        modLoader={server.modLoader}
        entries={entries}
        onEntries={entriesChanged}
      />
      <ServerUpload serverId={server.id} onEntries={entriesChanged} />
    </>
  );
}
