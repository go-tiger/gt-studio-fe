import { useSyncExternalStore } from 'react';
import { API_URL } from '@/shared/lib/site';

export const LOGIN_URL = `${API_URL}/auth/discord`;
export const LOGIN_SWITCH_URL = `${LOGIN_URL}?switch=1`;

export type Me = {
  id: string;
  discordId: string;
  name: string;
  avatarUrl: string;
  role: 'user' | 'admin';
  guildMember: boolean | null;
  managesServers?: boolean;
};

export type MeState = { status: 'loading' } | { status: 'guest' } | { status: 'error' } | { status: 'user'; me: Me };

async function fetchMe(): Promise<Me | null> {
  const res = await fetch(`${API_URL}/me`, { credentials: 'include' });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`/me ${res.status}`);
  return res.json();
}

const STORAGE_KEY = 'gt-studio:me';
const LOADING: MeState = { status: 'loading' };

let current: MeState | null = null;
let pending: Promise<MeState> | null = null;
let checked = false;
let lastCheckedAt = 0;
let watching = false;
const RECHECK_AFTER_MS = 30_000;
const listeners = new Set<() => void>();

function readSaved(): MeState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return LOADING;
    const saved = JSON.parse(raw) as MeState;
    if (saved.status === 'guest' || (saved.status === 'user' && saved.me)) return saved;
  } catch {}
  return LOADING;
}

function save(next: MeState): void {
  try {
    if (next.status === 'user' || next.status === 'guest') sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

export function clearSavedMe(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function getSnapshot(): MeState {
  if (current === null) current = readSaved();
  return current;
}

function getServerSnapshot(): MeState {
  return LOADING;
}

function setState(next: MeState, persist = true): void {
  const prev = getSnapshot();
  const resolved = next.status === 'error' && prev.status === 'user' ? prev : next;
  if (persist) save(resolved);
  if (resolved === current) return;
  current = resolved;
  listeners.forEach(listener => listener());
}

function check(force = false): Promise<MeState> {
  if (pending && !force) return pending;
  lastCheckedAt = Date.now();
  const request: Promise<MeState> = loadState()
    .then(next => {
      if (pending === request) setState(next);
      return next;
    })
    .finally(() => {
      if (pending === request) pending = null;
    });
  pending = request;
  return request;
}

function watchVisibility(): void {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheckedAt > RECHECK_AFTER_MS) void check(true);
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!checked) {
    checked = true;
    void check();
  }
  watchVisibility();
  return () => {
    listeners.delete(listener);
  };
}

export function markSignedOut(): void {
  pending = null;
  clearSavedMe();
  setState({ status: 'guest' }, false);
}

export async function logout(): Promise<void> {
  try {
    await fetch(`${API_URL}/auth/logout`, { method: 'POST', credentials: 'include' });
  } finally {
    markSignedOut();
  }
}

async function loadState(): Promise<MeState> {
  try {
    const me = await fetchMe();
    return me ? { status: 'user', me } : { status: 'guest' };
  } catch {
    return { status: 'error' };
  }
}

function refresh(): Promise<MeState> {
  checked = true;
  return check(true);
}

export function useMe(): { state: MeState; refresh: () => Promise<MeState> } {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { state, refresh };
}
