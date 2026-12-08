import type { WorkSummary } from '@storyverse/shared';
import { ArrowLeftRight, Plus, Star } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { Poster } from '@/components/domain/Poster';
import { Shelf } from '@/components/domain/Shelf';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { WorkCard, WorkCardSkeleton } from '@/components/domain/WorkCard';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '@/lib/motion';
import { posterPalette } from '@/lib/poster';
import { useAdaptationPairs, useNewUnits, useWorks } from '@/lib/queries';

function Hero({ works }: { works: WorkSummary[] }) {
  const root = useRef<HTMLElement>(null);
  const [featured, ...rest] = works;
  const p = posterPalette(featured!.slug);

  // The one orchestrated load moment: copy rises line by line, the poster stack fans out.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from('[data-hero-bg]', { opacity: 0, scale: 1.08, duration: 1.4 })
          .from('[data-hero-line]', { y: 36, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.1)
          .from(
            '[data-hero-poster]',
            { y: 60, rotate: 0, xPercent: 0, opacity: 0, duration: 1.1, stagger: 0.12 },
            0.25,
          );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative isolate overflow-hidden" aria-label={featured!.title}>
      <div
        data-hero-bg
        aria-hidden
        className="grain absolute inset-0 -z-10"
        style={{
          background: `linear-gradient(180deg, transparent 72%, var(--bg)),
            radial-gradient(90% 70% at 85% 10%, ${p.light}55, transparent 60%),
            radial-gradient(70% 60% at 0% 60%, ${p.deep}, transparent 70%),
            linear-gradient(180deg, ${p.deep} 0%, ${p.deep} 78%, var(--bg) 100%)`,
        }}
      />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-24 md:pt-20">
        <div className="min-w-0 text-white">
          <p data-hero-line className="text-sm font-medium text-white/75">
            {vi.home.heroEyebrow}
          </p>
          <h1
            data-hero-line
            className="mt-4 text-[clamp(2.75rem,8vw,5.75rem)] font-extrabold leading-[1.05] tracking-[-0.035em]"
          >
            {featured!.title}
          </h1>
          <div
            data-hero-line
            className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-white/85"
          >
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur">
              {vi.workTypes[featured!.type]}
            </span>
            <span>{featured!.releaseYear}</span>
            <span>{vi.unitCount(featured!.unitCount, featured!.type)}</span>
            {featured!.ratingAvg !== null && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star
                  className="size-4 fill-[var(--lantern-soft)] text-[var(--lantern-soft)]"
                  aria-hidden
                />
                {featured!.ratingAvg.toFixed(1)}
              </span>
            )}
          </div>
          <p data-hero-line className="mt-5 max-w-[52ch] text-base text-white/80 sm:text-lg">
            {featured!.genres.map((g) => g.name).join(', ')}.{' '}
            {vi.common.reviews(featured!.reviewCount)}, tất cả đều được che theo tiến độ của bạn.
          </p>
          <div data-hero-line className="mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="bg-[var(--lantern-soft)] text-[#121A2B] hover:bg-[var(--lantern-soft)]/90"
            >
              <Link to={`/tac-pham/${featured!.slug}`}>{vi.home.heroCta}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white"
            >
              <Link to={`/tac-pham/${featured!.slug}`}>
                <Plus aria-hidden /> {vi.home.heroTrack}
              </Link>
            </Button>
          </div>
        </div>
        <div
          className="relative mx-auto h-[300px] w-full max-w-[420px] sm:h-[400px] md:h-[460px]"
          aria-hidden
        >
          {[rest[1], rest[0], featured].map((w, i) =>
            w ? (
              <Link
                key={w.slug}
                to={`/tac-pham/${w.slug}`}
                tabIndex={-1}
                data-hero-poster
                className="absolute top-1/2 left-1/2 w-[46%]"
                style={{
                  transform: `translate(${[-95, -10, -52][i]}%, -50%) rotate(${[-9, 8, 0][i]}deg)`,
                  zIndex: i,
                }}
              >
                <Poster work={w} className="ring-1 ring-white/10" />
              </Link>
            ) : null,
          )}
        </div>
      </div>
    </section>
  );
}

function HeroSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pt-20">
      <div className="space-y-4">
        <div className="h-4 w-32 animate-pulse rounded bg-surface-2" />
        <div className="h-20 w-4/5 animate-pulse rounded bg-surface-2" />
        <div className="h-5 w-2/3 animate-pulse rounded bg-surface-2" />
        <div className="h-12 w-72 animate-pulse rounded bg-surface-2" />
      </div>
      <div className="mx-auto aspect-[2/3] w-48 animate-pulse rounded-sm bg-surface-2 md:w-56" />
    </div>
  );
}

