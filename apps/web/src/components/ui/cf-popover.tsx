'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';

type AnchorCSSProperties = CSSProperties & {
  anchorName?: string;
  positionAnchor?: string;
};

export interface CfPopoverTriggerProps<T extends HTMLElement = HTMLButtonElement> {
  ref: RefObject<T | null>;
  anchorStyle: AnchorCSSProperties;
  toggle: () => void;
  close: () => void;
  open: boolean;
  panelId: string;
}

interface CfPopoverProps<T extends HTMLElement = HTMLButtonElement> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: (props: CfPopoverTriggerProps<T>) => ReactNode;
  align?: 'start' | 'end';
  matchTriggerWidth?: boolean;
  panelClassName?: string;
  wrapperClassName?: string;
  children: ReactNode;
}

export function CfPopover<T extends HTMLElement = HTMLButtonElement>({
  open,
  onOpenChange,
  trigger,
  align = 'start',
  matchTriggerWidth = false,
  panelClassName = '',
  wrapperClassName = '',
  children,
}: CfPopoverProps<T>) {
  const reactId = useId();
  const safeId = reactId.replace(/[^a-zA-Z0-9_-]/g, '');
  const anchorIdent = `--cf-anchor-${safeId}`;
  const panelId = `cf-popover-${safeId}`;

  const triggerRef = useRef<T | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [panelStyle, setPanelStyle] = useState<AnchorCSSProperties>({
    positionAnchor: anchorIdent,
  });

  const updateFallbackPlacement = useCallback(() => {
    const triggerEl = triggerRef.current;
    const panelEl = panelRef.current;
    if (!triggerEl) {
      return;
    }

    const triggerRect = triggerEl.getBoundingClientRect();
    const supportsAnchor =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('position-area', 'block-end');

    if (supportsAnchor) {
      setPanelStyle({
        positionAnchor: anchorIdent,
        ...(matchTriggerWidth ? { minWidth: `${Math.round(triggerRect.width)}px` } : {}),
      });
      return;
    }

    const margin = 8;
    const gap = 6;
    const panelWidth = panelEl?.offsetWidth || (matchTriggerWidth ? triggerRect.width : 260);
    const panelHeight = panelEl?.offsetHeight || 280;

    const rawLeft =
      align === 'end' ? triggerRect.right - panelWidth : triggerRect.left;
    const maxLeft = Math.max(margin, window.innerWidth - panelWidth - margin);
    const left = Math.min(Math.max(margin, rawLeft), maxLeft);

    const spaceBelow = window.innerHeight - triggerRect.bottom - gap - margin;
    const spaceAbove = triggerRect.top - gap - margin;
    const placeAbove = spaceBelow < Math.min(panelHeight, 240) && spaceAbove > spaceBelow;
    const rawTop = placeAbove
      ? triggerRect.top - gap - panelHeight
      : triggerRect.bottom + gap;
    const maxTop = Math.max(margin, window.innerHeight - panelHeight - margin);
    const top = Math.min(Math.max(margin, rawTop), maxTop);

    setPanelStyle({
      position: 'fixed',
      inset: 'auto',
      margin: 0,
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      ...(matchTriggerWidth ? { minWidth: `${Math.round(triggerRect.width)}px` } : {}),
    });
  }, [align, anchorIdent, matchTriggerWidth]);

  useEffect(() => {
    const panelEl = panelRef.current;
    if (!panelEl) {
      return;
    }

    const handleToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string };
      const isNowOpen = toggleEvent.newState === 'open';
      onOpenChange(isNowOpen);
    };

    panelEl.addEventListener('toggle', handleToggle);
    return () => {
      panelEl.removeEventListener('toggle', handleToggle);
    };
  }, [onOpenChange]);

  useLayoutEffect(() => {
    const panelEl = panelRef.current;
    if (!panelEl) {
      return;
    }

    const isOpenNative = (() => {
      try {
        return panelEl.matches(':popover-open');
      } catch {
        return false;
      }
    })();

    if (open) {
      if (!isOpenNative && typeof panelEl.showPopover === 'function') {
        try {
          panelEl.showPopover();
        } catch {
          // Already open or detached
        }
      }
      updateFallbackPlacement();
      const rafId = window.requestAnimationFrame(updateFallbackPlacement);
      window.addEventListener('resize', updateFallbackPlacement);
      window.addEventListener('scroll', updateFallbackPlacement, true);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', updateFallbackPlacement);
        window.removeEventListener('scroll', updateFallbackPlacement, true);
      };
    }

    if (isOpenNative && typeof panelEl.hidePopover === 'function') {
      try {
        panelEl.hidePopover();
      } catch {
        // Already closed
      }
    }
    return undefined;
  }, [open, updateFallbackPlacement]);

  const toggle = useCallback(() => {
    onOpenChange(!open);
  }, [onOpenChange, open]);

  const close = useCallback(() => {
    onOpenChange(false);
    triggerRef.current?.focus();
  }, [onOpenChange]);

  const anchorStyle: AnchorCSSProperties = {
    anchorName: anchorIdent,
  };

  return (
    <div className={wrapperClassName ? `relative ${wrapperClassName}` : 'relative'}>
      {trigger({
        ref: triggerRef,
        anchorStyle,
        toggle,
        close,
        open,
        panelId,
      })}
      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        style={panelStyle}
        className={`cf-popover ${align === 'end' ? 'cf-popover-end' : ''} ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
