'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useLocale } from 'next-intl';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import { usePathname, useRouter } from '@/i18n/navigation';
import {
  consumeJustRegistered,
  isTourCompleted,
  markTourCompleted,
} from '@/lib/onboarding';

export type TourTargetKey =
  | 'agenda'
  | 'services'
  | 'specialists'
  | 'waitlist'
  | 'public-link';

interface TourStep {
  target: TourTargetKey;
  anchorIdent: string;
  kicker: string;
  title: string;
  description: string;
  actionLabel?: string;
}

const TOUR_STEPS_BY_LOCALE: Record<'en' | 'es', readonly TourStep[]> = {
  en: [
    {
      target: 'agenda',
      anchorIdent: '--cf-tour-agenda',
      kicker: 'Main view',
      title: 'Your live daily calendar',
      description:
        'See every visit by specialist, prep buffers, unclosed alerts, and resolve appointments in one click.',
    },
    {
      target: 'services',
      anchorIdent: '--cf-tour-services',
      kicker: 'Setup step 1',
      title: 'Configure services & pricing',
      description:
        'Set client-facing duration, internal prep buffer, and base price for every service.',
    },
    {
      target: 'specialists',
      anchorIdent: '--cf-tour-specialists',
      kicker: 'Setup step 2',
      title: 'Add specialists & schedules',
      description:
        'Build your team, assign services, and save reusable weekly shift templates in seconds.',
    },
    {
      target: 'waitlist',
      anchorIdent: '--cf-tour-waitlist',
      kicker: 'Automatic recovery',
      title: 'Turn cancellations into bookings',
      description:
        'When a client cancels, CupoFlow temporarily locks the slot and sends exclusive offers to waiting clients.',
    },
    {
      target: 'public-link',
      anchorIdent: '--cf-tour-public-link',
      kicker: 'Setup step 3',
      title: 'Share your public booking link',
      description:
        'Add your booking link to Instagram or WhatsApp. Clients schedule 24/7 with no password required.',
      actionLabel: 'Start setup',
    },
  ],
  es: [
    {
      target: 'agenda',
      anchorIdent: '--cf-tour-agenda',
      kicker: 'Vista principal',
      title: 'Tu agenda diaria en vivo',
      description:
        'Visualiza cada turno por especialista, tiempos de preparación, alertas por cerrar y resuelve citas en un solo clic.',
    },
    {
      target: 'services',
      anchorIdent: '--cf-tour-services',
      kicker: 'Paso 1 de puesta en marcha',
      title: 'Configura tus servicios y tarifas',
      description:
        'Define duración visible para el cliente, pausa de preparación interna y precio base de cada atención.',
    },
    {
      target: 'specialists',
      anchorIdent: '--cf-tour-specialists',
      kicker: 'Paso 2 de puesta en marcha',
      title: 'Agrega especialistas y horarios',
      description:
        'Crea a tu equipo, asigna qué servicios atienden y guarda plantillas semanales reutilizables en segundos.',
    },
    {
      target: 'waitlist',
      anchorIdent: '--cf-tour-waitlist',
      kicker: 'Recuperación automática',
      title: 'Convierte cancelaciones en citas',
      description:
        'Cuando alguien cancela, CupoFlow reserva el hueco temporalmente y envía ofertas automáticas a tu lista de espera.',
    },
    {
      target: 'public-link',
      anchorIdent: '--cf-tour-public-link',
      kicker: 'Paso 3 de puesta en marcha',
      title: 'Comparte tu enlace público',
      description:
        'Publica tu enlace de reservas en Instagram o WhatsApp. Tus clientes agendan 24/7 sin crear cuentas ni contraseñas.',
      actionLabel: 'Empezar configuración',
    },
  ],
};

type AnchorCSSProperties = CSSProperties & {
  positionAnchor?: string;
};

interface OnboardingTourContextValue {
  startTour: () => void;
  isTourOpen: boolean;
}

const OnboardingTourContext = createContext<OnboardingTourContextValue>({
  startTour: () => undefined,
  isTourOpen: false,
});

export function useOnboardingTour(): OnboardingTourContextValue {
  return useContext(OnboardingTourContext);
}

interface OnboardingTourProviderProps {
  tenantId: string;
  eligible: boolean;
  children: ReactNode;
}

