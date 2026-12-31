'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ConfirmButton from '@/shared/components/ConfirmButton';
import {
  deleteServer,
  SERVER_ADDRESS_PATTERN,
  SERVER_MEMORY_MAX_MB,
  SERVER_MEMORY_MIN_MB,
  type Server,
  type ServerUpdateInput,
  type ServerVisibility,
  serverErrorMessage,
  updateServer,
  VISIBILITY_OPTIONS,
} from '@/features/servers/lib/servers';
import { useBeforeUnload } from '@/shared/lib/useBeforeUnload';
import { safeHttpUrl } from '@/shared/lib/safe-url';

type TextKey = 'description' | 'notice' | 'address' | 'iconUrl' | 'backgroundUrl' | 'discordUrl' | 'homepageUrl';

type Form = Record<TextKey, string> & {
  name: string;
  visibility: ServerVisibility;
  memoryMinMb: string;
  memoryMaxMb: string;
};

type Errors = Partial<Record<keyof Form, string>>;

const URL_KEYS: TextKey[] = ['iconUrl', 'backgroundUrl', 'discordUrl', 'homepageUrl'];
const TEXT_KEYS: TextKey[] = ['description', 'notice', 'address', ...URL_KEYS];

function toForm(server: Server): Form {
  return {
    name: server.name,
    visibility: server.visibility,
    description: server.description ?? '',
    notice: server.notice ?? '',
    address: server.address ?? '',
    iconUrl: server.iconUrl ?? '',
    backgroundUrl: server.backgroundUrl ?? '',
    discordUrl: server.discordUrl ?? '',
    homepageUrl: server.homepageUrl ?? '',
    memoryMinMb: server.memoryMinMb === null ? '' : String(server.memoryMinMb),
    memoryMaxMb: server.memoryMaxMb === null ? '' : String(server.memoryMaxMb),
  };
}

function parseMemory(value: string): number | null | 'invalid' {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  if (!/^\d+$/.test(trimmed)) return 'invalid';
  const mb = Number(trimmed);
  return mb >= SERVER_MEMORY_MIN_MB && mb <= SERVER_MEMORY_MAX_MB ? mb : 'invalid';
}

function validate(form: Form, isAdmin: boolean): Errors {
  const errors: Errors = {};
  if (isAdmin && !form.name.trim()) errors.name = '서버 이름을 입력해 주세요.';
  const address = form.address.trim();
  if (address && !SERVER_ADDRESS_PATTERN.test(address)) {
    errors.address = '서버 주소는 play.example.com 또는 play.example.com:25565 형태로 입력해 주세요.';
  }
  for (const key of URL_KEYS) {
    const value = form[key].trim();
    if (value && (!value.startsWith('https://') || !safeHttpUrl(value))) {
      errors[key] = 'https:// 로 시작하는 주소를 입력해 주세요.';
    }
  }
  const min = parseMemory(form.memoryMinMb);
  const max = parseMemory(form.memoryMaxMb);
  if (min === 'invalid')
    errors.memoryMinMb = `${SERVER_MEMORY_MIN_MB}~${SERVER_MEMORY_MAX_MB} 사이 숫자로 입력해 주세요.`;
  if (max === 'invalid')
    errors.memoryMaxMb = `${SERVER_MEMORY_MIN_MB}~${SERVER_MEMORY_MAX_MB} 사이 숫자로 입력해 주세요.`;
  if (typeof min === 'number' && typeof max === 'number' && min > max) {
    errors.memoryMinMb = '최소 메모리는 최대 메모리보다 클 수 없습니다.';
  }
  return errors;
}

function buildPatch(server: Server, form: Form, isAdmin: boolean): ServerUpdateInput {
  const patch: ServerUpdateInput = {};
  if (isAdmin) {
    if (form.name.trim() !== server.name) patch.name = form.name.trim();
    if (form.visibility !== server.visibility) patch.visibility = form.visibility;
  }
  for (const key of TEXT_KEYS) {
    const next = form[key].trim() || null;
    if (next !== server[key]) patch[key] = next;
  }
  const min = parseMemory(form.memoryMinMb);
  const max = parseMemory(form.memoryMaxMb);
  if (typeof min !== 'string' && min !== server.memoryMinMb) patch.memoryMinMb = min;
  if (typeof max !== 'string' && max !== server.memoryMaxMb) patch.memoryMaxMb = max;
  return patch;
}

