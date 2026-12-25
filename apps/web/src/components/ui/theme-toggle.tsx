'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';

type ThemeScheme = 'light' | 'dark';

function getSystemScheme(): ThemeScheme {
  if (typeof window === 'undefined') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride(): ThemeScheme | null {
  try {
    const value = localStorage.getItem('color-scheme');
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function syncMetaTag(value: ThemeScheme | null) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', value ?? 'light dark');
  }
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const t = useTranslations('common.theme');
  const [renderedScheme, setRenderedScheme] = useState<ThemeScheme>('light');

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const syncState = () => {
      const stored = getStoredOverride();
      syncMetaTag(stored);
      setRenderedScheme(stored ?? (media.matches ? 'dark' : 'light'));
    };

    const rafId = window.requestAnimationFrame(syncState);

    const handleMediaChange = () => {
      const stored = getStoredOverride();
      setRenderedScheme(stored ?? (media.matches ? 'dark' : 'light'));
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'color-scheme') {
        syncState();
      }
    };

    media.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.cancelAnimationFrame(rafId);
      media.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleToggle = () => {
    const systemScheme = getSystemScheme();
    const currentRendered = getStoredOverride() ?? systemScheme;
    const targetScheme: ThemeScheme = currentRendered === 'dark' ? 'light' : 'dark';
    const nextOverride: ThemeScheme | null = targetScheme === systemScheme ? null : targetScheme;

    try {
      if (nextOverride) {
        localStorage.setItem('color-scheme', nextOverride);
      } else {
        localStorage.removeItem('color-scheme');
      }
    } catch {
      // Ignore storage access restriction and still update document meta.
    }

    syncMetaTag(nextOverride);
    setRenderedScheme(targetScheme);
  };

  const label = renderedScheme === 'dark' ? t('switchToLight') : t('switchToDark');

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] text-[var(--cf-ink-2)] shadow-[var(--cf-shadow-rest)] transition hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-ink)] active:scale-95 ${className}`}
    >
      <span className="cf-theme-icon-sun items-center justify-center" aria-hidden="true">
        <Sun className="h-4 w-4" />
      </span>
      <span className="cf-theme-icon-moon items-center justify-center" aria-hidden="true">
        <Moon className="h-4 w-4" />
      </span>
      <span className="sr-only">{label}</span>
    </button>
  );
}
