import type { WorkSummary } from '@storyverse/shared';
import { ArrowLeftRight, ChevronRight, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { Poster } from '@/components/domain/Poster';
import { SectionHeading, Shelf } from '@/components/domain/Shelf';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Score, WorkCard, WorkCardSkeleton } from '@/components/domain/WorkCard';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { gsap, MOTION_OK, useGSAP, useScrollReveal } from '@/lib/motion';
import { posterArt, posterPalette } from '@/lib/poster';
import { useAdaptationPairs, useNewUnits, useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

function Hero({ works }: { works: WorkSummary[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const loaded = useRef(false);
  const featured = works[active]!;
  const p = posterPalette(featured.slug);

  // Load: art settles, copy rises, the pick list slides in. Picking another work cross-fades.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        if (!loaded.current) {
          loaded.current = true;
          gsap
            .timeline({ defaults: { ease: 'expo.out' } })
            .from('[data-hero-art]', { opacity: 0, scale: 1.05, duration: 1.2 })
            .from('[data-hero-line]', { y: 24, opacity: 0, duration: 0.8, stagger: 0.07 }, 0.15)
            .from('[data-hero-item]', { x: 16, opacity: 0, duration: 0.6, stagger: 0.06 }, 0.3);
        } else {
          gsap
            .timeline({ defaults: { ease: 'power3.out' } })
            .fromTo('[data-hero-art]', { opacity: 0.25 }, { opacity: 1, duration: 0.6 })
            .fromTo(
              '[data-hero-line]',
              { y: 12, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.45, stagger: 0.05 },
              0.05,
            );
        }
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [active] },
  );

  // Scroll: the art drifts slower than the page (parallax) while the copy lifts away and dims.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const scrub = () => ({
          trigger: root.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        });
        gsap.to('[data-hero-parallax]', { yPercent: 9, ease: 'none', scrollTrigger: scrub() });
        gsap.to('[data-hero-copy]', { y: -48, opacity: 0.3, ease: 'none', scrollTrigger: scrub() });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const href = `/tac-pham/${featured.slug}`;
  return (
    <section ref={root} className="dark bg-black text-ink" aria-label={featured.title}>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-6 sm:px-6 lg:grid-cols-[1fr_340px] lg:pt-8">
        <div className="min-w-0">
          <div
            data-hero-art
            aria-hidden
            className="grain relative aspect-[16/9] overflow-hidden rounded-md lg:aspect-[2.39/1]"
          >
            <div
              data-hero-parallax
              className="absolute inset-x-0 -top-[12%] h-[124%] will-change-transform"
              style={{ background: posterArt(p, true) }}
            />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black to-transparent" />
          </div>
          <div data-hero-copy>
            <div className="relative -mt-14 flex items-end gap-4 px-1 sm:-mt-28 sm:gap-6 sm:px-6">
              <Link
                to={href}
                tabIndex={-1}
                aria-hidden
                data-hero-line
                className="w-24 shrink-0 sm:w-40"
              >
                <Poster work={featured} className="ring-1 ring-white/15" />
              </Link>
              <div className="min-w-0 pb-1">
                <h1
                  data-hero-line
                  className="text-[clamp(1.75rem,5vw,3.25rem)] leading-[1.1] text-balance"
                >
                  <Link to={href} className="hover:underline">
                    {featured.title}
                  </Link>
                </h1>
                <p
                  data-hero-line
                  className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted"
                >
                  <span>{vi.workTypes[featured.type]}</span>
                  {featured.releaseYear && <span>{featured.releaseYear}</span>}
                  <span>{vi.unitCount(featured.unitCount, featured.type)}</span>
                  <Score work={featured} className="text-ink" />
                </p>
              </div>
            </div>
            <p data-hero-line className="mt-5 max-w-[60ch] px-1 text-ink-muted text-pretty sm:px-6">
              {vi.home.heroBlurb(
                featured.genres.map((g) => g.name).join(', '),
                featured.reviewCount,
              )}
            </p>
            <div data-hero-line className="mt-5 flex flex-wrap gap-3 px-1 sm:px-6">
              <Button asChild size="lg">
                <Link to={href}>{vi.home.heroCta}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={href}>
                  <Plus aria-hidden /> {vi.home.heroTrack}
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <div>
          <h2 className="section-title text-xl">{vi.home.heroEyebrow}</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {works.map((w, i) => (
              <li key={w.id}>
                <button
                  type="button"
                  data-hero-item
                  aria-pressed={i === active}
                  aria-label={vi.home.heroPick(w.title)}
                  onClick={() => setActive(i)}
                  className={cn(
                    'grid w-full grid-cols-[52px_1fr] items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-surface',
                    i === active && 'bg-surface ring-1 ring-lantern-soft/60',
                  )}
                >
                  <Poster work={w} showTitle={false} className="shadow-none" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{w.title}</span>
                    <span className="block truncate text-sm text-ink-muted">
                      {vi.workTypes[w.type]}
                      {w.releaseYear && `, ${w.releaseYear}`}
                    </span>
                    <Score work={w} className="mt-0.5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link
            to="/kham-pha"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-lantern hover:underline"
          >
            {vi.common.seeAll} <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function HeroSkeleton() {
  return (
    <div className="dark bg-black">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-6 sm:px-6 lg:grid-cols-[1fr_340px] lg:pt-8">
        <div className="aspect-[16/9] animate-pulse rounded-md bg-surface lg:aspect-[2.39/1]" />
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-md bg-surface" />
          ))}
        </div>
      </div>
    </div>
  );
}

function TopRated() {
  const top = useWorks({ sort: 'rating', pageSize: 10 });
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [top.data]);
  if (top.isError) return <ErrorState error={top.error} onRetry={() => top.refetch()} />;
  return (
    <section ref={ref} aria-labelledby="top-title" className="space-y-5">
      <SectionHeading
        id="top-title"
        title={vi.home.topRated}
        hint={vi.home.topRatedHint}
        action={
          <Button variant="link" asChild>
            <Link to="/kham-pha?sort=rating">{vi.common.seeAll}</Link>
          </Button>
        }
      />
      <ol className="grid gap-x-10 md:grid-flow-col md:grid-rows-5">
        {top.isLoading
          ? Array.from({ length: 10 }, (_, i) => (
              <li key={i} className="h-[92px] border-b border-line py-3">
                <div className="h-full animate-pulse rounded bg-surface-2" />
              </li>
            ))
          : top.data!.items.map((w, i) => (
              <li key={w.id} data-reveal="rank" className="border-b border-line">
                <Link
                  to={`/tac-pham/${w.slug}`}
                  className="group grid grid-cols-[2.25rem_44px_1fr_auto] items-center gap-4 py-3"
                >
                  <span className="text-right font-display text-3xl font-semibold tabular-nums text-ink-muted group-hover:text-lantern">
                    {i + 1}
                  </span>
                  <Poster work={w} showTitle={false} className="shadow-none" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold group-hover:underline">
                      {w.title}
                    </span>
                    <span className="block truncate text-sm text-ink-muted">
                      {vi.workTypes[w.type]}
                      {w.releaseYear && `, ${w.releaseYear}`}
                    </span>
                  </span>
                  <Score work={w} />
                </Link>
              </li>
            ))}
      </ol>
    </section>
  );
}

