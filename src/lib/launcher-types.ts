export type LauncherType = 'A' | 'B';

export type LauncherTypeInfo = {
  value: LauncherType;
  name: string;
  price: number;
  description: string;
};

export const LAUNCHER_TYPES: LauncherTypeInfo[] = [
  {
    value: 'A',
    name: 'A 타입',
    price: 15000,
    description:
      '모드와 자바 자동 설치, 서버 자동 접속, 메인 이미지, 로고, 링크 설정을 담은 기본 런처입니다. 윈도우만 지원합니다.',
  },
  {
    value: 'B',
    name: 'B 타입',
    price: 20000,
    description:
      'A 타입 기능에 런처 화면 디자인, Discord 상태 표시, 공지사항 표시를 더합니다. 윈도우와 리눅스를 지원하고, 완료 후 1주일 동안 수정할 수 있습니다.',
  },
];

export function formatPrice(price: number): string {
  return `${price.toLocaleString('ko-KR')}원`;
}
