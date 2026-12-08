import type { WorkSummary } from '@storyverse/shared';
import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';
import { cn } from '@/lib/utils';
import { Poster } from './Poster';

export function Score({ work, className }: { work: WorkSummary; className?: string }) {
  if (work.ratingAvg === null)
    return <span className={cn('text-sm text-ink-muted', className)}>{vi.common.noRating}</span>;
  return (
    <span
      className={cn('inline-flex items-center gap-1 text-sm font-bold tabular-nums', className)}
    >
      <Star className="size-4 fill-current" aria-hidden />
      {work.ratingAvg.toFixed(1)}
    </span>
  );
}

const meta = (w: WorkSummary) => [vi.workTypes[w.type], w.releaseYear].filter(Boolean).join(', ');

/** Compact poster card for shelves and the grid view. */
export function WorkCard({
  work,
  reveal,
  className,
}: {
  work: WorkSummary;
  /** Scroll entrance, see useScrollReveal. */
  reveal?: 'up' | 'strip';
  className?: string;
}) {
  return (
    <Link
      to={`/tac-pham/${work.slug}`}
      data-reveal={reveal}
      className={cn('group flex flex-col gap-3', className)}
    >
      <Poster
        work={work}
        className="transition-[filter] duration-500 ease-(--ease-draper) group-hover:brightness-110"
      />
      <div className="flex flex-col gap-1">
        <h3 className="type-body line-clamp-2 group-hover:underline">{work.title}</h3>
        <p className="truncate text-sm text-ink-muted">{meta(work)}</p>
        <Score work={work} />
      </div>
    </Link>
  );
}

export function WorkCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[2/3] animate-pulse bg-surface-2" />
      <div className="h-5 w-4/5 animate-pulse rounded-full bg-surface-2" />
      <div className="h-4 w-1/2 animate-pulse rounded-full bg-surface-2" />
    </div>
  );
}
