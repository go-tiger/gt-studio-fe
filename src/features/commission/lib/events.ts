import type { CommissionEvent, CommissionStatus } from './commissions';

const won = new Intl.NumberFormat('ko-KR');

const STATUS_EVENT: Record<CommissionStatus, string> = {
  pending: '상태가 대기 중으로 바뀌었습니다.',
  accepted: '의뢰가 수락되었습니다.',
  in_progress: '작업이 시작되었습니다.',
  payment_pending: '결제 안내가 전달되었습니다.',
  review: '완성본 검토를 요청했습니다.',
  completed: '의뢰가 완료되었습니다.',
};

export function eventText(event: CommissionEvent): string {
  switch (event.type) {
    case 'created':
      return '의뢰가 접수되었습니다.';
    case 'status_changed':
      return event.status ? STATUS_EVENT[event.status] : '상태가 바뀌었습니다.';
    case 'price_set':
      return event.price === null ? '금액이 바뀌었습니다.' : `금액이 ${won.format(event.price)}원으로 정해졌습니다.`;
    case 'co_requester_requested':
      return '부 의뢰자 추가를 요청했습니다.';
    case 'co_requester_added':
      return `${event.targetName ?? '알 수 없는 사용자'} 님이 부 의뢰자로 추가되었습니다.`;
    case 'co_requester_removed':
      return `${event.targetName ?? '알 수 없는 사용자'} 님이 부 의뢰자에서 빠졌습니다.`;
    case 'setup_submitted':
      return '설정을 제출했습니다.';
    case 'change_requested':
      return '수정 요청을 보냈습니다.';
    case 'change_approved':
      return '수정 요청이 승인되었습니다.';
    case 'change_rejected':
      return '수정 요청이 거절되었습니다.';
    case 'change_canceled':
      return '수정 요청을 취소했습니다.';
    case 'installer_uploaded':
      return '설치 파일이 올라왔습니다.';
  }
}
