import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/**
 * Draper's journal card: 4:3 art that eases to 1.03 on hover, then a muted meta line,
 * a 30px title and a muted excerpt (10px apart, 20px below the art).
 */
export function NoteCard({
  to,
  art,
  meta,
  title,
  excerpt,
  children,
  className,
}: {
  to: string;
  /** CSS background of the generated art. */
  art: string;
  meta: ReactNode;
  title: ReactNode;
  excerpt?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Link to={to} data-reveal="up" className={cn('group flex flex-col gap-5', className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-line">
        <div
          aria-hidden
          className="grain absolute inset-0 transition-transform duration-700 ease-(--ease-draper) group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
          style={{ background: art }}
        />
      </div>
      <div className="flex flex-col gap-2.5">
        <p className="type-body text-ink-muted">{meta}</p>
        <h3 className="type-title">{title}</h3>
        {excerpt && (
          <p className="type-body line-clamp-3 max-w-[520px] text-ink-muted">{excerpt}</p>
        )}
        {children}
      </div>
    </Link>
  );
}

export function NoteCardSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="aspect-[4/3] animate-pulse bg-surface-2" />
      <div className="h-5 w-1/3 animate-pulse rounded-full bg-surface-2" />
      <div className="h-8 w-2/3 animate-pulse rounded-full bg-surface-2" />
    </div>
  );
}
