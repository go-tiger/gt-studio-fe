'use client';

import { useEffect, useState } from 'react';
import { type SetupDecor, updateDecor } from '@/features/setup/lib/setup';
import { SaveRetry, useAutosave } from './autosave';
import LauncherPreview from './LauncherPreview';
import type { StepProps } from '@/features/setup/lib/types';

type UrlField =
  | 'backgroundUrl'
  | 'logoUrl'
  | 'discordUrl'
  | 'homepageUrl'
  | 'youtubeUrl'
  | 'xUrl'
  | 'instagramUrl'
  | 'soopUrl'
  | 'chzzkUrl';

const URL_FIELDS: { key: UrlField; id: string; label: string; placeholder: string; hint?: string }[] = [
  {
    key: 'backgroundUrl',
    id: 'd-bg',
    label: '배경 이미지 링크',
    placeholder: 'https://…/background.png',
    hint: '16:9 이미지를 권장합니다.',
  },
  { key: 'logoUrl', id: 'd-logo', label: '로고 이미지 링크', placeholder: 'https://…/logo.png' },
  { key: 'discordUrl', id: 'd-discord', label: 'Discord 주소', placeholder: 'https://discord.gg/…' },
  { key: 'homepageUrl', id: 'd-home', label: '홈페이지 주소', placeholder: 'https://…' },
  { key: 'youtubeUrl', id: 'd-youtube', label: '유튜브 주소', placeholder: 'https://www.youtube.com/@…' },
  { key: 'xUrl', id: 'd-x', label: 'X 주소', placeholder: 'https://x.com/…' },
  { key: 'instagramUrl', id: 'd-instagram', label: '인스타그램 주소', placeholder: 'https://www.instagram.com/…' },
  { key: 'soopUrl', id: 'd-soop', label: 'SOOP 주소', placeholder: 'https://www.sooplive.com/…' },
  { key: 'chzzkUrl', id: 'd-chzzk', label: '치지직 주소', placeholder: 'https://chzzk.naver.com/…' },
];

const URL_FORMAT_ERROR = 'http:// 또는 https:// 로 시작하는 주소를 입력해 주세요.';

function urlError(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 2048) return '주소는 2048자까지 쓸 수 있습니다.';
  try {
    const { protocol } = new URL(trimmed);
    if (protocol === 'https:' || protocol === 'http:') return null;
  } catch {
    return URL_FORMAT_ERROR;
  }
  return URL_FORMAT_ERROR;
}

function validLink(value: string): string | null {
  const trimmed = value.trim();
  return trimmed && !urlError(trimmed) ? trimmed : null;
}

export default function StepDecor({ id, setup, locked, save, setSetup }: StepProps) {
  const [form, setForm] = useState<SetupDecor>(setup.decor);
  const [errors, setErrors] = useState<Partial<Record<UrlField, string>>>({});
  const [broken, setBroken] = useState<Partial<Record<'backgroundUrl' | 'logoUrl', string>>>({});
  const { queue, flush, failed } = useAutosave<SetupDecor>({ id, save, setSetup, send: updateDecor });
  const probeUrl = form.backgroundUrl.trim();
  useEffect(() => {
    if (!probeUrl || urlError(probeUrl)) return;
    const probe = new window.Image();
    probe.onerror = () => setBroken(prev => ({ ...prev, backgroundUrl: probeUrl }));
    probe.src = probeUrl;
    return () => {
      probe.onerror = null;
    };
  }, [probeUrl]);

  function change(key: keyof SetupDecor, value: string) {
    setForm(prev => ({ ...prev, [key]: value }));
    const error = key === 'notice' ? null : urlError(value);
    if (key !== 'notice') setErrors(prev => ({ ...prev, [key]: error ?? undefined }));
    queue(key, error ? undefined : value.trim());
  }

  const { launcherName } = setup.basic;
  const name = launcherName || '런처 이름';
  const background = form.backgroundUrl.trim();
  const logo = form.logoUrl.trim();
  const showBackground = Boolean(background) && !urlError(background) && broken.backgroundUrl !== background;
  const showLogo = Boolean(logo) && !urlError(logo) && broken.logoUrl !== logo;
  const imageFailed =
    (Boolean(background) && broken.backgroundUrl === background) || (Boolean(logo) && broken.logoUrl === logo);

  return (
    <>
      <section className='panel preview-panel'>
        <h2>미리보기</h2>
        <LauncherPreview
          name={name}
          logoUrl={showLogo ? logo : null}
          backgroundUrl={showBackground ? background : null}
          notice={form.notice}
          discordUrl={validLink(form.discordUrl)}
          homepageUrl={validLink(form.homepageUrl)}
          youtubeUrl={validLink(form.youtubeUrl)}
          xUrl={validLink(form.xUrl)}
          instagramUrl={validLink(form.instagramUrl)}
          soopUrl={validLink(form.soopUrl)}
          chzzkUrl={validLink(form.chzzkUrl)}
          onLogoError={() => setBroken(prev => ({ ...prev, logoUrl: logo }))}
        />
        {imageFailed && (
          <p className='err' role='alert'>
            이미지를 불러오지 못했습니다. 링크를 확인해 주세요.
          </p>
        )}
      </section>
      <section className='panel'>
        <h2>런처 꾸미기</h2>
        <fieldset className='plain' disabled={locked}>
          {URL_FIELDS.slice(0, 2).map(field => urlInput(field))}
          <div className='field'>
            <label htmlFor='d-notice'>공지 문구</label>
            <textarea
              className='textarea'
              id='d-notice'
              rows={3}
              maxLength={500}
              value={form.notice}
              placeholder='런처 첫 화면에 보이는 공지'
              onChange={event => change('notice', event.target.value)}
            />
          </div>
          {URL_FIELDS.slice(2).map(field => urlInput(field))}
        </fieldset>
        <SaveRetry failed={failed} onRetry={flush} />
      </section>
    </>
  );

  function urlInput(field: (typeof URL_FIELDS)[number]) {
    const error = errors[field.key];
    const describedBy = [field.hint && `${field.id}-hint`, error && `${field.id}-err`].filter(Boolean).join(' ');
    return (
      <div className='field' key={field.key}>
        <label htmlFor={field.id}>{field.label}</label>
        <input
          className='input'
          id={field.id}
          type='url'
          value={form[field.key]}
          maxLength={2048}
          placeholder={field.placeholder}
          autoComplete='off'
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          onChange={event => change(field.key, event.target.value)}
        />
        {field.hint && (
          <span className='hint' id={`${field.id}-hint`}>
            {field.hint}
          </span>
        )}
        {error && (
          <span className='err' id={`${field.id}-err`} role='alert'>
            {error}
          </span>
        )}
      </div>
    );
  }
}
