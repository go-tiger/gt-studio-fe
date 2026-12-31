'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import EntryIcon from './EntryIcon';
import ServersGate from './ServersGate';
import StaffAccountCard from './StaffAccountCard';
import { listServers, type ServerSummary, serverErrorMessage, visibilityLabel } from '@/features/servers/lib/servers';
import { modLoaderLabel } from '@/shared/lib/minecraft';
import { formatShortDate } from '@/shared/lib/format';
import { safeHttpUrl } from '@/shared/lib/safe-url';

type ListState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; servers: ServerSummary[] };

function ServerRows({ isAdmin }: { isAdmin: boolean }) {
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    listServers().then(result => {
      if (!alive) return;
      setState(
        result.ok
          ? { status: 'ready', servers: result.data }
          : { status: 'error', message: serverErrorMessage(result.code, result.message) }
      );
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (state.status === 'loading') {
    return (
      <section className='panel' role='status'>
        <h2>서버 목록을 불러오는 중…</h2>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className='panel'>
        <p className='muted' role='alert'>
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

  if (state.servers.length === 0) {
    return (
      <section className='panel'>
        <h2>관리하는 서버가 없습니다</h2>
        <p className='muted'>
          {isAdmin
            ? '새 서버를 만들어 모드와 파일, 참가자를 관리해 보세요.'
            : '총관리자가 운영진으로 지정하면 이곳에 서버가 나타납니다.'}
        </p>
      </section>
    );
  }

  const showIcons = state.servers.some(server => safeHttpUrl(server.iconUrl));

  return (
    <ul className={`admin-table server-table${showIcons ? ' has-icons' : ''}`}>
      {state.servers.map(server => (
        <li key={server.id}>
          {showIcons &&
            (safeHttpUrl(server.iconUrl) ? (
              <EntryIcon url={server.iconUrl} size={40} />
            ) : (
              <span className='entry-icon-gap' aria-hidden='true' />
            ))}
          <div className='server-main'>
            <Link href={`/launcher/view?id=${encodeURIComponent(server.id)}`}>
              <strong>{server.name}</strong>
            </Link>
            <span className='server-code'>{server.slug}</span>
          </div>
          <div className='server-meta'>
            <span className={server.visibility === 'public' ? 'pill done' : 'pill wait'}>
              {visibilityLabel(server.visibility)}
            </span>
            <span className='muted'>
              {server.minecraftVersion}, {modLoaderLabel(server.modLoader)}
            </span>
            <span className='muted'>
              {server.publishedAt
                ? `리비전 ${server.latestRevision}, ${formatShortDate(server.publishedAt)} 게시`
                : '게시 전'}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ServerList() {
  return (
    <ServersGate>
      {me => (
        <>
          <div className='page-head'>
            <div>
              <h1>런처 서버</h1>
            </div>
            {me.role === 'admin' && (
              <Link className='btn btn-main' href='/launcher/new'>
                새 서버
              </Link>
            )}
          </div>
          <div className='server-panel'>
            <ServerRows isAdmin={me.role === 'admin'} />
            <StaffAccountCard />
          </div>
        </>
      )}
    </ServersGate>
  );
}
