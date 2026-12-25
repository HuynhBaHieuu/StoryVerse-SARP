import { WORK_TYPES, type WorkSummary, type WorkType } from '@storyverse/shared';
import { BookmarkPlus, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Poster, WorkBackdrop } from '@/components/domain/Poster';
import { EDGE_ARROW, SectionHeading, Shelf } from '@/components/domain/Shelf';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { Score } from '@/components/domain/WorkCard';
import { PILL, Words } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Arrow, RollLink, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { prefersReducedMotion, useScrollReveal } from '@/lib/motion';
import { useLibrary, useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

const HERO_SLIDES = 6;
const HERO_MS = 6000;
const READING: WorkType[] = ['BOOK', 'MANGA', 'LIGHT_NOVEL'];
const EASE = 'duration-700 ease-(--ease-draper)';

const workPath = (w: WorkSummary) => `/tac-pham/${w.slug}`;
const meta = (w: WorkSummary) => [vi.workTypes[w.type], w.releaseYear].filter(Boolean).join(', ');
const blurb = (w: WorkSummary) =>
  vi.browse.rowBlurb(vi.unitCount(w.unitCount, w.type), w.reviewCount);

/** Shortcuts under the spotlight, where IMDb puts its seasonal links. */
const SHORTCUTS = [
  { to: '?sort=popular', label: vi.common.seeAll },
  { to: '?sort=rating', label: vi.home.topRated },
  { to: '?sort=newest', label: vi.browse.sorts.newest },
  ...WORK_TYPES.map((t) => ({ to: `?type=${t}`, label: vi.workTypes[t] })),
];

/** The front page of Khám phá, in the order of IMDb's: spotlight, shortcuts, shelves, charts. */
export function Discover() {
  // ponytail: collections, genres and reading are cut from the 50 most popular works (the API's
  // page limit); give them their own queries once the catalogue outgrows that.
  const popular = useWorks({ sort: 'popular', pageSize: 50 });
  const showing = useWorks({ type: 'MOVIE', sort: 'newest', pageSize: 18 });
  const rated = useWorks({ sort: 'rating', pageSize: 10 });
  const works = popular.data?.items;

  if (popular.isError)
    return <ErrorState error={popular.error} onRetry={() => popular.refetch()} />;

  return (
    <>
      <div data-appear="media">
        {works ? (
          works.length > 0 && <Spotlight works={works} />
        ) : (
          <div className="aspect-video animate-pulse bg-surface-2 desktop:aspect-[1360/600]" />
        )}
      </div>
      <nav
        data-appear
        aria-label={vi.browse.typeFilter}
        className="scrollbar-none -mx-5 mt-6 flex gap-1.5 overflow-x-auto border-t border-line px-5 pt-5 tablet:mx-0 tablet:flex-wrap tablet:px-0"
      >
        {SHORTCUTS.map((s) => (
          <Link key={s.to} to={s.to} className={cn(PILL, 'pr-3.5')}>
            {s.label}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-16 pt-14 tablet:gap-20 tablet:pt-20">
        <Collections works={works} />
        <GroupTitle>{vi.browse.whatToWatch}</GroupTitle>
        <WorkShelf
          title={vi.home.showing}
          hint={vi.home.showingHint}
          to="?type=MOVIE&sort=newest&view=grid"
          works={showing.data?.items}
          error={showing.error}
          onRetry={() => showing.refetch()}
        />
        <LibrarySection />
        <TopTen works={works?.slice(0, 10)} />
        <WorkShelf
          title={vi.browse.toRead}
          hint={vi.browse.toReadHint}
          works={works?.filter((w) => READING.includes(w.type))}
        />
        <GroupTitle>{vi.browse.explore}</GroupTitle>
        <Interests works={works} />
        <ScoreChart works={rated.data?.items} error={rated.error} onRetry={() => rated.refetch()} />
      </div>
    </>
  );
}

function GroupTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useScrollReveal(ref);
  return (
    <h2 ref={ref} className="type-h2 -mb-6 tablet:-mb-8">
      <Words text={children} mode="reveal" />
    </h2>
  );
}

const SeeAll = ({ to }: { to: string }) => <RollLink to={to} label={vi.common.seeAll} arrow />;

/**
 * IMDb's hero: wide art with the poster standing over its lower edge, and the next works queued
 * beside it. It moves on by itself unless paused, hovered or focused, or motion is reduced.
 */
function Spotlight({ works }: { works: WorkSummary[] }) {
  const slides = useMemo(() => {
    const wide = works.filter((w) => w.backdropUrl);
    return (wide.length ? wide : works).slice(0, HERO_SLIDES);
  }, [works]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [held, setHeld] = useState(false);
  const touchX = useRef(0);
  const count = slides.length;
  const current = index % count;
  const work = slides[current]!;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    if (!playing || held || count < 2) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), HERO_MS);
    return () => clearTimeout(id);
  }, [playing, held, count, index]);

  const queue = Array.from({ length: Math.min(3, count - 1) }, (_, i) => (current + i + 1) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={vi.browse.spotlight}
      data-testid="spotlight"
      className="grid gap-6 desktop:grid-cols-[2fr_1fr]"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        className="dark group relative overflow-hidden bg-background pb-14 text-ink tablet:pb-[72px]"
        onTouchStart={(e) => (touchX.current = e.touches[0]!.clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0]!.clientX - touchX.current;
          if (count > 1 && Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
        }}
      >
        <div aria-hidden className="relative aspect-video overflow-hidden">
          {slides.map((w, i) => (
            <div
              key={w.id}
              className={cn(
                'absolute inset-0 transition-[opacity,scale]',
                EASE,
                i === current ? 'opacity-100' : 'scale-[1.04] opacity-0',
              )}
            >
              <WorkBackdrop work={w} />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 via-35% to-transparent" />
        </div>
        <div
          key={work.id}
          aria-live={playing ? 'off' : 'polite'}
          className={cn(
            'absolute inset-x-0 bottom-0 flex items-end gap-4 p-4 animate-in fade-in slide-in-from-bottom-8 tablet:gap-6',
            EASE,
          )}
        >
          <Poster work={work} className="w-24 shrink-0 tablet:w-[165px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 pr-12 tablet:gap-2.5">
            <h2 className="type-title line-clamp-2">
              {/* The stretched link makes the whole slide clickable; the controls sit above it. */}
              <Link to={workPath(work)} className="after:absolute after:inset-0">
                {work.title}
              </Link>
            </h2>
            <p className="type-body line-clamp-2 text-ink-muted">
              {meta(work)}
              <span className="hidden tablet:inline">. {blurb(work)}</span>
            </p>
            <Score work={work} />
          </div>
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={vi.browse.previousWork}
              className={cn(EDGE_ARROW, 'left-0 top-[36%] hidden tablet:grid')}
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={vi.browse.nextWork}
              className={cn(EDGE_ARROW, 'right-0 top-[36%] hidden tablet:grid')}
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? vi.browse.pause : vi.browse.play}
              className="absolute bottom-3 right-3 z-[2] grid size-11 place-items-center rounded-full border-[1.5px] border-line transition-colors duration-500 ease-(--ease-draper) hover:border-ink"
            >
              {playing ? (
                <Pause className="size-4" aria-hidden />
              ) : (
                <Play className="size-4" aria-hidden />
              )}
            </button>
          </>
        )}
      </div>

      {queue.length > 0 && (
        <div className="hidden min-h-0 flex-col desktop:flex">
          <h2 className="type-title pb-4">{vi.browse.upNext}</h2>
          <ul className="flex flex-1 flex-col justify-between gap-3">
            {queue.map((i) => {
              const w = slides[i]!;
              return (
                <li key={w.id} className={cn('animate-in fade-in slide-in-from-bottom-8', EASE)}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={vi.browse.showNext(w.title)}
                    className="group flex w-full items-center gap-4 bg-surface text-left transition-colors duration-500 ease-(--ease-draper) hover:bg-surface-2"
                  >
                    <Poster work={w} showTitle={false} className="w-[92px] shrink-0" />
                    <span className="flex min-w-0 flex-col gap-1 pr-4">
                      <span className="type-body line-clamp-2">{w.title}</span>
                      <span className="text-sm text-ink-muted">{meta(w)}</span>
                      <Score work={w} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="pt-4">
            <SeeAll to="?sort=popular" />
          </div>
        </div>
      )}
    </section>
  );
}

/** IMDb's "Featured today": one card per type, its art a strip of three posters. */
function Collections({ works }: { works: WorkSummary[] | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, [works]);
  const lists = WORK_TYPES.map((type) => ({
    type,
    covers: works?.filter((w) => w.type === type).slice(0, 3) ?? [],
  })).filter((l) => l.covers.length > 0);
  return (
    <div ref={ref}>
      <Shelf title={vi.browse.collections} hint={vi.browse.collectionsHint}>
        {works
          ? lists.map(({ type, covers }) => (
              <Link
                key={type}
                to={`?type=${type}`}
                data-reveal="strip"
                className="group flex w-[300px] flex-col gap-3 tablet:w-[400px]"
              >
                <div className="flex aspect-video gap-0.5 overflow-hidden">
                  {covers.map((w) => (
                    <div key={w.id} className="relative flex-1 overflow-hidden">
                      <Poster
                        work={w}
                        showTitle={false}
                        className={cn(
                          'aspect-auto size-full transition-transform group-hover:scale-[1.04]',
                          EASE,
                        )}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="type-title">{vi.workTypes[type]}</h3>
                  <span className="type-body flex items-center gap-2 text-ink-muted">
                    <RollText>{vi.browse.seeList}</RollText>
                    <Arrow />
                  </span>
                </div>
              </Link>
            ))
          : Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="aspect-video w-[300px] animate-pulse bg-surface-2 tablet:w-[400px]"
              />
            ))}
      </Shelf>
    </div>
  );
}

/** IMDb's poster card: art, score, title and one pill, on a raised panel. */
function PosterCard({
  work,
  note,
  rank,
  className,
}: {
  work: WorkSummary;
  note?: string;
  rank?: number;
  className?: string;
}) {
  return (
    <Link
      to={workPath(work)}
      data-reveal="strip"
      className={cn('group flex w-[160px] flex-col bg-surface tablet:w-[192px]', className)}
    >
      <div className="relative overflow-hidden">
        <Poster
          work={work}
          className={cn('w-full transition-transform group-hover:scale-[1.04]', EASE)}
        />
        {rank && <Rank n={rank} />}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Score work={work} />
        <h3 className="line-clamp-2 text-base font-bold leading-snug">{work.title}</h3>
        <p className="text-sm text-ink-muted">{note ?? meta(work)}</p>
        <span className="mt-auto pt-2">
          <span className="flex h-9 items-center justify-center rounded-full border-[1.5px] border-line text-sm font-bold transition-colors duration-500 ease-(--ease-draper) group-hover:border-ink group-hover:bg-ink group-hover:text-background">
            {vi.browse.readReviews}
          </span>
        </span>
      </div>
    </Link>
  );
}

const Rank = ({ n }: { n: number }) => (
  <span className="absolute left-0 top-0 bg-ink px-2.5 py-1 text-sm font-bold tabular-nums text-background">
    #{n}
  </span>
);

function WorkShelf({
  title,
  hint,
  to,
  works,
  error,
  onRetry,
}: {
  title: string;
  hint: string;
  to?: string;
  works: WorkSummary[] | undefined;
  error?: unknown;
  onRetry?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, [works?.length]);
  if (error)
    return (
      <div>
        <SectionHeading title={title} hint={hint} />
        <ErrorState error={error} onRetry={onRetry} />
      </div>
    );
  if (works?.length === 0) return null;
  return (
    <div ref={ref}>
      <Shelf title={title} hint={hint} action={to && <SeeAll to={to} />}>
        {works
          ? works.map((w) => <PosterCard key={w.id} work={w} />)
          : Array.from({ length: 7 }, (_, i) => (
              <div
                key={i}
                className="h-[400px] w-[160px] animate-pulse bg-surface-2 tablet:w-[192px]"
              />
            ))}
      </Shelf>
    </div>
  );
}

/** IMDb's "From your Watchlist": what the reader follows, or an invitation to sign in. */
function LibrarySection() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <LibraryShelf />;
  return (
    <LibraryNotice
      title={vi.browse.libraryGuestTitle}
      body={vi.browse.libraryGuestBody}
      action={
        <Button asChild>
          <Link to="/dang-nhap">{vi.nav.login}</Link>
        </Button>
      }
    />
  );
}

function LibraryNotice({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <section aria-label={vi.browse.fromLibrary}>
      <SectionHeading title={vi.browse.fromLibrary} />
      <EmptyState icon={BookmarkPlus} title={title} body={body} action={action} />
    </section>
  );
}

function LibraryShelf() {
  const library = useLibrary();
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, [library.data]);
  const items = library.data?.filter(
    ({ progress }) => progress.status === 'IN_PROGRESS' || progress.status === 'WANT',
  );
  if (library.isError)
    return (
      <div>
        <SectionHeading title={vi.browse.fromLibrary} />
        <ErrorState error={library.error} onRetry={() => library.refetch()} />
      </div>
    );
  if (items?.length === 0)
    return <LibraryNotice title={vi.browse.libraryEmptyTitle} body={vi.browse.libraryEmptyBody} />;
  return (
    <div ref={ref}>
      <Shelf
        title={vi.browse.fromLibrary}
        hint={vi.browse.fromLibraryHint}
        action={<SeeAll to="/thu-vien" />}
      >
        {items?.map(({ work, progress }) => (
          <PosterCard
            key={work.id}
            work={work}
            note={
              progress.currentLabel
                ? vi.progress.at(progress.currentLabel)
                : vi.status[progress.status]
            }
          />
        ))}
      </Shelf>
    </div>
  );
}

/** IMDb's Top 10: three detailed cards (the first one bigger), then ranks 4 to 10 as posters. */
function TopTen({ works }: { works: WorkSummary[] | undefined }) {
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [works?.length]);
  if (works?.length === 0) return null;
  return (
    <section ref={ref} aria-label={vi.browse.top10} data-testid="top-ten" className="space-y-5">
      <SectionHeading
        title={vi.browse.top10}
        hint={vi.browse.top10Hint}
        action={<SeeAll to="?sort=popular" />}
      />
      {!works ? (
        <div className="h-[360px] animate-pulse bg-surface-2" />
      ) : (
        <>
          <ol className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-[1.32fr_1fr_1fr]">
            {works.slice(0, 3).map((w, i) => (
              <li
                key={w.id}
                data-reveal="up"
                className={cn(i === 0 && 'tablet:col-span-2 desktop:col-span-1')}
              >
                <Link
                  to={workPath(w)}
                  className="group flex h-full gap-4 bg-surface p-3 transition-colors duration-500 ease-(--ease-draper) hover:bg-surface-2"
                >
                  <div
                    className={cn(
                      'relative shrink-0 self-start overflow-hidden',
                      i === 0 ? 'w-[45%] max-w-[240px]' : 'w-[40%] max-w-[160px]',
                    )}
                  >
                    <Poster
                      work={w}
                      className={cn('w-full transition-transform group-hover:scale-[1.04]', EASE)}
                    />
                    <Rank n={i + 1} />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
                    <h3 className={cn('text-balance', i === 0 ? 'type-title' : 'type-body')}>
                      {w.title}
                    </h3>
                    <p className="text-sm text-ink-muted">{meta(w)}</p>
                    <Score work={w} />
                    <p className="text-sm text-ink-muted">{blurb(w)}</p>
                    {w.genres.length > 0 && (
                      <p className="text-sm">{w.genres.map((g) => g.name).join(', ')}</p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ol>
          <ol
            start={4}
            className="scrollbar-none -mx-5 flex gap-4 overflow-x-auto px-5 tablet:-mx-10 tablet:px-10 desktop:mx-0 desktop:grid desktop:grid-cols-7 desktop:px-0"
          >
            {works.slice(3).map((w, i) => (
              <li key={w.id} className="flex shrink-0 desktop:shrink">
                <PosterCard work={w} rank={i + 4} className="desktop:w-full" />
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

/** IMDb's "Popular interests": a wide still per genre, a different work for each where possible. */
function Interests({ works }: { works: WorkSummary[] | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, [works]);
  const genres = useMemo(() => {
    const used = new Set<string>();
    const bySlug = new Map<string, { slug: string; name: string; work: WorkSummary }>();
    for (const genre of new Map(
      works?.flatMap((w) => w.genres.map((g) => [g.slug, g] as const)),
    ).values()) {
      const candidates = works!.filter((w) => w.genres.some((g) => g.slug === genre.slug));
      const work = candidates.find((w) => !used.has(w.id)) ?? candidates[0]!;
      used.add(work.id);
      bySlug.set(genre.slug, { ...genre, work });
    }
    return [...bySlug.values()];
  }, [works]);
  if (!genres.length) return null;
  return (
    <div ref={ref}>
      <Shelf title={vi.browse.interests}>
        {genres.map((g) => (
          <Link
            key={g.slug}
            to={`?genre=${g.slug}`}
            data-reveal="strip"
            className="group w-[240px] bg-surface tablet:w-[296px]"
          >
            <div className="relative aspect-video overflow-hidden">
              <WorkBackdrop
                work={g.work}
                className={cn('transition-transform group-hover:scale-[1.04]', EASE)}
              />
            </div>
            <div className="type-body flex items-center justify-between p-3">
              <RollText>{g.name}</RollText>
              <Arrow />
            </div>
          </Link>
        ))}
      </Shelf>
    </div>
  );
}

/** IMDb's box office chart: bars on the right; pointing at one opens its card on the left. */
function ScoreChart({
  works,
  error,
  onRetry,
}: {
  works: WorkSummary[] | undefined;
  error: unknown;
  onRetry: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const rated = useMemo(() => works?.filter((w) => w.ratingAvg !== null) ?? [], [works]);
  const [active, setActive] = useState(0);
  useScrollReveal(ref, [rated]);
  const work = rated[active] ?? rated[0];
  if (!error && !work) return null;
  return (
    <section
      ref={ref}
      aria-label={vi.home.topRated}
      data-testid="score-chart"
      className="space-y-5"
    >
      <SectionHeading
        title={vi.home.topRated}
        hint={vi.home.topRatedHint}
        action={<SeeAll to="?sort=rating" />}
      />
      {error || !work ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <div className="grid gap-6 desktop:grid-cols-[5fr_7fr]">
          <Link
            to={workPath(work)}
            data-reveal="media"
            className="group relative flex min-h-[260px] items-end overflow-hidden bg-surface desktop:min-h-0"
          >
            <span
              key={work.id}
              className={cn('dark absolute inset-0 text-ink animate-in fade-in', EASE)}
            >
              <WorkBackdrop work={work} />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <span className="absolute inset-x-5 bottom-5 flex items-end gap-4">
                <Poster work={work} className="w-24 shrink-0 tablet:w-32" />
                <span className="flex min-w-0 flex-col gap-1.5">
                  <span className="type-title">{work.title}</span>
                  <span className="type-body">{meta(work)}</span>
                  <span className="text-sm">{blurb(work)}</span>
                </span>
              </span>
            </span>
          </Link>
          <ol>
            {rated.map((w, i) => (
              <li key={w.id}>
                <button
                  type="button"
                  aria-pressed={w === work}
                  onClick={() => setActive(i)}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="type-body flex w-full flex-col gap-2 px-1 py-2.5 text-left text-ink-muted transition-colors duration-500 ease-(--ease-draper) aria-pressed:text-ink"
                >
                  <span className="flex w-full justify-between gap-4">
                    <span className="truncate">{w.title}</span>
                    <span className="tabular-nums">{w.ratingAvg!.toFixed(1)}</span>
                  </span>
                  <span aria-hidden className="block h-1 w-full bg-line">
                    <span
                      data-fill
                      className="block h-full bg-current"
                      style={{ width: `${w.ratingAvg! * 10}%` }}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
