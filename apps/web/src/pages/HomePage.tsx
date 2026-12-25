import type { WorkSummary } from '@storyverse/shared';
import { useMemo, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { NoteCard, NoteCardSkeleton } from '@/components/domain/NoteCard';
import { WorkCard, WorkCardSkeleton } from '@/components/domain/WorkCard';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { CONTAINER } from '@/components/layout/AppShell';
import { SECTION, SectionHead, Ticker } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Orbit, type OrbitShapes } from '@/components/ui/orbit';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { gsap, MOTION_OK, stepRoom, useGSAP, useScrollReveal, useStepScroll } from '@/lib/motion';
import { posterPalette, seedArt, workArt, workCards } from '@/lib/poster';
import { useAdaptationPairs, useNewUnits, useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** Draper's home ring settings (docs/research/…/root-8a5edab2/components/orbit.spec.md). */
const RING: OrbitShapes = {
  desktop: { tiltX: -16, tiltZ: -20, bandHeight: 0.35, centerY: 0.44, ringSize: 0.34, inset: 40 },
  tablet: { bandHeight: 0.36, centerY: 0.42, ringSize: 0.4 },
  phone: { bandHeight: 0.46, centerY: 0.4, ringSize: 0.46, inset: 20 },
};

const meta = (w: { type: WorkSummary['type']; releaseYear: number | null }) =>
  [vi.workTypes[w.type], w.releaseYear].filter(Boolean).join(', ');

/** Outline pill linking onwards, as in Draper's section intros. */
function MoreLink({ to, label }: { to: string; label: string }) {
  return (
    <Button asChild variant="outline" size="lg">
      <Link to={to}>
        <RollText>{label}</RollText>
        <Arrow />
      </Link>
    </Button>
  );
}

/**
 * Full-viewport hero: the giant word inside the Orbit ring of popular works, with the tagline
 * and the call to explore along the bottom. It slides under the header, as Draper's does.
 */
function Hero({ works }: { works: WorkSummary[] | null }) {
  const root = useRef<HTMLElement>(null);
  const cards = useMemo(() => workCards(works ?? []), [works]);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from('[data-hero-line]', { y: 32, opacity: 0, stagger: 0.35, delay: 0.36 });
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return (
    <section
      ref={root}
      className="relative -mt-16 flex h-svh min-h-[560px] flex-col justify-end overflow-clip px-5 pb-[88px] text-ink tablet:px-10 tablet:pb-[30px]"
    >
      {/* Wait for the works so the word and the ring play their intro once, together. */}
      {works && <Orbit word={vi.brand.name} cards={cards} shapes={RING} />}
      <div className="relative z-[1] flex flex-col gap-5 desktop:flex-row desktop:items-end desktop:justify-between">
        <h1 data-hero-line className="type-title max-w-[520px]">
          {vi.home.tagline}
        </h1>
        <p data-hero-line className="type-title desktop:text-right">
          {vi.home.question}
          <br />
          <Link to="/kham-pha" className="inline-flex items-center gap-2.5 rounded-sm">
            <RollText>{vi.home.explore}</RollText>
            <Arrow className="size-5!" />
          </Link>
        </p>
      </div>
    </section>
  );
}

/** Films now in cinemas, with their real posters, as a poster grid. */
function NowShowing({ works }: { works: ReturnType<typeof useWorks> }) {
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [works.data]);
  return (
    <section ref={ref} aria-labelledby="showing-title" className={cn(CONTAINER, SECTION)}>
      <SectionHead
        id="showing-title"
        title={vi.home.showing}
        lead={vi.home.showingHint}
        action={
          <MoreLink to="/kham-pha?type=MOVIE&sort=newest&view=grid" label={vi.common.seeAll} />
        }
      />
      {works.isError ? (
        <ErrorState error={works.error} onRetry={() => works.refetch()} />
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 tablet:mt-20 tablet:grid-cols-4 desktop:grid-cols-6">
          {works.isLoading
            ? Array.from({ length: 12 }, (_, i) => <WorkCardSkeleton key={i} />)
            : works.data!.items.map((w) => <WorkCard key={w.id} work={w} reveal="up" />)}
        </div>
      )}
    </section>
  );
}