function NewUnitTickets() {
  const { data, isLoading, isError, refetch } = useNewUnits();
  const ref = useRef<HTMLDivElement>(null);
  useScrollReveal(ref, [data]);
  if (isError) return <ErrorState error={null} onRetry={() => refetch()} />;
  return (
    <div ref={ref}>
      <Shelf title={vi.home.newUnits} hint={vi.home.newUnitsHint} action={<MockBadge />}>
        {isLoading
          ? Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="h-36 w-[300px] shrink-0 animate-pulse rounded-md bg-surface-2"
              />
            ))
          : data!.map((item) => (
              <Link
                key={item.id}
                data-reveal="deal"
                to={`/tac-pham/${item.work.slug}`}
                className="group grid w-[300px] shrink-0 grid-cols-[84px_1fr] overflow-hidden rounded-md border bg-surface transition-colors hover:border-lantern-soft/70"
              >
                <Poster
                  work={{ ...item.work, coverUrl: null }}
                  showTitle={false}
                  className="h-full rounded-none shadow-none"
                />
                <div className="relative border-l border-dashed p-4">
                  <span
                    aria-hidden
                    className="absolute -left-2 -top-2 size-4 rounded-full bg-background"
                  />
                  <span
                    aria-hidden
                    className="absolute -bottom-2 -left-2 size-4 rounded-full bg-background"
                  />
                  <p className="truncate text-sm text-ink-muted">{item.work.title}</p>
                  <p className="mt-1 font-display text-3xl font-semibold group-hover:text-lantern">
                    {item.unitLabel}
                  </p>
                  <p className="mt-1 text-sm">{item.note}</p>
                  <p className="mt-2 text-xs text-ink-muted">{timeAgo(item.releasedAt)}</p>
                </div>
              </Link>
            ))}
      </Shelf>
    </div>
  );
}

