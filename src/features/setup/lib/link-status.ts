import type { PillClass } from '@/features/commission/lib/commissions';
import type { LinkStatus } from './setup';

export const LINK_TAG: Record<LinkStatus, { label: string; pill: PillClass }> = {
  ok: { label: '링크 · 확인됨', pill: 'work' },
  expiring: { label: '링크 · 곧 만료됨', pill: 'pay' },
  not_direct: { label: '링크 · 직접 받을 수 없음', pill: 'pay' },
  unreachable: { label: '링크 · 받을 수 없음', pill: 'pay' },
  too_large: { label: '링크 · 너무 큼', pill: 'pay' },
  invalid: { label: '링크 · 형식 오류', pill: 'pay' },
};

export function linkMessage(status: LinkStatus, maxFileMb: number): { text: string; pill: PillClass } {
  switch (status) {
    case 'ok':
      return { text: '확인됨 · 해시를 계산해 저장했습니다', pill: 'work' };
    case 'expiring':
      return { text: 'Discord 첨부 링크는 곧 만료됩니다. GitHub 릴리스 같은 고정 주소를 써 주세요.', pill: 'pay' };
    case 'not_direct':
      return { text: '공유 페이지 주소라 직접 받을 수 없습니다. 직접 내려받는 주소가 필요합니다.', pill: 'pay' };
    case 'unreachable':
      return { text: '링크에서 파일을 받지 못했습니다. 주소를 확인해 주세요.', pill: 'pay' };
    case 'too_large':
      return { text: `파일이 너무 큽니다. 링크 파일은 최대 ${maxFileMb}MB까지 받을 수 있습니다.`, pill: 'pay' };
    case 'invalid':
      return { text: '주소 형식이 올바르지 않습니다. https 주소만 쓸 수 있습니다.', pill: 'pay' };
  }
}

export const FILE_NAME_RULE =
  '이름에 / \\ : * ? " < > | 는 쓸 수 없고, 앞뒤 공백과 끝의 점, Windows 예약 이름(CON, NUL 등)도 안 됩니다.';
