'use client';

import { type FormEvent, useState } from 'react';
import {
  adminInstallerDownloadUrl,
  deleteInstaller,
  INSTALLER_EXTENSIONS,
  INSTALLER_MAX_MB,
  INSTALLER_VERSION_PATTERN,
  installerExtensionOk,
  uploadInstaller,
} from '@/features/admin/lib/admin';
import {
  type CommissionStatus,
  type Installer,
  INSTALLER_PLATFORM_LABEL,
  INSTALLER_PLATFORMS,
  type InstallerPlatform,
} from '@/features/commission/lib/commissions';
import { formatDateTime, formatMb } from '@/shared/lib/format';

export default function AdminInstallerPanel({
  id,
  status,
  installers: initial,
  onChanged,
}: {
  id: string;
  status: CommissionStatus;
  installers: Installer[];
  onChanged: () => void;
}) {
  const [installers, setInstallers] = useState(initial);
  const [syncedFrom, setSyncedFrom] = useState(initial);
  if (initial !== syncedFrom) {
    setSyncedFrom(initial);
    setInstallers(initial);
  }
  const [platform, setPlatform] = useState<InstallerPlatform>('windows');
  const [version, setVersion] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [removing, setRemoving] = useState<InstallerPlatform | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const uploading = progress !== null;
  const lastVersion = [...installers].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.version;
  const ready = status === 'review' || status === 'completed';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    const trimmed = version.trim();
    if (!INSTALLER_VERSION_PATTERN.test(trimmed)) {
      setError('버전은 영문, 숫자, 점(.), +, - 로 32자 안에서 적어 주세요.');
      return;
    }
    if (!file) {
      setError('파일을 골라 주세요.');
      return;
    }
    if (!installerExtensionOk(platform, file.name)) {
      setError(
        `${INSTALLER_PLATFORM_LABEL[platform]} 설치 파일은 ${INSTALLER_EXTENSIONS[platform].join(', ')} 만 올릴 수 있습니다.`
      );
      return;
    }
    if (file.size > INSTALLER_MAX_MB * 1024 * 1024) {
      setError(`파일은 ${INSTALLER_MAX_MB}MB 까지 올릴 수 있습니다.`);
      return;
    }
    setProgress(0);
    const result = await uploadInstaller(id, platform, trimmed, file, setProgress);
    setProgress(null);
    if (result.ok) {
      setInstallers(result.data);
      setFile(null);
      setFileKey(key => key + 1);
      setVersion('');
      setNotice(`${INSTALLER_PLATFORM_LABEL[platform]} 설치 파일을 올렸습니다.`);
      onChanged();
      return;
    }
    if (result.code === 'FILE_TOO_LARGE') setError('파일이 너무 큽니다.');
    else if (result.code === 'FORBIDDEN') setError('관리자만 올릴 수 있습니다.');
    else if (result.code === 'NETWORK') setError('업로드가 끊겼습니다. 다시 시도해 주세요.');
    else setError(result.message ?? '올리지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  async function handleRemove(target: InstallerPlatform) {
    setBusy(true);
    setError('');
    setNotice('');
    const result = await deleteInstaller(id, target);
    setBusy(false);
    setRemoving(null);
    if (result.ok || result.code === 'NOT_FOUND') {
      setInstallers(prev => prev.filter(installer => installer.platform !== target));
      setNotice(`${INSTALLER_PLATFORM_LABEL[target]} 설치 파일을 지웠습니다.`);
      onChanged();
      return;
    }
    setError('지우지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  return (
    <section className='panel' id='installers'>
      <h2>설치 파일</h2>
      {!ready && <p className='muted'>의뢰자는 검토 중 단계부터 받을 수 있습니다.</p>}
      <ul className='installer-list'>
        {INSTALLER_PLATFORMS.map(key => {
          const installer = installers.find(item => item.platform === key);
          return (
            <li key={key} className='installer-row'>
              <div className='installer-main'>
                <div className='installer-info'>
                  <strong>{INSTALLER_PLATFORM_LABEL[key]}</strong>
                  {installer ? (
                    <span className='muted'>
                      {installer.version}, {installer.fileName}, {formatMb(installer.size)},{' '}
                      <time className='no-break' dateTime={installer.createdAt}>
                        {formatDateTime(installer.createdAt)}
                      </time>
                    </span>
                  ) : (
                    <span className='muted'>없음</span>
                  )}
                </div>
                {installer && removing !== key && (
                  <div className='actions-row'>
                    <a className='btn btn-ghost sm' href={adminInstallerDownloadUrl(id, key)} download>
                      받기
                    </a>
                    <button
                      className='btn btn-ghost sm'
                      type='button'
                      disabled={busy || uploading}
                      onClick={() => setRemoving(key)}
                    >
                      지우기
                    </button>
                  </div>
                )}
              </div>
              {installer && removing === key && (
                <div className='admin-confirm'>
                  <p className='confirm-text'>{INSTALLER_PLATFORM_LABEL[key]} 설치 파일을 지울까요?</p>
                  <div className='actions-row'>
                    <button className='btn btn-main sm' type='button' disabled={busy} onClick={() => handleRemove(key)}>
                      {busy ? '처리 중' : '지우기'}
                    </button>
                    <button
                      className='btn btn-ghost sm'
                      type='button'
                      disabled={busy}
                      onClick={() => setRemoving(null)}
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <form className='field' onSubmit={handleSubmit}>
        <label className='lbl' htmlFor='installer-version'>
          올리기
        </label>
        <div className='row-inline'>
          {INSTALLER_PLATFORMS.length > 1 && (
            <select
              autoComplete='off'
              name='installer-platform'
              id='installer-platform'
              aria-label='설치 파일 운영체제'
              className='input'
              value={platform}
              onChange={event => setPlatform(event.target.value as InstallerPlatform)}
              disabled={uploading}
            >
              {INSTALLER_PLATFORMS.map(key => (
                <option key={key} value={key}>
                  {INSTALLER_PLATFORM_LABEL[key]}
                </option>
              ))}
            </select>
          )}
          <input
            autoComplete='off'
            name='installer-version'
            spellCheck={false}
            id='installer-version'
            className='input'
            aria-label='버전'
            value={version}
            onChange={event => setVersion(event.target.value)}
            placeholder={lastVersion ?? '예: 1.0.0'}
            maxLength={32}
            disabled={uploading}
          />
        </div>
        <div className='row-inline installer-pick'>
          <input
            key={fileKey}
            className='input'
            type='file'
            aria-label='설치 파일'
            accept={INSTALLER_EXTENSIONS[platform].join(',')}
            onChange={event => setFile(event.target.files?.[0] ?? null)}
            disabled={uploading}
          />
          <button className='btn btn-main' type='submit' disabled={uploading || busy}>
            {uploading ? `${progress}%` : '올리기'}
          </button>
        </div>
        {uploading && (
          <div
            className='installer-progress'
            role='progressbar'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
        )}
      </form>
      {error && (
        <p className='form-alert' role='alert'>
          {error}
        </p>
      )}
      {notice && (
        <p className='muted' role='status'>
          {notice}
        </p>
      )}
    </section>
  );
}
