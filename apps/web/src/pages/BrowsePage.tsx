import { WORK_SORTS, WORK_TYPES, type WorkSort, type WorkType } from '@storyverse/shared';
import { LayoutGrid, Rows3, Search, SearchX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CONTAINER } from '@/components/layout/AppShell';
import { PILL, Words } from '@/components/layout/Sections';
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
import { Discover } from './Discover';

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

/** Any of these in the URL means the visitor is searching: show results, not the front page. */
const RESULT_PARAMS = ['q', 'type', 'genre', 'year', 'sort', 'page', 'view'];

type Update = (patch: Record<string, string | null>) => void;

/**
 * Laid out like IMDb's front page: a search bar on top, then the Discover sections. Searching or
 * filtering swaps those for the matching works; clearing the filters brings them back.
 */
export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const searching = RESULT_PARAMS.some((k) => params.has(k));

  const [draft, setDraft] = useState(q);
  useEffect(() => setDraft(q), [q]);

  const update: Update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === ALL) next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in patch)) next.delete('page');
    // Widening a filter to "all" keeps the list open; only an emptied search or "clear" closes it.
    if (!('q' in patch) && !RESULT_PARAMS.some((k) => next.has(k))) next.set('sort', 'popular');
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
  const root = useRef<HTMLDivElement>(null);
  useAppear(root);

  return (
    <div ref={root} className={CONTAINER}>
      <header className="flex flex-wrap items-center gap-x-8 gap-y-5 pb-6 pt-8 tablet:pt-10">
        <h1 className="type-h2">
          <Words text={vi.browse.title} mode="appear" />
        </h1>
        <div
          data-appear
          className="flex w-full flex-col gap-2 desktop:w-auto desktop:flex-1 desktop:flex-row"
        >
          <div className="relative min-w-0 desktop:flex-1">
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 desktop:flex">
            <FilterSelect
              label={vi.browse.genre}
              value={params.get('genre') ?? ALL}
              onChange={(v) => update({ genre: v })}
              options={[
                { value: ALL, label: `${vi.browse.genre}: ${vi.browse.all}` },
                ...(genres.data ?? []).map((g) => ({ value: g.slug, label: g.name })),
              ]}
              className="col-span-2 sm:col-span-1 desktop:w-[180px]"
            />
            <FilterSelect
              label={vi.browse.year}
              value={params.get('year') ?? ALL}
              onChange={(v) => update({ year: v })}
              options={[
                { value: ALL, label: `${vi.browse.year}: ${vi.browse.all}` },
                ...YEARS.map((y) => ({ value: String(y), label: String(y) })),
              ]}
              className="desktop:w-[170px]"
            />
            <FilterSelect
              label={vi.browse.sort}
              value={params.get('sort') ?? 'popular'}
              onChange={(v) => update({ sort: v })}
              options={WORK_SORTS.map((s) => ({ value: s, label: vi.browse.sorts[s] }))}
              className="desktop:w-[150px]"
            />
          </div>
        </div>
      </header>
      {searching ? (
        <Results params={params} update={update} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <Discover />
      )}
    </div>
  );
}

function Results({
  params,
  update,
  onClear,
}: {
  params: URLSearchParams;
  update: Update;
  onClear: () => void;
}) {
  const type = params.get('type') ?? ALL;
  const page = Number(params.get('page') ?? 1);
  const view = params.get('view') === 'grid' ? 'grid' : 'rows';
  const works = useWorks({
    q: params.get('q') ?? undefined,
    type: type === ALL ? undefined : (type as WorkType),
    genre: params.get('genre') ?? undefined,
    year: params.has('year') ? Number(params.get('year')) : undefined,
    sort: (params.get('sort') ?? 'popular') as WorkSort,
    page,
    pageSize: 12,
  });
  const results = useRef<HTMLDivElement>(null);
  useScrollReveal(results, [works.data, view]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-4">
        <div
          role="group"
          aria-label={vi.browse.typeFilter}
          className="scrollbar-none -mx-5 flex min-w-0 gap-1.5 overflow-x-auto px-5 tablet:mx-0 tablet:flex-wrap tablet:px-0"
        >
          {[ALL, ...WORK_TYPES].map((t) => (
            <button
              key={t}
              type="button"
              className={PILL}
              aria-pressed={type === t}
              onClick={() => update({ type: t })}
            >
              {t === ALL ? vi.browse.all : vi.workTypes[t as WorkType]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <div className="type-body flex items-center gap-4 text-ink-muted" aria-live="polite">
            <Button variant="link" className="h-auto px-0 text-lg" onClick={onClear}>
              {vi.browse.clearFilters}
            </Button>
            {works.data && <span>{vi.browse.results(works.data.meta.total)}</span>}
          </div>
          <div className="hidden gap-1.5 tablet:flex">
            {(['rows', 'grid'] as const).map((v) => {
              const Icon = v === 'rows' ? Rows3 : LayoutGrid;
              return (
                <button
                  key={v}
                  type="button"
                  className={cn(PILL, 'px-3.5')}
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
            <Button variant="outline" onClick={onClear}>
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
    </>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 border-t border-line pb-16 pt-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
      {children}
    </div>
  );
}
