'use client';

import { useEffect, useRef, useState } from 'react';
import ConfirmButton from '@/shared/components/ConfirmButton';
import {
  addParticipant,
  listParticipants,
  MINECRAFT_NAME_PATTERN,
  removeParticipant,
  type Server,
  type ServerParticipant,
  serverErrorMessage,
} from '@/features/servers/lib/servers';

type Props = {
  server: Server;
};

type ListState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; participants: ServerParticipant[] };

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export default function ServerParticipants({ server }: Props) {
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [filter, setFilter] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let alive = true;
    listParticipants(server.id).then(result => {
      if (!alive) return;
      setState(
        result.ok
          ? { status: 'ready', participants: result.data }
          : { status: 'error', message: serverErrorMessage(result.code, result.message) }
      );
    });
    return () => {
      alive = false;
    };
  }, [server.id, attempt]);

  const trimmed = name.trim();
  const valid = MINECRAFT_NAME_PATTERN.test(trimmed);
  const nameError = touched && trimmed !== '' && !valid;

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || adding) return;
    setAdding(true);
    setMessage(null);
    const result = await addParticipant(server.id, trimmed);
    setAdding(false);
    if (result.ok) {
      setState({ status: 'ready', participants: result.data });
      setMessage({ kind: 'ok', text: `추가했습니다: ${trimmed}` });
      setName('');
      setTouched(false);
    } else {
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  async function remove(participant: ServerParticipant) {
    setMessage(null);
    const result = await removeParticipant(server.id, participant.id);
    if (result.ok) {
      setState({ status: 'ready', participants: result.data });
      setMessage({ kind: 'ok', text: `뺐습니다: ${participant.minecraftName}` });
      headingRef.current?.focus();
    } else {
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  const participants = state.status === 'ready' ? state.participants : [];
  const shown = filter.trim()
    ? participants.filter(item => item.minecraftName.toLowerCase().includes(filter.trim().toLowerCase()))
    : participants;

  return (
    <>
      <form className='panel server-form' onSubmit={add} noValidate>
        <h2>참가자 추가</h2>
        <p className='muted'>
          {server.visibility === 'members_only'
            ? '참가자로 등록된 마인크래프트 계정으로 로그인한 사람만 런처에서 이 서버를 볼 수 있습니다.'
            : '이 서버는 지금 공개라서 참가자와 상관없이 누구나 볼 수 있습니다. 참가자는 공개 범위를 참가자 전용으로 바꿨을 때 쓰입니다.'}{' '}
          참가자는 추가하고 뺀 즉시 적용되며 게시가 필요 없습니다. 마인크래프트 서버의 화이트리스트는 따로 관리해
          주세요.
        </p>
        <div className='field'>
          <label htmlFor='pt-name'>마인크래프트 닉네임</label>
          <div className='row-inline'>
            <input
              id='pt-name'
              name='pt-name'
              className='input'
              autoComplete='off'
              spellCheck={false}
              value={name}
              maxLength={16}
              placeholder='예: Steve'
              aria-invalid={nameError}
              aria-describedby={nameError ? 'pt-name-err' : 'pt-name-hint'}
              onChange={event => setName(event.target.value)}
              onBlur={() => setTouched(true)}
            />
            <button type='submit' className='btn btn-main' disabled={!valid || adding}>
              {adding ? '확인 중' : '추가'}
            </button>
          </div>
          <span className='hint' id='pt-name-hint'>
            Mojang에서 계정을 확인해 UUID로 저장합니다. 닉네임을 나중에 바꿔도 같은 계정으로 인식합니다.
          </span>
          {nameError && (
            <span className='err' id='pt-name-err' role='alert'>
              영문, 숫자, 밑줄로 3~16자여야 합니다.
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
          참가자 {state.status === 'ready' ? `(${participants.length})` : ''}
        </h2>
        {state.status === 'loading' && <p className='muted'>불러오는 중</p>}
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
        {state.status === 'ready' && participants.length === 0 && <p className='muted'>아직 참가자가 없습니다.</p>}
        {state.status === 'ready' && participants.length > 10 && (
          <div className='field'>
            <label htmlFor='pt-filter'>닉네임 검색</label>
            <input
              id='pt-filter'
              name='pt-filter'
              className='input'
              autoComplete='off'
              value={filter}
              onChange={event => setFilter(event.target.value)}
            />
          </div>
        )}
        {state.status === 'ready' && participants.length > 0 && shown.length === 0 && (
          <p className='muted'>검색 결과가 없습니다.</p>
        )}
        {shown.length > 0 && (
          <ul className='admin-table server-people'>
            {shown.map(item => (
              <li key={item.id}>
                <strong>{item.minecraftName}</strong>
                <span className='muted server-uuid'>{item.minecraftUuid}</span>
                <span className='muted'>{formatDate(item.addedAt)}</span>
                <ConfirmButton
                  label='빼기'
                  confirmLabel='빼기'
                  ariaLabel={`${item.minecraftName} 빼기`}
                  question={`${item.minecraftName}을(를) 뺄까요?`}
                  onConfirm={() => void remove(item)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
