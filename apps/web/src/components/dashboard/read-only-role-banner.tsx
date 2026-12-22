import { Lock } from 'lucide-react';

interface ReadOnlyRoleBannerProps {
  message: string;
}

export function ReadOnlyRoleBanner({ message }: ReadOnlyRoleBannerProps) {
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-4 py-3 text-xs text-[var(--cf-ink-2)]"
    >
      <Lock className="h-4 w-4 shrink-0 text-[var(--cf-ink-3)]" />
      <span>{message}</span>
    </div>
  );
}
