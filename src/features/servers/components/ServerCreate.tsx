'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useBeforeUnload } from '@/shared/lib/useBeforeUnload';
import EnvironmentFields, { type EnvironmentValue } from './EnvironmentFields';
import ServersGate from './ServersGate';
import {
  createServer,
  SERVER_SLUG_PATTERN,
  type ServerVisibility,
  serverErrorMessage,
  VISIBILITY_OPTIONS,
} from '@/features/servers/lib/servers';

function CreateForm() {
  const router = useRouter();
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [environment, setEnvironment] = useState<EnvironmentValue>({
    minecraftVersion: '',
    modLoader: 'fabric',
    loaderVersion: '',
  });
  const [visibility, setVisibility] = useState<ServerVisibility>('public');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const slugValid = slug.length >= 2 && slug.length <= 32 && SERVER_SLUG_PATTERN.test(slug);
  useBeforeUnload(!submitting && (slug !== '' || name.trim() !== ''));
  const slugError = (slugTouched || submitted) && !slugValid;
  const nameError = submitted && name.trim() === '';
  const loaderError = submitted && (environment.minecraftVersion === '' || environment.loaderVersion === '');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (!slugValid || name.trim() === '' || environment.minecraftVersion === '' || environment.loaderVersion === '') {
      setSubmitted(true);
      const firstInvalid =
        name.trim() === ''
          ? 'sv-name'
          : !slugValid
            ? 'sv-slug'
            : environment.minecraftVersion === ''
              ? 'sv-mc'
              : 'sv-lv';
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await createServer({ slug, name: name.trim(), ...environment, visibility });
    if (result.ok) {
      router.replace(`/launcher/view?id=${encodeURIComponent(result.data.id)}`);
      return;
    }
    setError(serverErrorMessage(result.code, result.message));
    setSubmitting(false);
  }

  return (
    <form className='panel server-form' onSubmit={submit} noValidate>
      <h2>서버 정보</h2>
      <div className='form-grid'>
        <div className='field'>
          <label htmlFor='sv-name'>서버 이름</label>
          <input
            id='sv-name'
            name='sv-name'
            className='input'
            autoComplete='off'
            value={name}
            maxLength={50}
            placeholder='예: 마크 카페'
            aria-required='true'
            aria-invalid={nameError}
            aria-describedby={nameError ? 'sv-name-err' : 'sv-name-hint'}
            onChange={event => setName(event.target.value)}
          />
          <span className='hint' id='sv-name-hint'>
            런처 서버 목록에 표시됩니다. 총관리자만 바꿀 수 있습니다.
          </span>
          {nameError && (
            <span className='err' id='sv-name-err' role='alert'>
              서버 이름을 입력해 주세요.
            </span>
          )}
        </div>

        <div className='field'>
          <label htmlFor='sv-slug'>주소 이름</label>
          <input
            id='sv-slug'
            name='sv-slug'
            className='input'
            autoComplete='off'
            spellCheck={false}
            value={slug}
            maxLength={32}
            placeholder='minecraft-cafe'
            aria-required='true'
            aria-invalid={slugError}
            aria-describedby={slugError ? 'sv-slug-err' : 'sv-slug-hint'}
            onChange={event => setSlug(event.target.value.trim().toLowerCase())}
            onBlur={() => setSlugTouched(true)}
          />
          <span className='hint' id='sv-slug-hint'>
            소문자, 숫자, 하이픈으로 2~32자. 만든 뒤에는 바꿀 수 없고, 서버를 지워도 다시 쓸 수 없습니다.
          </span>
          {slugError && (
            <span className='err' id='sv-slug-err' role='alert'>
              소문자, 숫자, 하이픈만 쓸 수 있고 하이픈으로 시작하거나 끝날 수 없습니다. 2~32자로 입력해 주세요.
            </span>
          )}
        </div>

        <EnvironmentFields idPrefix='sv' value={environment} onChange={setEnvironment} />
        {loaderError && (
          <p className='err' role='alert'>
            게임 버전과 로더 버전을 모두 골라 주세요.
          </p>
        )}

        <div className='field'>
          <span className='lbl' id='sv-vis-label'>
            공개 범위
          </span>
          <div className='radio-row' role='radiogroup' aria-labelledby='sv-vis-label'>
            {VISIBILITY_OPTIONS.map(option => (
              <label key={option.value}>
                <input
                  type='radio'
                  name='sv-vis'
                  value={option.value}
                  checked={visibility === option.value}
                  onChange={() => setVisibility(option.value)}
                />
                <span>
                  {option.label}
                  <span className='hint'> {option.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <p className='muted'>모드나 파일을 담은 뒤에는 게임 버전과 로더를 바꿀 수 없습니다.</p>

      {error && (
        <p className='err' role='alert'>
          {error}
        </p>
      )}
      <div className='actions-row'>
        <button className='btn btn-main' type='submit' disabled={submitting}>
          {submitting ? '만드는 중…' : '서버 만들기'}
        </button>
        <Link className='btn btn-ghost' href='/launcher'>
          취소
        </Link>
      </div>
    </form>
  );
}

export default function ServerCreate() {
  return (
    <ServersGate>
      {me =>
        me.role === 'admin' ? (
          <>
            <div className='page-head'>
              <div>
                <Link className='back-light' href='/launcher'>
                  서버 목록
                </Link>
                <h1>새 서버</h1>
              </div>
            </div>
            <CreateForm />
          </>
        ) : (
          <section className='panel'>
            <h2>총관리자만 서버를 만들 수 있습니다.</h2>
          </section>
        )
      }
    </ServersGate>
  );
}
