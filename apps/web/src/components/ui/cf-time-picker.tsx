'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { CfPopover } from './cf-popover';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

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
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [draftError, setDraftError] = useState(false);
  const activeSlotRef = useRef<HTMLButtonElement | null>(null);

  const slots = useMemo(
    () => buildTimeSlots(stepMinutes, minTime, maxTime),
    [maxTime, minTime, stepMinutes],
  );

  useEffect(() => {
    setDraft(value);
    setDraftError(false);
  }, [value, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      activeSlotRef.current?.scrollIntoView({ block: 'center' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (!TIME_PATTERN.test(trimmed)) {
      setDraftError(true);
      return;
    }
    if ((minTime && trimmed < minTime) || (maxTime && trimmed > maxTime)) {
      setDraftError(true);
      return;
    }
    setDraftError(false);
    onChange(trimmed);
    setOpen(false);
  };

  const triggerClass =
    variant === 'compact'
      ? 'inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 font-mono text-xs text-[var(--cf-ink)] tabular-nums transition hover:bg-[var(--cf-surface-2)] focus:bg-[var(--cf-accent-soft)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60'
      : 'flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 font-mono text-sm text-[var(--cf-ink)] tabular-nums transition hover:border-[var(--cf-accent)]/60 focus:border-[var(--cf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <CfPopover
      open={open}
      onOpenChange={(nextOpen) => {
        if (!disabled) {
          setOpen(nextOpen);
        }
      }}
      align={align}
      wrapperClassName={className}
      panelClassName="w-[252px] rounded-2xl p-3"
      trigger={({ ref, anchorStyle, toggle, open: isOpen }) => (
        <button
          ref={ref}
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-label={ariaLabel}
          style={anchorStyle}
          onClick={toggle}
          className={triggerClass}
        >
          <span className="flex items-center gap-1.5">
            {variant === 'default' ? (
              <Clock className="h-4 w-4 shrink-0 text-[var(--cf-ink-3)]" />
            ) : null}
            <span className={value ? 'text-[var(--cf-ink)]' : 'text-[var(--cf-ink-3)]'}>
              {value || placeholder}
            </span>
          </span>
          {variant === 'default' ? (
            <span className="font-mono text-[10px] text-[var(--cf-ink-3)]">24h</span>
          ) : null}
        </button>
      )}
    >
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 border-b border-[var(--cf-border)] pb-2.5">
          <div className="relative flex-1">
            <Clock className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            <input
              type="text"
              inputMode="numeric"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setDraftError(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitDraft();
                }
              }}
              placeholder="09:00"
              aria-label="Escribir hora en formato 24 horas"
              className={`w-full rounded-lg border bg-[var(--cf-surface-2)] py-1.5 pr-2.5 pl-8 font-mono text-xs text-[var(--cf-ink)] tabular-nums focus:outline-none ${
                draftError
                  ? 'border-[var(--cf-danger)] focus:border-[var(--cf-danger)]'
                  : 'border-[var(--cf-border)] focus:border-[var(--cf-accent)]'
              }`}
            />
          </div>
          <button
            type="button"
            onClick={commitDraft}
            className="rounded-lg bg-[var(--cf-ink)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--cf-surface)] transition hover:opacity-90"
          >
            OK
          </button>
        </div>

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
      </div>
    </CfPopover>
  );
}
