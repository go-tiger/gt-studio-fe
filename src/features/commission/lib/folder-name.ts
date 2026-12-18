const FORBIDDEN = /[\u0000-\u001f\u007f/\\:*?"<>|]/;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export const FOLDER_NAME_MESSAGE =
  '폴더명에 / \\ : * ? " < > | 는 쓸 수 없고, 끝의 점이나 공백, Windows 예약 이름(CON, NUL 등)도 안 됩니다.';

export function isValidFolderName(value: string): boolean {
  const name = value.trim();
  return (
    name !== '' &&
    name !== '.' &&
    name !== '..' &&
    !FORBIDDEN.test(name) &&
    !name.endsWith('.') &&
    new TextEncoder().encode(name).length <= 255 &&
    !RESERVED.test(name)
  );
}

export function suggestFolderName(launcherName: string): string {
  const base = launcherName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]/gu, '')
    .slice(0, 40);
  return base ? `.${base}` : '';
}
