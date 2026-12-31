'use client';

import { useEffect, useRef, useState } from 'react';
import ConfirmButton from '@/shared/components/ConfirmButton';
import {
  addStaff,
  DISCORD_USERNAME_PATTERN,
  listStaff,
  normalizeDiscordUsername,
  removeStaff,
  type Server,
  type ServerStaff,
  serverErrorMessage,
} from '@/features/servers/lib/servers';
import { formatDate } from '@/shared/lib/format';

type Props = {
  server: Server;
};

type ListState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; staff: ServerStaff[] };

export default function ServerStaffPanel({ server }: Props) {
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [username, setUsername] = useState('');
  const [touched, setTouched] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let alive = true;
    listStaff(server.id).then(result => {
      if (!alive) return;
      setState(
        result.ok
          ? { status: 'ready', staff: result.data }
          : { status: 'error', message: serverErrorMessage(result.code, result.message) }
      );
    });
    return () => {
      alive = false;
    };
  }, [server.id, attempt]);

  const normalized = normalizeDiscordUsername(username);
  const valid = DISCORD_USERNAME_PATTERN.test(normalized);
  const usernameError = touched && username.trim() !== '' && !valid;

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || adding) return;
    setAdding(true);
    setMessage(null);
    const result = await addStaff(server.id, normalized);
    setAdding(false);
    if (result.ok) {
      setState({ status: 'ready', staff: result.data });
      setMessage({ kind: 'ok', text: `운영진으로 지정했습니다: ${normalized}` });
      setUsername('');
      setTouched(false);
    } else {
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  async function remove(member: ServerStaff) {
    setMessage(null);
    const result = await removeStaff(server.id, member.userId);
    if (result.ok) {
      setState({ status: 'ready', staff: result.data });
      setMessage({ kind: 'ok', text: `운영진에서 뺐습니다: ${member.name}` });
      headingRef.current?.focus();
    } else {
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  const staff = state.status === 'ready' ? state.staff : [];

  return (
    <>
      <form className='panel server-form' onSubmit={add} noValidate>
        <h2>운영진 지정</h2>
        <p className='muted'>
          운영진은 이 서버의 정보, 공지, 주소, 모드, 파일, 참가자를 관리하고 게시할 수 있습니다. 서버 이름, 공개 범위,
          게임 버전과 로더, 서버 삭제, 운영진 지정은 총관리자만 할 수 있습니다.
        </p>
        <div className='field'>
          <label htmlFor='st-name'>Discord 사용자 이름</label>
          <div className='row-inline'>
            <input
              id='st-name'
              name='st-name'
              className='input'
              autoComplete='off'
              spellCheck={false}
              value={username}
              maxLength={34}
              placeholder='예: example_user'
              aria-invalid={usernameError}
              aria-describedby={usernameError ? 'st-name-err' : 'st-name-hint'}
              onChange={event => setUsername(event.target.value)}
              onBlur={() => setTouched(true)}
            />
            <button type='submit' className='btn btn-main' disabled={!valid || adding}>
              {adding ? '지정 중…' : '지정'}
            </button>
          </div>
          <span className='hint' id='st-name-hint'>
            GT Studio 웹에 한 번 로그인한 사람만 지정할 수 있습니다. 앞의 @는 지워도 됩니다.
          </span>
          {usernameError && (
            <span className='err' id='st-name-err' role='alert'>
              영문 소문자, 숫자, 밑줄, 점으로 2~32자여야 합니다.
            </span>
          )}
        </div>
        {message && (
          <p className={message.kind === 'ok' ? 'muted' : 'err'} role={message.kind === 'ok' ? 'status' : 'alert'}>
            {message.text}
          </p>
        )}
      </form>

      <section className='panel'>
        <h2 ref={headingRef} tabIndex={-1}>
          운영진 {state.status === 'ready' ? `(${staff.length})` : ''}
        </h2>
        {state.status === 'loading' && (
          <p className='muted' role='status'>
            불러오는 중…
          </p>
        )}
        {state.status === 'error' && (
          <>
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
          </>
        )}
        {state.status === 'ready' && staff.length === 0 && <p className='muted'>지정한 운영진이 없습니다.</p>}
        {staff.length > 0 && (
          <ul className='admin-table server-people'>
            {staff.map(member => (
              <li key={member.userId}>
                <span className='admin-person'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className='avatar-sm' src={member.avatarUrl} alt='' width={24} height={24} loading='lazy' />
                  <strong>{member.name}</strong>
                </span>
                <span className='muted'>{member.username ?? ''}</span>
                <span className='muted'>{formatDate(member.addedAt)}</span>
                <ConfirmButton
                  label='빼기'
                  confirmLabel='빼기'
                  ariaLabel={`${member.name} 운영진에서 빼기`}
                  danger
                  question={`${member.name}을(를) 운영진에서 뺄까요?`}
                  onConfirm={() => void remove(member)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
