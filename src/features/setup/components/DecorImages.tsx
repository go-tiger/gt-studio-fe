'use client';

import ConfirmButton from '@/shared/components/ConfirmButton';
import { type FormEvent, useRef, useState } from 'react';
import {
  addBackgroundLink,
  backgroundSrc,
  removeBackground,
  removeLogo,
  uploadBackground,
  uploadLogo,
} from '@/features/setup/lib/setup';
import type { StepProps } from '@/features/setup/lib/types';

const BACKGROUND_MAX = 10;
const IMAGE_MAX_MB = 10;

type Props = Pick<StepProps, 'id' | 'setup' | 'locked' | 'save' | 'setSetup'> & {
  logoSrc: string | null;
  onLogoUploaded: () => void;
};

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function DecorImages({ id, setup, locked, save, setSetup, logoSrc, onLogoUploaded }: Props) {
  const { backgrounds, logoUploaded } = setup.decor;
  const logoInput = useRef<HTMLInputElement>(null);
  const backgroundInput = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [backgroundError, setBackgroundError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'logo' | 'background' | 'link' | null>(null);
  const [linkUrl, setLinkUrl] = useState('');

  const apply = (data: typeof setup) => setSetup(() => data);

  async function onLogoFile(file: File | undefined) {
    if (!file) return;
    setLogoError(null);
    setBusy('logo');
    const result = await save(() => uploadLogo(id, file), apply);
    setBusy(null);
    if (!result.ok) {
      setLogoError(result.message ?? '로고를 올리지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      return;
    }
    onLogoUploaded();
  }

  async function onLogoRemove() {
    setLogoError(null);
    const result = await save(() => removeLogo(id), apply);
    if (!result.ok) setLogoError(result.message ?? '로고를 지우지 못했습니다.');
  }

  async function onBackgroundFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBackgroundError(null);
    setBusy('background');
    for (const file of Array.from(files)) {
      const result = await save(() => uploadBackground(id, file), apply);
      if (!result.ok) {
        setBackgroundError(`${file.name}: ${result.message ?? '올리지 못했습니다. 잠시 뒤 다시 시도해 주세요.'}`);
        break;
      }
    }
    setBusy(null);
  }

  async function onBackgroundLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = linkUrl.trim();
    if (!url) return;
    setBackgroundError(null);
    setBusy('link');
    const result = await save(() => addBackgroundLink(id, url), apply);
    setBusy(null);
    if (!result.ok) {
      setBackgroundError(result.message ?? '링크를 추가하지 못했습니다. 주소를 확인해 주세요.');
      return;
    }
    setLinkUrl('');
  }

  async function onBackgroundRemove(backgroundId: string) {
    setBackgroundError(null);
    const result = await save(() => removeBackground(id, backgroundId), apply);
    if (!result.ok) setBackgroundError(result.message ?? '지우지 못했습니다.');
  }

  const full = backgrounds.length >= BACKGROUND_MAX;

  return (
    <>
      <div className='field'>
        <span className='lbl'>로고 파일 올리기</span>
        <div className='row-inline'>
          <button
            type='button'
            className='btn btn-main sm'
            disabled={locked || busy !== null}
            onClick={() => logoInput.current?.click()}
          >
            {busy === 'logo' ? '올리는 중' : logoUploaded ? '다른 로고 올리기' : '로고 올리기'}
          </button>
          {logoUploaded && (
            <ConfirmButton
              label='올린 로고 지우기'
              confirmLabel='지우기'
              question='올린 로고 지울까요?'
              disabled={locked}
              onConfirm={() => void onLogoRemove()}
            />
          )}
          {logoUploaded && logoSrc && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className='decor-thumb logo' src={logoSrc} alt='올린 로고' width={48} height={48} />
            </>
          )}
        </div>
        <input
          ref={logoInput}
          type='file'
          accept='image/png'
          hidden
          onChange={event => {
            void onLogoFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <span className='hint'>
          PNG 파일, 512x512 크기만 쓸 수 있습니다. 위 링크와 둘 중 하나만 쓰이고, 나중에 한 것이 적용됩니다.
        </span>
        {logoError && (
          <span className='err' role='alert'>
            {logoError}
          </span>
        )}
      </div>

      <div className='field'>
        <span className='lbl'>
          배경 이미지 ({backgrounds.length}/{BACKGROUND_MAX})
        </span>
        <span className='hint'>
          JPG 파일만 쓸 수 있고 한 장은 {IMAGE_MAX_MB}MB까지입니다. 16:9 이미지를 권장합니다. 런처를 켤 때마다 올린
          이미지 중 하나가 무작위로 배경이 됩니다. 하나도 올리지 않으면 기본 배경이 쓰입니다.
        </span>
        {backgrounds.length > 0 && (
          <ul className='decor-bg-list'>
            {backgrounds.map((background, index) => (
              <li key={background.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className='decor-thumb'
                  src={backgroundSrc(id, background)}
                  alt={`배경 이미지 ${index + 1}`}
                  loading='lazy'
                />
                <span className='meta'>
                  {background.source === 'upload' ? '파일' : '링크'} {formatSize(background.size)}
                </span>
                <ConfirmButton
                  label='지우기'
                  confirmLabel='지우기'
                  ariaLabel={`배경 이미지 ${index + 1} 지우기`}
                  question={`배경 이미지 ${index + 1} 지울까요?`}
                  disabled={locked}
                  onConfirm={() => void onBackgroundRemove(background.id)}
                />
              </li>
            ))}
          </ul>
        )}
        <div className='row-inline'>
          <button
            type='button'
            className='btn btn-main sm'
            disabled={locked || full || busy !== null}
            onClick={() => backgroundInput.current?.click()}
          >
            {busy === 'background' ? '올리는 중' : '배경 올리기'}
          </button>
        </div>
        <input
          ref={backgroundInput}
          type='file'
          accept='image/jpeg'
          multiple
          hidden
          onChange={event => {
            void onBackgroundFiles(event.target.files);
            event.target.value = '';
          }}
        />
        <form className='row-inline' onSubmit={onBackgroundLink}>
          <input
            name='background-link'
            className='input'
            type='url'
            value={linkUrl}
            maxLength={2048}
            placeholder='https://…/background.jpg'
            aria-label='배경 이미지 링크'
            autoComplete='off'
            spellCheck={false}
            disabled={locked || full}
            onChange={event => setLinkUrl(event.target.value)}
          />
          <button type='submit' className='btn btn-ghost' disabled={locked || full || busy !== null || !linkUrl.trim()}>
            {busy === 'link' ? '확인 중' : '링크로 추가'}
          </button>
        </form>
        {backgroundError && (
          <span className='err' role='alert'>
            {backgroundError}
          </span>
        )}
      </div>
    </>
  );
}
