import {
  type Installer,
  type InstallerPlatform,
  INSTALLER_PLATFORM_LABEL,
  installerDownloadUrl,
} from '@/lib/commissions';

export function detectPlatform(): InstallerPlatform | null {
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return 'windows';
  if (/Mac OS X|Macintosh/i.test(ua) && !/iPhone|iPad/i.test(ua)) return 'macos';
  if (/Linux/i.test(ua) && !/Android/i.test(ua)) return 'linux';
  return null;
}

export function formatMb(size: number): string {
  return `${(size / (1024 * 1024)).toFixed(1)}MB`;
}

const dateFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

export default function InstallerDownloads({
  id,
  installers,
  device,
}: {
  id: string;
  installers: Installer[];
  device: InstallerPlatform | null;
}) {
  const sorted = [...installers].sort((a, b) => Number(b.platform === device) - Number(a.platform === device));
  return (
    <ul className='installer-list'>
      {sorted.map(installer => (
        <li key={installer.platform} className='installer-row'>
          <div className='installer-main'>
            <div className='installer-info'>
              <strong>{INSTALLER_PLATFORM_LABEL[installer.platform]}</strong>
              {installer.platform === device && <span className='badge'>이 기기</span>}
              <span className='muted'>
                {installer.version}, {formatMb(installer.size)}, {dateFormat.format(new Date(installer.createdAt))}
              </span>
            </div>
            <a className='btn btn-main sm' href={installerDownloadUrl(id, installer.platform)} download>
              받기
            </a>
          </div>
          <details className='installer-hash'>
            <summary>SHA-256</summary>
            <code className='mono-break'>{installer.sha256}</code>
          </details>
        </li>
      ))}
    </ul>
  );
}
