import { AlertTriangle, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      <span className="mb-5 grid size-14 place-items-center rounded-full bg-surface-2 text-ink-muted">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-2 max-w-[46ch] text-ink-muted text-pretty">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  className?: string;
}) {
  const network = error instanceof ApiError && error.status === 0;
  return (
    <div
      role="alert"
      className={cn('flex flex-col items-center px-6 py-14 text-center', className)}
    >
      <span className="mb-5 grid size-14 place-items-center rounded-full bg-cinnabar/12 text-cinnabar">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <h3 className="text-xl font-semibold">{vi.errors.title}</h3>
      <p className="mt-2 max-w-[46ch] text-ink-muted">
        {network ? vi.errors.network : vi.errors.generic}
      </p>
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          {vi.common.retry}
        </Button>
      )}
    </div>
  );
}

/** Small marker on screens whose data comes from MSW mocks. */
export function MockBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-dashed border-line px-2 py-0.5 text-[11px] text-ink-muted">
      {vi.common.mockBadge}
    </span>
  );
}
