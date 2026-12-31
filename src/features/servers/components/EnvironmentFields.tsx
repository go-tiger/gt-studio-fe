'use client';

import { useEffect, useRef, useState } from 'react';
import {
  fetchLoaderVersions,
  fetchMinecraftVersions,
  groupVersions,
  MOD_LOADERS,
  type ModLoader,
  modLoaderLabel,
} from '@/shared/lib/minecraft';

export type EnvironmentValue = {
  minecraftVersion: string;
  modLoader: ModLoader;
  loaderVersion: string;
};

type VersionList = { status: 'loading' } | { status: 'error' } | { status: 'ready'; versions: string[] };

type Props = {
  idPrefix: string;
  value: EnvironmentValue;
  onChange: (value: EnvironmentValue) => void;
};

export default function EnvironmentFields({ idPrefix, value, onChange }: Props) {
  const [mcVersions, setMcVersions] = useState<VersionList>({ status: 'loading' });
  const [loaderVersions, setLoaderVersions] = useState<VersionList>({ status: 'loading' });
  const latest = useRef({ value, onChange });

  useEffect(() => {
    latest.current = { value, onChange };
  });

  useEffect(() => {
    let alive = true;
    fetchMinecraftVersions().then(result => {
      if (!alive) return;
      if (!result.ok) {
        setMcVersions({ status: 'error' });
        return;
      }
      setMcVersions({ status: 'ready', versions: result.versions });
      const { value: current, onChange: change } = latest.current;
      if (!current.minecraftVersion && result.versions[0]) {
        change({ ...current, minecraftVersion: result.versions[0] });
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!value.minecraftVersion) return;
    let alive = true;
    fetchLoaderVersions(value.modLoader, value.minecraftVersion).then(result => {
      if (!alive) return;
      setLoaderVersions(result.ok ? { status: 'ready', versions: result.versions } : { status: 'error' });
    });
    return () => {
      alive = false;
    };
  }, [value.modLoader, value.minecraftVersion]);

  function changeEnvironment(next: Partial<Pick<EnvironmentValue, 'minecraftVersion' | 'modLoader'>>) {
    setLoaderVersions({ status: 'loading' });
    onChange({ ...value, ...next, loaderVersion: '' });
  }

  const lvOptions = loaderVersions.status === 'ready' ? loaderVersions.versions : [];
  const lvEmpty = loaderVersions.status === 'ready' && lvOptions.length === 0;
  const mcId = `${idPrefix}-mc`;
  const loaderLabelId = `${idPrefix}-loader-label`;
  const lvId = `${idPrefix}-lv`;

  return (
    <>
      <div className='field'>
        <label htmlFor={mcId}>마인크래프트 버전</label>
        <select
          id={mcId}
          name={mcId}
          className='select'
          autoComplete='off'
          value={value.minecraftVersion}
          disabled={mcVersions.status !== 'ready'}
          aria-invalid={mcVersions.status === 'error'}
          aria-describedby={mcVersions.status === 'error' ? `${mcId}-err` : undefined}
          onChange={event => changeEnvironment({ minecraftVersion: event.target.value })}
        >
          {mcVersions.status !== 'ready' && (
            <option value={value.minecraftVersion}>{value.minecraftVersion || '불러오는 중…'}</option>
          )}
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
          <span className='err' id={`${mcId}-err`} role='alert'>
            버전 목록을 불러오지 못했어요.
          </span>
        )}
      </div>

      <div className='field'>
        <span className='lbl' id={loaderLabelId}>
          모드 로더
        </span>
        <div className='chips-row' role='group' aria-labelledby={loaderLabelId}>
          {MOD_LOADERS.map(loader => (
            <button
              key={loader.value}
              type='button'
              className='chip'
              aria-pressed={value.modLoader === loader.value}
              onClick={() => value.modLoader !== loader.value && changeEnvironment({ modLoader: loader.value })}
            >
              {loader.label}
            </button>
          ))}
        </div>
      </div>

      <div className='field'>
        <label htmlFor={lvId}>로더 버전</label>
        <select
          id={lvId}
          name={lvId}
          className='select'
          autoComplete='off'
          value={value.loaderVersion}
          disabled={loaderVersions.status !== 'ready' || lvEmpty}
          aria-invalid={loaderVersions.status === 'error'}
          aria-describedby={loaderVersions.status === 'error' ? `${lvId}-err` : undefined}
          onChange={event => onChange({ ...value, loaderVersion: event.target.value })}
        >
          <option value=''>
            {loaderVersions.status === 'loading'
              ? '로더 버전을 불러오는 중…'
              : lvEmpty
                ? '맞는 로더 버전이 없습니다'
                : '로더 버전 선택'}
          </option>
          {value.loaderVersion && !lvOptions.includes(value.loaderVersion) && loaderVersions.status === 'ready' && (
            <option value={value.loaderVersion}>{value.loaderVersion}</option>
          )}
          {lvOptions.map(version => (
            <option key={version} value={version}>
              {version}
            </option>
          ))}
        </select>
        <span className='hint'>
          {lvEmpty
            ? `${value.minecraftVersion}, ${modLoaderLabel(value.modLoader)}에 맞는 로더 버전이 없습니다.`
            : '최신 버전이 맨 위에 있습니다.'}
        </span>
        {loaderVersions.status === 'error' && (
          <span className='err' id={`${lvId}-err`} role='alert'>
            로더 버전 목록을 불러오지 못했어요.
          </span>
        )}
      </div>
    </>
  );
}
