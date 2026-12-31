'use client';

import { useEffect, useState } from 'react';
import ConfirmButton from '@/shared/components/ConfirmButton';
import {
  clearStaffAccount,
  getStaffAccount,
  MINECRAFT_NAME_PATTERN,
  type StaffAccount,
  serverErrorMessage,
  setStaffAccount,
} from '@/features/servers/lib/servers';

type State =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; account: StaffAccount | null };

function dashedUuid(uuid: string): string {
  return uuid.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

export default function StaffAccountCard() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    getStaffAccount().then(result => {
      if (!alive) return;
      setState(
        result.ok
          ? { status: 'ready', account: result.data }
          : { status: 'error', message: serverErrorMessage(result.code, result.message) }
      );
    });
    return () => {
      alive = false;
    };
  }, []);

  const [touched, setTouched] = useState(false);
  const [changing, setChanging] = useState(false);
  const trimmed = name.trim();
  const valid = MINECRAFT_NAME_PATTERN.test(trimmed);
  const nameError = touched && trimmed !== '' && !valid;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setNotice(null);
    const result = await setStaffAccount(trimmed);
    setBusy(false);
    if (result.ok) {
      setState({ status: 'ready', account: result.data });
      setName('');
      setTouched(false);
      setChanging(false);
      setNotice({ kind: 'ok', text: `연결했습니다: ${result.data.minecraftName}` });
    } else {
      setNotice({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  async function clear() {
    setNotice(null);
    const result = await clearStaffAccount();
    if (result.ok) {
      setState({ status: 'ready', account: null });
      setNotice({ kind: 'ok', text: '연결을 끊었습니다.' });
    } else {
      setNotice({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  if (state.status === 'loading') return null;
  if (state.status === 'error') {
    return (
      <section className='panel'>
        <h2>런처에서 사용하는 계정</h2>
        <p className='err' role='alert'>
          {state.message}
        </p>
      </section>
    );
  }

  if (state.account && !changing) {
    return (
      <section className='panel env-summary'>
        <h2>런처에서 사용하는 계정</h2>
        <p className='env-value'>
          {state.account.minecraftName} <span className='server-code'>({dashedUuid(state.account.minecraftUuid)})</span>
        </p>
        <span className='account-actions'>
          <button className='btn btn-ghost sm' type='button' onClick={() => setChanging(true)}>
            바꾸기
          </button>
          <ConfirmButton onConfirm={clear} label='연결 끊기' question='이 계정 연결을 끊을까요?' confirmLabel='끊기' />
        </span>
        {notice && (
          <p
            role={notice.kind === 'error' ? 'alert' : 'status'}
            className={notice.kind === 'error' ? 'err account-notice' : 'muted account-notice'}
          >
            {notice.text}
          </p>
        )}
      </section>
    );
  }

  return (
    <form className='panel server-form' onSubmit={save} noValidate>
      <h2>런처에서 사용하는 계정</h2>
      <p className='muted'>
        런처에 로그인할 마인크래프트 계정을 연결하면, 내가 맡은 서버를 공개 전(준비 중)에도 런처에서 볼 수 있습니다.
        총관리자는 모든 서버가 보입니다.
      </p>
      {!state.account && <p className='muted'>아직 연결한 계정이 없습니다.</p>}
      <div className='field'>
        <label htmlFor='sa-name'>{state.account ? '다른 계정으로 바꾸기' : '마인크래프트 닉네임'}</label>
        <div className='row-inline'>
          <input
            id='sa-name'
            name='sa-name'
            className='input'
            autoComplete='off'
            spellCheck={false}
            value={name}
            maxLength={16}
            placeholder='예: Steve'
            aria-invalid={nameError}
            aria-describedby={nameError ? 'sa-name-err' : undefined}
            onChange={event => setName(event.target.value)}
            onBlur={() => setTouched(true)}
          />
          <button type='submit' className='btn btn-main' disabled={!valid || busy}>
            {busy ? '확인하는 중…' : '연결'}
          </button>
          {state.account && (
            <button
              type='button'
              className='btn btn-ghost'
              onClick={() => {
                setChanging(false);
                setName('');
                setTouched(false);
                setNotice(null);
              }}
            >
              취소
            </button>
          )}
        </div>
        {nameError && (
          <span className='err' id='sa-name-err' role='alert'>
            영문, 숫자, 밑줄로 3~16자여야 합니다.
          </span>
        )}
      </div>
      {notice && (
        <p role={notice.kind === 'error' ? 'alert' : 'status'} className={notice.kind === 'error' ? 'err' : 'muted'}>
          {notice.text}
        </p>
      )}
    </form>
  );
}