/** Journal grid: the most discussed works as notes. */
function Trending({ works }: { works: ReturnType<typeof useWorks> }) {
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [works.data]);
  return (
    <section ref={ref} aria-labelledby="trending-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION)}>
        <SectionHead
          id="trending-title"
          title={vi.home.trending}
          lead={vi.home.trendingHint}
          action={<MoreLink to="/kham-pha" label={vi.common.seeAll} />}
        />
        {works.isError ? (
          <ErrorState error={works.error} onRetry={() => works.refetch()} />
        ) : (
          <div className="mt-10 grid gap-x-6 gap-y-12 tablet:mt-20 tablet:grid-cols-2 desktop:grid-cols-3 desktop:gap-y-[72px]">
            {works.isLoading
              ? Array.from({ length: 6 }, (_, i) => <NoteCardSkeleton key={i} />)
              : works
                  .data!.items.slice(0, 6)
                  .map((w) => (
                    <NoteCard
                      key={w.id}
                      to={`/tac-pham/${w.slug}`}
                      art={workArt(w, true)}
                      meta={meta(w)}
                      title={w.title}
                      excerpt={vi.browse.rowBlurb(vi.unitCount(w.unitCount, w.type), w.reviewCount)}
                    />
                  ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Numbered list in two columns, like Draper's service index: muted numbers, ink titles. */
function TopRated() {
  const top = useWorks({ sort: 'rating', pageSize: 10 });
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [top.data]);
  return (
    <section ref={ref} aria-labelledby="top-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION)}>
        <SectionHead
          id="top-title"
          title={vi.home.topRated}
          lead={vi.home.topRatedHint}
          action={<MoreLink to="/kham-pha?sort=rating" label={vi.common.seeAll} />}
        />
        {top.isError ? (
          <ErrorState error={top.error} onRetry={() => top.refetch()} />
        ) : (
          <ol className="mt-10 grid gap-x-6 tablet:mt-20 desktop:grid-flow-col desktop:grid-cols-2 desktop:grid-rows-5">
            {top.isLoading
              ? Array.from({ length: 10 }, (_, i) => (
                  <li key={i} className="border-t border-line py-6">
                    <div className="h-8 w-2/3 animate-pulse rounded-full bg-surface-2" />
                  </li>
                ))
              : top.data!.items.map((w, i) => (
                  <li key={w.id} data-reveal="title" className="border-t border-line">
                    <Link
                      to={`/tac-pham/${w.slug}`}
                      className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 py-6 tablet:grid-cols-[4rem_1fr_auto]"
                    >
                      <span className="type-body tabular-nums text-ink-muted">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className="type-title flex items-center gap-3">
                          <span
                            aria-hidden
                            className="size-3 shrink-0 rounded-full transition-transform duration-500 ease-(--ease-draper) group-hover:scale-150 group-focus-visible:scale-150"
                            style={{ background: posterPalette(w.slug).shape }}
                          />
                          <span className="truncate">{w.title}</span>
                        </span>
                        <span className="type-body mt-1.5 block text-ink-muted">{meta(w)}</span>
                      </span>
                      <span className="type-title tabular-nums">
                        {w.ratingAvg?.toFixed(1) ?? '–'}
                      </span>
                    </Link>
                  </li>
                ))}
          </ol>
        )}
      </div>
    </section>
  );
}

/** New episodes and chapters as Draper's marquee, running edge to edge. */
function NewUnits() {
  const { data, isLoading, isError, refetch } = useNewUnits();
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [data]);
  return (
    <section ref={ref} aria-labelledby="units-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION)}>
        <SectionHead
          id="units-title"
          title={vi.home.newUnits}
          lead={vi.home.newUnitsHint}
          action={<MockBadge />}
        />
        {isError ? (
          <ErrorState error={null} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="mt-10 h-9 w-full animate-pulse rounded-full bg-surface-2 tablet:mt-20" />
        ) : (
          <Ticker
            label={vi.home.newUnits}
            className="-mx-5 mt-10 tablet:-mx-10 tablet:mt-20"
            seconds={8 * data!.length}
          >
            {data!.map((item) => (
              <Link
                key={item.id}
                to={`/tac-pham/${item.work.slug}`}
                className="group flex shrink-0 items-baseline gap-3 whitespace-nowrap"
              >
                <span
                  aria-hidden
                  className="size-3 self-center rounded-full transition-transform duration-500 ease-(--ease-draper) group-hover:scale-150"
                  style={{ background: posterPalette(item.work.slug).shape }}
                />
                <span className="type-title">
                  {item.work.title}{' '}
                  <span className="text-ink-muted transition-colors duration-500 group-hover:text-ink">
                    {item.unitLabel}
                  </span>
                </span>
                <span className="type-body text-ink-muted">{timeAgo(item.releasedAt)}</span>
              </Link>
            ))}
          </Ticker>
        )}
      </div>
    </section>
  );
}

/** Draper's image pairs: source and adaptation side by side, captioned, with fidelity. */
function Adaptations() {
  const { data, isLoading } = useAdaptationPairs();
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [data]);
  return (
    <section ref={ref} aria-labelledby="pairs-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION)}>
        <SectionHead
          id="pairs-title"
          title={vi.home.adaptations}
          lead={vi.home.adaptationsHint}
          action={<MockBadge />}
        />
        <div className="mt-10 grid gap-x-6 gap-y-12 tablet:mt-20 tablet:grid-cols-2 desktop:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }, (_, i) => <NoteCardSkeleton key={i} />)
            : data?.map((pair) => (
                <Link
                  key={pair.id}
                  data-reveal="media"
                  to={`/tac-pham/${pair.source.slug}?tab=chuyen-the`}
                  className="group flex flex-col gap-5"
                >
                  <div className="grid grid-cols-2 gap-3">
                    {[pair.source, pair.adaptation].map((w) => (
                      <div
                        key={w.slug}
                        className="dark relative aspect-[4/5] overflow-hidden bg-line text-ink"
                      >
                        <div
                          aria-hidden
                          className="grain absolute inset-0 transition-transform duration-700 ease-(--ease-draper) group-hover:scale-[1.03]"
                          style={{
                            background: `linear-gradient(0deg, rgb(0 0 0 / 0.6), transparent 45%), ${workArt(w)}`,
                          }}
                        />
                        <span className="type-body absolute inset-x-4 bottom-4">
                          {vi.workTypes[w.type]}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <p className="type-body text-ink-muted">
                      {vi.workTypes[pair.source.type]} → {vi.workTypes[pair.adaptation.type]}
                    </p>
                    <h3 className="type-title">{pair.source.title}</h3>
                    <p className="type-body text-ink-muted">{pair.coverage}</p>
                    <div className="mt-2 flex items-center gap-4">
                      <div className="h-[1.5px] flex-1 bg-line">
                        <div
                          data-fill
                          className="h-full bg-ink"
                          style={{ width: `${pair.fidelity}%` }}
                        />
                      </div>
                      <span className="type-body">{vi.home.fidelity(pair.fidelity)}</span>
                    </div>
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}

/** The spoiler veil, demonstrated: S2E3 → S2E5 and the veil over a S2E5 review lifts. */
function VeilDemo({ step }: { step: number }) {
  const at = ['S2E3', 'S2E4', 'S2E5'][step]!;
  const open = step === 2;
  const ease = 'duration-700 ease-(--ease-draper)';
  return (
    <div
      data-step-scrub
      className="dark relative flex aspect-[4/5] w-full items-end overflow-hidden p-4 text-ink tablet:aspect-[816/740] tablet:p-8 desktop:max-w-[816px] desktop:flex-1"
    >
      <div
        aria-hidden
        className="grain absolute inset-0"
        style={{ background: workArt(seedArt('ben-do-cuoi'), true) }}
      />
      <div className="relative w-full max-w-[480px] bg-background p-5 tablet:p-6">
        <div className="type-body flex items-center justify-between gap-4">
          <span>{vi.home.veilDemoAt(at)}</span>
          <span className="text-ink-muted">{vi.home.demoWork}</span>
        </div>
        <div className="mt-4 flex h-2 gap-[3px]" aria-hidden>
          {Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              className={cn(
                'flex-1 transition-colors',
                ease,
                i < 10 + step ? 'bg-jade' : i === 10 + step ? 'bg-ink' : 'bg-line',
              )}
            />
          ))}
        </div>
        <div className="mt-6 flex items-center gap-3">
          <span className="type-body grid size-11 place-items-center rounded-full border-[1.5px] border-line">
            MC
          </span>
          <div>
            <p className="type-body">Minh Cày Phim</p>
            <div className="relative mt-1 h-6">
              <span className={cn('absolute transition-opacity', ease, open && 'opacity-0')}>
                <MilestoneBadge tone="locked">S2E5</MilestoneBadge>
              </span>
              <span className={cn('absolute transition-opacity', ease, !open && 'opacity-0')}>
                <MilestoneBadge tone="safe">S2E5</MilestoneBadge>
              </span>
            </div>
          </div>
        </div>
        <div className="relative mt-4 overflow-hidden">
          <p className={cn('type-body transition-[filter]', ease, !open && 'blur-[8px]')}>
            {vi.home.veilDemoReview}
          </p>
          <div
            aria-hidden={open}
            className={cn(
              'veil type-body absolute inset-0 flex items-center px-4 transition-[transform,opacity]',
              ease,
              open && 'translate-x-[101%] opacity-0',
            )}
          >
            {vi.spoiler.upTo('S2E5')}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Draper's Studio process: on desktop the stage pins while each step takes 810px of scroll, the
 * active step opens and its divider fills; the demo on the right follows. Smaller screens step
 * the demo as it crosses the viewport; reduced motion shows every step and the end state.
 */
function VeilProcess() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const steps = vi.home.veilSteps;
  const step = useStepScroll(stage, steps.length);
  useScrollReveal(root);
  return (
    <section ref={root} aria-labelledby="veil-title" className="border-t border-line">
      <div className={cn(CONTAINER, 'pt-[60px] tablet:pt-20 desktop:pt-[150px]')}>
        <SectionHead id="veil-title" title={vi.home.veilTitle} lead={vi.home.veilBody} />
      </div>
      <div
        ref={stage}
        className="motion-safe:desktop:h-[calc(100svh+var(--room))]"
        style={{ '--room': `${stepRoom(steps.length)}px` } as CSSProperties}
      >
        {/* Pinned (sticky) only where useStepScroll steps it: desktop with motion allowed. */}
        <div
          className={cn(
            CONTAINER,
            'flex flex-col gap-10 pb-[60px] pt-10 tablet:pb-20 tablet:pt-20 desktop:flex-row desktop:items-center desktop:justify-between desktop:py-[150px] motion-safe:desktop:sticky motion-safe:desktop:top-0 motion-safe:desktop:h-svh motion-safe:desktop:py-20',
          )}
        >
          <ol className="desktop:w-[476px] desktop:shrink-0">
            {steps.map((s, i) => {
              const open = step < 0 || i === step;
              return (
                <li key={s.title}>
                  <div className="relative h-px overflow-hidden bg-line">
                    <div data-step-bar className="absolute inset-0 origin-left scale-x-0 bg-ink" />
                  </div>
                  <div className="py-7">
                    <h3
                      className={cn(
                        'type-title transition-colors duration-500 ease-(--ease-draper)',
                        !open && 'text-ink-muted',
                      )}
                    >
                      <span className="mr-3 tabular-nums text-ink-muted">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {s.title}
                    </h3>
                    <div
                      className={cn(
                        'grid transition-[grid-template-rows] duration-500 ease-(--ease-draper)',
                        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                      )}
                    >
                      <p className="type-body overflow-hidden text-ink-muted">
                        <span className="block max-w-[420px] pt-4">{s.body}</span>
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <VeilDemo step={step < 0 ? steps.length - 1 : step} />
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const works = useWorks({ sort: 'popular', pageSize: 12 });
  const showing = useWorks({ type: 'MOVIE', sort: 'newest', pageSize: 12 });
  return (
    <div className="draper">
      {/* The hero sits straight on the nebula; below it a veil of night keeps the lists readable. */}
      <Hero works={showing.isLoading ? null : (showing.data?.items ?? [])} />
      <div className="bg-linear-to-b from-transparent via-[#090811]/80 via-[320px] to-[#090811]/86">
        <NowShowing works={showing} />
        <Trending works={works} />
        <TopRated />
        <NewUnits />
        <Adaptations />
        <VeilProcess />
      </div>
    </div>
  );
}
