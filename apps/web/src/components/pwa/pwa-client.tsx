'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type PromptListener = (event: BeforeInstallPromptEvent | null) => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listenersAttached = false;
const subscribers = new Set<PromptListener>();

function notifySubscribers(): void {
  for (const listener of subscribers) {
    listener(deferredPrompt);
  }
}

function attachGlobalListeners(): void {
  if (listenersAttached || typeof window === 'undefined') {
    return;
  }
  listenersAttached = true;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifySubscribers();
  });
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.matchMedia('(display-mode: standalone)').matches;
}

export function PwaRegister() {
  useEffect(() => {
    attachGlobalListeners();

    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      window.isSecureContext
    ) {
      void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    }
  }, []);

  return null;
}

export function PwaInstallButton() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    attachGlobalListeners();
    if (isRunningStandalone()) {
      return;
    }

    setInstallEvent(deferredPrompt);
    const listener: PromptListener = (nextEvent) => {
      setInstallEvent(nextEvent);
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  if (!installEvent) {
    return null;
  }

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPrompt = null;
        notifySubscribers();
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <button
      type="button"
      disabled={installing}
      onClick={() => void handleInstall()}
      className="flex w-full items-center gap-2 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-accent)] hover:text-[var(--cf-accent)] disabled:opacity-60"
    >
      <Download className="h-3.5 w-3.5 shrink-0" />
      <span>{installing ? 'Abriendo instalador...' : 'Instalar aplicación'}</span>
    </button>
  );
}
