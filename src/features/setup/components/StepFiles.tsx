'use client';

import ConfirmButton from '@/shared/components/ConfirmButton';
import { type DragEvent, type FormEvent, type ReactNode, useRef, useState } from 'react';
import type { CommissionErrorCode, PillClass } from '@/features/commission/lib/commissions';
import {
  addLink,
  fileDownloadUrl,
  removeFile,
  SETUP_DIRS,
  type SetupFile,
  type SetupItem,
  uploadFile,
} from '@/features/setup/lib/setup';
import { FILE_NAME_RULE, LINK_TAG, linkMessage } from '@/features/setup/lib/link-status';
import { REQUIREMENTS } from './StepItems';
import type { StepProps } from '@/features/setup/lib/types';

const DIR_LABEL: Record<string, string> = {
  config: '설정 파일',
  mods: '모드',
  shaderpacks: '쉐이더',
  resourcepacks: '리소스팩',
};

const FORBIDDEN_CHARS = /[\u0000-\u001f\u007f/\\:*?"<>|]/g;
const RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const MAX_PART_BYTES = 255;
const MAX_DEPTH = 6;
const ROOT_FILES = ['options.txt', 'servers.dat'];
const CONFIG_EXTENSIONS = ['.toml', '.json', '.cfg', '.properties', '.txt'];

type Upload = { key: string; path: string; loaded: number; total: number };

type TreeNode = { name: string; path: string; dirs: Map<string, TreeNode>; files: TreeFile[] };

type TreeFile = { name: string; path: string; file?: SetupFile; upload?: Upload; item?: SetupItem };

const ITEM_DIR: Partial<Record<SetupItem['kind'], string>> = {
  shader: 'shaderpacks',
  resourcepack: 'resourcepacks',
};

type Notice = { text: string; pill: PillClass } | null;

function formatSize(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function validPart(part: string): boolean {
  return (
    part !== '' &&
    part !== '.' &&
    part !== '..' &&
    !new RegExp(FORBIDDEN_CHARS.source).test(part) &&
    part === part.trim() &&
    !part.endsWith('.') &&
    new TextEncoder().encode(part).length <= MAX_PART_BYTES &&
    !RESERVED_NAME.test(part)
  );
}

function cleanName(name: string): string | null {
  const normalized = name.normalize('NFC');
  if (validPart(normalized)) return normalized;
  const cleaned = normalized.replace(FORBIDDEN_CHARS, '_').trim().replace(/\.+$/, '');
  return validPart(cleaned) ? cleaned : null;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot).replace(FORBIDDEN_CHARS, '') : '';
}

type Rename = { key: string; file: File; dir: string; value: string; error: string | null };

function joinPath(dir: string, name: string): string {
  return dir ? `${dir}/${name}` : name;
}

function autoDir(fileName: string, selected: string): string {
  const lower = fileName.toLowerCase();
  if (ROOT_FILES.includes(lower)) return '';
  if (lower.endsWith('.jar')) return 'mods';
  if (CONFIG_EXTENSIONS.some(ext => lower.endsWith(ext))) return 'config';
  return selected;
}

function buildTree(dirs: string[], files: SetupFile[], uploads: Upload[], items: SetupItem[]): TreeNode {
  const root: TreeNode = { name: '', path: '', dirs: new Map(), files: [] };
  const ensure = (path: string) => {
    let node = root;
    if (!path) return node;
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
  const split = (path: string) => {
    const parts = path.split('/');
    const name = parts.pop() ?? path;
    return { dir: parts.join('/'), name };
  };
  for (const file of files) {
    const { dir, name } = split(file.path);
    ensure(dir).files.push({ name, path: file.path, file });
  }
  for (const upload of uploads) {
    const { dir, name } = split(upload.path);
    ensure(dir).files.push({ name, path: upload.path, upload });
  }
  for (const item of items) {
    const dir = ITEM_DIR[item.kind];
    if (dir) ensure(dir).files.push({ name: item.fileName, path: joinPath(dir, item.fileName), item });
  }
  return root;
}

function countFiles(node: TreeNode): number {
  let count = node.files.length;
  for (const child of node.dirs.values()) count += countFiles(child);
  return count;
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

export default function StepFiles({ id, setup, locked, save, setSetup }: StepProps) {
  const { maxFileMb, linkMaxFileMb, maxTotalMb, usedBytes } = setup.limits;
  const [extraDirs, setExtraDirs] = useState<string[]>([]);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState('mods');
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const [toolError, setToolError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [form, setForm] = useState<'link' | 'dir' | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkName, setLinkName] = useState('');
  const linkNameInput = useRef<HTMLInputElement>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const [dirName, setDirName] = useState('');
  const [dragOver, setDragOver] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const selectedLabel = selected === '' ? '맨 위(게임 폴더)' : `${selected}/`;
  const [renames, setRenames] = useState<Rename[]>([]);

  const uploadErrors: Partial<Record<CommissionErrorCode, string>> = {
    FILE_TOO_LARGE: `파일이 너무 큽니다. 파일 하나는 최대 ${maxFileMb}MB까지 올릴 수 있습니다.`,
    STORAGE_LIMIT: `이 의뢰에 올릴 수 있는 용량(${maxTotalMb}MB)을 넘었습니다.`,
    PATH_EXISTS: '같은 경로에 파일이 이미 있습니다.',
    FILE_NAME_REQUIRED: '링크에서 파일 이름을 알 수 없습니다. 파일 이름을 적어 주세요.',
    INVALID: `${FILE_NAME_RULE} 폴더는 ${MAX_DEPTH - 1}단계까지 만들 수 있습니다.`,
    SETUP_LOCKED: '설정이 잠겨서 고칠 수 없습니다.',
  };
  const fallback = '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.';

  const tree = buildTree([...SETUP_DIRS, ...extraDirs], setup.files, uploads, setup.items);
  const itemPaths = new Set(
    setup.items.flatMap(item => (ITEM_DIR[item.kind] ? [joinPath(ITEM_DIR[item.kind]!, item.fileName)] : []))
  );

  function setFileError(path: string, message: string | null) {
    setFileErrors(prev => {
      const next = { ...prev };
      if (message) next[path] = message;
      else delete next[path];
      return next;
    });
  }

  function startUpload(file: File, dir: string) {
    const path = joinPath(dir, file.name);
    setFileError(path, null);
    if (!validPart(file.name) || path.split('/').length > MAX_DEPTH) {
      setFileError(path, uploadErrors.INVALID ?? fallback);
      return;
    }
    if (file.size > maxFileMb * 1024 * 1024) {
      setFileError(path, uploadErrors.FILE_TOO_LARGE ?? fallback);
      return;
    }
    if (setup.files.some(existing => existing.path === path)) {
      setFileError(path, uploadErrors.PATH_EXISTS ?? fallback);
      return;
    }
    const key = `${path}:${Date.now()}`;
    setUploads(prev => [...prev, { key, path, loaded: 0, total: file.size }]);
    queue.current = queue.current.then(async () => {
      const handle = uploadFile(id, dir, file, (loaded, total) =>
        setUploads(prev => prev.map(u => (u.key === key ? { ...u, loaded, total } : u)))
      );
      const result = await save(
        () => handle.done,
        data => setSetup(() => data)
      );
      setUploads(prev => prev.filter(u => u.key !== key));
      if (!result.ok) setFileError(path, uploadErrors[result.code] ?? fallback);
    });
  }

  function uploadAll(files: FileList | File[], dir: string | null) {
    setToolError(null);
    setNotice(null);
    const changed: string[] = [];
    for (const file of Array.from(files)) {
      const target = dir ?? autoDir(file.name, selected);
      const name = cleanName(file.name);
      if (name === null) {
        const key = `${target}/${file.name}:${Date.now()}:${Math.random()}`;
        setRenames(prev => [...prev, { key, file, dir: target, value: extensionOf(file.name), error: null }]);
        continue;
      }
      if (name === file.name) {
        startUpload(file, target);
        continue;
      }
      if (name !== file.name.normalize('NFC')) changed.push(`${file.name} → ${name}`);
      startUpload(new File([file], name, { type: file.type, lastModified: file.lastModified }), target);
    }
    if (changed.length > 0) {
      setNotice({ text: `파일 이름을 바꿔 올렸습니다. ${changed.join(', ')}`, pill: 'wait' });
    }
  }

  function setRenameValue(key: string, value: string) {
    setRenames(prev => prev.map(r => (r.key === key ? { ...r, value, error: null } : r)));
  }

  function submitRename(event: FormEvent, entry: Rename) {
    event.preventDefault();
    const name = entry.value.trim();
    if (name !== cleanName(name)) {
      setRenames(prev => prev.map(r => (r.key === entry.key ? { ...r, error: FILE_NAME_RULE } : r)));
      return;
    }
    setRenames(prev => prev.filter(r => r.key !== entry.key));
    startUpload(
      new File([entry.file], name, { type: entry.file.type, lastModified: entry.file.lastModified }),
      entry.dir
    );
  }

  function selectDir(path: string) {
    if (selected === path) {
      toggle(path);
      return;
    }
    setSelected(path);
    setClosed(prev => {
      const next = new Set(prev);
      next.delete(path);
      return next;
    });
  }

  function toggle(path: string) {
    setClosed(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  async function onDelete(file: SetupFile) {
    setFileError(file.path, null);
    const result = await save(
      () => removeFile(id, file.id),
      data => setSetup(() => data)
    );
    if (!result.ok) setFileError(file.path, uploadErrors[result.code] ?? fallback);
  }

  async function onLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = linkUrl.trim();
    if (!url) {
      setToolError('링크를 입력해 주세요.');
      return;
    }
    const fileName = linkName.trim();
    if (fileName && !validPart(fileName)) {
      setToolError(FILE_NAME_RULE);
      return;
    }
    const before = new Set(setup.files.map(file => file.id));
    setLinkBusy(true);
    setToolError(null);
    setNotice(null);
    const result = await save(
      () => addLink(id, { dir: selected, url, ...(fileName && { fileName }) }),
      data => setSetup(() => data)
    );
    setLinkBusy(false);
    if (!result.ok) {
      setToolError(uploadErrors[result.code] ?? fallback);
      if (result.code === 'FILE_NAME_REQUIRED') linkNameInput.current?.focus();
      return;
    }
    const added = result.data.files.find(file => !before.has(file.id));
    if (added?.linkStatus) setNotice(linkMessage(added.linkStatus, linkMaxFileMb));
    setLinkUrl('');
    setLinkName('');
    setForm(null);
  }

  function onNewDir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = dirName.trim();
    const path = joinPath(selected, name);
    if (!validPart(name) || path.split('/').length >= MAX_DEPTH) {
      setToolError(`${FILE_NAME_RULE} 폴더는 ${MAX_DEPTH - 1}단계까지 만들 수 있습니다.`);
      return;
    }
    setToolError(null);
    setExtraDirs(prev => (prev.includes(path) ? prev : [...prev, path]));
    setSelected(path);
    setDirName('');
    setForm(null);
  }

  function dragProps(target: string | null) {
    const key = target ?? '*';
    return {
      onDragOver: (event: DragEvent) => {
        if (locked || !event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.stopPropagation();
        setDragOver(key);
      },
      onDragLeave: (event: DragEvent) => {
        event.stopPropagation();
        setDragOver(prev => (prev === key ? null : prev));
      },
      onDrop: (event: DragEvent) => {
        if (locked) return;
        event.preventDefault();
        event.stopPropagation();
        setDragOver(null);
        uploadAll(event.dataTransfer.files, target);
      },
    };
  }

  function itemRow(entry: TreeFile & { item: SetupItem }, depth: number): ReactNode {
    const { item } = entry;
    const requirement = REQUIREMENTS.find(option => option.value === item.requirement);
    return (
      <li key={`item:${item.id}`} className='file'>
        <div className='trow' style={{ '--d': depth } as React.CSSProperties}>
          <FileIcon />
          <span className='nm'>{entry.name}</span>
          <span className='pill kind'>Modrinth</span>
          <span className='meta'>
            {item.versionNumber}
            {item.kind === 'mod' && item.requirement !== 'required' && requirement ? `, ${requirement.label}` : ''}
          </span>
        </div>
      </li>
    );
  }

  function fileRow(entry: TreeFile, depth: number): ReactNode {
    if (entry.item) return itemRow({ ...entry, item: entry.item }, depth);
    const { file, upload } = entry;
    const sameAsItem = Boolean(file) && itemPaths.has(entry.path);
    const error = fileErrors[entry.path];
    const misplaced = entry.path.toLowerCase().endsWith('.jar') && !entry.path.startsWith('mods/');
    let tag: ReactNode = null;
    let meta: ReactNode = null;
    if (upload) {
      const percent = upload.total ? Math.round((upload.loaded / upload.total) * 100) : 0;
      tag = <span className='pill kind'>업로드</span>;
      meta = (
        <>
          <span className='bar' role='progressbar' aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${percent}%` }} />
          </span>
          {percent}% 올리는 중
        </>
      );
    } else if (file?.source === 'upload') {
      tag = <span className='pill kind'>업로드</span>;
      meta = `${formatSize(file.size)}, 해시 계산됨`;
    } else if (file?.linkStatus) {
      const info = LINK_TAG[file.linkStatus];
      tag = <span className={`pill ${info.pill}`}>{info.label}</span>;
    }

    return (
      <li key={upload?.key ?? entry.path} className='file'>
        <div className='trow' style={{ '--d': depth } as React.CSSProperties}>
          <FileIcon />
          {file?.source === 'upload' ? (
            <a className='nm' href={fileDownloadUrl(id, file.id)}>
              {entry.name}
            </a>
          ) : (
            <span className='nm'>{entry.name}</span>
          )}
          {tag}
          {misplaced && <span className='pill pay'>모드 파일은 mods 폴더에 두어야 합니다</span>}
          {sameAsItem && <span className='pill pay'>2단계 항목과 이름이 같습니다</span>}
          {meta && <span className='meta'>{meta}</span>}
          {file && (
            <ConfirmButton
              label='삭제'
              ariaLabel={`${entry.name} 삭제`}
              question={`${entry.name} 삭제할까요?`}
              disabled={locked}
              onConfirm={() => void onDelete(file)}
            />
          )}
        </div>
        {error && (
          <p className='err trow-err' role='alert' style={{ '--d': depth } as React.CSSProperties}>
            {error}
          </p>
        )}
      </li>
    );
  }

  function failedRows(dir: string, depth: number): ReactNode[] {
    return Object.entries(fileErrors)
      .filter(([path]) => {
        const parts = path.split('/');
        parts.pop();
        return (
          parts.join('/') === dir && !setup.files.some(f => f.path === path) && !uploads.some(u => u.path === path)
        );
      })
      .map(([path, message]) => (
        <li key={`err:${path}`} className='file'>
          <div className='trow' style={{ '--d': depth } as React.CSSProperties}>
            <FileIcon />
            <span className='nm'>{path.split('/').pop()}</span>
            <span className='err' role='alert'>
              {message}
            </span>
            <button type='button' className='btn btn-ghost sm' onClick={() => setFileError(path, null)}>
              닫기
            </button>
          </div>
        </li>
      ));
  }

  function nodeRows(node: TreeNode, depth: number): ReactNode[] {
    const rows: ReactNode[] = [];
    for (const dir of node.dirs.values()) {
      const open = !closed.has(dir.path);
      const top = !dir.path.includes('/');
      rows.push(
        <li key={`dir:${dir.path}`} className={`dir${dragOver === dir.path ? ' over' : ''}`} {...dragProps(dir.path)}>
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
          {open && (
            <ul>
              {nodeRows(dir, depth + 1)}
              {failedRows(dir.path, depth + 1)}
            </ul>
          )}
        </li>
      );
    }
    for (const file of node.files) rows.push(fileRow(file, depth));
    return rows;
  }

  return (
    <div className='detail'>
      <section className='panel'>
        <h2>파일</h2>
        <div className='tools'>
          <span>
            선택한 폴더 <strong>{selectedLabel}</strong>
          </span>
          <div className='tool-btns'>
            <button
              type='button'
              className='btn btn-main sm'
              disabled={locked}
              onClick={() => fileInput.current?.click()}
            >
              파일 올리기
            </button>
            <button
              type='button'
              className='btn btn-ghost sm'
              disabled={locked}
              aria-expanded={form === 'link'}
              onClick={() => setForm(form === 'link' ? null : 'link')}
            >
              링크로 추가
            </button>
            <button
              type='button'
              className='btn btn-ghost sm'
              disabled={locked}
              aria-expanded={form === 'dir'}
              onClick={() => setForm(form === 'dir' ? null : 'dir')}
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

        {form === 'link' && (
          <form className='inline-form' onSubmit={onLink}>
            <label htmlFor='files-link' className='lbl'>
              {selectedLabel} 에 추가할 링크
            </label>
            <div className='row-inline'>
              <input
                name='files-link'
                className='input'
                id='files-link'
                type='url'
                value={linkUrl}
                maxLength={2048}
                placeholder='https://github.com/…/releases/download/…'
                autoComplete='off'
                spellCheck={false}
                aria-invalid={toolError ? true : undefined}
                aria-describedby={toolError ? 'files-tool-err' : undefined}
                onChange={event => setLinkUrl(event.target.value)}
              />
            </div>
            <label htmlFor='files-link-name' className='lbl'>
              파일 이름 (선택)
            </label>
            <div className='row-inline'>
              <input
                name='files-link-name'
                ref={linkNameInput}
                className='input'
                id='files-link-name'
                value={linkName}
                maxLength={255}
                placeholder='예: mymod-1.0.jar'
                autoComplete='off'
                spellCheck={false}
                onChange={event => setLinkName(event.target.value)}
              />
              <button type='submit' className='btn btn-main' disabled={linkBusy}>
                {linkBusy ? '확인 중' : '추가'}
              </button>
            </div>
            <span className='hint'>
              {linkBusy
                ? '링크에서 파일을 받아 확인하는 중입니다. 큰 파일은 몇 분 걸릴 수 있습니다.'
                : `비워 두면 링크 주소에서 가져옵니다. 링크 파일은 최대 ${linkMaxFileMb}MB까지 쓸 수 있습니다.`}
            </span>
          </form>
        )}

        {form === 'dir' && (
          <form className='inline-form' onSubmit={onNewDir}>
            <label htmlFor='files-dir' className='lbl'>
              {selectedLabel} 안에 만들 폴더 이름
            </label>
            <div className='row-inline'>
              <input
                name='files-dir'
                className='input'
                id='files-dir'
                value={dirName}
                maxLength={64}
                placeholder='예: sodium'
                autoComplete='off'
                spellCheck={false}
                aria-invalid={toolError ? true : undefined}
                aria-describedby={toolError ? 'files-tool-err' : undefined}
                onChange={event => setDirName(event.target.value)}
              />
              <button type='submit' className='btn btn-main'>
                만들기
              </button>
            </div>
            <span className='hint'>빈 폴더는 저장되지 않습니다. 파일을 넣어야 남습니다.</span>
          </form>
        )}

        {toolError && (
          <p className='err' id='files-tool-err' role='alert'>
            {toolError}
          </p>
        )}
        {notice && (
          <p className='hint' role='status'>
            <span className={`pill ${notice.pill}`}>{notice.text}</span>
          </p>
        )}

        {renames.map(entry => (
          <form key={entry.key} className='field' onSubmit={event => submitRename(event, entry)}>
            <label className='lbl' htmlFor={`rename-${entry.key}`}>
              {entry.file.name}은(는) 이 이름으로 올릴 수 없어 새 이름을 정해야 합니다.
            </label>
            <div className='row-inline'>
              <input
                name={`rename-${entry.key}`}
                className='input'
                id={`rename-${entry.key}`}
                value={entry.value}
                maxLength={100}
                placeholder='예: shaders.zip'
                autoComplete='off'
                spellCheck={false}
                aria-invalid={entry.error ? true : undefined}
                aria-describedby={entry.error ? `rename-err-${entry.key}` : undefined}
                onChange={event => setRenameValue(entry.key, event.target.value)}
              />
              <button type='submit' className='btn btn-main'>
                올리기
              </button>
              <button
                type='button'
                className='btn btn-ghost'
                onClick={() => setRenames(prev => prev.filter(r => r.key !== entry.key))}
              >
                취소
              </button>
            </div>
            {entry.error && (
              <span className='err' id={`rename-err-${entry.key}`} role='alert'>
                {entry.error}
              </span>
            )}
          </form>
        ))}

        <div className={`tree${dragOver === '*' ? ' over' : ''}`} {...dragProps(null)}>
          <div className='treehead'>
            런처 폴더<span>설치할 때 게임 폴더에 그대로 들어갑니다</span>
          </div>
          <ul aria-label='런처 파일'>
            <li className={`dir${dragOver === '' ? ' over' : ''}`} {...dragProps('')}>
              <div
                className={`trow dirrow${selected === '' ? ' sel' : ''}`}
                style={{ '--d': 0 } as React.CSSProperties}
              >
                <DirIcon />
                <button
                  type='button'
                  className='nm dir-btn'
                  aria-pressed={selected === ''}
                  onClick={() => setSelected('')}
                >
                  /
                </button>
                <span className='lbl'>맨 위(게임 폴더)</span>
              </div>
            </li>
            {nodeRows(tree, 0)}
            {failedRows('', 0)}
          </ul>
        </div>
        <p className='muted tree-msg'>
          파일을 폴더로 끌어다 놓으면 올라갑니다. 폴더를 정하지 않고 놓으면 파일 종류에 맞는 폴더로 들어갑니다.
          options.txt와 servers.dat는 맨 위에 들어갑니다.
        </p>
      </section>

      <aside className='col'>
        <section className='panel'>
          <h2>알아 두세요</h2>
          <p className='muted'>
            2단계에서 담은 쉐이더와 리소스팩도 폴더에 함께 보이지만, 바꾸려면 2단계로 가야 합니다. 모드는 여기에 나오지
            않습니다. 여기서는 직접 만든 파일과 설정 파일만 추가합니다.
          </p>
          <p className='muted'>링크(GitHub 릴리스 등)로 추가한 파일은 공개 저장소라면 누구나 내려받을 수 있습니다.</p>
          <p className='muted'>
            파일 하나는 최대 {maxFileMb}MB, 이 의뢰에는 합쳐서 최대 {maxTotalMb}MB까지 올릴 수 있습니다. 지금{' '}
            {formatSize(usedBytes)} 사용 중입니다.
          </p>
        </section>
      </aside>
    </div>
  );
}
