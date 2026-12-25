import { PROGRESS_STATUSES, type LibraryItem, type ProgressStatus } from '@storyverse/shared';
import {
  ArrowLeftRight,
  BookMarked,
  FolderHeart,
  Heart,
  Library as LibraryIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Poster } from '@/components/domain/Poster';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { PosterCard, PosterCardSkeleton, PosterGrid, workHref } from '@/components/media/Cards';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useLocalSet } from '@/lib/local';
import { MODE_TYPES, useMode, type Mode } from '@/lib/mode';
import { useCatalog, useLibrary } from '@/lib/queries';
import { cn } from '@/lib/utils';

type Tab = 'ALL' | ProgressStatus | 'FAV' | 'COLLECTIONS';
type Sort = keyof typeof t.library.sorts;

function LibraryCard({ item, mode }: { item: LibraryItem; mode: Mode }) {
  const { work, progress } = item;
  const ratio = progress.totalUnits ? progress.currentOrderIndex / progress.totalUnits : 0;
  const done = progress.status === 'COMPLETED';
  return (
    <Link to={workHref(work)} className="group/card block rounded-xl outline-offset-4">
      <div className="card-lift relative overflow-hidden rounded-xl bg-surface">
        <Poster
          work={work}
          className="w-full transition-transform duration-500 ease-(--ease-out) group-hover/card:scale-[1.05]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#060606]/95 via-[#060606]/10 to-transparent" />
        <span
          className={cn(
            'absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md',
            done ? 'bg-jade/25 text-jade' : 'bg-[#0b0b0a]/70 text-ink',
          )}
        >
          {t.library.status[mode][progress.status]}
        </span>
        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="flex items-baseline justify-between gap-2 text-xs">
            <span className="truncate font-medium text-lantern-soft">
              {done ? t.library.done : (progress.currentLabel ?? vi.progress.notStarted)}
            </span>
            <span className="shrink-0 tabular-nums text-ink-muted">
              {t.card.progress(progress.currentOrderIndex, progress.totalUnits)}
            </span>
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full origin-left rounded-full bg-linear-to-r from-lantern-soft to-mode animate-[bar-fill_.9s_var(--ease-out)_both]"
              style={{ width: `${Math.round((done ? 1 : ratio) * 100)}%` }}
            />
          </div>
        </div>
      </div>
      <h3 className="t-card mt-2.5 line-clamp-1 transition-colors group-hover/card:text-lantern-soft">
        {work.title}
      </h3>
      <p className="truncate text-[13px] text-ink-muted">
        {vi.workTypes[work.type]} · {t.library.updated(timeAgo(progress.updatedAt))}
      </p>
    </Link>
  );
}

