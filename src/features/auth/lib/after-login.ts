import { clearSavedMe } from './auth';

const AFTER_LOGIN_KEY = 'gt-after-login';

export function rememberAfterLogin(path: string): void {
  clearSavedMe();
  try {
    sessionStorage.setItem(AFTER_LOGIN_KEY, path);
  } catch {}
}

export function takeAfterLogin(): string | null {
  try {
    const path = sessionStorage.getItem(AFTER_LOGIN_KEY);
    sessionStorage.removeItem(AFTER_LOGIN_KEY);
    if (!path || !path.startsWith('/') || path.startsWith('//') || /[\x00-\x1f\x7f\\]/.test(path)) return null;
    return path;
  } catch {
    return null;
  }
}
