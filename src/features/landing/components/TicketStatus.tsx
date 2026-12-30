'use client';

import { Fragment, useEffect, useState } from 'react';

const STATUS = ['대기 중', '수락됨', '작업 중', '결제 대기', '검토 중', '완료'];
const START = 2;
const INTERVAL_MS = 1000;

export default function TicketStatus() {
  const [now, setNow] = useState(START);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      setNow(i => {
        if (i >= STATUS.length - 1) {
          clearInterval(id);
          return i;
        }
        return i + 1;
      });
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className='status'>
      <span className='lbl'>티켓 상태</span>
      {STATUS.map((s, i) => (
        <Fragment key={s}>
          <span className={i === now ? 'st now' : 'st'}>{s}</span>
          {i < STATUS.length - 1 && (
            <span className='ar' aria-hidden='true'>
              →
            </span>
          )}
        </Fragment>
      ))}
      <span className='ex'>로그인하면 내 의뢰가 지금 어느 단계인지 보입니다.</span>
    </div>
  );
}
