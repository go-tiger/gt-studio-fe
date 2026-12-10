import { API_URL } from './auth';

export type ModLoader = 'forge' | 'fabric' | 'neoforge';

export const MOD_LOADERS: { value: ModLoader; label: string }[] = [
  { value: 'forge', label: 'Forge' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'neoforge', label: 'NeoForge' },
];

export function modLoaderLabel(loader: ModLoader): string {
  return MOD_LOADERS.find(l => l.value === loader)?.label ?? loader;
}

export type VersionsResult = { ok: true; versions: string[] } | { ok: false };

async function fetchVersions(path: string): Promise<VersionsResult> {
  try {
    const res = await fetch(`${API_URL}${path}`);
    if (!res.ok) return { ok: false };
    const body = (await res.json()) as { versions?: unknown };
    return Array.isArray(body.versions) ? { ok: true, versions: body.versions as string[] } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export function fetchMinecraftVersions(): Promise<VersionsResult> {
  return fetchVersions('/minecraft/versions');
}

export function fetchLoaderVersions(loader: ModLoader, minecraftVersion: string): Promise<VersionsResult> {
  return fetchVersions(
    `/minecraft/loaders/${loader}/versions?minecraftVersion=${encodeURIComponent(minecraftVersion)}`
  );
}

export function groupVersions(versions: string[]): { label: string; versions: string[] }[] {
  const groups: { label: string; versions: string[] }[] = [];
  for (const version of versions) {
    const parts = version.split('.');
    const label = `${parts[0] === '1' ? parts.slice(0, 2).join('.') : parts[0]}.x`;
    const last = groups.at(-1);
    if (last?.label === label) last.versions.push(version);
    else groups.push({ label, versions: [version] });
  }
  return groups;
}