export function OnboardingTourProvider({
  tenantId,
  eligible,
  children,
}: OnboardingTourProviderProps) {
  const isEn = useLocale() === 'en';
  const TOUR_STEPS = TOUR_STEPS_BY_LOCALE[isEn ? 'en' : 'es'];
  const titleId = useId();
  const pathname = usePathname();
  const router = useRouter();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const primaryButtonRef = useRef<HTMLButtonElement | null>(null);
  const checkedAutoStartRef = useRef<string | null>(null);

  const [isTourOpen, setIsTourOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [popoverStyle, setPopoverStyle] = useState<AnchorCSSProperties>({});

  const activeStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;

  const startTour = useCallback(() => {
    if (!eligible) {
      return;
    }
    setStepIndex(0);
    setIsTourOpen(true);
  }, [eligible]);

  const finishTour = useCallback(
    (navigateToChecklist: boolean) => {
      setIsTourOpen(false);
      markTourCompleted(tenantId);
      if (navigateToChecklist) {
        if (pathname !== '/dashboard') {
          router.push('/dashboard');
        } else {
          const checklistEl = document.getElementById('onboarding-checklist');
          checklistEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    },
    [pathname, router, tenantId],
  );

  useEffect(() => {
    if (!eligible) {
      return;
    }
    if (checkedAutoStartRef.current === tenantId) {
      return;
    }
    checkedAutoStartRef.current = tenantId;

    const justRegistered = consumeJustRegistered();
    if (justRegistered && !isTourCompleted(tenantId)) {
      const timerId = window.setTimeout(() => {
        setStepIndex(0);
        setIsTourOpen(true);
      }, 320);
      return () => window.clearTimeout(timerId);
    }
    return undefined;
  }, [eligible, tenantId]);

  const updatePopoverPlacement = useCallback(() => {
    if (!activeStep) {
      return;
    }
    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour-target="${activeStep.target}"]`,
    );
    const isDesktop = window.innerWidth >= 1024;
    const supportsAnchor =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('position-area', 'inline-end');

    if (!isDesktop) {
      setPopoverStyle({});
      return;
    }

    if (supportsAnchor && targetEl) {
      setPopoverStyle({
        positionAnchor: activeStep.anchorIdent,
      });
      return;
    }

    if (!targetEl) {
      setPopoverStyle({});
      return;
    }

    const rect = targetEl.getBoundingClientRect();
    const cardWidth = Math.min(340, window.innerWidth - 32);
    const cardHeight = popoverRef.current?.offsetHeight || 220;
    const margin = 14;

    const leftCandidate = rect.right + margin;
    const left =
      leftCandidate + cardWidth <= window.innerWidth - margin
        ? leftCandidate
        : Math.max(margin, rect.left - cardWidth - margin);

    const rawTop = rect.top + rect.height / 2 - cardHeight / 2;
    const top = Math.min(Math.max(margin, rawTop), Math.max(margin, window.innerHeight - cardHeight - margin));

    setPopoverStyle({
      position: 'fixed',
      inset: 'auto',
      margin: 0,
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
    });
  }, [activeStep]);

  useLayoutEffect(() => {
    const popoverEl = popoverRef.current;
    if (!popoverEl) {
      return;
    }

    const isOpenNative = (() => {
      try {
        return popoverEl.matches(':popover-open');
      } catch {
        return false;
      }
    })();

    if (!isTourOpen || !activeStep) {
      if (isOpenNative && typeof popoverEl.hidePopover === 'function') {
        try {
          popoverEl.hidePopover();
        } catch {
          // Already closed
        }
      }
      return;
    }

    const targetEl = document.querySelector<HTMLElement>(
      `[data-tour-target="${activeStep.target}"]`,
    );
    if (targetEl) {
      targetEl.classList.add('cf-tour-target-active');
      targetEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    if (!isOpenNative && typeof popoverEl.showPopover === 'function') {
      try {
        popoverEl.showPopover();
      } catch {
        // Already open
      }
    }

    const rafId = window.requestAnimationFrame(() => {
      updatePopoverPlacement();
      primaryButtonRef.current?.focus({ preventScroll: true });
    });

    window.addEventListener('resize', updatePopoverPlacement);
    window.addEventListener('scroll', updatePopoverPlacement, true);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        finishTour(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePopoverPlacement);
      window.removeEventListener('scroll', updatePopoverPlacement, true);
      window.removeEventListener('keydown', handleKeyDown);
      if (targetEl) {
        targetEl.classList.remove('cf-tour-target-active');
      }
    };
    return undefined;
  }, [activeStep, finishTour, isTourOpen, updatePopoverPlacement]);

  const contextValue = useMemo<OnboardingTourContextValue>(
    () => ({ startTour, isTourOpen }),
    [isTourOpen, startTour],
  );

  return (
    <OnboardingTourContext.Provider value={contextValue}>
      {children}

      {eligible && activeStep ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-labelledby={titleId}
          {...({ popover: 'manual' } as Record<string, string>)}
          style={popoverStyle}
          className="cf-tour-popover rounded-[22px]"
        >
          <div className="space-y-3.5 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--cf-accent)]">
                  <Sparkles className="h-3 w-3" />
                  <span>{activeStep.kicker}</span>
                </span>
                <h2
                  id={titleId}
                  className="font-display text-base font-semibold leading-snug text-[var(--cf-ink)]"
                >
                  {activeStep.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label={isEn ? 'Close quick tour' : 'Cerrar guía rápida'}
                onClick={() => finishTour(false)}
                className="shrink-0 rounded-full p-1 text-[var(--cf-ink-3)] transition hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">
              {activeStep.description}
            </p>

            <div className="flex items-center justify-between gap-2 border-t border-dashed border-[var(--cf-border)] pt-3.5">
              <div
                className="flex items-center gap-1.5"
                aria-label={
                  isEn
                    ? `Step ${stepIndex + 1} of ${TOUR_STEPS.length}`
                    : `Paso ${stepIndex + 1} de ${TOUR_STEPS.length}`
                }
              >
                {TOUR_STEPS.map((step, idx) => (
                  <span
                    key={step.target}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === stepIndex
                        ? 'w-4 bg-[var(--cf-accent)]'
                        : idx < stepIndex
                          ? 'w-1.5 bg-[var(--cf-emerald)]'
                          : 'w-1.5 bg-[var(--cf-border-strong)]'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {stepIndex > 0 ? (
                  <button
                    type="button"
                    aria-label={isEn ? 'Previous step' : 'Paso anterior'}
                    onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => finishTour(false)}
                    className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-[var(--cf-ink-3)] transition hover:text-[var(--cf-ink)]"
                  >
                    {isEn ? 'Skip' : 'Omitir'}
                  </button>
                )}

                <button
                  ref={primaryButtonRef}
                  type="button"
                  onClick={() => {
                    if (isLastStep) {
                      finishTour(true);
                    } else {
                      setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
                >
                  <span>
                    {isLastStep
                      ? (activeStep.actionLabel ?? (isEn ? 'Finish' : 'Finalizar'))
                      : isEn
                        ? 'Next'
                        : 'Siguiente'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </OnboardingTourContext.Provider>
  );
}
