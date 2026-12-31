import { safeHttpUrl } from '@/shared/lib/safe-url';

export default function EntryIcon({ url }: { url: string | null }) {
  const src = safeHttpUrl(url);
  if (!src) return <span className='entry-icon' aria-hidden />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className='entry-icon' src={src} alt='' width={40} height={40} loading='lazy' />
  );
}
