'use client';

import { useState } from 'react';
import EnvironmentFields, { type EnvironmentValue } from './EnvironmentFields';
import { type Server, serverErrorMessage, type ServerUpdateInput, updateServer } from '@/features/servers/lib/servers';
import { modLoaderLabel } from '@/shared/lib/minecraft';

type Props = {
  server: Server;
  isAdmin: boolean;
  entryCount: number;
  onChange: (server: Server) => void;
};

export function EnvironmentSummary({ server }: { server: Server }) {
  return (
    <section className='panel env-summary'>
      <h2>게임 환경</h2>
      <p className='env-value'>
        {server.minecraftVersion}, {modLoaderLabel(server.modLoader)} {server.loaderVersion}
      </p>
    </section>
  );
}

export default function ServerEnvironment({ server, isAdmin, entryCount, onChange }: Props) {
  const [value, setValue] = useState<EnvironmentValue>({
    minecraftVersion: server.minecraftVersion,
    modLoader: server.modLoader,
    loaderVersion: server.loaderVersion,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const locked = entryCount > 0;
  const patch: ServerUpdateInput = {};
  if (value.minecraftVersion !== server.minecraftVersion) patch.minecraftVersion = value.minecraftVersion;
  if (value.modLoader !== server.modLoader) patch.modLoader = value.modLoader;
  if (value.loaderVersion !== server.loaderVersion) patch.loaderVersion = value.loaderVersion;
  const canSave = Object.keys(patch).length > 0 && value.loaderVersion !== '' && !saving && !locked;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setMessage(null);
    const result = await updateServer(server.id, patch);
    setSaving(false);
    if (!result.ok) {
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
      return;
    }
    onChange(result.data);
    setMessage({ kind: 'ok', text: '저장했습니다. 게시해야 런처에 반영됩니다.' });
  }

  if (!isAdmin) {
    return (
      <section className='panel'>
        <h2>게임 환경</h2>
        <p className='env-value'>
          {server.minecraftVersion}, {modLoaderLabel(server.modLoader)} {server.loaderVersion}
        </p>
        <p className='muted'>게임 버전과 로더는 총관리자만 바꿀 수 있습니다.</p>
      </section>
    );
  }

  return (
    <form className='panel server-form' onSubmit={save} noValidate>
      <h2>게임 환경</h2>
      <p className='muted'>
        {locked
          ? `모드나 파일을 ${entryCount}개 담아서 게임 버전과 로더를 바꿀 수 없습니다. 바꾸려면 담은 항목을 모두 빼야 합니다.`
          : '모드나 파일을 담기 전에만 게임 버전과 로더를 바꿀 수 있습니다. 담은 뒤에는 바꿀 수 없습니다.'}
      </p>
      <fieldset className='plain' disabled={locked} aria-label='게임 환경'>
        <div className='form-grid'>
          <EnvironmentFields idPrefix='env' value={value} onChange={setValue} />
        </div>
      </fieldset>
      {message && (
        <p className={message.kind === 'ok' ? 'muted' : 'err'} role={message.kind === 'ok' ? 'status' : 'alert'}>
          {message.text}
        </p>
      )}
      <div className='actions-row'>
        <button className='btn btn-main' type='submit' disabled={!canSave}>
          {saving ? '저장 중…' : '환경 저장'}
        </button>
      </div>
    </form>
  );
}
