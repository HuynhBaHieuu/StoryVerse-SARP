import type { WorkDetail } from '@storyverse/shared';
import { FileQuestion } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Poster } from '@/components/domain/Poster';
import { ProgressTracker } from '@/components/domain/ProgressTracker';
import { RatingStars } from '@/components/domain/RatingStars';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { vi } from '@/i18n/vi';
import { ApiError } from '@/lib/api';
import { posterPalette } from '@/lib/poster';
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
  return (
    <>
      <div
        aria-hidden
        className="grain relative h-56 sm:h-72"
        style={{
          background: `radial-gradient(70% 120% at 80% 0%, ${p.light}88, transparent 65%), linear-gradient(180deg, ${p.deep}, ${p.deep}aa 55%, var(--bg))`,
        }}
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="-mt-36 grid gap-6 sm:-mt-44 md:grid-cols-[240px_1fr] md:gap-10">
          <Poster work={work} className="w-40 ring-1 ring-white/10 sm:w-52 md:w-full" />
          <div className="min-w-0 md:pt-24">
            <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold tracking-[-0.03em]">
              {work.title}
            </h1>
            {work.originalTitle && (
              <p className="mt-1 text-lg text-ink-muted">{work.originalTitle}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {work.genres.map((g) => (
                <Link
                  key={g.id}
                  to={`/kham-pha?genre=${g.slug}`}
                  className="rounded-full border px-3 py-1 text-sm hover:border-lantern hover:text-lantern"
                >
                  {g.name}
                </Link>
              ))}
            </div>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_auto]">
              <p className="max-w-[65ch] leading-relaxed text-pretty">{work.description}</p>
              <div className="flex items-center gap-4 lg:flex-col lg:items-end lg:gap-1">
                <p className="font-display text-5xl font-extrabold tabular-nums leading-none">
                  {work.ratingAvg?.toFixed(1) ?? '–'}
                  <span className="ml-1 text-base font-medium text-ink-muted">/10</span>
                </p>
                <div>
                  <RatingStars value={work.ratingAvg ?? 0} />
                  <p className="text-sm text-ink-muted">
                    {work.ratingAvg === null
                      ? vi.common.noRating
                      : vi.work.fromReviews(work.reviewCount)}
                  </p>
                </div>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-3 gap-4 border-y py-4 text-sm sm:max-w-lg">
              <div>
                <dt className="text-ink-muted">{vi.browse.type}</dt>
                <dd className="font-semibold">{vi.workTypes[work.type]}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">{vi.work.released}</dt>
                <dd className="font-semibold">{work.releaseYear ?? '–'}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">{vi.work.units}</dt>
                <dd className="font-semibold">{vi.unitCount(work.units.length, work.type)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div>
      <div className="h-56 animate-pulse bg-surface-2 sm:h-72" />
      <div className="mx-auto -mt-36 grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-[240px_1fr]">
        <div className="aspect-[2/3] w-40 animate-pulse rounded-sm bg-surface sm:w-52 md:w-full" />
        <div className="space-y-4 md:pt-24">
          <div className="h-12 w-2/3 animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-full animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-surface-2" />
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
                className="relative shrink-0 rounded-none border-b-2 border-transparent px-4 py-3 text-base data-[state=active]:border-lantern data-[state=active]:bg-transparent data-[state=active]:shadow-none"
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
