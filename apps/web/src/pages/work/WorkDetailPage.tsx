import type { WorkDetail } from '@storyverse/shared';
import { FileQuestion } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { WorkBackdrop } from '@/components/domain/Poster';
import { ProgressTracker } from '@/components/domain/ProgressTracker';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { WorkRow } from '@/components/domain/WorkRow';
import { CONTAINER } from '@/components/layout/AppShell';
import { SECTION, SectionHead, Words } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { vi } from '@/i18n/vi';
import { ApiError } from '@/lib/api';
import { gsap, MOTION_OK, useAppear, useGSAP, useScrollReveal } from '@/lib/motion';
import { posterPalette } from '@/lib/poster';
import { useWork, useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { AdaptationTab } from './AdaptationTab';
import { AssistantTab } from './AssistantTab';
import { DiscussionsTab } from './DiscussionsTab';
import { ReviewsTab } from './ReviewsTab';
import { WikiTab } from './WikiTab';

const TABS = [
  ['danh-gia', vi.work.tabs.reviews],
  ['thao-luan', vi.work.tabs.discussions],
  ['chuyen-the', vi.work.tabs.adaptations],
  ['wiki', vi.work.tabs.wiki],
  ['tro-ly', vi.work.tabs.assistant],
] as const;

const DESKTOP = '(min-width: 1200px)';
function useDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP).matches);
  useEffect(() => {
    const m = window.matchMedia(DESKTOP);
    const on = () => setDesktop(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return desktop;
}

/** Draper project hero: title with its colour dot, statement and chips, facts, wide cover. */
function Hero({ work }: { work: WorkDetail }) {
  const p = posterPalette(work.slug);
  const root = useRef<HTMLElement>(null);
  useAppear(root);
  // The cover art drifts slower than the page while it is on screen.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          '[data-cover-art]',
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-cover]',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  const facts: [string, string][] = [
    [vi.browse.type, vi.workTypes[work.type]],
    [vi.work.released, work.releaseYear ? String(work.releaseYear) : '–'],
    [vi.work.units, vi.unitCount(work.units.length, work.type)],
    [
      vi.work.score,
      work.ratingAvg === null
        ? vi.common.noRating
        : `${work.ratingAvg.toFixed(1)}/10, ${vi.work.fromReviews(work.reviewCount)}`,
    ],
  ];
  return (
    <section ref={root} className={cn(CONTAINER, 'pt-[60px] tablet:pt-20 desktop:pt-[150px]')}>
      <h1 className="type-h1">
        <Words text={work.title} mode="appear" />
        <span
          aria-hidden
          data-appear-word
          className="ml-1 inline-block size-[11px] rounded-full tablet:ml-2 tablet:size-4 desktop:size-6"
          style={{ background: p.shape }}
        />
      </h1>
      {work.originalTitle && (
        <p data-appear className="type-body mt-4 text-ink-muted">
          {vi.work.originalTitle}: {work.originalTitle}
        </p>
      )}
      <div data-appear className="mt-8 flex max-w-[780px] flex-col gap-6">
        <p className="type-title text-pretty">{work.description}</p>
        {work.genres.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {work.genres.map((g) => (
              <li key={g.id}>
                <Link
                  to={`/kham-pha?genre=${g.slug}`}
                  className="type-body flex h-9 items-center rounded-full border-[1.5px] border-line px-3.5 transition-colors duration-500 ease-(--ease-draper) hover:border-ink"
                >
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <dl className="mt-14 grid grid-cols-2 gap-6 tablet:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} data-appear className="flex flex-col gap-1 border-t border-line pt-4">
            <dt className="type-body text-ink-muted">{label}</dt>
            <dd className="type-body">{value}</dd>
          </div>
        ))}
      </dl>
      <div
        data-cover
        data-appear="media"
        aria-hidden
        className="relative mt-20 aspect-[4/5] overflow-hidden bg-line tablet:aspect-[2/1]"
      >
        <div data-cover-art className="absolute inset-x-0 -top-[8%] h-[116%] will-change-transform">
          <WorkBackdrop work={work} />
        </div>
      </div>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className={cn(CONTAINER, 'pt-[60px] tablet:pt-20 desktop:pt-[150px]')}>
      <div className="h-24 w-2/3 animate-pulse rounded-full bg-surface-2 desktop:h-36" />
      <div className="mt-8 h-8 w-1/2 animate-pulse rounded-full bg-surface-2" />
      <div className="mt-20 aspect-[4/5] animate-pulse bg-surface-2 tablet:aspect-[2/1]" />
    </div>
  );
}

/** Draper's "More … work": more works of the same type as project rows. */
function MoreWorks({ work }: { work: WorkDetail }) {
  const more = useWorks({ type: work.type, sort: 'popular', pageSize: 4 });
  const ref = useRef<HTMLElement>(null);
  useScrollReveal(ref, [more.data]);
  const items = more.data?.items.filter((w) => w.id !== work.id).slice(0, 3) ?? [];
  if (!more.isLoading && !items.length) return null;
  return (
    <section
      ref={ref}
      aria-labelledby="more-title"
      className="mt-[60px] border-t border-line tablet:mt-20 desktop:mt-[150px]"
    >
      <div className={cn(CONTAINER, SECTION)}>
        <SectionHead
          id="more-title"
          title={vi.work.more(vi.workTypes[work.type])}
          action={
            <Button asChild variant="outline" size="lg">
              <Link to={`/kham-pha?type=${work.type}`}>
                <RollText>{vi.work.moreAll(more.data?.meta.total ?? 0)}</RollText>
                <Arrow />
              </Link>
            </Button>
          }
        />
        <div className="mt-10">
          {items.map((w) => (
            <WorkRow key={w.id} work={w} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function WorkDetailPage() {
  const { slug = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'danh-gia';
  const { data: work, isLoading, isError, error, refetch } = useWork(slug);
  const desktop = useDesktop();
  const body = useRef<HTMLDivElement>(null);

  // The active contents item's line fills as you read through its panel.
  useGSAP(
    () => {
      if (!desktop || !body.current) return; // still loading, or no contents list
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          `[data-toc-line="${tab}"]`,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-panel]',
              start: 'top 70%',
              end: 'bottom 70%',
              scrub: true,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: body, dependencies: [tab, desktop, work?.id], revertOnUpdate: true },
  );

  if (isLoading) return <DetailSkeleton />;
  if (isError && error instanceof ApiError && error.status === 404) {
    return (
      <EmptyState
        className="py-28"
        icon={FileQuestion}
        title={vi.work.notFoundTitle}
        body={vi.work.notFoundBody}
        action={
          <Button asChild>
            <Link to="/kham-pha">{vi.nav.browse}</Link>
          </Button>
        }
      />
    );
  }
  if (isError || !work)
    return <ErrorState className="py-28" error={error} onRetry={() => refetch()} />;

  return (
    <div>
      <Hero work={work} />
      <div
        ref={body}
        className={cn(
          CONTAINER,
          'mt-[60px] tablet:mt-20 desktop:mt-[150px] desktop:grid desktop:grid-cols-[432px_1fr] desktop:items-start desktop:gap-x-16',
        )}
      >
        <Tabs
          value={tab}
          onValueChange={(v) => setParams(v === 'danh-gia' ? {} : { tab: v }, { replace: true })}
          orientation={desktop ? 'vertical' : 'horizontal'}
          className="contents"
        >
          <TabsList
            className={cn(
              'h-auto rounded-none bg-transparent p-0 text-ink',
              desktop
                ? 'sticky top-10 flex flex-col items-stretch'
                : 'scrollbar-none -mx-5 mb-10 flex justify-start gap-1.5 overflow-x-auto px-5 tablet:-mx-10 tablet:px-10',
            )}
          >
            {TABS.map(([value, label], i) =>
              desktop ? (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="group block rounded-none p-0 text-left text-ink-muted shadow-none transition-colors duration-500 ease-(--ease-draper) hover:text-ink data-[state=active]:bg-transparent data-[state=active]:text-ink data-[state=active]:shadow-none"
                >
                  <span className="relative block h-px overflow-hidden bg-line">
                    <span
                      data-toc-line={value}
                      className={cn(
                        'absolute inset-0 origin-left scale-x-0 bg-ink',
                        value !== tab && 'opacity-0',
                      )}
                    />
                  </span>
                  <span className="flex items-end gap-3.5 py-7">
                    <span className="type-body w-7 tabular-nums">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="type-title">{label}</span>
                  </span>
                </TabsTrigger>
              ) : (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-11 shrink-0 rounded-full border-[1.5px] border-line px-5 text-ink shadow-none transition-colors duration-500 ease-(--ease-draper) hover:border-ink data-[state=active]:border-ink data-[state=active]:bg-ink data-[state=active]:text-background data-[state=active]:shadow-none"
                >
                  <span className="type-body">{label}</span>
                </TabsTrigger>
              ),
            )}
          </TabsList>
          <div data-panel className="min-w-0 space-y-14">
            <ProgressTracker work={work} />
            <TabsContent value="danh-gia">
              <ReviewsTab work={work} />
            </TabsContent>
            <TabsContent value="thao-luan">
              <DiscussionsTab slug={work.slug} />
            </TabsContent>
            <TabsContent value="chuyen-the">
              <AdaptationTab slug={work.slug} />
            </TabsContent>
            <TabsContent value="wiki">
              <WikiTab work={work} />
            </TabsContent>
            <TabsContent value="tro-ly">
              <AssistantTab work={work} />
            </TabsContent>
          </div>
        </Tabs>
      </div>
      <MoreWorks work={work} />
    </div>
  );
}
