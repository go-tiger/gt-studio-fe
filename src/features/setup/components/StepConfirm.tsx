'use client';

import Link from 'next/link';
import { Fragment, useEffect } from 'react';
import { modLoaderLabel } from '@/shared/lib/minecraft';
import { type BasicField, getSetup, type LauncherSetup } from '@/features/setup/lib/setup';
import type { StepProps } from '@/features/setup/lib/types';

const MISSING_TEXT: Record<BasicField, string> = {
  launcherName: '런처 이름을',
  minecraftVersion: '마인크래프트 버전을',
  modLoader: '모드 로더를',
  loaderVersion: '로더 버전을',
};

export function canSubmit(setup: LauncherSetup): boolean {
  const { checks } = setup;
  return !setup.locked && checks.missingBasics.length === 0 && checks.incompatibleItems === 0 && checks.badLinks === 0;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

type Props = StepProps & { justSubmitted: boolean; resubmitted: boolean; submitError: string | null };

export default function StepConfirm({ id, setup, setSetup, justSubmitted, resubmitted, submitError }: Props) {
  useEffect(() => {
    let alive = true;
    getSetup(id).then(result => alive && result.ok && setSetup(() => result.data));
    return () => {
      alive = false;
    };
  }, [id, setSetup]);

  if (justSubmitted) {
    return (
      <section className='panel callout'>
        <h2>제출되었습니다</h2>
        <p className='muted'>
          {resubmitted
            ? '수정한 설정이 제출되었습니다. 런처를 다시 켜면 반영됩니다.'
            : '관리자가 확인하면 작업이 시작됩니다. 작업이 시작되면 설정이 잠기고, 바꾸고 싶은 내용은 수정 요청으로 보냅니다.'}
        </p>
        <div className='actions-row'>
          <Link className='btn btn-main' href={`/commissions/view?id=${encodeURIComponent(id)}`}>
            내 의뢰로 가기
          </Link>
        </div>
      </section>
    );
  }

  const { basic, items, files, decor, checks } = setup;
  const count = (kind: string) => items.filter(item => item.kind === kind).length;
  const autoCount = items.filter(item => item.kind === 'mod' && item.requiredBy).length;
  const versionText = `${basic.minecraftVersion}, ${modLoaderLabel(basic.modLoader)}`;
  const decorFilled =
    decor.backgrounds.length > 0 ||
    decor.logoUploaded ||
    [
      decor.logoUrl,
      decor.notice,
      decor.discordUrl,
      decor.homepageUrl,
      decor.youtubeUrl,
      decor.xUrl,
      decor.instagramUrl,
      decor.soopUrl,
      decor.chzzkUrl,
    ].some(value => value.trim() !== '');

  const rows: [string, string][] = [
    ['런처 이름', basic.launcherName || '입력 전'],
    ['마인크래프트', basic.minecraftVersion],
    ['모드 로더', `${modLoaderLabel(basic.modLoader)} ${basic.loaderVersion || '(버전 선택 전)'}`],
    ['서버 주소', basic.serverAddress || '없음'],
    ['모드', `${count('mod')}개${autoCount ? ` (자동 추가 ${autoCount}개 포함)` : ''}`],
    ['쉐이더', `${count('shader')}개`],
    ['리소스팩', `${count('resourcepack')}개`],
    ['파일', `${files.length}개`],
    ['꾸미기', decorFilled ? '입력됨' : '기본값'],
  ];

  return (
    <>
      {setup.submittedAt && !setup.unlockedByRequest && (
        <section className='panel callout lock-note' role='status'>
          <p>{formatDate(setup.submittedAt)}에 제출했습니다. 작업이 시작되기 전까지 고쳐서 다시 제출할 수 있습니다.</p>
        </section>
      )}
      <div className='detail'>
        <section className='panel'>
          <h2>설정 요약</h2>
          <dl className='kv'>
            {rows.map(([label, value]) => (
              <Fragment key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
          </dl>
        </section>
        <aside className='col'>
          <section className='panel'>
            <h2>제출 전 확인</h2>
            <ul className='checklist'>
              {checks.missingBasics.map(field => (
                <li key={field} className='warn'>
                  {MISSING_TEXT[field]} 1단계에서 입력해 주세요.
                </li>
              ))}
              {checks.incompatibleItems > 0 ? (
                <li className='warn'>
                  {versionText}와 호환되지 않는 항목 {checks.incompatibleItems}개가 있습니다. 2단계에서 빼 주세요.
                </li>
              ) : (
                <li className='ok'>담은 항목이 모두 {versionText}와 호환됩니다.</li>
              )}
              <li className='ok'>필요한 의존 항목이 모두 포함되어 있습니다.</li>
              {checks.jarOutsideMods > 0 && (
                <li className='warn'>
                  mods 폴더 밖에 .jar 파일 {checks.jarOutsideMods}개가 있습니다. 3단계에서 확인해 주세요.
                </li>
              )}
              {checks.badLinks > 0 ? (
                <li className='warn'>
                  링크 {checks.badLinks}개가 만료되거나 직접 받을 수 없는 주소입니다. 3단계에서 확인해 주세요.
                </li>
              ) : (
                <li className='ok'>추가한 파일 {files.length}개에 문제가 없습니다.</li>
              )}
            </ul>
            <p className='muted'>
              {setup.unlockedByRequest ? (
                <>
                  <span className='phrase'>제출하면 설정이 다시 잠기고</span>{' '}
                  <span className='phrase'>런처에 바로 반영됩니다.</span>
                </>
              ) : (
                <>
                  <span className='phrase'>제출하면 관리자가 확인하고,</span>{' '}
                  <span className='phrase'>작업이 시작될 때 설정이 잠깁니다.</span>
                </>
              )}
            </p>
            {!setup.unlockedByRequest && <p className='muted'>제출하면 런처에 반영됩니다.</p>}
            {submitError && (
              <p className='err' role='alert'>
                {submitError}
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
