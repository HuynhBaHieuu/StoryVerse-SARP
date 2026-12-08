import { WORK_SORTS, WORK_TYPES, type WorkSort, type WorkType } from '@storyverse/shared';
import { LayoutGrid, List, SearchX, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Page } from '@/components/layout/AppShell';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { WorkCard, WorkCardSkeleton } from '@/components/domain/WorkCard';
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
import { useScrollReveal } from '@/lib/motion';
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
      <SelectTrigger aria-label={label} className={cn('h-10 w-full sm:w-40', className)}>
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

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const type = params.get('type') ?? ALL;
  const genre = params.get('genre') ?? ALL;
  const year = params.get('year') ?? ALL;
  const sort = (params.get('sort') ?? 'popular') as WorkSort;
  const page = Number(params.get('page') ?? 1);
  const view = params.get('view') === 'list' ? 'list' : 'grid';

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
  const results = useRef<HTMLDivElement>(null);
  useScrollReveal(results, [works.data, view]);

  return (
    <Page>
      <header className="max-w-3xl">
        <h1 className="text-4xl font-semibold sm:text-5xl">{vi.browse.title}</h1>
        <p className="mt-3 text-ink-muted">{vi.browse.subtitle}</p>
      </header>

      <div className="sticky top-16 z-30 -mx-4 mt-8 border-b bg-background/90 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden
            />
            <Input
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && update({ q: draft.trim() || null })}
              placeholder={vi.nav.searchPlaceholder}
              aria-label={vi.browse.searchLabel}
              className="h-10 pl-9"
              data-testid="browse-search"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <FilterSelect
              label={vi.browse.type}
              value={type}
              onChange={(v) => update({ type: v })}
              options={[
                { value: ALL, label: `${vi.browse.type}: ${vi.browse.all}` },
                ...WORK_TYPES.map((t) => ({ value: t, label: vi.workTypes[t] })),
              ]}
            />
            <FilterSelect
              label={vi.browse.genre}
              value={genre}
              onChange={(v) => update({ genre: v })}
              options={[
                { value: ALL, label: `${vi.browse.genre}: ${vi.browse.all}` },
                ...(genres.data ?? []).map((g) => ({ value: g.slug, label: g.name })),
              ]}
            />
            <FilterSelect
              label={vi.browse.year}
              value={year}
              onChange={(v) => update({ year: v })}
              options={[
                { value: ALL, label: `${vi.browse.year}: ${vi.browse.all}` },
                ...YEARS.map((y) => ({ value: String(y), label: String(y) })),
              ]}
              className="sm:w-32"
            />
            <FilterSelect
              label={vi.browse.sort}
              value={sort}
              onChange={(v) => update({ sort: v === 'popular' ? null : v })}
              options={WORK_SORTS.map((s) => ({ value: s, label: vi.browse.sorts[s] }))}
            />
          </div>
          <div
            className="hidden items-center rounded-md border p-0.5 lg:flex"
            role="group"
            aria-label={vi.browse.gridView}
          >
            {(['grid', 'list'] as const).map((v) => {
              const Icon = v === 'grid' ? LayoutGrid : List;
              return (
                <Button
                  key={v}
                  variant="ghost"
                  size="icon"
                  className={cn('size-9', view === v && 'bg-surface-2 text-lantern')}
                  aria-pressed={view === v}
                  aria-label={v === 'grid' ? vi.browse.gridView : vi.browse.listView}
                  onClick={() => update({ view: v === 'grid' ? null : v })}
                >
                  <Icon />
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="mt-6 flex items-center justify-between text-sm text-ink-muted"
        aria-live="polite"
      >
        {works.data && <span>{vi.browse.results(works.data.meta.total)}</span>}
        {hasFilters && (
          <Button variant="link" className="px-0" onClick={() => setParams({}, { replace: true })}>
            {vi.browse.clearFilters}
          </Button>
        )}
      </div>

      {works.isError ? (
        <ErrorState error={works.error} onRetry={() => works.refetch()} />
      ) : works.isLoading ? (
        <Grid view={view}>
          {Array.from({ length: 12 }, (_, i) => (
            <WorkCardSkeleton key={i} layout={view} />
          ))}
        </Grid>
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
        <div ref={results}>
          <Grid view={view} dim={works.isPlaceholderData}>
            {works.data!.items.map((w) => (
              <WorkCard key={w.id} work={w} layout={view} reveal="up" />
            ))}
          </Grid>
          {works.data!.meta.totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Phân trang">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => update({ page: String(page - 1) })}
              >
                {vi.common.previous}
              </Button>
              <span className="text-sm tabular-nums">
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
    </Page>
  );
}

function Grid({
  view,
  dim,
  children,
}: {
  view: 'grid' | 'list';
  dim?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'mt-4 transition-opacity',
        dim && 'opacity-60',
        view === 'grid'
          ? 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6'
          : 'divide-y divide-line/60',
      )}
    >
      {children}
    </div>
  );
}
