'use client';

import { useCallback, useEffect, useState } from 'react';
import ConfirmButton from '@/shared/components/ConfirmButton';
import {
  getManifestPreview,
  getServer,
  listRevisions,
  publishServer,
  revertServer,
  type Server,
  type ServerManifest,
  type ServerRevision,
  serverErrorMessage,
} from '@/features/servers/lib/servers';
import { formatBytes, formatDateTime } from '@/shared/lib/format';

type Props = {
  server: Server;
  onChange: (server: Server) => void;
};

type Loaded<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

export default function ServerPublish({ server, onChange }: Props) {
  const [revisions, setRevisions] = useState<Loaded<ServerRevision[]>>({ status: 'loading' });
  const [preview, setPreview] = useState<Loaded<ServerManifest> | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const loadRevisions = useCallback(async () => {
    const result = await listRevisions(server.id);
    setRevisions(
      result.ok
        ? { status: 'ready', data: result.data }
        : { status: 'error', message: serverErrorMessage(result.code, result.message) }
    );
  }, [server.id]);

  useEffect(() => {
    let alive = true;
    listRevisions(server.id).then(result => {
      if (!alive) return;
      setRevisions(
        result.ok
          ? { status: 'ready', data: result.data }
          : { status: 'error', message: serverErrorMessage(result.code, result.message) }
      );
    });
    return () => {
      alive = false;
    };
  }, [server.id, server.latestRevision]);

  async function togglePreview() {
    if (preview) {
      setPreview(null);
      return;
    }
    setPreview({ status: 'loading' });
    const result = await getManifestPreview(server.id);
    setPreview(
      result.ok
        ? { status: 'ready', data: result.data }
        : { status: 'error', message: serverErrorMessage(result.code, result.message) }
    );
  }

  async function publish() {
    setPublishing(true);
    setMessage(null);
    const result = await publishServer(server.id);
    if (!result.ok) {
      setPublishing(false);
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
      return;
    }
    const fresh = await getServer(server.id);
    if (fresh.ok) onChange(fresh.data);
    await loadRevisions();
    setPreview(null);
    setPublishing(false);
    setMessage({ kind: 'ok', text: `게시했습니다. 게시 ${result.data.revision}회차` });
  }

  async function revert() {
    setPublishing(true);
    setMessage(null);
    const result = await revertServer(server.id);
    if (!result.ok) {
      setPublishing(false);
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
      return;
    }
    const fresh = await getServer(server.id);
    if (fresh.ok) onChange(fresh.data);
    setPreview(null);
    setPublishing(false);
    setMessage({ kind: 'ok', text: `게시 ${result.data.revision}회차 상태로 되돌렸습니다.` });
  }

  const published = server.publishedAt !== null;

  return (
    <>
      <section className='panel'>
        <h2>게시</h2>
        <p className='muted'>
          {server.hasUnpublishedChanges
            ? published
              ? '마지막 게시 뒤에 바뀐 내용이 있습니다. 게시하면 런처가 새 내용으로 맞춥니다.'
              : '아직 게시한 적이 없습니다. 게시하면 런처에 서버가 나타납니다.'
            : `현재 게시 ${server.latestRevision}회차입니다. 게시한 뒤 바뀐 내용이 없습니다.`}
        </p>
        <p className='muted'>
          이름, 공지, 주소, 이미지, 메모리와 모드, 파일은 게시해야 반영됩니다. 공개 범위와 참가자는 저장하는 즉시
          적용됩니다.
        </p>
        {message && (
          <p className={message.kind === 'ok' ? 'muted' : 'err'} role={message.kind === 'ok' ? 'status' : 'alert'}>
            {message.text}
          </p>
        )}
        <div className='actions-row'>
          <button
            className='btn btn-main'
            type='button'
            disabled={!server.hasUnpublishedChanges || publishing}
            onClick={publish}
          >
            {publishing ? '게시 중…' : '게시하기'}
          </button>
          <button className='btn btn-ghost' type='button' aria-expanded={preview !== null} onClick={togglePreview}>
            {preview ? '미리보기 닫기' : '게시 내용 미리보기'}
          </button>
          {server.hasUnpublishedChanges && published && (
            <ConfirmButton
              label='게시 전 변경 되돌리기'
              confirmLabel='되돌리기'
              question={`게시하지 않은 변경을 모두 버리고 게시 ${server.latestRevision}회차 상태로 되돌릴까요?`}
              disabled={publishing}
              danger
              onConfirm={() => void revert()}
            />
          )}
        </div>
      </section>

      {preview && (
        <section className='panel'>
          <h2>게시 내용 미리보기</h2>
          {preview.status === 'loading' && (
            <p className='muted' role='status'>
              불러오는 중…
            </p>
          )}
          {preview.status === 'error' && (
            <p className='err' role='alert'>
              {preview.message}
            </p>
          )}
          {preview.status === 'ready' && <Preview manifest={preview.data} />}
        </section>
      )}

      <section className='panel'>
        <h2>게시 이력</h2>
        {revisions.status === 'loading' && (
          <p className='muted' role='status'>
            불러오는 중…
          </p>
        )}
        {revisions.status === 'error' && (
          <p className='err' role='alert'>
            {revisions.message}
          </p>
        )}
        {revisions.status === 'ready' && revisions.data.length === 0 && <p className='muted'>게시한 적이 없습니다.</p>}
        {revisions.status === 'ready' && revisions.data.length > 0 && (
          <ul className='admin-table server-revisions'>
            {revisions.data.map(item => (
              <li key={item.revision}>
                <strong>게시 {item.revision}회차</strong>
                <span className='muted'>{formatDateTime(item.publishedAt)}</span>
                <span className='muted'>{item.publishedByName}</span>
                <span className='muted'>파일 {item.fileCount}개</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Preview({ manifest }: { manifest: ServerManifest }) {
  return (
    <>
      <dl className='server-facts'>
        <dt>게임</dt>
        <dd>
          {manifest.game.minecraftVersion}, {manifest.game.loader.type} {manifest.game.loader.version}
        </dd>
        <dt>메모리</dt>
        <dd>
          {manifest.memory.minMb ?? '기본'} ~ {manifest.memory.maxMb ?? '기본'} MB
        </dd>
        <dt>접속 주소</dt>
        <dd>{manifest.server.address ?? '없음'}</dd>
        <dt>파일</dt>
        <dd>{manifest.files.length}개</dd>
      </dl>
      {manifest.files.length > 0 && (
        <ul className='admin-table server-files'>
          {manifest.files.map(file => (
            <li key={file.path}>
              <span className='server-file-path'>{file.path}</span>
              <span className='muted'>{formatBytes(file.size)}</span>
              <span className='muted'>{file.requirement === 'required' ? '필수' : '선택'}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
