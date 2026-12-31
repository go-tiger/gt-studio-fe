'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import ServersGate from './ServersGate';
import ServerEntries from './ServerEntries';
import ServerInfoForm from './ServerInfoForm';
import ServerStatusCard from './ServerStatusCard';
import ServerParticipants from './ServerParticipants';
import ServerPublish from './ServerPublish';
import ServerStaffPanel from './ServerStaff';
import { getServer, type Server, serverErrorMessage, visibilityLabel } from '@/features/servers/lib/servers';
import type { Me } from '@/features/auth/lib/auth';
import { modLoaderLabel } from '@/shared/lib/minecraft';

type Tab = 'info' | 'items' | 'participants' | 'staff' | 'publish';

const TABS: { id: Tab; label: string; adminOnly?: boolean }[] = [
  { id: 'info', label: '정보' },
  { id: 'items', label: '모드와 파일' },
  { id: 'participants', label: '참가자' },
  { id: 'staff', label: '운영진', adminOnly: true },
  { id: 'publish', label: '게시' },
];

type LoadState =
  | { status: 'loading' }
  | { status: 'notfound' }
  | { status: 'error'; message: string }
  | { status: 'ready'; server: Server };

function Detail({ id, me }: { id: string; me: Me }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [tab, setTab] = useState<Tab>('info');
  const [attempt, setAttempt] = useState(0);
  const isAdmin = me.role === 'admin';

  useEffect(() => {
    let alive = true;
    getServer(id).then(result => {
      if (!alive) return;
      if (result.ok) setState({ status: 'ready', server: result.data });
      else if (result.code === 'NOT_FOUND' || result.code === 'INVALID') setState({ status: 'notfound' });
      else setState({ status: 'error', message: serverErrorMessage(result.code, result.message) });
    });
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const update = useCallback((server: Server) => setState({ status: 'ready', server }), []);

  if (state.status === 'loading') {
    return (
      <section className='panel'>
        <h2>서버 정보를 불러오는 중</h2>
      </section>
    );
  }

  if (state.status === 'notfound') {
    return (
      <>
        <Link className='back-light' href='/launcher'>
          서버 목록
        </Link>
        <section className='panel'>
          <h2>없거나 관리할 수 없는 서버입니다.</h2>
        </section>
      </>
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

  const { server } = state;

  return (
    <>
      <div className='page-head'>
        <div>
          <Link className='back-light' href='/launcher'>
            서버 목록
          </Link>
          <h1>{server.name}</h1>
          <p className='muted'>
            {server.slug}, {server.minecraftVersion}, {modLoaderLabel(server.modLoader)} {server.loaderVersion},{' '}
            {visibilityLabel(server.visibility)}
          </p>
        </div>
        <span className={server.hasUnpublishedChanges ? 'pill pay' : 'pill done'}>
          {server.hasUnpublishedChanges ? '게시 전 변경 있음' : '게시됨'}
        </span>
      </div>

      <div className='tabs server-tabs' role='tablist' aria-label='서버 관리'>
        {TABS.filter(item => isAdmin || !item.adminOnly).map(item => (
          <button
            key={item.id}
            id={`server-tab-${item.id}`}
            type='button'
            role='tab'
            className='tab'
            aria-selected={tab === item.id}
            aria-controls={`server-panel-${item.id}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className='server-panel' role='tabpanel' id={`server-panel-${tab}`} aria-labelledby={`server-tab-${tab}`}>
        {tab === 'info' && (
          <>
            <ServerStatusCard server={server} />
            <ServerInfoForm server={server} isAdmin={isAdmin} onChange={update} />
          </>
        )}
        {tab === 'items' && <ServerEntries server={server} isAdmin={isAdmin} onChange={update} />}
        {tab === 'participants' && <ServerParticipants server={server} />}
        {tab === 'staff' && isAdmin && <ServerStaffPanel server={server} />}
        {tab === 'publish' && <ServerPublish server={server} onChange={update} />}
      </div>
    </>
  );
}

export default function ServerDetail() {
  const params = useSearchParams();
  const id = params.get('id') ?? '';

  return (
    <ServersGate>
      {me =>
        /^\d{1,18}$/.test(id) ? (
          <Detail key={id} id={id} me={me} />
        ) : (
          <section className='panel'>
            <h2>서버를 찾을 수 없습니다.</h2>
            <div className='actions-row'>
              <Link className='btn btn-ghost' href='/launcher'>
                서버 목록
              </Link>
            </div>
          </section>
        )
      }
    </ServersGate>
  );
}
