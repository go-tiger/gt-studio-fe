'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ServersGate from './ServersGate';
import {
  createServer,
  SERVER_SLUG_PATTERN,
  type ServerVisibility,
  serverErrorMessage,
  VISIBILITY_OPTIONS,
} from '@/features/servers/lib/servers';
import {
  fetchLoaderVersions,
  fetchMinecraftVersions,
  groupVersions,
  MOD_LOADERS,
  type ModLoader,
  modLoaderLabel,
} from '@/shared/lib/minecraft';

type VersionList = { status: 'loading' } | { status: 'error' } | { status: 'ready'; versions: string[] };

function CreateForm() {
  const router = useRouter();
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [minecraftVersion, setMinecraftVersion] = useState('');
  const [modLoader, setModLoader] = useState<ModLoader>('fabric');
  const [loaderVersion, setLoaderVersion] = useState('');
  const [visibility, setVisibility] = useState<ServerVisibility>('public');
  const [mcVersions, setMcVersions] = useState<VersionList>({ status: 'loading' });
  const [loaderVersions, setLoaderVersions] = useState<VersionList>({ status: 'loading' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchMinecraftVersions().then(result => {
      if (!alive) return;
      if (result.ok) {
        setMcVersions({ status: 'ready', versions: result.versions });
        setMinecraftVersion(current => current || result.versions[0] || '');
      } else {
        setMcVersions({ status: 'error' });
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!minecraftVersion) return;
    let alive = true;
    fetchLoaderVersions(modLoader, minecraftVersion).then(result => {
      if (!alive) return;
      setLoaderVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' });
    });
    return () => {
      alive = false;
    };
  }, [modLoader, minecraftVersion]);

  function changeEnvironment(next: { minecraftVersion?: string; modLoader?: ModLoader }) {
    setLoaderVersions({ status: 'loading' });
    setLoaderVersion('');
    if (next.minecraftVersion !== undefined) setMinecraftVersion(next.minecraftVersion);
    if (next.modLoader !== undefined) setModLoader(next.modLoader);
  }

  const slugValid = slug.length >= 2 && slug.length <= 32 && SERVER_SLUG_PATTERN.test(slug);
  const slugError = slugTouched && slug !== '' && !slugValid;
  const lvOptions = loaderVersions.status === 'ready' ? loaderVersions.versions : [];
  const lvEmpty = loaderVersions.status === 'ready' && lvOptions.length === 0;
  const canSubmit = slugValid && name.trim() !== '' && minecraftVersion !== '' && loaderVersion !== '' && !submitting;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    const result = await createServer({
      slug,
      name: name.trim(),
      minecraftVersion,
      modLoader,
      loaderVersion,
      visibility,
    });
    if (result.ok) {
      router.replace(`/servers/view?id=${encodeURIComponent(result.data.id)}`);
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
            onChange={event => setName(event.target.value)}
          />
          <span className='hint'>런처 서버 목록에 표시됩니다. 총관리자만 바꿀 수 있습니다.</span>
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

        <div className='field'>
          <label htmlFor='sv-mc'>마인크래프트 버전</label>
          <select
            id='sv-mc'
            name='sv-mc'
            className='select'
            autoComplete='off'
            value={minecraftVersion}
            disabled={mcVersions.status !== 'ready'}
            onChange={event => changeEnvironment({ minecraftVersion: event.target.value })}
          >
            {mcVersions.status !== 'ready' && <option value=''>불러오는 중</option>}
            {mcVersions.status === 'ready' &&
              groupVersions(mcVersions.versions).map(group => (
                <optgroup key={group.label} label={group.label}>
                  {group.versions.map(version => (
                    <option key={version} value={version}>
                      {version}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
          {mcVersions.status === 'error' && (
            <span className='err' role='alert'>
              버전 목록을 불러오지 못했어요.
            </span>
          )}
          <span className='hint'>모드나 파일을 담은 뒤에는 게임 버전과 로더를 바꿀 수 없습니다.</span>
        </div>

        <div className='field'>
          <span className='lbl' id='sv-loader-label'>
            모드 로더
          </span>
          <div className='chips-row' role='group' aria-labelledby='sv-loader-label'>
            {MOD_LOADERS.map(loader => (
              <button
                key={loader.value}
                type='button'
                className='chip'
                aria-pressed={modLoader === loader.value}
                onClick={() => modLoader !== loader.value && changeEnvironment({ modLoader: loader.value })}
              >
                {loader.label}
              </button>
            ))}
          </div>
        </div>

        <div className='field'>
          <label htmlFor='sv-lv'>로더 버전</label>
          <select
            id='sv-lv'
            name='sv-lv'
            className='select'
            autoComplete='off'
            value={loaderVersion}
            disabled={loaderVersions.status !== 'ready' || lvEmpty}
            onChange={event => setLoaderVersion(event.target.value)}
          >
            <option value=''>
              {loaderVersions.status === 'loading'
                ? '로더 버전을 불러오는 중'
                : lvEmpty
                  ? '맞는 로더 버전이 없습니다'
                  : '로더 버전 선택'}
            </option>
            {lvOptions.map(version => (
              <option key={version} value={version}>
                {version}
              </option>
            ))}
          </select>
          <span className='hint'>
            {lvEmpty
              ? `${minecraftVersion}, ${modLoaderLabel(modLoader)}에 맞는 로더 버전이 없습니다.`
              : '최신 버전이 맨 위에 있습니다.'}
          </span>
          {loaderVersions.status === 'error' && (
            <span className='err' role='alert'>
              로더 버전 목록을 불러오지 못했어요.
            </span>
          )}
        </div>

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

      {error && (
        <p className='err' role='alert'>
          {error}
        </p>
      )}
      <div className='actions-row'>
        <button className='btn btn-main' type='submit' disabled={!canSubmit}>
          {submitting ? '만드는 중' : '서버 만들기'}
        </button>
        <Link className='btn btn-ghost' href='/servers'>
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
                <Link className='back-light' href='/servers'>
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
