import { useEffect, useState } from 'react';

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

export function useMe(): MeState {
  const [state, setState] = useState<MeState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    fetchMe()
      .then(me => alive && setState(me ? { status: 'user', me } : { status: 'guest' }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
