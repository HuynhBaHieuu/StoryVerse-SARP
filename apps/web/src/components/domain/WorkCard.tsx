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
      className={cn('inline-flex items-center gap-1 text-sm font-semibold tabular-nums', className)}
    >
      <Star className="size-4 fill-lantern-soft text-lantern-soft" aria-hidden />
      {work.ratingAvg.toFixed(1)}
    </span>
  );
}

const meta = (w: WorkSummary) => [vi.workTypes[w.type], w.releaseYear].filter(Boolean).join(', ');

export function WorkCard({
  work,
  layout = 'grid',
  reveal,
  className,
}: {
  work: WorkSummary;
  layout?: 'grid' | 'list';
  /** Scroll entrance, see useScrollReveal. */
  reveal?: 'up' | 'strip';
  className?: string;
}) {
  if (layout === 'list') {
    return (
      <Link
        to={`/tac-pham/${work.slug}`}
        data-reveal={reveal}
        className={cn(
          'group grid grid-cols-[64px_1fr] gap-4 py-4 sm:grid-cols-[72px_1fr_auto] sm:items-center',
          className,
        )}
      >
        <Poster work={work} showTitle={false} className="shadow-none" />
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug group-hover:underline">{work.title}</h3>
          <p className="mt-0.5 text-sm text-ink-muted">
            {meta(work)}, {vi.unitCount(work.unitCount, work.type)}
          </p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {work.genres.map((g) => (
              <span
                key={g.id}
                className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted"
              >
                {g.name}
              </span>
            ))}
          </p>
          <Score work={work} className="mt-2 sm:hidden" />
        </div>
        <Score work={work} className="hidden text-base sm:inline-flex" />
      </Link>
    );
  }
  return (
    <Link
      to={`/tac-pham/${work.slug}`}
      data-reveal={reveal}
      className={cn(
        'group flex flex-col overflow-hidden rounded-md bg-surface ring-1 ring-line transition-shadow hover:ring-lantern-soft/70',
        className,
      )}
    >
      <Poster
        work={work}
        className="rounded-none shadow-none transition-[filter] duration-300 group-hover:brightness-110"
      />
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Score work={work} />
        <h3 className="line-clamp-2 text-[0.95rem] font-semibold leading-snug group-hover:underline">
          {work.title}
        </h3>
        <p className="mt-auto truncate text-xs text-ink-muted">{meta(work)}</p>
      </div>
    </Link>
  );
}

export function WorkCardSkeleton({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  if (layout === 'list') {
    return (
      <div className="grid grid-cols-[64px_1fr] gap-4 py-4 sm:grid-cols-[72px_1fr]">
        <div className="aspect-[2/3] animate-pulse rounded-sm bg-surface-2" />
        <div className="space-y-2 py-1">
          <div className="h-5 w-2/3 animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
        </div>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-md bg-surface ring-1 ring-line">
      <div className="aspect-[2/3] animate-pulse bg-surface-2" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-surface-2" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  );
}
