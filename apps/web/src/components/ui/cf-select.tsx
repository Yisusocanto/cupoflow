'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CfPopover } from './cf-popover';

export interface CfSelectOption {
  value: string;
  label: string;
  description?: string;
  dotColor?: string;
  badge?: string;
  disabled?: boolean;
}

interface CfSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly CfSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  variant?: 'default' | 'pill';
  className?: string;
  triggerClassName?: string;
  monospace?: boolean;
  align?: 'start' | 'end';
}

export function CfSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  searchable = false,
  searchPlaceholder,
  emptyMessage,
  variant = 'default',
  className = '',
  triggerClassName = '',
  monospace = false,
  align = 'start',
}: CfSelectProps) {
  const t = useTranslations('common.pickers');
  const tActions = useTranslations('common.actions');
  const resolvedPlaceholder = placeholder ?? t('selectOption');
  const resolvedSearchPlaceholder = searchPlaceholder ?? `${tActions('search')}...`;
  const resolvedEmptyMessage = emptyMessage ?? t('noOptions');
  const listboxId = useId();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return options;
    }
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.description ?? ''} ${opt.badge ?? ''}`.toLowerCase();
      return hay.includes(trimmed);
    });
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const selectedIdx = filteredOptions.findIndex((opt) => opt.value === value && !opt.disabled);
    const firstEnabledIdx = filteredOptions.findIndex((opt) => !opt.disabled);
    const targetIdx = selectedIdx >= 0 ? selectedIdx : Math.max(0, firstEnabledIdx);
    const rafId = window.requestAnimationFrame(() => {
      setActiveIndex(targetIdx);
      if (searchable) {
        searchInputRef.current?.focus();
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [filteredOptions, open, searchable, value]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const activeEl = optionRefs.current[activeIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const moveActive = (direction: 1 | -1) => {
    if (filteredOptions.length === 0) {
      return;
    }
    let next = activeIndex;
    for (let step = 0; step < filteredOptions.length; step += 1) {
      next = (next + direction + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const commitOption = (option: CfSelectOption | undefined, closeFn: () => void) => {
    if (!option || option.disabled) {
      return;
    }
    onChange(option.value);
    closeFn();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>, closeFn: () => void) => {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!disabled) {
          setOpen(true);
        }
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      const first = filteredOptions.findIndex((opt) => !opt.disabled);
      if (first >= 0) {
        setActiveIndex(first);
      }
    } else if (event.key === 'End') {
      event.preventDefault();
      for (let idx = filteredOptions.length - 1; idx >= 0; idx -= 1) {
        if (!filteredOptions[idx]?.disabled) {
          setActiveIndex(idx);
          break;
        }
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      commitOption(filteredOptions[activeIndex], closeFn);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeFn();
    }
  };

  const baseTriggerClass =
    variant === 'pill'
      ? 'inline-flex h-9 items-center justify-between gap-2 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-3.5 text-xs text-[var(--cf-ink)] transition hover:border-[var(--cf-border-strong)] focus:border-[var(--cf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60'
      : 'flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-left text-sm text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)]/60 focus:border-[var(--cf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <CfPopover
      open={open}
      onOpenChange={(nextOpen) => {
        if (!disabled) {
          setOpen(nextOpen);
          if (!nextOpen) {
            setQuery('');
          }
        }
      }}
      align={align}
      matchTriggerWidth={variant !== 'pill'}
      wrapperClassName={className}
      panelClassName="min-w-[210px] max-w-[360px] rounded-2xl p-1.5"
      trigger={({ ref, anchorStyle, toggle, close, open: isOpen }) => (
        <button
          ref={ref}
          id={id}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-label={ariaLabel}
          style={anchorStyle}
          onClick={toggle}
          onKeyDown={(event) => handleKeyDown(event, close)}
          className={`${baseTriggerClass} ${monospace ? 'font-mono text-xs tabular-nums' : ''} ${triggerClassName}`}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {selectedOption?.dotColor ? (
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: selectedOption.dotColor }}
              />
            ) : null}
            <span
              className={`truncate ${selectedOption ? 'text-[var(--cf-ink)]' : 'text-[var(--cf-ink-3)]'}`}
            >
              {selectedOption ? selectedOption.label : resolvedPlaceholder}
            </span>
            {selectedOption?.badge ? (
              <span className="shrink-0 rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--cf-ink-2)]">
                {selectedOption.badge}
              </span>
            ) : null}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-[var(--cf-ink-3)] transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[var(--cf-accent)]' : ''
            }`}
          />
        </button>
      )}
    >
      {searchable ? (
        <div className="mb-1.5 border-b border-[var(--cf-border)] p-1">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={(event) => handleKeyDown(event, () => setOpen(false))}
              placeholder={resolvedSearchPlaceholder}
              className="w-full rounded-lg border border-[var(--cf-border)] bg-[var(--cf-surface-2)] py-1.5 pr-2.5 pl-8 text-xs text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none"
            />
          </div>
        </div>
      ) : null}

      <div id={listboxId} role="listbox" className="max-h-64 overflow-y-auto overscroll-contain">
        {filteredOptions.length === 0 ? (
          <p className="px-3 py-4 text-center font-mono text-xs text-[var(--cf-ink-3)]">
            {resolvedEmptyMessage}
          </p>
        ) : (
          filteredOptions.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <button
                key={`${option.value}-${index}`}
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                onMouseEnter={() => {
                  if (!option.disabled) {
                    setActiveIndex(index);
                  }
                }}
                onClick={() => {
                  if (!option.disabled) {
                    onChange(option.value);
                    setOpen(false);
                  }
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                  isSelected
                    ? 'bg-[var(--cf-accent-soft)] text-[var(--cf-ink)]'
                    : isActive
                      ? 'bg-[var(--cf-surface-2)] text-[var(--cf-ink)]'
                      : 'text-[var(--cf-ink)] hover:bg-[var(--cf-surface-2)]'
                }`}
              >
                <span className="flex min-w-0 flex-1 items-start gap-2.5">
                  {option.dotColor ? (
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: option.dotColor }}
                    />
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-xs font-medium ${
                        monospace ? 'font-mono tabular-nums' : ''
                      }`}
                    >
                      {option.label}
                    </span>
                    {option.description ? (
                      <span className="mt-0.5 block truncate font-mono text-[10px] text-[var(--cf-ink-3)]">
                        {option.description}
                      </span>
                    ) : null}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-1.5">
                  {option.badge ? (
                    <span className="rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--cf-ink-2)]">
                      {option.badge}
                    </span>
                  ) : null}
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 text-[var(--cf-accent)]" />
                  ) : null}
                </span>
              </button>
            );
          })
        )}
      </div>
    </CfPopover>
  );
}
