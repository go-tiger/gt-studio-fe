'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  label: string;
  question: string;
  confirmLabel?: string;
  ariaLabel?: string;
  title?: string;
  disabled?: boolean;
  danger?: boolean;
  onConfirm: () => void;
};

export default function ConfirmButton({
  label,
  question,
  confirmLabel = '삭제',
  ariaLabel,
  title,
  disabled,
  danger = false,
  onConfirm,
}: Props) {
  const [asking, setAsking] = useState(false);
  const askRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (asking) {
      moved.current = true;
      askRef.current?.focus();
    } else if (moved.current) {
      moved.current = false;
      openRef.current?.focus();
    }
  }, [asking]);

  if (!asking) {
    return (
      <button
        ref={openRef}
        type='button'
        className={`btn ${danger ? 'btn-danger' : 'btn-ghost'} sm`}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  }

  return (
    <span className='confirm-inline' role='group' aria-label={question}>
      <span className='confirm-text muted'>{question}</span>
      <button
        ref={askRef}
        type='button'
        className={`btn ${danger ? 'btn-danger' : 'btn-main'} sm`}
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type='button' className='btn btn-ghost sm' onClick={() => setAsking(false)}>
        취소
      </button>
    </span>
  );
}
