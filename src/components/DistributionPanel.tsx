'use client';

import { useEffect, useState } from 'react';

export default function DistributionPanel({ url, ready }: { url: string; ready: boolean }) {
  const [copy, setCopy] = useState<'idle' | 'done' | 'fail'>('idle');

  useEffect(() => {
    if (copy === 'idle') return;
    const timer = setTimeout(() => setCopy('idle'), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('done');
    } catch {
      setCopy('fail');
    }
  }

  return (
    <section className='panel'>
      <h2>런처 주소</h2>
      <div className='row-inline dist-row'>
        <code className='dist-url' title={url}>
          {url}
        </code>
        <button type='button' className='btn btn-ghost sm' onClick={onCopy} aria-live='polite'>
          {copy === 'done' ? '복사됨' : copy === 'fail' ? '복사 실패' : '복사'}
        </button>
        <a className='btn btn-ghost sm' href={url} target='_blank' rel='noopener noreferrer'>
          미리보기
        </a>
      </div>
      <p className='muted'>
        런처가 이 주소에서 모드와 파일 목록을 받아 갑니다. 설정을 고치면 런처를 다시 켤 때 반영됩니다.
      </p>
      {!ready && (
        <p className='muted'>확인할 항목이 남아 있거나 로더 준비 중이라 런처가 아직 이 주소를 읽지 못합니다.</p>
      )}
    </section>
  );
}
