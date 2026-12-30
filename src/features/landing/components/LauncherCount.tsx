'use client';

import { useEffect, useState } from 'react';

const ORG_URL = 'https://api.github.com/orgs/mchdistro';
const CACHE_KEY = 'gt-launcher-repo-count';
const TIMEOUT_MS = 5000;

function readCached(): number | null {
  try {
    const cached = Number(sessionStorage.getItem(CACHE_KEY));
    return Number.isInteger(cached) && cached > 0 ? cached : null;
  } catch {
    return null;
  }
}

function writeCached(count: number): void {
  try {
    sessionStorage.setItem(CACHE_KEY, String(count));
  } catch {
    return;
  }
}

async function loadRepoCount(): Promise<number | null> {
  const cached = readCached();
  if (cached !== null) return cached;
  try {
    const response = await fetch(ORG_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { public_repos?: unknown };
    const count = body.public_repos;
    if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) return null;
    writeCached(count);
    return count;
  } catch {
    return null;
  }
}

export default function LauncherCount({ base }: { base: number }) {
  const [total, setTotal] = useState(base);
  useEffect(() => {
    let alive = true;
    void loadRepoCount().then(count => {
      if (alive && count !== null && count > base) setTotal(count);
    });
    return () => {
      alive = false;
    };
  }, [base]);
  return <span>{total}</span>;
}
