'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchLoaderVersions,
  fetchMinecraftVersions,
  groupVersions,
  MOD_LOADERS,
  type ModLoader,
  modLoaderLabel,
} from '@/lib/minecraft';
import { MEMORY_OPTIONS, type SetupBasic, updateBasic } from '@/lib/setup';
import type { StepProps } from './types';

const AUTOSAVE_MS = 800;

const SERVER_ADDRESS_PATTERN =
  /^(?=.{1,255}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*(?::\d{1,5})?$/;

type VersionList = { status: 'loading' } | { status: 'error' } | { status: 'ready'; versions: string[] };

type FieldErrors = Partial<Record<'launcherName' | 'serverAddress', string>>;

const MEMORY_RANGE_ERROR = '최소 메모리는 최대 메모리보다 클 수 없습니다.';

function validate(form: SetupBasic): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.launcherName.trim()) errors.launcherName = '런처 이름을 입력해 주세요.';
  const address = form.serverAddress.trim();
  if (address && !SERVER_ADDRESS_PATTERN.test(address)) {
    errors.serverAddress = '서버 주소는 play.example.com 또는 play.example.com:25565 형태로 입력해 주세요.';
  }
  return errors;
}

export default function StepBasic({ id, setup, locked, save, setSetup }: StepProps) {
  const [form, setForm] = useState<SetupBasic>(setup.basic);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [mcVersions, setMcVersions] = useState<VersionList>({ status: 'loading' });
  const [loaderVersions, setLoaderVersions] = useState<VersionList>({ status: 'loading' });
  const [changedEnvironment, setChangedEnvironment] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const pending = useRef<Partial<SetupBasic>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    fetchMinecraftVersions().then(
      result => alive && setMcVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' })
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetchLoaderVersions(form.modLoader, form.minecraftVersion).then(result => {
      if (!alive) return;
      setLoaderVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' });
    });
    return () => {
      alive = false;
    };
  }, [form.modLoader, form.minecraftVersion]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    pending.current = {};
    if (Object.keys(patch).length === 0) return;
    void save(
      () => updateBasic(id, patch),
      data => setSetup(() => data)
    ).then(result => {
      if (!result.ok && result.code === 'INVALID_MEMORY_RANGE') setMemoryError(MEMORY_RANGE_ERROR);
    });
  }, [id, save, setSetup]);

  useEffect(() => () => flush(), [flush]);

  function change(patch: Partial<SetupBasic>) {
    const next = { ...form, ...patch };
    setForm(next);
    const nextErrors = validate(next);
    setErrors(nextErrors);
    const queued: Record<string, unknown> = pending.current;
    for (const [key, value] of Object.entries(patch)) {
      if (key in nextErrors) delete queued[key];
      else queued[key] = typeof value === 'string' ? value.trim() : value;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_MS);
  }

  function changeMemory(which: 'min' | 'max', mb: number) {
    setMemoryError(null);
    if (which === 'min') change({ memoryMinMb: mb, memoryMaxMb: Math.max(mb, form.memoryMaxMb) });
    else change({ memoryMaxMb: mb, memoryMinMb: Math.min(mb, form.memoryMinMb) });
  }

  function changeEnvironment(patch: Partial<Pick<SetupBasic, 'minecraftVersion' | 'modLoader'>>) {
    setLoaderVersions({ status: 'loading' });
    change({ ...patch, loaderVersion: '' });
    setChangedEnvironment(true);
  }

  const lvOptions = loaderVersions.status === 'ready' ? loaderVersions.versions : [];
  const lvEmpty = loaderVersions.status === 'ready' && lvOptions.length === 0;

  return (
    <section className='panel'>
      <h2>기본 정보</h2>
      <fieldset className='plain' disabled={locked}>
        <div className='form-grid'>
          <div className='field'>
            <label htmlFor='s-name'>런처 이름</label>
            <input
              className='input'
              id='s-name'
              value={form.launcherName}
              maxLength={50}
              placeholder='예: 탑 오르기'
              aria-invalid={Boolean(errors.launcherName)}
              aria-describedby={errors.launcherName ? 's-name-err' : 's-name-hint'}
              onChange={event => change({ launcherName: event.target.value })}
            />
            <span className='hint' id='s-name-hint'>
              런처 상단과 설치 파일 이름에 쓰입니다.
            </span>
            {errors.launcherName && (
              <span className='err' id='s-name-err' role='alert'>
                {errors.launcherName}
              </span>
            )}
          </div>

          <div className='field'>
            <label htmlFor='s-mc'>마인크래프트 버전</label>
            <select
              className='select'
              id='s-mc'
              value={form.minecraftVersion}
              disabled={mcVersions.status !== 'ready'}
              onChange={event => changeEnvironment({ minecraftVersion: event.target.value })}
            >
              {mcVersions.status !== 'ready' && <option value={form.minecraftVersion}>{form.minecraftVersion}</option>}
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
          </div>

          <div className='field'>
            <span className='lbl' id='s-loader-label'>
              모드 로더
            </span>
            <div className='chips-row' role='group' aria-labelledby='s-loader-label'>
              {MOD_LOADERS.map(loader => (
                <button
                  key={loader.value}
                  type='button'
                  className='chip'
                  aria-pressed={form.modLoader === loader.value}
                  onClick={() => form.modLoader !== loader.value && changeEnvironment({ modLoader: loader.value })}
                >
                  {loader.label}
                </button>
              ))}
            </div>
          </div>

          <div className='field'>
            <label htmlFor='s-lv'>로더 버전</label>
            <select
              className='select'
              id='s-lv'
              value={form.loaderVersion}
              disabled={loaderVersions.status !== 'ready' || lvEmpty}
              aria-describedby='s-lv-hint'
              onChange={event => change({ loaderVersion: event.target.value })}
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
            <span className='hint' id='s-lv-hint'>
              {lvEmpty
                ? `${form.minecraftVersion}, ${modLoaderLabel(form.modLoader as ModLoader)}에 맞는 로더 버전이 없습니다.`
                : '최신 버전이 맨 위에 있습니다.'}
            </span>
            {loaderVersions.status === 'error' && (
              <span className='err' role='alert'>
                로더 버전 목록을 불러오지 못했어요.
              </span>
            )}
          </div>

          <div className='field'>
            <label htmlFor='s-addr'>서버 주소</label>
            <input
              className='input'
              id='s-addr'
              value={form.serverAddress}
              maxLength={255}
              placeholder='play.example.com'
              autoComplete='off'
              spellCheck={false}
              aria-invalid={Boolean(errors.serverAddress)}
              aria-describedby={errors.serverAddress ? 's-addr-err' : undefined}
              onChange={event => change({ serverAddress: event.target.value })}
            />
            {errors.serverAddress && (
              <span className='err' id='s-addr-err' role='alert'>
                {errors.serverAddress}
              </span>
            )}
          </div>

          <div className='field'>
            <label htmlFor='s-desc'>서버 설명 (한 줄)</label>
            <input
              className='input'
              id='s-desc'
              value={form.serverDescription}
              maxLength={60}
              placeholder='런처에 짧게 표시됩니다'
              onChange={event => change({ serverDescription: event.target.value })}
            />
          </div>

          <div className='field'>
            <label htmlFor='s-mem-min'>최소 메모리</label>
            <select
              className='select'
              id='s-mem-min'
              value={form.memoryMinMb}
              aria-describedby={memoryError ? 's-mem-err' : undefined}
              onChange={event => changeMemory('min', Number(event.target.value))}
            >
              {MEMORY_OPTIONS.map(mb => (
                <option key={mb} value={mb}>
                  {mb / 1024}GB
                </option>
              ))}
            </select>
          </div>

          <div className='field'>
            <label htmlFor='s-mem-max'>최대 메모리</label>
            <select
              className='select'
              id='s-mem-max'
              value={form.memoryMaxMb}
              aria-describedby={memoryError ? 's-mem-err' : undefined}
              onChange={event => changeMemory('max', Number(event.target.value))}
            >
              {MEMORY_OPTIONS.map(mb => (
                <option key={mb} value={mb}>
                  {mb / 1024}GB
                </option>
              ))}
            </select>
          </div>
          {memoryError && (
            <span className='err span2' id='s-mem-err' role='alert'>
              {memoryError}
            </span>
          )}
        </div>

        {changedEnvironment && setup.items.length > 0 && (
          <p className='hint notice-line' role='status'>
            담은 항목 중 새 버전과 맞지 않는 것은 2단계에서 표시됩니다.
          </p>
        )}
      </fieldset>
    </section>
  );
}
