'use client';

import { useEffect, useState } from 'react';
import {
  getServerStatus,
  type Server,
  type ServerStatus,
  type ServerStatusValue,
  serverErrorMessage,
  setServerStatus,
  STATUS_OPTIONS,
} from '@/features/servers/lib/servers';

type Props = {
  server: Server;
};

type LoadState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; saved: ServerStatus };

const MESSAGE_MAX = 200;

export default function ServerStatusCard({ server }: Props) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [value, setValue] = useState<ServerStatusValue>('open');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    getServerStatus(server.id).then(result => {
      if (!alive) return;
      if (result.ok) {
        setState({ status: 'ready', saved: result.data });
        setValue(result.data.status);
        setMessage(result.data.message ?? '');
      } else {
        setState({ status: 'error', message: serverErrorMessage(result.code, result.message) });
      }
    });
    return () => {
      alive = false;
    };
  }, [server.id]);

  const dirty =
    state.status === 'ready' && (state.saved.status !== value || (state.saved.message ?? '') !== message.trim());
  const hint = STATUS_OPTIONS.find(option => option.value === value)?.hint ?? '';

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!dirty || saving) return;
    setSaving(true);
    setNotice(null);
    const result = await setServerStatus(server.id, { status: value, message: message.trim() || null });
    setSaving(false);
    if (result.ok) {
      setState({ status: 'ready', saved: result.data });
      setMessage(result.data.message ?? '');
      setNotice({ kind: 'ok', text: '저장했습니다. 게시하지 않아도 바로 런처에 반영됩니다.' });
    } else {
      setNotice({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  return (
    <form className='panel server-form' onSubmit={save} noValidate>
      <h2>서버 상태</h2>
      <p className='muted'>런처 서버 목록에 보이는 상태입니다. 게시와 상관없이 저장하는 즉시 적용됩니다.</p>
      {state.status === 'loading' && (
        <p className='muted' role='status'>
          불러오는 중…
        </p>
      )}
      {state.status === 'error' && (
        <p className='err' role='alert'>
          {state.message}
        </p>
      )}
      {state.status === 'ready' && (
        <>
          <div className='field'>
            <label htmlFor='st-status'>상태</label>
            <select
              id='st-status'
              name='st-status'
              className='input narrow'
              autoComplete='off'
              value={value}
              onChange={event => setValue(event.target.value as ServerStatusValue)}
            >
              {STATUS_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className='muted'>{hint}</p>
          </div>
          <div className='field'>
            <label htmlFor='st-message'>안내 문구</label>
            <input
              id='st-message'
              name='st-message'
              className='input'
              autoComplete='off'
              value={message}
              maxLength={MESSAGE_MAX}
              placeholder='예: 시즌 종료, 다음 시즌은 3월에 열립니다'
              onChange={event => setMessage(event.target.value)}
            />
          </div>
          <div className='row-inline'>
            <button type='submit' className='btn btn-main' disabled={!dirty || saving}>
              {saving ? '저장하는 중…' : '저장'}
            </button>
          </div>
          {notice && (
            <p
              role={notice.kind === 'error' ? 'alert' : 'status'}
              className={notice.kind === 'error' ? 'err' : 'muted'}
            >
              {notice.text}
            </p>
          )}
        </>
      )}
    </form>
  );
}
