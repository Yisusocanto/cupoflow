'use client';

import { useEffect, useRef } from 'react';

interface HalftoneCanvasProps {
  paused?: boolean;
  className?: string;
}

function resolveEffectiveScheme(): 'light' | 'dark' {
  const metaContent = document
    .querySelector('meta[name="color-scheme"]')
    ?.getAttribute('content');
  if (metaContent === 'dark') {
    return 'dark';
  }
  if (metaContent === 'light') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function HalftoneCanvas({ paused = false, className = '' }: HalftoneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.45,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animationId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    const drawFrame = (timeMs: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const scheme = resolveEffectiveScheme();
      const spacing = width < 640 ? 20 : 24;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const t = timeMs * 0.00075;

      const px = pointerRef.current.x * width;
      const py = pointerRef.current.y * height;

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const x = col * spacing + (row % 2 === 0 ? 0 : spacing * 0.5);
          const y = row * spacing;

          const nx = x / width;
          const ny = y / height;

          const arcDist = Math.hypot(nx - 0.55, (ny - 0.48) * 1.15);
          const arcBand = Math.exp(-Math.pow((arcDist - 0.36) * 4.4, 2));
          const wave = Math.sin(col * 0.24 - t * 1.4 + row * 0.16) * 0.5 + 0.5;

          const pointerDist = Math.hypot(x - px, y - py);
          const pointerInfluence = pointerRef.current.active
            ? Math.max(0, 1 - pointerDist / 220) * 0.65
            : 0;

          const intensity = Math.min(1, arcBand * (0.45 + wave * 0.55) + pointerInfluence);
          if (intensity < 0.08) {
            continue;
          }

          const radius = 0.8 + intensity * 2.55;
          const isSolar = Math.sin(col * 0.45 + row * 0.31 + t * 0.6) > 0.22;

          if (scheme === 'dark') {
            ctx.fillStyle = isSolar
              ? `rgba(255, 132, 66, ${(0.08 + intensity * 0.34).toFixed(3)})`
              : `rgba(107, 155, 255, ${(0.06 + intensity * 0.24).toFixed(3)})`;
          } else {
            ctx.fillStyle = isSolar
              ? `rgba(232, 93, 31, ${(0.06 + intensity * 0.22).toFixed(3)})`
              : `rgba(29, 91, 245, ${(0.05 + intensity * 0.18).toFixed(3)})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      pointerRef.current = {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    if (paused || reducedMotionQuery.matches) {
      drawFrame(1400);
    } else {
      const tick = (now: number) => {
        drawFrame(now);
        animationId = window.requestAnimationFrame(tick);
      };
      animationId = window.requestAnimationFrame(tick);
    }

    const metaObserver = new MutationObserver(() => {
      if (paused || reducedMotionQuery.matches) {
        drawFrame(1400);
      }
    });
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      metaObserver.observe(meta, { attributes: true, attributeFilter: ['content'] });
    }

    return () => {
      if (animationId) {
        window.cancelAnimationFrame(animationId);
      }
      observer.disconnect();
      metaObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
