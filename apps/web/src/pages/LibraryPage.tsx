import { PROGRESS_STATUSES, type LibraryItem, type ProgressStatus } from '@storyverse/shared';
import { LibraryBig } from 'lucide-react';
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NoteCard, NoteCardSkeleton } from '@/components/domain/NoteCard';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { CONTAINER } from '@/components/layout/AppShell';
import { FilterBar, PageIntro } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useAppear, useScrollReveal } from '@/lib/motion';
import { workArt } from '@/lib/poster';
import { useLibrary } from '@/lib/queries';
import { cn } from '@/lib/utils';

type Filter = ProgressStatus | 'ALL';
const FILTERS = [
  ['ALL', vi.library.all] as const,
  ...PROGRESS_STATUSES.map((s) => [s, vi.status[s]] as const),
];

const meta = ({ work, progress }: LibraryItem) =>
  `${vi.status[progress.status]}, ${vi.workTypes[work.type]}`;

/** Progress line: a hairline filled to where you are, with the milestone and when it moved. */
function Progress({ item }: { item: LibraryItem }) {
  const { work, progress } = item;
  const pct = progress.totalUnits
    ? Math.round((progress.currentOrderIndex / progress.totalUnits) * 100)
    : 0;
  return (
    <div className="flex w-full flex-col gap-2.5">
      <div
        className="h-[1.5px] bg-line"
        role="progressbar"
        aria-valuenow={progress.currentOrderIndex}
        aria-valuemin={0}
        aria-valuemax={progress.totalUnits}
        aria-label={work.title}
      >
        <div
          data-fill
          className={cn('h-full', progress.status === 'COMPLETED' ? 'bg-jade' : 'bg-ink')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="type-body flex flex-wrap justify-between gap-x-4 text-ink-muted">
        <span className="text-ink">
          {progress.currentLabel ?? vi.progress.notStarted}
          <span className="text-ink-muted"> / {progress.totalUnits}</span>
        </span>
        <span>{vi.library.updatedAt(timeAgo(progress.updatedAt))}</span>
      </p>
    </div>
  );
}

/** Draper's lead note: the work you moved last. */
function LeadNote({ item }: { item: LibraryItem }) {
  const to = `/tac-pham/${item.work.slug}`;
  return (
    <article
      data-appear
      className="group grid gap-6 desktop:grid-cols-[minmax(0,780fr)_minmax(0,557fr)] desktop:items-center"
    >
      <Link
        to={to}
        tabIndex={-1}
        aria-hidden
        className="relative aspect-[3/2] overflow-hidden bg-line"
      >
        <div
          className="grain absolute inset-0 transition-transform duration-700 ease-(--ease-draper) group-hover:scale-[1.03]"
          style={{ background: workArt(item.work, true) }}
        />
      </Link>
      <div className="flex max-w-[557px] flex-col items-start gap-6">
        <p className="type-body text-ink-muted">
          {vi.library.lastUpdated}, {meta(item)}
        </p>
        <h2 className="type-h2">{item.work.title}</h2>
        <Progress item={item} />
        {item.progress.status !== 'COMPLETED' && (
          <Button asChild size="lg">
            <Link to={to}>
              <RollText>{vi.library.continue}</RollText>
              <Arrow />
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

export default function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as ProgressStatus | null) ?? undefined;
  const all = useLibrary(undefined);
  const library = useLibrary(status);
  const intro = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  useAppear(intro);
  useScrollReveal(grid, [library.data]);

  const lead = [...(all.data ?? [])].sort((a, b) =>
    b.progress.updatedAt.localeCompare(a.progress.updatedAt),
  )[0];
  const items = (library.data ?? []).filter((i) => i.work.id !== lead?.work.id);
  const empty = !all.isLoading && !all.data?.length;

  return (
    <div>
      <div ref={intro} className={CONTAINER}>
        <PageIntro
          title={vi.library.title}
          lead={vi.library.subtitle}
          strong={vi.library.subtitleStrong}
        />
        {all.isLoading ? (
          <div className="aspect-[3/2] animate-pulse bg-surface-2 desktop:w-[54%]" />
        ) : (
          lead && <LeadNote item={lead} />
        )}
      </div>
      <div ref={grid} className={cn(CONTAINER, 'mt-10 tablet:mt-20')}>
        {library.isError ? (
          <ErrorState error={library.error} onRetry={() => library.refetch()} />
        ) : empty ? (
          <EmptyState
            icon={LibraryBig}
            title={vi.library.emptyTitle}
            body={vi.library.emptyBody}
            action={
              <Button asChild size="lg">
                <Link to="/kham-pha">{vi.library.emptyCta}</Link>
              </Button>
            }
          />
        ) : (
          <>
            <FilterBar
              label={vi.library.filterLabel}
              options={FILTERS}
              value={status ?? 'ALL'}
              onChange={(s: Filter) =>
                setParams(s === 'ALL' ? {} : { status: s }, { replace: true })
              }
              count={vi.library.count(library.data?.length ?? 0)}
            />
            <div className="grid gap-x-6 gap-y-12 pb-[60px] pt-10 tablet:grid-cols-2 tablet:pb-20 desktop:grid-cols-3 desktop:gap-y-[72px] desktop:pb-[150px]">
              {library.isLoading
                ? Array.from({ length: 3 }, (_, i) => <NoteCardSkeleton key={i} />)
                : items.map((item) => (
                    <NoteCard
                      key={item.work.id}
                      to={`/tac-pham/${item.work.slug}`}
                      art={workArt(item.work, true)}
                      meta={meta(item)}
                      title={item.work.title}
                    >
                      <Progress item={item} />
                    </NoteCard>
                  ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