type Props = {
  server: Server;
  isAdmin: boolean;
  onChange: (server: Server) => void;
};

export default function ServerInfoForm({ server, isAdmin, onChange }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<Form>(() => toForm(server));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const errors = validate(form, isAdmin);
  const patch = buildPatch(server, form, isAdmin);
  const dirty = Object.keys(patch).length > 0;
  const canSave = dirty && Object.keys(errors).length === 0 && !saving;
  const visibilityChanged = 'visibility' in patch;
  useBeforeUnload(dirty && !saving);

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setMessage(null);
    setForm(current => ({ ...current, [key]: value }));
  }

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
    setForm(toForm(result.data));
    onChange(result.data);
    setMessage({
      kind: 'ok',
      text:
        visibilityChanged && Object.keys(patch).length === 1
          ? '저장했습니다. 공개 범위는 바로 적용됩니다.'
          : '저장했습니다. 런처에 보이게 하려면 게시 탭에서 게시해 주세요.',
    });
  }

  async function remove() {
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteServer(server.id);
    if (result.ok) {
      router.replace('/launcher');
      return;
    }
    setDeleting(false);
    setDeleteError(serverErrorMessage(result.code, result.message));
  }

  function field(key: TextKey, label: string, options: { placeholder?: string; hint?: string; maxLength: number }) {
    const id = `sv-${key}`;
    const error = errors[key];
    return (
      <div className='field'>
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          name={id}
          className='input'
          autoComplete='off'
          spellCheck={false}
          value={form[key]}
          maxLength={options.maxLength}
          placeholder={options.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : options.hint ? `${id}-hint` : undefined}
          onChange={event => set(key, event.target.value)}
        />
        {options.hint && !error && (
          <span className='hint' id={`${id}-hint`}>
            {options.hint}
          </span>
        )}
        {error && (
          <span className='err' id={`${id}-err`} role='alert'>
            {error}
          </span>
        )}
      </div>
    );
  }

  return (
    <>
      <form className='panel server-form' onSubmit={save} noValidate>
        <h2>기본 정보</h2>
        <p className='muted'>
          공개 범위는 저장하면 바로 적용됩니다. 이름, 공지, 주소, 이미지, 메모리와 모드, 파일은 게시해야 런처에
          반영됩니다.
        </p>
        <div className='form-grid'>
          <div className='field'>
            <label htmlFor='sv-name'>서버 이름</label>
            <input
              id='sv-name'
              name='sv-name'
              className='input'
              autoComplete='off'
              value={form.name}
              maxLength={50}
              disabled={!isAdmin}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'sv-name-err' : 'sv-name-hint'}
              onChange={event => set('name', event.target.value)}
            />
            <span className='hint' id='sv-name-hint'>
              {isAdmin ? '런처 서버 목록에 표시됩니다.' : '총관리자만 바꿀 수 있습니다.'}
            </span>
            {errors.name && (
              <span className='err' id='sv-name-err' role='alert'>
                {errors.name}
              </span>
            )}
          </div>

          <div className='field'>
            <span className='lbl' id='sv-vis-label'>
              공개 범위
            </span>
            <div className='radio-row' role='radiogroup' aria-labelledby='sv-vis-label'>
              {VISIBILITY_OPTIONS.map(option => (
                <label key={option.value}>
                  <input
                    type='radio'
                    name='sv-vis'
                    value={option.value}
                    checked={form.visibility === option.value}
                    disabled={!isAdmin}
                    onChange={() => set('visibility', option.value)}
                  />
                  <span>
                    {option.label}
                    <span className='hint'> {option.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {!isAdmin && <span className='hint'>총관리자만 바꿀 수 있습니다.</span>}
          </div>

          {field('address', '마인크래프트 서버 주소', {
            placeholder: 'play.example.com',
            hint: '런처의 접속 버튼이 이 주소로 들어갑니다.',
            maxLength: 255,
          })}

          <div className='field'>
            <label htmlFor='sv-description'>설명</label>
            <textarea
              id='sv-description'
              name='sv-description'
              className='input'
              rows={3}
              value={form.description}
              maxLength={2000}
              onChange={event => set('description', event.target.value)}
            />
          </div>

          <div className='field wide'>
            <label htmlFor='sv-notice'>런처 공지</label>
            <textarea
              id='sv-notice'
              name='sv-notice'
              className='input'
              rows={4}
              value={form.notice}
              maxLength={4000}
              onChange={event => set('notice', event.target.value)}
            />
            <span className='hint'>서버를 고르면 런처에 보이는 공지입니다.</span>
          </div>

          {field('iconUrl', '아이콘 주소', { placeholder: 'https://…', maxLength: 500 })}
          {field('backgroundUrl', '배경 이미지 주소', { placeholder: 'https://…', maxLength: 500 })}
          {field('discordUrl', '디스코드 초대 주소', { placeholder: 'https://discord.gg/…', maxLength: 500 })}
          {field('homepageUrl', '홈페이지 주소', { placeholder: 'https://…', maxLength: 500 })}

          <div className='field'>
            <label htmlFor='sv-memmin'>최소 메모리 (MB)</label>
            <input
              id='sv-memmin'
              name='sv-memmin'
              className='input'
              inputMode='numeric'
              autoComplete='off'
              value={form.memoryMinMb}
              placeholder='비워 두면 런처 기본값'
              aria-invalid={Boolean(errors.memoryMinMb)}
              aria-describedby={errors.memoryMinMb ? 'sv-memmin-err' : undefined}
              onChange={event => set('memoryMinMb', event.target.value)}
            />
            {errors.memoryMinMb && (
              <span className='err' id='sv-memmin-err' role='alert'>
                {errors.memoryMinMb}
              </span>
            )}
          </div>

          <div className='field'>
            <label htmlFor='sv-memmax'>최대 메모리 (MB)</label>
            <input
              id='sv-memmax'
              name='sv-memmax'
              className='input'
              inputMode='numeric'
              autoComplete='off'
              value={form.memoryMaxMb}
              placeholder='비워 두면 런처 기본값'
              aria-invalid={Boolean(errors.memoryMaxMb)}
              aria-describedby={errors.memoryMaxMb ? 'sv-memmax-err' : undefined}
              onChange={event => set('memoryMaxMb', event.target.value)}
            />
            {errors.memoryMaxMb && (
              <span className='err' id='sv-memmax-err' role='alert'>
                {errors.memoryMaxMb}
              </span>
            )}
          </div>
        </div>

        {message && (
          <p className={message.kind === 'ok' ? 'muted' : 'err'} role={message.kind === 'ok' ? 'status' : 'alert'}>
            {message.text}
          </p>
        )}
        <div className='actions-row'>
          <button className='btn btn-main' type='submit' disabled={!canSave}>
            {saving ? '저장 중…' : '저장'}
          </button>
        </div>
      </form>

      {isAdmin && (
        <section className='panel'>
          <h2>서버 삭제</h2>
          <p className='muted'>
            삭제하면 런처 목록에서 사라지고 관리 화면에서도 열 수 없습니다. 주소 이름 {server.slug}은 지운 뒤에도 다시
            쓸 수 없습니다.
          </p>
          {deleteError && (
            <p className='err' role='alert'>
              {deleteError}
            </p>
          )}
          <div className='actions-row'>
            <ConfirmButton
              label='서버 삭제'
              question='이 서버를 삭제할까요?'
              confirmLabel='삭제'
              disabled={deleting}
              onConfirm={remove}
            />
          </div>
        </section>
      )}
    </>
  );
}
