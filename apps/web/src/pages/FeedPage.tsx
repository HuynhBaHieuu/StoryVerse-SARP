import type { FeedItem } from '@storyverse/shared';
import { Lock, Star } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NoteCard, NoteCardSkeleton } from '@/components/domain/NoteCard';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { CONTAINER } from '@/components/layout/AppShell';
import { FilterBar, PageIntro, SECTION, SectionHead } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useAppear, useScrollReveal } from '@/lib/motion';
import { posterArt, posterPalette, workArt } from '@/lib/poster';
import { useFeed } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { followSuggestions } from '@/mocks/data';

type Filter = FeedItem['kind'] | 'ALL';
const FILTERS = (['ALL', 'REVIEW', 'PROGRESS', 'COMPLETED'] as const).map(
  (k) => [k, vi.feed.filters[k]] as const,
);

const meta = (item: FeedItem) =>
  `${item.user.displayName} ${vi.feed.kinds[item.kind]}, ${timeAgo(item.createdAt)}`;
const title = (item: FeedItem) =>
  item.kind === 'PROGRESS' && item.unitLabel
    ? `${item.work.title} ${item.unitLabel}`
    : item.work.title;

/** The excerpt, or the veil when the review goes past your progress. */
function Excerpt({ item }: { item: FeedItem }) {
  if (item.isHidden)
    return (
      <span className="veil inline-flex items-center gap-2 px-3 py-1.5 text-ink">
        <Lock className="size-4 shrink-0 text-cinnabar" aria-hidden />
        {vi.spoiler.upTo(item.unitLabel ?? '?')}
      </span>
    );
  return <>{item.excerpt}</>;
}

/** Rating and reactions under a note. */
function Footnote({ item }: { item: FeedItem }) {
  return (
    <p className="type-body flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-muted">
      {item.rating !== null && (
        <span className="inline-flex items-center gap-1.5 text-ink">
          <Star className="size-4 fill-ink" aria-hidden />
          {vi.common.rating(item.rating)}
        </span>
      )}
      <span>{vi.feed.reactions(item.likes, item.comments)}</span>
    </p>
  );
}

/** Draper's lead note: the latest activity, big. */
function LeadNote({ item }: { item: FeedItem }) {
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
      <div className="flex flex-col items-start gap-6">
        <p className="type-body text-ink-muted">{meta(item)}</p>
        <h2 className="type-h2">{title(item)}</h2>
        {(item.excerpt || item.isHidden) && (
          <p className="type-body max-w-[420px] text-ink-muted">
            <Excerpt item={item} />
          </p>
        )}
        <Footnote item={item} />
        <Button asChild size="lg">
          <Link to={to}>
            <RollText>{item.kind === 'REVIEW' ? vi.feed.readNote : vi.feed.openWork}</RollText>
            <Arrow />
          </Link>
        </Button>
      </div>
    </article>
  );
}

/** Studio "team" grid: people to follow, initials on generated art. */
function Suggestions() {
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref);
  return (
    <section ref={ref} aria-labelledby="follow-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION)}>
        <SectionHead id="follow-title" title={vi.feed.suggestions} lead={vi.feed.suggestionsLead} />
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 tablet:mt-20 tablet:gap-x-6 tablet:gap-y-10 desktop:grid-cols-4">
          {followSuggestions.map((p) => {
            const palette = posterPalette(p.id);
            return (
              <li key={p.id} data-reveal="media" className="flex flex-col gap-4">
                <div
                  aria-hidden
                  className="grain relative grid aspect-[4/5] place-items-center overflow-hidden"
                  style={{ background: posterArt(palette), color: palette.ink }}
                >
                  <span className="type-h2 relative">
                    {p.displayName
                      .split(' ')
                      .map((w) => w[0])
                      .slice(-2)
                      .join('')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="type-title">{p.displayName}</p>
                  <Button variant="outline" size="sm" className="h-9 px-3.5">
                    {vi.feed.follow}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default function FeedPage() {
  const { data, isLoading, isError, error, refetch } = useFeed();
  const [filter, setFilter] = useState<Filter>('ALL');
  const intro = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  useAppear(intro);
  useScrollReveal(grid, [data, filter]);
  const [lead, ...rest] = data ?? [];
  const notes = rest.filter((i) => filter === 'ALL' || i.kind === filter);

  return (
    <div>
      <div ref={intro} className={CONTAINER}>
        <PageIntro title={vi.feed.title} lead={vi.feed.subtitle} strong={vi.feed.subtitleStrong}>
          <div data-appear>
            <MockBadge />
          </div>
        </PageIntro>
        {isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="aspect-[3/2] animate-pulse bg-surface-2 desktop:w-[54%]" />
        ) : (
          lead && <LeadNote item={lead} />
        )}
      </div>
      {!isError && (
        <div ref={grid} className={cn(CONTAINER, 'mt-10 tablet:mt-20')}>
          <FilterBar
            label={vi.feed.filterLabel}
            options={FILTERS}
            value={filter}
            onChange={setFilter}
            count={vi.feed.count(notes.length)}
          />
          <div className="grid gap-x-6 gap-y-12 pb-[60px] pt-10 tablet:grid-cols-2 tablet:pb-20 desktop:grid-cols-3 desktop:gap-y-[72px] desktop:pb-[150px]">
            {isLoading
              ? Array.from({ length: 3 }, (_, i) => <NoteCardSkeleton key={i} />)
              : notes.map((item) => (
                  <NoteCard
                    key={item.id}
                    to={`/tac-pham/${item.work.slug}`}
                    art={workArt(item.work, true)}
                    meta={meta(item)}
                    title={title(item)}
                    excerpt={item.excerpt || item.isHidden ? <Excerpt item={item} /> : null}
                  >
                    <Footnote item={item} />
                  </NoteCard>
                ))}
          </div>
        </div>
      )}
      <Suggestions />
    </div>
  );
}
