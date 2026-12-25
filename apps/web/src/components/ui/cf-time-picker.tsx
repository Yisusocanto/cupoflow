'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { useLocale } from 'next-intl';
import { CfPopover } from './cf-popover';

function parseFlexibleTime(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  let hours: number;
  let minutes: number;

  const colonMatch = /^(\d{1,2}):(\d{1,2})$/.exec(trimmed);
  if (colonMatch) {
    hours = Number(colonMatch[1]);
    minutes = Number(colonMatch[2]);
  } else if (/^\d{3,4}$/.test(trimmed)) {
    const padded = trimmed.padStart(4, '0');
    hours = Number(padded.slice(0, 2));
    minutes = Number(padded.slice(2, 4));
  } else if (/^\d{1,2}$/.test(trimmed)) {
    hours = Number(trimmed);
    minutes = 0;
  } else {
    return null;
  }

  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function buildTimeSlots(stepMinutes: number, minTime?: string, maxTime?: string): string[] {
  const safeStep = Math.max(5, Math.min(60, stepMinutes));
  const result: string[] = [];
  for (let mins = 0; mins < 24 * 60; mins += safeStep) {
    const h = String(Math.floor(mins / 60)).padStart(2, '0');
    const m = String(mins % 60).padStart(2, '0');
    const label = `${h}:${m}`;
    if (minTime && label < minTime) {
      continue;
    }
    if (maxTime && label > maxTime) {
      continue;
    }
    result.push(label);
  }
  return result;
}

interface CfTimePickerProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (time: string) => void;
  stepMinutes?: number;
  minTime?: string;
  maxTime?: string;
  disabled?: boolean;
  placeholder?: string;
  variant?: 'default' | 'compact';
  className?: string;
  align?: 'start' | 'end';
}

export function CfTimePicker({
  id,
  ariaLabel,
  value,
  onChange,
  stepMinutes = 15,
  minTime,
  maxTime,
  disabled = false,
  placeholder = 'HH:mm',
  variant = 'default',
  className = '',
  align = 'start',
}: CfTimePickerProps) {
  const isEn = useLocale() === 'en';
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [draftError, setDraftError] = useState(false);
  const activeSlotRef = useRef<HTMLButtonElement | null>(null);

  const slots = useMemo(
    () => buildTimeSlots(stepMinutes, minTime, maxTime),
    [maxTime, minTime, stepMinutes],
  );

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setDraft(value);
      setDraftError(false);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [value]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      activeSlotRef.current?.scrollIntoView({ block: 'center' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  const commitDraft = (options?: { revertOnInvalid?: boolean }): boolean => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraftError(false);
      setDraft(value);
      return true;
    }

    const parsed = parseFlexibleTime(trimmed);
    if (!parsed || (minTime && parsed < minTime) || (maxTime && parsed > maxTime)) {
      if (options?.revertOnInvalid) {
        setDraft(value);
        setDraftError(false);
      } else {
        setDraftError(true);
      }
      return false;
    }

    setDraftError(false);
    setDraft(parsed);
    if (parsed !== value) {
      onChange(parsed);
    }
    return true;
  };

  const containerClass =
    variant === 'compact'
      ? `inline-flex items-center gap-0.5 rounded-lg px-1 py-0.5 transition focus-within:bg-[var(--cf-accent-soft)] ${
          disabled ? 'opacity-60' : ''
        } ${draftError ? 'ring-1 ring-[var(--cf-danger)]' : ''}`
      : `flex w-full min-w-0 items-center justify-between gap-1 rounded-xl border bg-[var(--cf-surface)] px-2.5 py-2 transition ${
          draftError
            ? 'border-[var(--cf-danger)] focus-within:border-[var(--cf-danger)]'
            : 'border-[var(--cf-border-strong)] focus-within:border-[var(--cf-accent)] hover:border-[var(--cf-accent)]/60'
        } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`;

  const inputClass =
    variant === 'compact'
      ? 'w-[5ch] bg-transparent text-center font-mono text-xs text-[var(--cf-ink)] tabular-nums placeholder:text-[var(--cf-ink-3)] focus:outline-none disabled:cursor-not-allowed'
      : 'w-full min-w-0 bg-transparent px-1 font-mono text-sm text-[var(--cf-ink)] tabular-nums placeholder:text-[var(--cf-ink-3)] focus:outline-none disabled:cursor-not-allowed';

  return (
    <CfPopover<HTMLDivElement>
      open={open}
      onOpenChange={(nextOpen) => {
        if (!disabled) {
          setOpen(nextOpen);
        }
      }}
      align={align}
      wrapperClassName={className}
      panelClassName="w-[244px] rounded-2xl p-2.5"
      trigger={({ ref, anchorStyle, toggle, open: isOpen }) => (
        <div ref={ref} style={anchorStyle} className={containerClass}>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            disabled={disabled}
            value={draft}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-invalid={draftError || undefined}
            onFocus={(event) => {
              event.currentTarget.select();
            }}
            onChange={(event) => {
              setDraft(event.target.value);
              if (draftError) {
                setDraftError(false);
              }
            }}
            onBlur={() => {
              commitDraft({ revertOnInvalid: true });
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                if (commitDraft()) {
                  setOpen(false);
                }
              } else if (event.key === 'ArrowDown' && !open && !disabled) {
                event.preventDefault();
                setOpen(true);
              } else if (event.key === 'Escape' && open) {
                event.preventDefault();
                setOpen(false);
              }
            }}
            className={inputClass}
          />
          <button
            type="button"
            disabled={disabled}
            aria-expanded={isOpen}
            aria-label={isEn ? 'Choose time from list' : 'Elegir hora de la lista'}
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            onClick={toggle}
            className={
              variant === 'compact'
                ? `flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[var(--cf-ink-3)] transition hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)] disabled:cursor-not-allowed ${
                    isOpen ? 'bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]' : ''
                  }`
                : `flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[var(--cf-ink-3)] transition hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)] disabled:cursor-not-allowed ${
                    isOpen ? 'bg-[var(--cf-accent-soft)] text-[var(--cf-accent)]' : ''
                  }`
            }
          >
            <Clock className={variant === 'compact' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
          </button>
        </div>
      )}
    >
      <div className="grid max-h-56 grid-cols-3 gap-1 overflow-y-auto overscroll-contain pr-0.5">
        {slots.map((slot) => {
          const isSelected = slot === value;
          return (
            <button
              key={slot}
              ref={isSelected ? activeSlotRef : undefined}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setDraft(slot);
                setDraftError(false);
                onChange(slot);
                setOpen(false);
              }}
              className={`rounded-lg py-1.5 font-mono text-xs tabular-nums transition ${
                isSelected
                  ? 'bg-[var(--cf-accent)] font-semibold text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)]'
                  : 'text-[var(--cf-ink)] hover:bg-[var(--cf-surface-2)]'
              }`}
            >
              {slot}
            </button>
          );
        })}
      </div>
    </CfPopover>
  );
}
