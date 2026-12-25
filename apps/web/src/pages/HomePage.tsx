import type { WorkSummary } from '@storyverse/shared';
import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { WorkCard, WorkCardSkeleton } from '@/components/domain/WorkCard';
import { ErrorState } from '@/components/domain/States';
import { CONTAINER } from '@/components/layout/AppShell';
import { SECTION, SectionHead } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Orbit, type OrbitShapes } from '@/components/ui/orbit';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { gsap, MOTION_OK, useGSAP, useScrollReveal } from '@/lib/motion';
import { workCards } from '@/lib/poster';
import { useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** Draper's home ring settings (docs/research/…/root-8a5edab2/components/orbit.spec.md). */
const RING: OrbitShapes = {
  desktop: { tiltX: -16, tiltZ: -20, bandHeight: 0.35, centerY: 0.44, ringSize: 0.34, inset: 40 },
  tablet: { bandHeight: 0.36, centerY: 0.42, ringSize: 0.4 },
  phone: { bandHeight: 0.46, centerY: 0.4, ringSize: 0.46, inset: 20 },
};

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
          <Link to="/trang-chu" className="inline-flex items-center gap-2.5 rounded-sm">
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
        action={<MoreLink to="/trang-chu" label={vi.common.seeAll} />}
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

export default function HomePage() {
  const showing = useWorks({ type: 'MOVIE', sort: 'newest', pageSize: 12 });
  return (
    <div className="draper">
      {/* The hero sits straight on the nebula; below it a veil of night keeps the lists readable. */}
      <Hero works={showing.isLoading ? null : (showing.data?.items ?? [])} />
      <div className="bg-linear-to-b from-transparent via-[#060606]/80 via-[320px] to-[#060606]/86">
        <NowShowing works={showing} />
      </div>
    </div>
  );
}
