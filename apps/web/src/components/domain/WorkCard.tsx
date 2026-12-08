import type { WorkSummary } from '@storyverse/shared';
import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';
import { cn } from '@/lib/utils';
import { Poster } from './Poster';

function Score({ work }: { work: WorkSummary }) {
  if (work.ratingAvg === null) return <span className="text-ink-muted">{vi.common.noRating}</span>;
  return (
    <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
      <Star className="size-3.5 fill-lantern text-lantern" aria-hidden />
      {work.ratingAvg.toFixed(1)}
    </span>
  );
}

export function WorkCard({
  work,
  layout = 'grid',
  className,
}: {
  work: WorkSummary;
  layout?: 'grid' | 'list';
  className?: string;
}) {
  if (layout === 'list') {
    return (
      <Link
        to={`/tac-pham/${work.slug}`}
        className={cn(
          'group grid grid-cols-[72px_1fr] gap-4 rounded-xl p-2 transition-colors hover:bg-surface sm:grid-cols-[88px_1fr_auto] sm:items-center',
          className,
        )}
      >
        <Poster work={work} showTitle={false} />
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold leading-snug group-hover:text-lantern">
            {work.title}
          </h3>
          {work.originalTitle && <p className="text-sm text-ink-muted">{work.originalTitle}</p>}
          <p className="mt-2 flex flex-wrap gap-1.5">
            {work.genres.map((g) => (
              <span
                key={g.id}
                className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-ink-muted"
              >
                {g.name}
              </span>
            ))}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm sm:hidden">
            <Score work={work} />
            <span className="text-ink-muted">{vi.workTypes[work.type]}</span>
          </p>
        </div>
        <dl className="hidden grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm sm:grid">
          <dt className="text-ink-muted">{vi.workTypes[work.type]}</dt>
          <dd className="text-right tabular-nums">{work.releaseYear}</dd>
          <dt className="text-ink-muted">{vi.unitCount(work.unitCount, work.type)}</dt>
          <dd className="text-right">
            <Score work={work} />
          </dd>
        </dl>
      </Link>
    );
  }
  return (
    <Link to={`/tac-pham/${work.slug}`} className={cn('group block rounded-sm', className)}>
      <Poster
        work={work}
        className="transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:rotate-[-0.6deg]"
      />
      <h3 className="mt-3 line-clamp-2 font-display text-base font-semibold leading-snug group-hover:text-lantern">
        {work.title}
      </h3>
      <p className="mt-1 flex items-center justify-between gap-2 text-sm">
        <span className="truncate text-ink-muted">
          {vi.workTypes[work.type]}
          {work.releaseYear && `, ${work.releaseYear}`}
        </span>
        <Score work={work} />
      </p>
    </Link>
  );
}

export function WorkCardSkeleton({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  if (layout === 'list') {
    return (
      <div className="grid grid-cols-[72px_1fr] gap-4 p-2 sm:grid-cols-[88px_1fr]">
        <div className="aspect-[2/3] animate-pulse rounded-sm bg-surface-2" />
        <div className="space-y-2 py-1">
          <div className="h-5 w-2/3 animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="aspect-[2/3] animate-pulse rounded-sm bg-surface-2" />
      <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-surface-2" />
      <div className="mt-2 h-3.5 w-1/2 animate-pulse rounded bg-surface-2" />
    </div>
  );
}
