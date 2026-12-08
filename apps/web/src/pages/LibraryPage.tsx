import { PROGRESS_STATUSES, type LibraryItem, type ProgressStatus } from '@storyverse/shared';
import { LibraryBig } from 'lucide-react';
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Page } from '@/components/layout/AppShell';
import { Poster } from '@/components/domain/Poster';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useScrollReveal } from '@/lib/motion';
import { useLibrary } from '@/lib/queries';
import { cn } from '@/lib/utils';

const STATUS_TONE: Record<ProgressStatus, string> = {
  WANT: 'text-ink-muted',
  IN_PROGRESS: 'text-lantern',
  COMPLETED: 'text-jade',
  DROPPED: 'text-cinnabar',
};

function LibraryRow({ item }: { item: LibraryItem }) {
  const { work, progress } = item;
  const pct = progress.totalUnits
    ? Math.round((progress.currentOrderIndex / progress.totalUnits) * 100)
    : 0;
  return (
    <li
      data-reveal
      className="grid grid-cols-[64px_1fr] gap-4 rounded-md border bg-surface p-3 sm:grid-cols-[72px_1fr_auto] sm:items-center sm:p-4"
    >
      <Link to={`/tac-pham/${work.slug}`} tabIndex={-1}>
        <Poster work={work} showTitle={false} />
      </Link>
      <div className="min-w-0">
        <Link
          to={`/tac-pham/${work.slug}`}
          className="font-display text-lg font-semibold leading-snug hover:text-lantern"
        >
          {work.title}
        </Link>
        <p className="text-sm text-ink-muted">
          {vi.workTypes[work.type]}
          <span className={cn('ml-3 font-medium', STATUS_TONE[progress.status])}>
            {vi.status[progress.status]}
          </span>
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-valuenow={progress.currentOrderIndex}
            aria-valuemin={0}
            aria-valuemax={progress.totalUnits}
            aria-label={work.title}
          >
            <div
              data-fill
              className={cn(
                'h-full rounded-full',
                progress.status === 'COMPLETED' ? 'bg-jade' : 'bg-lantern',
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="shrink-0 text-sm tabular-nums">
            {progress.currentLabel ?? vi.progress.notStarted}
            <span className="text-ink-muted"> / {progress.totalUnits}</span>
          </span>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          {vi.library.updatedAt(timeAgo(progress.updatedAt))}
        </p>
      </div>
      {progress.status !== 'COMPLETED' && (
        <Button asChild variant="outline" size="sm" className="col-span-2 sm:col-span-1">
          <Link to={`/tac-pham/${work.slug}`}>{vi.library.continue}</Link>
        </Button>
      )}
    </li>
  );
}

export default function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as ProgressStatus | null) ?? undefined;
  const library = useLibrary(status);
  const list = useRef<HTMLDivElement>(null);
  useScrollReveal(list, [library.data]);
  const tabs: [ProgressStatus | undefined, string][] = [
    [undefined, vi.library.all],
    ...PROGRESS_STATUSES.map((s) => [s, vi.status[s]] as [ProgressStatus, string]),
  ];

  return (
    <Page>
      <h1 className="text-4xl font-semibold sm:text-5xl">{vi.library.title}</h1>
      <p className="mt-3 text-ink-muted">{vi.library.subtitle}</p>
      <div
        role="tablist"
        aria-label={vi.library.title}
        className="scrollbar-none mt-8 flex gap-2 overflow-x-auto border-b pb-3"
      >
        {tabs.map(([s, label]) => (
          <button
            key={label}
            role="tab"
            aria-selected={status === s}
            onClick={() => setParams(s ? { status: s } : {}, { replace: true })}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors',
              status === s
                ? 'bg-ink text-background'
                : 'text-ink-muted hover:bg-surface-2 hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div ref={list} className="mt-6">
        {library.isError ? (
          <ErrorState error={library.error} onRetry={() => library.refetch()} />
        ) : library.isLoading ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="h-32 animate-pulse rounded-md bg-surface-2" />
            ))}
          </ul>
        ) : library.data!.length === 0 ? (
          <EmptyState
            icon={LibraryBig}
            title={vi.library.emptyTitle}
            body={vi.library.emptyBody}
            action={
              <Button asChild>
                <Link to="/kham-pha">{vi.library.emptyCta}</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {library.data!.map((item) => (
              <LibraryRow key={item.work.id} item={item} />
            ))}
          </ul>
        )}
      </div>
    </Page>
  );
}
