import { WORK_SORTS, WORK_TYPES, type WorkSort, type WorkType } from '@storyverse/shared';
import { LayoutGrid, Rows3, Search, SearchX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CONTAINER } from '@/components/layout/AppShell';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { WorkCard, WorkCardSkeleton } from '@/components/domain/WorkCard';
import { WorkRow, WorkRowSkeleton } from '@/components/domain/WorkRow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { vi } from '@/i18n/vi';
import { useAppear, useScrollReveal } from '@/lib/motion';
import { useGenres, useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

const ALL = 'all';
const YEARS = Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - i);

function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Pill used by the type filter and the view switch (Draper's filter bar). */
const pill =
  'type-body inline-flex h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] border-line px-5 transition-colors duration-500 ease-(--ease-draper) hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-background';

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const type = params.get('type') ?? ALL;
  const genre = params.get('genre') ?? ALL;
  const year = params.get('year') ?? ALL;
  const sort = (params.get('sort') ?? 'popular') as WorkSort;
  const page = Number(params.get('page') ?? 1);
  const view = params.get('view') === 'grid' ? 'grid' : 'rows';

  const [draft, setDraft] = useState(q);
  useEffect(() => setDraft(q), [q]);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === ALL) next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  // Debounced search as you type.
  useEffect(() => {
    if (draft === q) return;
    const id = setTimeout(() => update({ q: draft.trim() || null }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const genres = useGenres();
  const works = useWorks({
    q: q || undefined,
    type: type === ALL ? undefined : (type as WorkType),
    genre: genre === ALL ? undefined : genre,
    year: year === ALL ? undefined : Number(year),
    sort,
    page,
    pageSize: 12,
  });
  const hasFilters = q || type !== ALL || genre !== ALL || year !== ALL;
  const intro = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  useAppear(intro);
  useScrollReveal(results, [works.data, view]);

  return (
    <div ref={intro} className={CONTAINER}>
      <header className="flex flex-col gap-6 pb-10 pt-[60px] tablet:gap-8 tablet:pb-20 tablet:pt-20 desktop:pt-[150px]">
        <h1 className="type-h1">
          {vi.browse.title.split(' ').map((w) => (
            <span key={w} data-appear-word className="mr-[0.2em] inline-block last:mr-0">
              {w}
            </span>
          ))}
        </h1>
        <p data-appear className="type-title max-w-[780px] text-ink-muted">
          {vi.browse.lead} <span className="text-ink">{vi.browse.leadStrong}</span>
        </p>
      </header>

      <div data-appear className="flex flex-col gap-2 pb-6 tablet:flex-row tablet:items-center">
        <div className="relative tablet:w-[min(100%,380px)]">
          <Search
            className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <Input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && update({ q: draft.trim() || null })}
            placeholder={vi.nav.searchPlaceholder}
            aria-label={vi.browse.searchLabel}
            className="pl-11"
            data-testid="browse-search"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 tablet:flex">
          <FilterSelect
            label={vi.browse.genre}
            value={genre}
            onChange={(v) => update({ genre: v })}
            options={[
              { value: ALL, label: `${vi.browse.genre}: ${vi.browse.all}` },
              ...(genres.data ?? []).map((g) => ({ value: g.slug, label: g.name })),
            ]}
            className="col-span-2 sm:col-span-1 tablet:w-[200px]"
          />
          <FilterSelect
            label={vi.browse.year}
            value={year}
            onChange={(v) => update({ year: v })}
            options={[
              { value: ALL, label: `${vi.browse.year}: ${vi.browse.all}` },
              ...YEARS.map((y) => ({ value: String(y), label: String(y) })),
            ]}
            className="tablet:w-[170px]"
          />
          <FilterSelect
            label={vi.browse.sort}
            value={sort}
            onChange={(v) => update({ sort: v === 'popular' ? null : v })}
            options={WORK_SORTS.map((s) => ({ value: s, label: vi.browse.sorts[s] }))}
            className="tablet:w-[160px]"
          />
        </div>
        <div className="hidden gap-1.5 tablet:ml-auto tablet:flex">
          {(['rows', 'grid'] as const).map((v) => {
            const Icon = v === 'rows' ? Rows3 : LayoutGrid;
            return (
              <button
                key={v}
                type="button"
                className={cn(pill, 'px-3.5')}
                aria-pressed={view === v}
                aria-label={v === 'rows' ? vi.browse.listView : vi.browse.gridView}
                onClick={() => update({ view: v === 'grid' ? v : null })}
              >
                <Icon className="size-5" aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-4">
        <div
          data-appear
          role="group"
          aria-label={vi.browse.typeFilter}
          className="scrollbar-none -mx-5 flex min-w-0 gap-1.5 overflow-x-auto px-5 tablet:mx-0 tablet:flex-wrap tablet:px-0"
        >
          {[ALL, ...WORK_TYPES].map((t) => (
            <button
              key={t}
              type="button"
              className={pill}
              aria-pressed={type === t}
              onClick={() => update({ type: t })}
            >
              {t === ALL ? vi.browse.all : vi.workTypes[t as WorkType]}
            </button>
          ))}
        </div>
        <div
          data-appear
          className="type-body flex items-center gap-4 text-ink-muted"
          aria-live="polite"
        >
          {hasFilters && (
            <Button
              variant="link"
              className="h-auto px-0 text-lg"
              onClick={() => setParams({}, { replace: true })}
            >
              {vi.browse.clearFilters}
            </Button>
          )}
          {works.data && <span>{vi.browse.results(works.data.meta.total)}</span>}
        </div>
      </div>

      {works.isError ? (
        <ErrorState error={works.error} onRetry={() => works.refetch()} />
      ) : works.isLoading ? (
        view === 'rows' ? (
          Array.from({ length: 2 }, (_, i) => <WorkRowSkeleton key={i} />)
        ) : (
          <Grid>
            {Array.from({ length: 12 }, (_, i) => (
              <WorkCardSkeleton key={i} />
            ))}
          </Grid>
        )
      ) : works.data!.items.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={vi.browse.emptyTitle}
          body={vi.browse.emptyBody}
          action={
            <Button variant="outline" onClick={() => setParams({}, { replace: true })}>
              {vi.browse.clearFilters}
            </Button>
          }
        />
      ) : (
        <div
          ref={results}
          className={cn('transition-opacity', works.isPlaceholderData && 'opacity-60')}
        >
          {view === 'rows' ? (
            works.data!.items.map((w) => <WorkRow key={w.id} work={w} />)
          ) : (
            <Grid>
              {works.data!.items.map((w) => (
                <WorkCard key={w.id} work={w} reveal="up" />
              ))}
            </Grid>
          )}
          {works.data!.meta.totalPages > 1 && (
            <nav
              className="flex items-center justify-center gap-4 border-t border-line pt-8"
              aria-label="Phân trang"
            >
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => update({ page: String(page - 1) })}
              >
                {vi.common.previous}
              </Button>
              <span className="type-body tabular-nums">
                {vi.common.page(page, works.data!.meta.totalPages)}
              </span>
              <Button
                variant="outline"
                disabled={page >= works.data!.meta.totalPages}
                onClick={() => update({ page: String(page + 1) })}
              >
                {vi.common.next}
              </Button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 border-t border-line pb-16 pt-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
      {children}
    </div>
  );
}
