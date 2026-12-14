import type { ReactNode } from 'react';

export function SkeletonBox({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[var(--cf-border)]/70 ${className}`}
    />
  );
}

export function AuthCardSkeleton() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--cf-bg)] px-5 py-12">
      <div className="cf-plate w-full max-w-md rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
        <div className="space-y-3 border-b border-[var(--cf-border)] pb-5">
          <SkeletonBox className="h-5 w-32 rounded-full" />
          <SkeletonBox className="h-7 w-56" />
          <SkeletonBox className="h-3.5 w-64" />
        </div>
        <div className="mt-6 space-y-4">
          <SkeletonBox className="h-11 w-full" />
          <SkeletonBox className="h-11 w-full" />
          <SkeletonBox className="h-10 w-full rounded-full" />
        </div>
      </div>
    </main>
  );
}

export function BookingSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <div className="h-16 border-b border-[var(--cf-border)] bg-[var(--cf-bg)]/85 px-5 sm:px-8">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between">
          <SkeletonBox className="h-6 w-48 rounded-full" />
          <SkeletonBox className="h-9 w-9 rounded-full" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="mb-8 space-y-2 border-b border-dashed border-[var(--cf-border-strong)] pb-6">
          <SkeletonBox className="h-3.5 w-40 rounded-full" />
          <SkeletonBox className="h-9 w-72" />
          <SkeletonBox className="h-3.5 w-52" />
        </div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-6">
            <SkeletonBox className="h-56 w-full rounded-[20px]" />
            <SkeletonBox className="h-48 w-full rounded-[20px]" />
          </div>
          <SkeletonBox className="h-80 w-full rounded-[22px]" />
        </div>
      </div>
    </div>
  );
}

export function TimelineSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando agenda">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-3.5 w-36 rounded-full" />
          <SkeletonBox className="h-7 w-64" />
        </div>
        <SkeletonBox className="h-10 w-44 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <SkeletonBox key={item} className="h-24 w-full rounded-[16px]" />
        ))}
      </div>
      <SkeletonBox className="h-16 w-full rounded-[16px]" />
      <SkeletonBox className="h-[420px] w-full rounded-[20px]" />
    </div>
  );
}

export function TablePageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando contenido">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-3.5 w-32 rounded-full" />
          <SkeletonBox className="h-7 w-72" />
        </div>
        <SkeletonBox className="h-10 w-40 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <SkeletonBox key={item} className="h-24 w-full rounded-[16px]" />
        ))}
      </div>
      <SkeletonBox className="h-14 w-full rounded-[16px]" />
      <SkeletonBox className="h-80 w-full rounded-[20px]" />
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando analíticas">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-3.5 w-36 rounded-full" />
          <SkeletonBox className="h-7 w-64" />
        </div>
        <SkeletonBox className="h-10 w-56 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[1, 2, 3, 4, 5].map((item) => (
          <SkeletonBox key={item} className="h-28 w-full rounded-[18px]" />
        ))}
      </div>
      <SkeletonBox className="h-72 w-full rounded-[20px]" />
      <div className="grid gap-6 lg:grid-cols-2">
        <SkeletonBox className="h-64 w-full rounded-[20px]" />
        <SkeletonBox className="h-64 w-full rounded-[20px]" />
      </div>
    </div>
  );
}

export function SplitPanelSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando configuración">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-3.5 w-32 rounded-full" />
          <SkeletonBox className="h-7 w-64" />
        </div>
        <SkeletonBox className="h-10 w-40 rounded-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <SkeletonBox className="h-80 w-full rounded-[20px]" />
        <SkeletonBox className="h-[420px] w-full rounded-[20px]" />
      </div>
    </div>
  );
}

export function DashboardPageSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--cf-bg)] lg:flex">
      <aside className="hidden w-[256px] shrink-0 border-r border-[var(--cf-border)] bg-[var(--cf-surface)] p-4 lg:block">
        <SkeletonBox className="h-8 w-36 rounded-full" />
        <SkeletonBox className="mt-4 h-16 w-full rounded-xl" />
        <div className="mt-6 space-y-2">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <SkeletonBox key={item} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      </aside>
      <main className="flex-1 px-4 py-6 sm:px-8">{children ?? <TimelineSkeleton />}</main>
    </div>
  );
}
