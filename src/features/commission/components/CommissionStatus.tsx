import {
  COMMISSION_STATUS_INFO,
  COMMISSION_STATUSES,
  type CommissionStatus,
} from '@/features/commission/lib/commissions';

function stepClass(index: number, current: number): string {
  if (current === COMMISSION_STATUSES.length - 1 || index < current) return 'on';
  return index === current ? 'now' : '';
}

export function StatusPill({ status }: { status: CommissionStatus }) {
  const info = COMMISSION_STATUS_INFO[status];
  return <span className={`pill ${info.pill}`}>{info.label}</span>;
}

export function MiniProgress({ status }: { status: CommissionStatus }) {
  const current = COMMISSION_STATUSES.indexOf(status);
  return (
    <div className='mini' aria-hidden='true'>
      {COMMISSION_STATUSES.map((s, i) => (
        <i key={s} className={stepClass(i, current)} />
      ))}
    </div>
  );
}
