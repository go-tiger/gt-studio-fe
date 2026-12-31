'use client';

import { type DragEvent, type FormEvent, type ReactNode, useRef, useState } from 'react';
import ConfirmButton from '@/shared/components/ConfirmButton';
import { formatBytes } from '@/shared/lib/format';
import { useBeforeUnload } from '@/shared/lib/useBeforeUnload';
import {
  ENTRY_OVERWRITES,
  type EntryOverwrite,
  type EntryUploadHandle,
  removeEntry,
  type ServerEntry,
  serverErrorMessage,
  UPLOAD_DIRS,
  updateEntry,
  uploadEntry,
} from '@/features/servers/lib/servers';

type Props = {
  serverId: string;
  entries: ServerEntry[];
  onEntries: (entries: ServerEntry[]) => void;
};

type TreeFile = { name: string; entry?: ServerEntry; upload?: Upload };
type TreeNode = { name: string; path: string; dirs: Map<string, TreeNode>; files: TreeFile[] };
type Upload = { key: string; path: string; loaded: number; total: number };
type Failure = { key: string; path: string; text: string };

const DIR_LABEL: Record<string, string> = {
  config: '설정 파일',
  mods: '모드',
  shaderpacks: '셰이더',
  resourcepacks: '리소스팩',
};

const FORBIDDEN_CHARS = /[\u0000-\u001f\u007f/\\:*?"<>|]/;
const MAX_DEPTH = 6;
const MAX_NAME_LENGTH = 100;

function joinPath(dir: string, name: string): string {
  return dir ? `${dir}/${name}` : name;
}

function splitPath(path: string): { dir: string; name: string } {
  const parts = path.split('/');
  const name = parts.pop() ?? path;
  return { dir: parts.join('/'), name };
}

function buildTree(dirs: string[], entries: ServerEntry[], uploads: Upload[]): TreeNode {
  const root: TreeNode = { name: '', path: '', dirs: new Map(), files: [] };
  const ensure = (path: string): TreeNode => {
    let node = root;
    let current = '';
    for (const part of path.split('/')) {
      current = joinPath(current, part);
      let next = node.dirs.get(part);
      if (!next) {
        next = { name: part, path: current, dirs: new Map(), files: [] };
        node.dirs.set(part, next);
      }
      node = next;
    }
    return node;
  };
  for (const dir of dirs) ensure(dir);
  for (const entry of entries) {
    const { dir, name } = splitPath(entry.path);
    if (dir) ensure(dir).files.push({ name, entry });
    else root.files.push({ name, entry });
  }
  for (const upload of uploads) {
    const { dir, name } = splitPath(upload.path);
    if (dir) ensure(dir).files.push({ name, upload });
    else root.files.push({ name, upload });
  }
  return root;
}

function countFiles(node: TreeNode): number {
  let count = node.files.length;
  for (const child of node.dirs.values()) count += countFiles(child);
  return count;
}

function folderNameError(name: string, parent: string): string | null {
  if (!name) return '폴더 이름을 입력해 주세요.';
  if (name === '.' || name === '..' || FORBIDDEN_CHARS.test(name))
    return '이름에 / \\ : * ? " < > | 는 쓸 수 없습니다.';
  if (name.endsWith('.')) return '이름 끝에 점을 쓸 수 없습니다.';
  if (name.length > MAX_NAME_LENGTH) return `이름은 ${MAX_NAME_LENGTH}자까지 쓸 수 있습니다.`;
  if (parent.split('/').length >= MAX_DEPTH - 1) return `폴더는 ${MAX_DEPTH - 1}단계까지 만들 수 있습니다.`;
  return null;
}

const DirIcon = () => (
  <svg className='ic' width='18' height='18' viewBox='0 0 24 24' aria-hidden='true'>
    <path d='M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' fill='currentColor' />
  </svg>
);

const FileIcon = () => (
  <svg className='ic' width='18' height='18' viewBox='0 0 24 24' aria-hidden='true'>
    <path d='M6 3h8l5 5v13H6z' fill='none' stroke='currentColor' strokeWidth='2' strokeLinejoin='round' />
  </svg>
);

export default function ServerFileTree({ serverId, entries, onEntries }: Props) {
  const [extraDirs, setExtraDirs] = useState<string[]>([]);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState('mods');
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [toolError, setToolError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [makingDir, setMakingDir] = useState(false);
  const [dirName, setDirName] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const handles = useRef<Map<string, EntryUploadHandle>>(new Map());
  const headingRef = useRef<HTMLHeadingElement>(null);

  useBeforeUnload(uploads.length > 0);

  const tree = buildTree([...UPLOAD_DIRS, ...extraDirs], entries, uploads);

  function toggle(path: string) {
    setClosed(current => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  function selectDir(path: string) {
    setSelected(path);
    setClosed(current => {
      if (!current.has(path)) return current;
      const next = new Set(current);
      next.delete(path);
      return next;
    });
  }

  function uploadAll(files: FileList | File[], dir: string) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setNotice(null);
    setToolError(null);
    queue.current = queue.current.then(async () => {
      let done = 0;
      for (const file of list) {
        const key = `${dir}/${file.name}:${Date.now()}:${Math.random()}`;
        const path = joinPath(dir, file.name);
        setUploads(current => [...current, { key, path, loaded: 0, total: file.size }]);
        const handle = uploadEntry(serverId, { dir, label: '', file }, (loaded, total) =>
          setUploads(current => current.map(item => (item.key === key ? { ...item, loaded, total } : item)))
        );
        handles.current.set(key, handle);
        const result = await handle.done;
        handles.current.delete(key);
        setUploads(current => current.filter(item => item.key !== key));
        if (result.ok) {
          onEntries(result.data);
          done += 1;
        } else {
          const text =
            result.code === 'INVALID' && result.message
              ? result.message
              : serverErrorMessage(result.code, result.message);
          setFailures(current => [...current, { key, path, text }]);
        }
      }
      if (done > 0) setNotice(done === 1 ? '파일을 올렸습니다.' : `파일 ${done}개를 올렸습니다.`);
    });
  }

  function hasFiles(event: DragEvent): boolean {
    return event.dataTransfer.types.includes('Files');
  }

  function dragEnter(event: DragEvent, dir: string) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    setDragOver(dir);
  }

  function dragLeave(event: DragEvent, dir: string) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragOver(current => (current === dir ? null : current));
  }

  function dropFiles(event: DragEvent, dir: string) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    setDragOver(null);
    setSelected(dir);
    uploadAll(event.dataTransfer.files, dir);
  }

  function addDir(event: FormEvent) {
    event.preventDefault();
    const name = dirName.trim();
    const error = folderNameError(name, selected);
    if (error) {
      setToolError(error);
      return;
    }
    const path = joinPath(selected, name);
    setExtraDirs(current => (current.includes(path) ? current : [...current, path]));
    setClosed(current => {
      const next = new Set(current);
      next.delete(selected);
      return next;
    });
    setSelected(path);
    setDirName('');
    setMakingDir(false);
    setToolError(null);
  }

  async function changeOverwrite(entry: ServerEntry, overwrite: EntryOverwrite) {
    setBusy(entry.id);
    setRowError(current => ({ ...current, [entry.id]: '' }));
    const result = await updateEntry(serverId, entry.id, { overwrite });
    setBusy(null);
    if (result.ok) onEntries(result.data);
    else setRowError(current => ({ ...current, [entry.id]: serverErrorMessage(result.code, result.message) }));
  }

  async function remove(entry: ServerEntry) {
    setBusy(entry.id);
    setNotice(null);
    setRowError(current => ({ ...current, [entry.id]: '' }));
    const result = await removeEntry(serverId, entry.id);
    setBusy(null);
    if (result.ok) {
      onEntries(result.data);
      setNotice(`삭제했습니다: ${entry.name}`);
      headingRef.current?.focus();
    } else {
      setRowError(current => ({ ...current, [entry.id]: serverErrorMessage(result.code, result.message) }));
    }
  }

  function fileRow(file: TreeFile, depth: number): ReactNode {
    const style = { '--d': depth } as React.CSSProperties;
    if (file.upload) {
      const upload = file.upload;
      const percent = upload.total > 0 ? Math.min(100, Math.round((upload.loaded / upload.total) * 100)) : 0;
      return (
        <li key={`up:${upload.key}`} className='file'>
          <div className='trow' style={style}>
            <FileIcon />
            <span className='nm'>{file.name}</span>
            <span className='meta'>
              <span className='bar' aria-hidden='true'>
                <i style={{ width: `${percent}%` }} />
              </span>
              올리는 중… {percent}%
            </span>
            <button type='button' className='btn btn-ghost sm' onClick={() => handles.current.get(upload.key)?.abort()}>
              취소
            </button>
          </div>
        </li>
      );
    }
    const entry = file.entry;
    if (!entry) return null;
    return (
      <li key={`file:${entry.id}`} className='file'>
        <div className='trow' style={style}>
          <FileIcon />
          <span className='nm'>{file.name}</span>
          <span className='meta'>{formatBytes(entry.size)}</span>
          <select
            name={`overwrite-${entry.id}`}
            className='select sm'
            autoComplete='off'
            aria-label={`${file.name} 덮어쓰기 방식`}
            value={entry.overwrite}
            disabled={busy === entry.id}
            onChange={event => changeOverwrite(entry, event.target.value as EntryOverwrite)}
          >
            {ENTRY_OVERWRITES.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ConfirmButton
            label='삭제'
            confirmLabel='삭제'
            ariaLabel={`${file.name} 삭제`}
            question={`${file.name} 삭제할까요?`}
            disabled={busy === entry.id}
            danger
            onConfirm={() => void remove(entry)}
          />
        </div>
        {rowError[entry.id] && (
          <p className='err trow-err' role='alert' style={style}>
            {rowError[entry.id]}
          </p>
        )}
      </li>
    );
  }

  function nodeRows(node: TreeNode, depth: number): ReactNode[] {
    const rows: ReactNode[] = [];
    for (const dir of node.dirs.values()) {
      const open = !closed.has(dir.path);
      const top = !dir.path.includes('/');
      const empty = dir.dirs.size === 0 && dir.files.length === 0;
      rows.push(
        <li
          key={`dir:${dir.path}`}
          className={`dir${dragOver === dir.path ? ' over' : ''}`}
          onDragEnter={event => dragEnter(event, dir.path)}
          onDragOver={event => dragEnter(event, dir.path)}
          onDragLeave={event => dragLeave(event, dir.path)}
          onDrop={event => dropFiles(event, dir.path)}
        >
          <div
            className={`trow dirrow${selected === dir.path ? ' sel' : ''}`}
            style={{ '--d': depth } as React.CSSProperties}
          >
            <button
              type='button'
              className='tog'
              aria-label={`${dir.name} 폴더`}
              aria-expanded={open}
              onClick={() => toggle(dir.path)}
            >
              {open ? '▾' : '▸'}
            </button>
            <DirIcon />
            <button
              type='button'
              className='nm dir-btn'
              aria-pressed={selected === dir.path}
              onClick={() => selectDir(dir.path)}
            >
              {dir.name}/
            </button>
            {top && DIR_LABEL[dir.name] && <span className='lbl'>{DIR_LABEL[dir.name]}</span>}
            <span className='cnt'>{countFiles(dir)}개</span>
          </div>
          {open && !empty && <ul>{nodeRows(dir, depth + 1)}</ul>}
        </li>
      );
    }
    for (const file of node.files) rows.push(fileRow(file, depth));
    return rows;
  }

  return (
    <section className='panel'>
      <h2 ref={headingRef} tabIndex={-1}>
        직접 올린 파일 ({entries.length})
      </h2>
      <div className='tools'>
        <span>
          선택한 폴더 <strong>{selected === '' ? '맨 위(게임 폴더)' : `${selected}/`}</strong>
        </span>
        <div className='tool-btns'>
          <button type='button' className='btn btn-main sm' onClick={() => fileInput.current?.click()}>
            파일 올리기
          </button>
          <button
            type='button'
            className='btn btn-ghost sm'
            aria-expanded={makingDir}
            disabled={selected === ''}
            title={selected === '' ? '맨 위에는 새 폴더를 만들 수 없습니다' : undefined}
            onClick={() => {
              setMakingDir(open => !open);
              setToolError(null);
            }}
          >
            새 폴더
          </button>
        </div>
      </div>
      <input
        ref={fileInput}
        type='file'
        multiple
        hidden
        onChange={event => {
          if (event.target.files) uploadAll(event.target.files, selected);
          event.target.value = '';
        }}
      />
      {makingDir && (
        <form className='inline-form' onSubmit={addDir} noValidate>
          <label className='lbl' htmlFor='sf-dir'>
            새 폴더 이름 ({selected}/ 안에 만들어집니다)
          </label>
          <div className='row-inline'>
            <input
              id='sf-dir'
              name='sf-dir'
              className='input'
              autoComplete='off'
              spellCheck={false}
              value={dirName}
              maxLength={MAX_NAME_LENGTH}
              placeholder='예: myconfig'
              aria-invalid={toolError !== null}
              aria-describedby={toolError ? 'sf-dir-err' : undefined}
              onChange={event => setDirName(event.target.value)}
            />
            <button type='submit' className='btn btn-main'>
              만들기
            </button>
          </div>
          {toolError && (
            <span className='err' id='sf-dir-err' role='alert'>
              {toolError}
            </span>
          )}
        </form>
      )}
      <div
        className={`tree${dragOver === '*' ? ' over' : ''}`}
        onDragEnter={event => dragEnter(event, '*')}
        onDragOver={event => dragEnter(event, '*')}
        onDragLeave={event => dragLeave(event, '*')}
        onDrop={event => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDragOver(null);
          uploadAll(event.dataTransfer.files, selected);
        }}
      >
        <div className='treehead'>
          파일 구조<span>파일을 폴더로 끌어다 놓거나 파일 올리기를 누르세요</span>
        </div>
        <ul>
          <li
            className={`dir${dragOver === '' ? ' over' : ''}`}
            onDragEnter={event => dragEnter(event, '')}
            onDragOver={event => dragEnter(event, '')}
            onDragLeave={event => dragLeave(event, '')}
            onDrop={event => dropFiles(event, '')}
          >
            <div className={`trow dirrow${selected === '' ? ' sel' : ''}`}>
              <button
                type='button'
                className='tog'
                aria-label='서버 폴더'
                aria-expanded={!closed.has('')}
                onClick={() => toggle('')}
              >
                {closed.has('') ? '▸' : '▾'}
              </button>
              <DirIcon />
              <button type='button' className='nm dir-btn' aria-pressed={selected === ''} onClick={() => selectDir('')}>
                서버 폴더/
              </button>
              <span className='lbl'>게임 폴더 맨 위</span>
              <span className='cnt'>{entries.length}개</span>
            </div>
            {!closed.has('') && <ul>{nodeRows(tree, 1)}</ul>}
          </li>
        </ul>
      </div>
      {notice && (
        <p className='muted' role='status'>
          {notice}
        </p>
      )}
      {failures.length > 0 && (
        <ul className='tree-msg'>
          {failures.map(failure => (
            <li key={failure.key} className='err' role='alert'>
              {failure.path}: {failure.text}{' '}
              <button
                type='button'
                className='link-btn'
                onClick={() => setFailures(current => current.filter(item => item.key !== failure.key))}
              >
                닫기
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className='muted'>
        &quot;처음 한 번만&quot;으로 올린 파일은 플레이어가 고친 뒤에는 다시 덮어쓰지 않습니다. 새 폴더는 파일을 올려야
        저장됩니다.
      </p>
    </section>
  );
}