export default function LibraryPage() {
  const { mode, setMode } = useMode();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') ?? 'ALL';
  const tab: Tab = (['ALL', ...PROGRESS_STATUSES, 'FAV', 'COLLECTIONS'] as string[]).includes(raw)
    ? (raw as Tab)
    : 'ALL';
  const [sort, setSort] = useState<Sort>('recent');
  const library = useLibrary();
  const catalog = useCatalog('popular');
  const fav = useLocalSet('sv-favorites');
  const other: Mode = mode === 'movie' ? 'book' : 'movie';

  const all = library.data ?? [];
  const mine = all.filter((i) => MODE_TYPES[mode].includes(i.work.type));
  const elsewhere = all.length - mine.length;
  const favorites = (catalog.data ?? []).filter(
    (w) => fav.has(w.id) && MODE_TYPES[mode].includes(w.type),
  );
  const count = (k: Tab) =>
    k === 'ALL'
      ? mine.length
      : k === 'FAV'
        ? favorites.length
        : mine.filter((i) => i.progress.status === k).length;

  const tabs: { key: Tab; label: string; icon?: typeof Heart }[] = [
    { key: 'ALL', label: t.library.all },
    ...PROGRESS_STATUSES.map((s) => ({ key: s as Tab, label: t.library.status[mode][s] })),
    { key: 'FAV', label: t.library.favorites, icon: Heart },
    ...(mode === 'book'
      ? [{ key: 'COLLECTIONS' as Tab, label: t.library.collections, icon: FolderHeart }]
      : []),
  ];
  const shown = [...(tab === 'ALL' ? mine : mine.filter((i) => i.progress.status === tab))].sort(
    (a, b) =>
      sort === 'title'
        ? a.work.title.localeCompare(b.work.title, 'vi')
        : sort === 'progress'
          ? b.progress.currentOrderIndex / (b.progress.totalUnits || 1) -
            a.progress.currentOrderIndex / (a.progress.totalUnits || 1)
          : +new Date(b.progress.updatedAt) - +new Date(a.progress.updatedAt),
  );

  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="t-page">{t.library.title}</h1>
          <p className="mt-2 text-ink-muted">{t.library.lead[mode]}</p>
        </div>
        {mode === 'book' && (
          <Button asChild variant="outline">
            <Link to="/tu-sach">
              <BookMarked /> {t.library.imported}
            </Link>
          </Button>
        )}
      </header>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={t.library.tabsLabel}
          className="scrollbar-none -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          {tabs.map(({ key, label, icon: Icon }) => {
            const on = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setParams(key === 'ALL' ? {} : { tab: key }, { replace: true })}
                className={cn(
                  'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-200',
                  on
                    ? 'border-transparent bg-ink text-[#111110]'
                    : 'border-line-strong bg-[#171815]/85 text-ink-muted backdrop-blur-md hover:border-lantern/50 hover:text-ink',
                )}
              >
                {Icon && <Icon className="size-4" aria-hidden />}
                {label}
                {key !== 'COLLECTIONS' && !library.isLoading && (
                  <span
                    className={cn(
                      'text-xs tabular-nums',
                      on ? 'text-[#111110]/60' : 'text-ink-faint',
                    )}
                  >
                    {count(key)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {tab !== 'FAV' && tab !== 'COLLECTIONS' && (
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger aria-label={t.library.sort} className="h-10 w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(t.library.sorts) as Sort[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {t.library.sorts[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <section key={`${tab}-${mode}`} className="mt-8 animate-[rise_.35s_var(--ease-out)]">
        {tab === 'COLLECTIONS' ? (
          <div className="panel">
            <EmptyState
              icon={FolderHeart}
              title={t.library.collectionsTitle}
              body={t.library.collectionsBody}
            />
          </div>
        ) : tab === 'FAV' ? (
          <>
            <p className="t-meta mb-5">{t.library.favNote}</p>
            {catalog.isLoading ? (
              <PosterGrid>
                {Array.from({ length: 6 }, (_, i) => (
                  <PosterCardSkeleton key={i} sizes="grid" />
                ))}
              </PosterGrid>
            ) : favorites.length ? (
              <PosterGrid>
                {favorites.map((w) => (
                  <PosterCard key={w.id} work={w} sizes="grid" />
                ))}
              </PosterGrid>
            ) : (
              <div className="panel">
                <EmptyState
                  icon={Heart}
                  title={t.library.favEmptyTitle}
                  body={t.library.favEmptyBody}
                />
              </div>
            )}
          </>
        ) : library.isError ? (
          <ErrorState error={library.error} onRetry={() => library.refetch()} />
        ) : library.isLoading ? (
          <PosterGrid>
            {Array.from({ length: 6 }, (_, i) => (
              <PosterCardSkeleton key={i} sizes="grid" />
            ))}
          </PosterGrid>
        ) : shown.length ? (
          <PosterGrid>
            {shown.map((i) => (
              <LibraryCard key={i.work.id} item={i} mode={mode} />
            ))}
          </PosterGrid>
        ) : (
          <div className="panel">
            <EmptyState
              icon={LibraryIcon}
              title={t.library.emptyTitle}
              body={t.library.emptyBody}
              action={
                <Button asChild>
                  <Link to="/trang-chu">{t.library.emptyCta}</Link>
                </Button>
              }
            />
          </div>
        )}
      </section>

      {elsewhere > 0 && (
        <p className="panel mx-auto mt-10 flex max-w-xl flex-wrap items-center justify-center gap-x-3 gap-y-2 px-5 py-3 text-sm text-ink-muted">
          {t.library.otherMode(elsewhere, t.mode.name[other])}
          <button
            type="button"
            onClick={() => setMode(other)}
            className="inline-flex items-center gap-1.5 rounded-md font-semibold text-lantern-soft hover:underline"
          >
            <ArrowLeftRight className="size-4" aria-hidden /> {t.discover.switchMode}
          </button>
        </p>
      )}
    </div>
  );
}