function AdaptationPairs() {
  const { data, isLoading } = useAdaptationPairs();
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [data]);
  return (
    <section ref={ref} className="space-y-5" aria-labelledby="pairs-title">
      <SectionHeading
        id="pairs-title"
        title={vi.home.adaptations}
        hint={vi.home.adaptationsHint}
        action={<MockBadge />}
      />
      <div className="grid gap-4 md:grid-cols-3">
        {isLoading
          ? Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-md bg-surface-2" />
            ))
          : data!.map((pair) => (
              <Link
                key={pair.id}
                data-reveal
                to={`/tac-pham/${pair.source.slug}?tab=chuyen-the`}
                className="group rounded-md border bg-surface p-4 transition-colors hover:border-lantern-soft/70"
              >
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <Poster work={{ ...pair.source, coverUrl: null }} />
                  <ArrowLeftRight
                    className="size-5 text-ink-muted group-hover:text-lantern"
                    aria-hidden
                  />
                  <Poster work={{ ...pair.adaptation, coverUrl: null }} />
                </div>
                <p className="mt-4 font-semibold">
                  {vi.workTypes[pair.source.type]} → {vi.workTypes[pair.adaptation.type]}
                </p>
                <p className="text-sm text-ink-muted">{pair.coverage}</p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div
                      data-fill
                      className="h-full rounded-full bg-jade"
                      style={{ width: `${pair.fidelity}%` }}
                    />
                  </div>
                  <span className="text-xs text-ink-muted">{vi.home.fidelity(pair.fidelity)}</span>
                </div>
              </Link>
            ))}
      </div>
    </section>
  );
}

/**
 * Scroll-driven demo: you "watch" S2E3 → S2E5 and the veil over a S2E5 review lifts.
 * Desktop pins the section while it plays; mobile scrubs it in place; reduced motion shows the end.
 */
