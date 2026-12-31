'use client';

import { useRef, useState } from 'react';
import { useBeforeUnload } from '@/shared/lib/useBeforeUnload';
import { formatBytes } from '@/shared/lib/format';
import {
  type EntryUploadHandle,
  type ServerEntry,
  serverErrorMessage,
  UPLOAD_DIRS,
  uploadEntry,
} from '@/features/servers/lib/servers';

type Props = {
  serverId: string;
  onEntries: (entries: ServerEntry[]) => void;
};

export default function ServerUpload({ serverId, onEntries }: Props) {
  const [top, setTop] = useState(UPLOAD_DIRS[0]);
  const [sub, setSub] = useState('');
  const [label, setLabel] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const handle = useRef<EntryUploadHandle | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploading = progress !== null;
  useBeforeUnload(uploading);
  const dir = [
    top,
    ...sub
      .split('/')
      .map(part => part.trim())
      .filter(Boolean),
  ].join('/');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file || uploading) return;
    setMessage(null);
    setProgress({ loaded: 0, total: file.size });
    const upload = uploadEntry(serverId, { dir, label: label.trim(), file }, (loaded, total) =>
      setProgress({ loaded, total })
    );
    handle.current = upload;
    const result = await upload.done;
    handle.current = null;
    setProgress(null);
    if (result.ok) {
      onEntries(result.data);
      setMessage({ kind: 'ok', text: `담았습니다: ${file.name}` });
      setFile(null);
      setLabel('');
      if (inputRef.current) inputRef.current.value = '';
    } else {
      setMessage({ kind: 'error', text: serverErrorMessage(result.code, result.message) });
    }
  }

  return (
    <form className='panel server-form' onSubmit={submit} noValidate>
      <h2>파일 직접 올리기</h2>
      <p className='muted'>
        Modrinth에 없는 모드, 설정, 셰이더, 리소스팩을 올립니다. 게임 폴더의 {UPLOAD_DIRS.join(', ')} 안에만 넣을 수
        있습니다.
      </p>
      <div className='form-grid'>
        <div className='field'>
          <label htmlFor='up-top'>폴더</label>
          <select
            id='up-top'
            name='up-top'
            className='select'
            autoComplete='off'
            value={top}
            disabled={uploading}
            onChange={event => setTop(event.target.value)}
          >
            {UPLOAD_DIRS.map(name => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className='field'>
          <label htmlFor='up-sub'>하위 폴더 (선택)</label>
          <input
            id='up-sub'
            name='up-sub'
            className='input'
            autoComplete='off'
            spellCheck={false}
            value={sub}
            maxLength={120}
            placeholder='예: mymod/sub'
            disabled={uploading}
            onChange={event => setSub(event.target.value)}
          />
          <span className='hint'>
            들어갈 위치: {dir}/{file?.name ?? '파일 이름'}
          </span>
        </div>
        <div className='field'>
          <label htmlFor='up-file'>파일</label>
          <input
            id='up-file'
            name='up-file'
            ref={inputRef}
            className='input'
            type='file'
            disabled={uploading}
            onChange={event => setFile(event.target.files?.[0] ?? null)}
          />
          {file && <span className='hint'>{formatBytes(file.size)}</span>}
        </div>
        <div className='field'>
          <label htmlFor='up-label'>저장소 폴더 이름 (선택)</label>
          <input
            id='up-label'
            name='up-label'
            className='input'
            autoComplete='off'
            spellCheck={false}
            value={label}
            maxLength={60}
            placeholder={file ? file.name.replace(/\.[^.]+$/, '') : '비우면 파일 이름'}
            disabled={uploading}
            onChange={event => setLabel(event.target.value)}
          />
          <span className='hint'>
            런처의 공용 저장소에서 같은 이름의 폴더에 모아 둡니다. 같은 프로젝트의 파일은 같은 이름을 쓰면 한 폴더에
            모입니다.
          </span>
        </div>
      </div>
      {progress && (
        <p className='muted'>
          <progress
            max={progress.total}
            value={progress.loaded}
            aria-label='업로드 진행률'
            style={{ verticalAlign: 'middle', marginRight: 8 }}
          />
          {formatBytes(progress.loaded)} / {formatBytes(progress.total)}
        </p>
      )}
      {message && (
        <p className={message.kind === 'ok' ? 'muted' : 'err'} role={message.kind === 'ok' ? 'status' : 'alert'}>
          {message.text}
        </p>
      )}
      <div className='actions-row'>
        <button className='btn btn-main' type='submit' disabled={!file || uploading}>
          {uploading ? '올리는 중…' : '올리기'}
        </button>
        {uploading && (
          <button className='btn btn-ghost' type='button' onClick={() => handle.current?.abort()}>
            취소
          </button>
        )}
      </div>
    </form>
  );
}
