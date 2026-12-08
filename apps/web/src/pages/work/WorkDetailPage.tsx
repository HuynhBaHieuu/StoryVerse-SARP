import type { WorkDetail } from '@storyverse/shared';
import { FileQuestion, MapPin, Star } from 'lucide-react';
import { useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Poster } from '@/components/domain/Poster';
import { ProgressTracker } from '@/components/domain/ProgressTracker';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { vi } from '@/i18n/vi';
import { ApiError } from '@/lib/api';
import { gsap, MOTION_OK, useGSAP } from '@/lib/motion';
import { posterArt, posterPalette } from '@/lib/poster';
import { useWork } from '@/lib/queries';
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

function Header({ work }: { work: WorkDetail }) {
  const p = posterPalette(work.slug);
  const band = useRef<HTMLElement>(null);
  // The backdrop drifts slower than the band as it scrolls away.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.to('[data-band-art]', {
          yPercent: 22,
          ease: 'none',
          scrollTrigger: {
            trigger: band.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: band },
  );
  const progress = work.myProgress;
  const facts = [
    [vi.browse.type, vi.workTypes[work.type]],
    [vi.work.released, work.releaseYear ?? '–'],
    [vi.work.units, vi.unitCount(work.units.length, work.type)],
    ...(work.originalTitle ? [[vi.work.originalTitle, work.originalTitle]] : []),
  ];
  return (
    <section ref={band} className="dark relative isolate overflow-hidden bg-background text-ink">
      <div
        aria-hidden
        data-band-art
        className="grain absolute inset-0 -z-10 opacity-50 will-change-transform"
        style={{ background: posterArt(p, true) }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/85 to-black/40"
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
          <div className="min-w-0">
            <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.1]">{work.title}</h1>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
              <span>{vi.workTypes[work.type]}</span>
              {work.releaseYear && <span>{work.releaseYear}</span>}
              <span>{vi.unitCount(work.units.length, work.type)}</span>
            </p>
          </div>
          <dl className="flex gap-8">
            <div>
              <dt className="text-xs font-semibold text-ink-muted">{vi.work.score}</dt>
              <dd className="mt-1 flex items-center gap-2">
                <Star className="size-7 fill-lantern-soft text-lantern-soft" aria-hidden />
                <span>
                  <span className="text-2xl font-bold tabular-nums">
                    {work.ratingAvg?.toFixed(1) ?? '–'}
                  </span>
                  <span className="text-ink-muted">/10</span>
                  <span className="block text-xs text-ink-muted">
                    {work.ratingAvg === null
                      ? vi.common.noRating
                      : vi.work.fromReviews(work.reviewCount)}
                  </span>
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-muted">{vi.progress.title}</dt>
              <dd className="mt-1 flex items-center gap-2">
                <MapPin className="size-6 text-jade" aria-hidden />
                <span className="text-lg font-semibold">
                  {progress?.currentOrderIndex
                    ? (progress.currentLabel ?? progress.currentOrderIndex)
                    : vi.progress.notStarted}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-[180px_1fr] md:grid-cols-[230px_1fr] md:gap-8">
          <Poster work={work} className="w-36 ring-1 ring-white/10 sm:w-full" />
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap gap-2">
              {work.genres.map((g) => (
                <Link
                  key={g.id}
                  to={`/kham-pha?genre=${g.slug}`}
                  className="rounded-full border border-line px-3 py-1 text-sm transition-colors hover:border-lantern-soft hover:text-lantern"
                >
                  {g.name}
                </Link>
              ))}
            </div>
            <p className="max-w-[68ch] leading-relaxed text-pretty">{work.description}</p>
            <dl className="max-w-xl divide-y divide-line border-y border-line text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex gap-4 py-3">
                  <dt className="w-28 shrink-0 font-semibold">{k}</dt>
                  <dd className="text-ink-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="dark bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="h-12 w-2/3 animate-pulse rounded bg-surface-2" />
        <div className="mt-7 grid gap-6 sm:grid-cols-[180px_1fr] md:grid-cols-[230px_1fr]">
          <div className="aspect-[2/3] w-36 animate-pulse rounded-sm bg-surface sm:w-full" />
          <div className="space-y-4">
            <div className="h-4 w-full animate-pulse rounded bg-surface-2" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-surface-2" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkDetailPage() {
  const { slug = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'danh-gia';
  const { data: work, isLoading, isError, error, refetch } = useWork(slug);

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
      <Header work={work} />
      <div className="mx-auto mt-10 max-w-7xl space-y-10 px-4 sm:px-6">
        <ProgressTracker work={work} />
        <Tabs
          value={tab}
          onValueChange={(v) => setParams(v === 'danh-gia' ? {} : { tab: v }, { replace: true })}
        >
          <TabsList className="scrollbar-none h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-0">
            {TABS.map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="relative shrink-0 rounded-none border-b-2 border-transparent px-4 py-3 text-base font-semibold text-ink-muted data-[state=active]:border-lantern-soft data-[state=active]:bg-transparent data-[state=active]:text-ink data-[state=active]:shadow-none"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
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
        </Tabs>
      </div>
    </div>
  );
}
