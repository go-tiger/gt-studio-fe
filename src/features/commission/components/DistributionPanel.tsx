'use client';

import Link from 'next/link';
import type { DistroBuild } from '@/features/commission/lib/commissions';
import { formatDateTime } from '@/shared/lib/format';

type Props = {
  build: DistroBuild;
  hasUnsubmittedChanges: boolean;
  editHref?: string;
};

const STATE_TEXT = {
  none: '',
  pending: '제출한 설정을 관리자가 확인하고 있습니다. 승인되면 런처 파일이 만들어집니다.',
  generating: '런처 파일을 만들고 있습니다.',
  succeeded: '런처 파일이 만들어졌습니다.',
  failed: '런처 파일을 만들지 못했습니다. 관리자가 확인하고 있습니다.',
} as const;

export default function DistributionPanel({ build, hasUnsubmittedChanges, editHref }: Props) {
  return (
    <section className='panel'>
      <h2>런처 파일</h2>
      {STATE_TEXT[build.state] && <p>{STATE_TEXT[build.state]}</p>}
      {build.state === 'succeeded' && <p className='muted'>고친 내용은 관리자가 다시 승인하면 반영됩니다.</p>}
      {build.finishedAt && build.state === 'succeeded' && (
        <p className='muted'>
          마지막 생성: <time dateTime={build.finishedAt}>{formatDateTime(build.finishedAt)}</time>
        </p>
      )}
      {hasUnsubmittedChanges && (
        <div className='warn-box dist-warn'>
          <p>고친 내용은 아직 제출하지 않아 런처에 반영되지 않았습니다. 확인 단계에서 제출해 주세요.</p>
          {editHref && (
            <Link className='btn btn-ghost sm' href={editHref}>
              설정 고치기
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
