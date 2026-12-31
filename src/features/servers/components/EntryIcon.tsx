import { safeHttpUrl } from '@/shared/lib/safe-url';

export default function EntryIcon({ url, size = 40 }: { url: string | null | undefined; size?: number }) {
  const src = safeHttpUrl(url);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className='entry-icon' src={src} alt='' width={size} height={size} loading='lazy' />
  );
}
