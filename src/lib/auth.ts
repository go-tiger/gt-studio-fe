import { useCallback, useEffect, useState } from 'react';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'https://studio.api.gotiger.dev';
export const LOGIN_URL = `${API_URL}/auth/discord`;

export type Me = {
  id: string;
  discordId: string;
  name: string;
  avatarUrl: string;
  role: 'user' | 'admin';
  guildMember: boolean | null;
};

export type MeState = { status: 'loading' } | { status: 'guest' } | { status: 'error' } | { status: 'user'; me: Me };

async function fetchMe(): Promise<Me | null> {
  const res = await fetch(`${API_URL}/me`, { credentials: 'include' });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`/me ${res.status}`);
  return res.json();
}

export async function logout(): Promise<void> {
  await fetch(`${API_URL}/auth/logout`, { method: 'POST', credentials: 'include' });
}

async function loadState(): Promise<MeState> {
  try {
    const me = await fetchMe();
    return me ? { status: 'user', me } : { status: 'guest' };
  } catch {
    return { status: 'error' };
  }
}

export function useMe(): { state: MeState; refresh: () => Promise<MeState> } {
  const [state, setState] = useState<MeState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    loadState().then(next => alive && setState(next));
    return () => {
      alive = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const next = await loadState();
    setState(prev => (next.status === 'error' && prev.status === 'user' ? prev : next));
    return next;
  }, []);

  return { state, refresh };
}
