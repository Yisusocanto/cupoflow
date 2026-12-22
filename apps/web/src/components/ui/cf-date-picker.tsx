'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { CfPopover } from './cf-popover';

const WEEKDAY_LABELS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'] as const;

const MONTH_FORMATTER = new Intl.DateTimeFormat('es-VE', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const DISPLAY_FORMATTER = new Intl.DateTimeFormat('es-VE', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const SHORT_DISPLAY_FORMATTER = new Intl.DateTimeFormat('es-VE', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const COMPACT_DISPLAY_FORMATTER = new Intl.DateTimeFormat('es-VE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

interface ParsedDate {
  year: number;
  month: number;
  day: number;
}

function parseIsoDate(iso: string): ParsedDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month - 1, day, 12));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftIsoDate(iso: string, days: number): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) {
    return iso;
  }
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days, 12));
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function capitalize(value: string): string {
  if (!value) {
    return value;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

interface CfDatePickerProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (isoDate: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  placeholder?: string;
  variant?: 'default' | 'inline';
  compactDisplay?: boolean;
  showQuickActions?: boolean;
  todayIso?: string;
  className?: string;
  align?: 'start' | 'end';
}

export function CfDatePicker({
  id,
  ariaLabel,
  value,
  onChange,
  min,
  max,
  disabled = false,
  placeholder = 'Elegir fecha',
  variant = 'default',
  compactDisplay = false,
  showQuickActions = true,
  todayIso,
  className = '',
  align = 'start',
}: CfDatePickerProps) {
  const resolvedToday = todayIso ?? getLocalTodayIso();
  const tomorrowIso = useMemo(() => shiftIsoDate(resolvedToday, 1), [resolvedToday]);
  const [open, setOpen] = useState(false);

  const initialParsed = parseIsoDate(value) ?? parseIsoDate(resolvedToday) ?? {
    year: 2026,
    month: 1,
    day: 1,
  };
  const [viewYear, setViewYear] = useState(initialParsed.year);
  const [viewMonth, setViewMonth] = useState(initialParsed.month);

  useEffect(() => {
    if (!open) {
      return;
    }
    const target = parseIsoDate(value) ?? parseIsoDate(min ?? '') ?? parseIsoDate(resolvedToday);
    if (target) {
      setViewYear(target.year);
      setViewMonth(target.month);
    }
  }, [min, open, resolvedToday, value]);

  const monthLabel = useMemo(() => {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1, 1, 12));
    return capitalize(MONTH_FORMATTER.format(dt));
  }, [viewMonth, viewYear]);

  const calendarCells = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(viewYear, viewMonth - 1, 1, 12));
    const mondayOffset = (firstDayUtc.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0, 12)).getUTCDate();
    const totalCells = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, idx) => {
      const dayNumber = idx - mondayOffset + 1;
      const iso = toIsoDate(viewYear, viewMonth, dayNumber);
      const cellDate = parseIsoDate(iso);
      const inCurrentMonth = cellDate?.month === viewMonth;
      const isDisabled = Boolean((min && iso < min) || (max && iso > max));
      return {
        iso,
        day: cellDate?.day ?? 1,
        inCurrentMonth,
        isDisabled,
        isToday: iso === resolvedToday,
        isSelected: iso === value,
      };
    });
  }, [max, min, resolvedToday, value, viewMonth, viewYear]);

  const formattedValue = useMemo(() => {
    const parsed = parseIsoDate(value);
    if (!parsed) {
      return null;
    }
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12));
    const raw =
      variant === 'inline'
        ? SHORT_DISPLAY_FORMATTER.format(dt)
        : compactDisplay
          ? COMPACT_DISPLAY_FORMATTER.format(dt)
          : DISPLAY_FORMATTER.format(dt);
    return capitalize(raw);
  }, [compactDisplay, value, variant]);

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1, 12));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth() + 1);
  };

  const todayDisabled = Boolean((min && resolvedToday < min) || (max && resolvedToday > max));
  const tomorrowDisabled = Boolean((min && tomorrowIso < min) || (max && tomorrowIso > max));

  const triggerClass =
    variant === 'inline'
      ? 'inline-flex h-8 items-center gap-1.5 border-x border-[var(--cf-border)] bg-transparent px-3 font-mono text-xs font-medium text-[var(--cf-ink)] tabular-nums transition hover:bg-[var(--cf-surface-2)]/70 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60'
      : 'flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-left text-sm text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)]/60 focus:border-[var(--cf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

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
      panelClassName="w-[292px] rounded-2xl p-3.5"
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
          <span className="flex min-w-0 items-center gap-2">
            <CalendarDays
              className={`shrink-0 ${
                variant === 'inline'
                  ? 'h-3.5 w-3.5 text-[var(--cf-accent)]'
                  : 'h-4 w-4 text-[var(--cf-ink-3)]'
              }`}
            />
            <span
              className={`truncate ${
                formattedValue ? 'text-[var(--cf-ink)]' : 'text-[var(--cf-ink-3)]'
              }`}
            >
              {formattedValue ?? placeholder}
            </span>
          </span>
          {variant === 'default' && !compactDisplay && value ? (
            <span className="shrink-0 font-mono text-[10px] text-[var(--cf-ink-3)] tabular-nums">
              {value}
            </span>
          ) : null}
        </button>
      )}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => shiftMonth(-1)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-display text-sm font-semibold text-[var(--cf-ink)]">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => shiftMonth(1)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] font-medium uppercase text-[var(--cf-ink-3)]">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label} className="py-0.5">
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell) => (
            <button
              key={cell.iso}
              type="button"
              disabled={cell.isDisabled}
              onClick={() => {
                onChange(cell.iso);
                setOpen(false);
              }}
              aria-label={cell.iso}
              aria-pressed={cell.isSelected}
              className={`relative flex h-8 w-full items-center justify-center rounded-lg font-mono text-xs tabular-nums transition disabled:cursor-not-allowed disabled:opacity-30 ${
                cell.isSelected
                  ? 'bg-[var(--cf-accent)] font-semibold text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)]'
                  : cell.inCurrentMonth
                    ? 'text-[var(--cf-ink)] hover:bg-[var(--cf-surface-2)]'
                    : 'text-[var(--cf-ink-3)]/55 hover:bg-[var(--cf-surface-2)]'
              }`}
            >
              <span>{cell.day}</span>
              {cell.isToday && !cell.isSelected ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--cf-accent)]"
                />
              ) : null}
            </button>
          ))}
        </div>

        {showQuickActions ? (
          <div className="flex items-center justify-between gap-2 border-t border-dashed border-[var(--cf-border)] pt-2.5">
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={todayDisabled}
                onClick={() => {
                  onChange(resolvedToday);
                  setOpen(false);
                }}
                className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] disabled:opacity-40"
              >
                Hoy
              </button>
              <button
                type="button"
                disabled={tomorrowDisabled}
                onClick={() => {
                  onChange(tomorrowIso);
                  setOpen(false);
                }}
                className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] disabled:opacity-40"
              >
                Mañana
              </button>
            </div>
            <span className="font-mono text-[10px] text-[var(--cf-ink-3)] tabular-nums">
              {value || '—'}
            </span>
          </div>
        ) : null}
      </div>
    </CfPopover>
  );
}