function NewUnitTickets() {
  const { data, isLoading, isError, refetch } = useNewUnits();
  if (isError) return <ErrorState error={null} onRetry={() => refetch()} />;
  return (
    <Shelf title={vi.home.newUnits} hint={vi.home.newUnitsHint} action={<MockBadge />}>
      {isLoading
        ? Array.from({ length: 4 }, (_, i) => (
            <div
              key={i}
              className="h-36 w-[300px] shrink-0 animate-pulse rounded-xl bg-surface-2"
            />
          ))
        : data!.map((item) => (
            <Link
              key={item.id}
              to={`/tac-pham/${item.work.slug}`}
              className="group grid w-[300px] shrink-0 grid-cols-[84px_1fr] overflow-hidden rounded-xl border bg-surface transition-colors hover:border-lantern/50"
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
                <p className="mt-1 font-display text-3xl font-extrabold tracking-tight group-hover:text-lantern">
                  {item.unitLabel}
                </p>
                <p className="mt-1 text-sm">{item.note}</p>
                <p className="mt-2 text-xs text-ink-muted">{timeAgo(item.releasedAt)}</p>
              </div>
            </Link>
          ))}
    </Shelf>
  );
}

function AdaptationPairs() {
  const { data, isLoading } = useAdaptationPairs();
  return (
    <section data-reveal className="space-y-5" aria-labelledby="pairs-title">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="pairs-title" className="text-2xl font-bold sm:text-3xl">
            {vi.home.adaptations}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{vi.home.adaptationsHint}</p>
        </div>
        <MockBadge />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {isLoading
          ? Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-xl bg-surface-2" />
            ))
          : data!.map((pair) => (
              <Link
                key={pair.id}
                to={`/tac-pham/${pair.source.slug}?tab=chuyen-the`}
                className="group rounded-xl border bg-surface p-4 transition-colors hover:border-lantern/50"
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

/** Scroll-scrubbed demo: as you "watch" further, the veil over a review clears. */
function VeilDemo() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: '[data-demo]',
              start: 'top 80%',
              end: 'bottom 45%',
              scrub: 0.6,
            },
          })
          .to('[data-demo-seg]', { backgroundColor: 'var(--jade)', stagger: 0.2, duration: 0.2 })
          .to('[data-demo-veil]', { opacity: 0, xPercent: 100, duration: 0.6 }, '>-0.1')
          .fromTo(
            '[data-demo-text]',
            { filter: 'blur(8px)' },
            { filter: 'blur(0px)', duration: 0.6 },
            '<',
          )
          .to('[data-demo-badge-locked]', { opacity: 0, duration: 0.2 }, '<')
          .to('[data-demo-badge-safe]', { opacity: 1, duration: 0.2 }, '<');
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('[data-demo-veil]', { display: 'none' });
        gsap.set('[data-demo-badge-locked]', { opacity: 0 });
        gsap.set('[data-demo-badge-safe]', { opacity: 1 });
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
        <h2 id="veil-title" className="text-3xl font-extrabold sm:text-4xl">
          {vi.home.veilTitle}
        </h2>
        <p className="mt-4 max-w-[56ch] text-ink-muted text-pretty">{vi.home.veilBody}</p>
        <ol className="mt-6 space-y-3">
          {vi.home.veilSteps.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 font-display text-sm font-bold">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <div data-demo className="rounded-xl border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{vi.home.veilDemoProgress}</span>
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
                    ? 'flex-1 rounded-[2px] bg-lantern'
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
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        ScrollTrigger.batch('[data-reveal]', {
          start: 'top 88%',
          once: true,
          onEnter: (els) => gsap.from(els, { y: 28, opacity: 0, duration: 0.7, stagger: 0.1 }),
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [works.isSuccess] },
  );

  return (
    <div ref={root}>
      {works.isLoading ? (
        <HeroSkeleton />
      ) : works.data?.items.length ? (
        <Hero works={works.data.items.slice(0, 3)} />
      ) : null}
      <div className="mx-auto max-w-7xl space-y-20 px-4 pt-6 sm:px-6">
        {works.isError ? (
          <ErrorState error={works.error} onRetry={() => works.refetch()} />
        ) : (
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
                  <WorkCard key={w.id} work={w} className="w-[150px] shrink-0 sm:w-[180px]" />
                ))}
          </Shelf>
        )}
        <div data-reveal>
          <NewUnitTickets />
        </div>
        <AdaptationPairs />
        <VeilDemo />
        {!user && (
          <section data-reveal className="rounded-xl border bg-surface px-6 py-10 sm:px-10">
            <h2 className="text-3xl font-extrabold">{vi.home.joinTitle}</h2>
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
