'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface CfPasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  wrapperClassName?: string;
}

const DEFAULT_INPUT_CLASS =
  'w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] py-2.5 pr-11 pl-3.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none disabled:opacity-60';

export function CfPasswordInput({
  className,
  wrapperClassName = 'mt-1.5',
  disabled,
  ...rest
}: CfPasswordInputProps) {
  const t = useTranslations('common.pickers');
  const [visible, setVisible] = useState(false);
  const inputClassName = className ? `${className} pr-11` : DEFAULT_INPUT_CLASS;

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        {...rest}
        disabled={disabled}
        type={visible ? 'text' : 'password'}
        className={inputClassName}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? t('hidePassword') : t('showPassword')}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-[var(--cf-ink-3)] transition hover:text-[var(--cf-ink)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--cf-accent)] disabled:pointer-events-none disabled:opacity-50"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