function VeilDemo() {
  const root = useRef<HTMLElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const css = getComputedStyle(root.current!);
      const jade = css.getPropertyValue('--jade').trim();
      const gold = css.getPropertyValue('--lantern-soft').trim();
      const [e3, e4, e5] = gsap.utils.toArray<HTMLElement>('[data-demo-seg]');
      const at = (unit: string) => {
        if (label.current) label.current.textContent = vi.home.veilDemoAt(unit);
      };

      const play = (pin: boolean) => {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: pin
            ? {
                trigger: root.current,
                start: 'center center',
                end: '+=130%',
                scrub: 0.6,
                pin: true,
              }
            : { trigger: '[data-demo]', start: 'top 85%', end: 'bottom 35%', scrub: 0.6 },
        });
        tl.to(e3!, { backgroundColor: jade, duration: 0.2 }, 0)
          .to(e4!, { backgroundColor: gold, duration: 0.2 }, 0)
          .to(e4!, { backgroundColor: jade, duration: 0.2 }, 0.2)
          .to(e5!, { backgroundColor: gold, duration: 0.2 }, 0.2)
          .to('[data-demo-badge-locked]', { opacity: 0, duration: 0.1 }, 0.4)
          .to('[data-demo-badge-safe]', { opacity: 1, duration: 0.1 }, 0.4)
          .to('[data-demo-veil]', { xPercent: 101, opacity: 0, duration: 0.5 }, 0.4)
          .fromTo(
            '[data-demo-text]',
            { filter: 'blur(8px)' },
            { filter: 'blur(0px)', duration: 0.5 },
            0.4,
          );
        // The label follows the playhead, so it is right while scrubbing in both directions.
        tl.eventCallback('onUpdate', () => {
          const t = tl.time();
          at(t < 0.2 ? 'S2E3' : t < 0.4 ? 'S2E4' : 'S2E5');
        });
      };

      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => play(true));
      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => play(false));
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set([e3!, e4!], { backgroundColor: jade });
        gsap.set(e5!, { backgroundColor: gold });
        gsap.set('[data-demo-veil]', { display: 'none' });
        gsap.set('[data-demo-badge-locked]', { opacity: 0 });
        gsap.set('[data-demo-badge-safe]', { opacity: 1 });
        at('S2E5');
        return () => at('S2E3');
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      className="grid items-center gap-10 md:grid-cols-2"
      aria-labelledby="veil-title"
    >
      <div>
        <h2 id="veil-title" className="text-3xl sm:text-4xl">
          {vi.home.veilTitle}
        </h2>
        <p className="mt-4 max-w-[56ch] text-ink-muted text-pretty">{vi.home.veilBody}</p>
        <ol className="mt-6 space-y-3">
          {vi.home.veilSteps.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-lantern-soft font-display text-sm font-semibold text-[#0a0a0a]">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <div data-demo className="rounded-md border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between text-sm">
          <span ref={label} className="font-medium">
            {vi.home.veilDemoAt('S2E3')}
          </span>
          <span className="text-ink-muted">Bến Đò Cuối</span>
        </div>
        <div className="mt-3 flex h-2.5 gap-[3px]" aria-hidden>
          {Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              {...(i >= 10 && i < 13 ? { 'data-demo-seg': true } : {})}
              className={
                i < 10
                  ? 'flex-1 rounded-[2px] bg-jade'
                  : i === 10
                    ? 'flex-1 rounded-[2px] bg-lantern-soft'
                    : 'flex-1 rounded-[2px] bg-surface-2'
              }
            />
          ))}
        </div>
        <div className="mt-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-xs font-bold">
            MC
          </span>
          <div>
            <p className="font-semibold">Minh Cày Phim</p>
            <div className="relative h-6">
              <span data-demo-badge-locked className="absolute">
                <MilestoneBadge tone="locked">S2E5</MilestoneBadge>
              </span>
              <span data-demo-badge-safe className="absolute opacity-0">
                <MilestoneBadge tone="safe">S2E5</MilestoneBadge>
              </span>
            </div>
          </div>
        </div>
        <div className="relative mt-4 overflow-hidden rounded-md">
          <p data-demo-text className="leading-relaxed">
            {vi.home.veilDemoReview}
          </p>
          <div
            data-demo-veil
            className="veil absolute inset-0 flex items-center px-4 text-sm font-semibold"
          >
            {vi.spoiler.upTo('S2E5')}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const works = useWorks({ sort: 'popular', pageSize: 12 });
  const trending = useRef<HTMLDivElement>(null);
  useScrollReveal(trending, [works.data]);

  return (
    <div>
      {works.isLoading ? (
        <HeroSkeleton />
      ) : works.data?.items.length ? (
        <Hero works={works.data.items.slice(0, 4)} />
      ) : null}
      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-10 sm:px-6">
        {works.isError ? (
          <ErrorState error={works.error} onRetry={() => works.refetch()} />
        ) : (
          <div ref={trending}>
            <Shelf
              title={vi.home.trending}
              hint={vi.home.trendingHint}
              action={
                <Button variant="link" asChild>
                  <Link to="/kham-pha">{vi.common.seeAll}</Link>
                </Button>
              }
            >
              {works.isLoading
                ? Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="w-[150px] shrink-0 sm:w-[180px]">
                      <WorkCardSkeleton />
                    </div>
                  ))
                : works.data!.items.map((w) => (
                    <WorkCard
                      key={w.id}
                      work={w}
                      reveal="strip"
                      className="w-[150px] shrink-0 sm:w-[180px]"
                    />
                  ))}
            </Shelf>
          </div>
        )}
        <TopRated />
        <NewUnitTickets />
        <AdaptationPairs />
        <VeilDemo />
        {!user && (
          <section className="rounded-md border bg-surface px-6 py-10 sm:px-10">
            <h2 className="text-3xl">{vi.home.joinTitle}</h2>
            <p className="mt-3 max-w-[56ch] text-ink-muted">{vi.home.joinBody}</p>
            <Button asChild size="lg" className="mt-6">
              <Link to="/dang-ky">{vi.home.joinCta}</Link>
            </Button>
          </section>
        )}
      </div>
    </div>
  );
}
