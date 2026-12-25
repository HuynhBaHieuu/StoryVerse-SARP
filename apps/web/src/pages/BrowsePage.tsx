import { WORK_SORTS, type WorkSort, type WorkSummary, type WorkType } from '@storyverse/shared';
import type { Paginated } from '@storyverse/shared';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { PosterCard, PosterCardSkeleton, PosterGrid } from '@/components/media/Cards';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { api } from '@/lib/api';
import { MODE_TYPES, useMode, type Mode } from '@/lib/mode';
import { useGenres } from '@/lib/queries';
import { cn } from '@/lib/utils';

const ALL = 'all';
const PAGE = 24;
const YEARS = Array.from({ length: 14 }, (_, i) => new Date().getFullYear() - i);
const RATINGS = [9, 8, 7, 6];

interface ServerQuery {
  q?: string;
  type?: WorkType;
  genre?: string;
  year?: number;
  sort: WorkSort;
}

/**
 * The API filters by one type at a time, while a space spans three. So the matching list is read
 * in full (50 per request, every page) and narrowed to the space here; the same list also tells
 * how many matches sit in the other space.
 */
function useMatches(query: ServerQuery) {
  const first = useQuery({
    queryKey: ['works', 'discover', query, 1],
    queryFn: () => api.get<Paginated<WorkSummary>>('/works', { ...query, pageSize: 50, page: 1 }),
    placeholderData: keepPreviousData,
  });
  const pages = first.data?.meta.totalPages ?? 1;
  const rest = useQueries({
    queries: Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      queryKey: ['works', 'discover', query, i + 2],
      queryFn: () =>
        api.get<Paginated<WorkSummary>>('/works', { ...query, pageSize: 50, page: i + 2 }),
    })),
  });
  const items = useMemo(
    () => [...(first.data?.items ?? []), ...rest.flatMap((r) => r.data?.items ?? [])],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [first.data, rest.map((r) => r.dataUpdatedAt).join()],
  );
  return {
    items,
    isLoading: first.isLoading || rest.some((r) => r.isLoading),
    isFetching: first.isFetching,
    isError: first.isError,
    error: first.error,
    refetch: first.refetch,
  };
}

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
      <SelectTrigger
        aria-label={label}
        className={cn('h-10', value !== ALL && 'border-mode/60 bg-mode-soft', className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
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
  const { mode, setMode } = useMode();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const rawType = params.get('type') ?? ALL;
  const genre = params.get('genre') ?? ALL;
  const year = params.get('year') ?? ALL;
  const rating = params.get('rating') ?? ALL;
  const sort = (WORK_SORTS as readonly string[]).includes(params.get('sort') ?? '')
    ? (params.get('sort') as WorkSort)
    : 'popular';
  const [shown, setShown] = useState(PAGE);
  const [sheet, setSheet] = useState(false);

  // A type from the other space (a shared link, a rail's "see all") moves the viewer to that space.
  const linkedType = (Object.keys(MODE_TYPES) as Mode[]).find((m) =>
    MODE_TYPES[m].includes(rawType as WorkType),
  );
  useEffect(() => {
    if (linkedType && linkedType !== mode) setMode(linkedType);
    // Only when the link changes: switching space by hand afterwards drops the type instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawType]);
  const type = MODE_TYPES[mode].includes(rawType as WorkType) ? (rawType as WorkType) : ALL;

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === ALL) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
    setShown(PAGE);
  };

  const [draft, setDraft] = useState(q);
  useEffect(() => setDraft(q), [q]);
  useEffect(() => {
    if (draft === q) return;
    const id = setTimeout(() => update({ q: draft.trim() || null }), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  useEffect(() => setShown(PAGE), [mode]);

  const genres = useGenres();
  const matches = useMatches({
    q: q || undefined,
    type: type === ALL ? undefined : type,
    genre: genre === ALL ? undefined : genre,
    year: year === ALL ? undefined : Number(year),
    sort,
  });
  const min = rating === ALL ? 0 : Number(rating);
  const passes = (w: WorkSummary) => !min || (w.ratingAvg !== null && w.ratingAvg >= min);
  const results = matches.items.filter((w) => MODE_TYPES[mode].includes(w.type) && passes(w));
  const elsewhere = matches.items.filter(
    (w) => !MODE_TYPES[mode].includes(w.type) && passes(w),
  ).length;
  const other: Mode = mode === 'movie' ? 'book' : 'movie';

  const genreName = genres.data?.find((g) => g.slug === genre)?.name ?? genre;
  const chips: { key: string; label: string }[] = [
    q && { key: 'q', label: t.discover.query(q) },
    genre !== ALL && { key: 'genre', label: genreName },
    year !== ALL && { key: 'year', label: year },
    rating !== ALL && { key: 'rating', label: t.discover.ratingFrom(Number(rating)) },
  ].filter(Boolean) as { key: string; label: string }[];
  const clear = () => {
    setDraft('');
    update({ q: null, genre: null, year: null, rating: null });
  };

  const selects = (
    <>
      <FilterSelect
        label={t.discover.genre}
        value={genre}
        onChange={(v) => update({ genre: v })}
        options={[
          { value: ALL, label: t.discover.anyGenre },
          ...(genres.data ?? []).map((g) => ({ value: g.slug, label: g.name })),
        ]}
      />
      <FilterSelect
        label={t.discover.year}
        value={year}
        onChange={(v) => update({ year: v })}
        options={[
          { value: ALL, label: t.discover.anyYear },
          ...YEARS.map((y) => ({ value: String(y), label: String(y) })),
        ]}
      />
      <FilterSelect
        label={t.discover.rating}
        value={rating}
        onChange={(v) => update({ rating: v })}
        options={[
          { value: ALL, label: t.discover.anyRating },
          ...RATINGS.map((r) => ({ value: String(r), label: t.discover.ratingFrom(r) })),
        ]}
      />
    </>
  );
  const sortSelect = (
    <Select value={sort} onValueChange={(v) => update({ sort: v === 'popular' ? null : v })}>
      <SelectTrigger aria-label={t.discover.sort} className="h-10">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {WORK_SORTS.map((s) => (
          <SelectItem key={s} value={s}>
            {vi.browse.sorts[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header className="max-w-2xl">
        <h1 className="t-page">{t.discover.title}</h1>
        <p className="mt-2 text-ink-muted">{t.discover.lead[mode]}</p>
      </header>

      {/* Category tabs of the active space. */}
      <div
        role="tablist"
        aria-label={t.discover.categories}
        className="scrollbar-none -mx-4 mt-7 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        {[ALL, ...MODE_TYPES[mode]].map((v) => {
          const on = type === v;
          return (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => update({ type: v })}
              className={cn(
                'h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-[background-color,border-color,color] duration-200',
                on
                  ? 'border-transparent bg-ink text-[#120e20]'
                  : 'border-line-strong bg-[#17122a]/85 text-ink-muted backdrop-blur-md hover:border-lantern/50 hover:text-ink',
              )}
            >
              {v === ALL ? t.discover.all : vi.workTypes[v as WorkType]}
            </button>
          );
        })}
      </div>

      {/* Filter bar: inline from tablet up, a drawer on phones. */}
      <div className="sticky top-16 z-30 -mx-4 mt-4 border-y border-transparent bg-[#0c0a17]/0 px-4 py-3 backdrop-blur-0 transition-colors sm:mx-0 sm:px-0 [@supports(animation-timeline:scroll())]:bg-transparent">
        <div className="glass flex items-center gap-2 rounded-2xl p-2">
          <div className="relative min-w-0 flex-1 tablet:max-w-[320px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
              aria-hidden
            />
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.discover.searchPlaceholder[mode]}
              aria-label={t.discover.search}
              className="h-10 border-transparent bg-white/[0.06] pl-10"
              data-testid="browse-search"
            />
          </div>
          <div className="hidden min-w-0 flex-1 grid-cols-3 gap-2 tablet:grid">{selects}</div>
          <div className="hidden w-[150px] shrink-0 tablet:block">{sortSelect}</div>
          <Button
            variant="outline"
            className="shrink-0 tablet:hidden"
            onClick={() => setSheet(true)}
          >
            <SlidersHorizontal />
            {chips.length ? t.discover.filtersActive(chips.length) : t.discover.filters}
          </Button>
        </div>
      </div>

      <div className="mt-3 flex min-h-8 flex-wrap items-center gap-2">
        <p className="mr-1 text-sm font-medium tabular-nums text-ink-muted" aria-live="polite">
          {matches.isLoading ? t.common.loading : t.discover.results(results.length)}
        </p>
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              if (c.key === 'q') setDraft('');
              update({ [c.key]: null });
            }}
            aria-label={t.discover.remove(c.label)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-mode/40 bg-mode-soft pl-3 pr-2 text-[13px] font-medium animate-[rise_.25s_var(--ease-out)] hover:border-mode"
          >
            {c.label}
            <X className="size-3.5 text-ink-muted" aria-hidden />
          </button>
        ))}
        {chips.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="rounded-md px-1.5 text-[13px] font-medium text-lantern-soft hover:underline"
          >
            {t.discover.clear}
          </button>
        )}
      </div>

      <section className="mt-6" aria-label={t.discover.title} aria-busy={matches.isFetching}>
        {matches.isError ? (
          <ErrorState error={matches.error} onRetry={() => matches.refetch()} />
        ) : matches.isLoading ? (
          <PosterGrid>
            {Array.from({ length: 12 }, (_, i) => (
              <PosterCardSkeleton key={i} sizes="grid" />
            ))}
          </PosterGrid>
        ) : results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={t.discover.emptyTitle}
            body={t.discover.emptyBody}
            action={
              chips.length > 0 && (
                <Button variant="outline" onClick={clear}>
                  {t.discover.clear}
                </Button>
              )
            }
          />
        ) : (
          <>
            <PosterGrid
              className={cn('transition-opacity duration-200', matches.isFetching && 'opacity-60')}
            >
              {results.slice(0, shown).map((w) => (
                <PosterCard key={w.id} work={w} sizes="grid" />
              ))}
            </PosterGrid>
            {results.length > shown && (
              <div className="mt-10 flex justify-center">
                <Button variant="outline" size="lg" onClick={() => setShown((n) => n + PAGE)}>
                  {t.discover.more}
                </Button>
              </div>
            )}
          </>
        )}
        {!matches.isLoading && elsewhere > 0 && (chips.length > 0 || results.length === 0) && (
          <p className="panel mx-auto mt-8 flex max-w-xl flex-wrap items-center justify-center gap-x-3 gap-y-2 px-5 py-3 text-sm text-ink-muted">
            {t.discover.otherMode(elsewhere, t.mode.name[other])}
            <button
              type="button"
              onClick={() => setMode(other)}
              className="inline-flex items-center gap-1.5 rounded-md font-semibold text-lantern-soft hover:underline"
            >
              <ArrowLeftRight className="size-4" aria-hidden /> {t.discover.switchMode}
            </button>
          </p>
        )}
      </section>

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl border-t pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          data-lenis-prevent
        >
          <SheetTitle>{t.discover.filtersTitle}</SheetTitle>
          <SheetDescription>{t.discover.filtersLead}</SheetDescription>
          <div className="mt-5 grid gap-3">
            {selects}
            {sortSelect}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={clear} disabled={!chips.length}>
              {t.discover.clear}
            </Button>
            <Button onClick={() => setSheet(false)}>{t.discover.apply(results.length)}</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
