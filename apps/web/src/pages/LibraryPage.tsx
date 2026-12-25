import { type LibraryItem, type ProgressStatus } from '@storyverse/shared';
import {
  ArrowLeftRight,
  BookOpenCheck,
  Compass,
  Heart,
  LayoutGrid,
  List,
  Plus,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { PosterCard, PosterGrid } from '@/components/media/Cards';
import {
  ProgressEditor,
  ReviewPanel,
  TrackCard,
  TrackRow,
  ratioOf,
  type Tracker,
} from '@/components/track/parts';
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
import { formatNumber } from '@/lib/format';
import { useLocal, useLocalSet } from '@/lib/local';
import { MODE_TYPES, useMode, type Mode } from '@/lib/mode';
import { useCatalog, useLibrary, useTrack } from '@/lib/queries';
import { cn } from '@/lib/utils';

type Tab = 'ALL' | ProgressStatus | 'FAV';
type Sort = keyof typeof t.library.sorts;
type View = 'list' | 'grid';
const TABS: Tab[] = ['ALL', 'IN_PROGRESS', 'WANT', 'COMPLETED', 'DROPPED', 'FAV'];
const PAGE = 60;

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

const SORTS: Record<Sort, (a: LibraryItem, b: LibraryItem) => number> = {
  recent: (a, b) => +new Date(b.progress.updatedAt) - +new Date(a.progress.updatedAt),
  title: (a, b) => a.work.title.localeCompare(b.work.title, 'vi'),
  progress: (a, b) => ratioOf(b) - ratioOf(a),
};

function Skeletons({ view }: { view: View }) {
  if (view === 'grid')
    return (
      <PosterGrid>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="skeleton aspect-[2/3] rounded-lg" />
            <div className="skeleton mt-3 h-4 w-3/4 rounded" />
            <div className="skeleton mt-2 h-3 w-1/2 rounded" />
          </div>
        ))}
      </PosterGrid>
    );
  return (
    <ul aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="flex items-center gap-5 border-b border-line py-3">
          <div className="skeleton aspect-[2/3] w-12 rounded-md tablet:w-14" />
          <div className="flex-1 space-y-2.5">
            <div className="skeleton h-4 w-2/5 rounded" />
            <div className="skeleton h-3 w-3/5 rounded" />
          </div>
          <div className="skeleton h-9 w-12 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

export default function LibraryPage() {
  const { mode, setMode } = useMode();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') ?? 'ALL';
  const tab: Tab = (TABS as string[]).includes(raw) ? (raw as Tab) : 'ALL';
  const [sort, setSort] = useState<Sort>('recent');
  const [type, setType] = useState('ALL');
  const [query, setQuery] = useState('');
  const [view, setView] = useLocal<View>('sv-track-view', 'list');
  const [limit, setLimit] = useState(PAGE);
  const [notes, setNotes] = useLocal<Record<string, string>>('sv-track-notes', {});
  const [busy, setBusy] = useState<string[]>([]);
  const [editing, setEditing] = useState<{ id: string; note?: boolean } | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);

  const library = useLibrary();
  const catalog = useCatalog('popular');
  const fav = useLocalSet('sv-favorites');
  const change = useTrack();
  const other: Mode = mode === 'movie' ? 'book' : 'movie';

  const all = library.data ?? [];
  const mine = all.filter((i) => MODE_TYPES[mode].includes(i.work.type));
  const elsewhere = all.length - mine.length;
  const types = MODE_TYPES[mode].filter((k) => mine.some((i) => i.work.type === k));

  // Favourites are kept apart from status: a work can be both, and need not be tracked at all.
  const loose = (catalog.data ?? []).filter(
    (w) =>
      fav.has(w.id) && MODE_TYPES[mode].includes(w.type) && !mine.some((i) => i.work.id === w.id),
  );
  const inTab = (k: Tab) =>
    k === 'ALL'
      ? mine
      : k === 'FAV'
        ? mine.filter((i) => fav.has(i.work.id))
        : mine.filter((i) => i.progress.status === k);
  const count = (k: Tab) => inTab(k).length + (k === 'FAV' ? loose.length : 0);

  // The order is settled when the list, tab or sorting changes, not on every edit: a row that
  // was just stepped forward stays under the pointer instead of jumping to the top.
  const signature = `${mode}|${sort}|${mine.map((i) => i.work.id).join()}`;
  const [order, setOrder] = useState<{ signature: string; rank: Map<string, number> }>();
  let rank = order?.rank;
  if (order?.signature !== signature) {
    rank = new Map([...mine].sort(SORTS[sort]).map((i, n) => [i.work.id, n]));
    setOrder({ signature, rank });
  }

  const needle = fold(query.trim());
  const matches = inTab(tab)
    .filter((i) => type === 'ALL' || i.work.type === type)
    .filter(
      (i) =>
        !needle ||
        fold(i.work.title).includes(needle) ||
        fold(i.work.originalTitle ?? '').includes(needle),
    )
    .sort((a, b) => (rank?.get(a.work.id) ?? 0) - (rank?.get(b.work.id) ?? 0));
  const shown = matches.slice(0, limit);
  const filtering = !!needle || type !== 'ALL';

  useEffect(() => setLimit(PAGE), [tab, sort, type, needle, mode]);
  useEffect(() => setType('ALL'), [mode]);

  // More rows arrive as the end of the list comes into view; the button is the fallback.
  const tail = useRef<HTMLDivElement>(null);
  const rest = matches.length - shown.length;
  useEffect(() => {
    if (!rest || !tail.current) return;
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setLimit((n) => n + PAGE),
      { rootMargin: '600px' },
    );
    io.observe(tail.current);
    return () => io.disconnect();
  }, [rest, shown.length]);

  const find = (id: string | null | undefined) => mine.find((i) => i.work.id === id) ?? null;
  const ctl: Tracker = {
    mode,
    busy: (id) => busy.includes(id),
    apply: async (item, input) => {
      const id = item.work.id;
      setBusy((b) => [...b, id]);
      try {
        const p = await change.mutateAsync({ workId: id, ...input } as Parameters<
          typeof change.mutateAsync
        >[0]);
        if (p.status === 'COMPLETED' && item.progress.status !== 'COMPLETED')
          toast.success(t.track.finishedAll(item.work.title));
        else if (!('step' in input)) toast.success(t.track.editor.saved);
        return true;
      } catch {
        toast.error(t.track.failed);
        return false;
      } finally {
        setBusy((b) => b.filter((x) => x !== id));
      }
    },
    isFav: fav.has,
    toggleFav: (id) => {
      toast.success(fav.has(id) ? t.track.favOff : t.track.favOn);
      fav.toggle(id);
    },
    note: (id) => notes[id] ?? '',
    edit: (item, note) => setEditing({ id: item.work.id, note }),
    review: (item) => setReviewing(item.work.id),
  };

  const openSearch = () => window.dispatchEvent(new Event('sv:search'));
  const units = mine.reduce((n, i) => n + i.progress.currentOrderIndex, 0);
  const stats: [string, number][] = [
    [t.track.stats.total, mine.length],
    [t.track.stats.active[mode], count('IN_PROGRESS')],
    [t.track.stats.done, count('COMPLETED')],
    ...(units ? [[t.track.stats.units[mode], units] as [string, number]] : []),
  ];
  const emptyKey = filtering ? 'search' : tab;
  const empty = t.track.empty[emptyKey];

  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 animate-[rise_.35s_var(--ease-out)]">
        <div className="min-w-0">
          <h1 className="t-page">{t.library.title}</h1>
          <p className="mt-2 text-ink-muted">{t.track.subtitle[mode]}</p>
        </div>
        <Button onClick={openSearch}>
          <Plus aria-hidden />
          {t.track.add[mode]}
        </Button>
      </header>

      {!library.isLoading && mine.length > 0 && (
        <dl className="mt-6 flex flex-wrap gap-x-9 gap-y-3 animate-[rise_.4s_var(--ease-out)]">
          {stats.map(([label, n]) => (
            <div key={label} className="flex items-baseline gap-2">
              <dd className="text-2xl font-semibold tabular-nums leading-none">
                {formatNumber(n)}
              </dd>
              <dt className="text-[13px] text-ink-muted">{label}</dt>
            </div>
          ))}
        </dl>
      )}

      <div
        role="tablist"
        aria-label={t.library.tabsLabel}
        className="scrollbar-none -mx-(--gut) mt-7 flex gap-1 overflow-x-auto border-b border-line px-(--gut)"
      >
        {TABS.map((key) => {
          const on = tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setParams(key === 'ALL' ? {} : { tab: key }, { replace: true })}
              className={cn(
                'relative inline-flex h-11 shrink-0 items-center gap-2 px-3 text-sm font-semibold transition-colors duration-200 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-center after:rounded-full after:bg-ink after:transition-transform after:duration-200 after:ease-(--ease-out) first:pl-0 first:after:left-0',
                on ? 'text-ink after:scale-x-100' : 'text-ink-muted after:scale-x-0 hover:text-ink',
              )}
            >
              {key === 'FAV' && <Heart className="size-3.5" aria-hidden />}
              {key === 'ALL'
                ? t.library.all
                : key === 'FAV'
                  ? t.library.favorites
                  : t.library.status[mode][key]}
              {!library.isLoading && (
                <span
                  className={cn('text-xs tabular-nums', on ? 'text-ink-muted' : 'text-ink-faint')}
                >
                  {count(key)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56 sm:max-w-xs">
          <span className="sr-only">{t.track.search}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.track.search}
            className="h-10 w-full rounded-lg border border-line-strong bg-transparent pl-9 pr-9 text-sm outline-none transition-colors placeholder:text-ink-faint focus-visible:border-ink [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.track.clear}
              className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-white/8 hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>
        <div className="ml-auto flex min-w-0 items-center gap-2 max-sm:w-full">
          {types.length > 1 && (
            <Select value={type} onValueChange={setType}>
              <SelectTrigger
                aria-label={t.track.type}
                className="h-10 w-[140px] max-sm:w-auto max-sm:min-w-0 max-sm:flex-1"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t.track.allTypes}</SelectItem>
                {types.map((k) => (
                  <SelectItem key={k} value={k}>
                    {vi.workTypes[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger
              aria-label={t.library.sort}
              className="h-10 w-[178px] max-sm:w-auto max-sm:min-w-0 max-sm:flex-1"
            >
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
          <div className="flex shrink-0 rounded-lg border border-line-strong p-0.5">
            {(['list', 'grid'] as const).map((v) => {
              const Icon = v === 'list' ? List : LayoutGrid;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  aria-label={t.track.view[v]}
                  title={t.track.view[v]}
                  onClick={() => setView(v)}
                  className={cn(
                    'grid size-8.5 place-items-center rounded-md transition-colors duration-150',
                    view === v ? 'bg-white/14 text-ink' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <section
        key={`${tab}-${mode}-${view}`}
        className="mt-3 animate-[rise_.3s_var(--ease-out)] motion-reduce:animate-none"
      >
        {library.isError ? (
          <ErrorState error={library.error} onRetry={() => library.refetch()} />
        ) : library.isLoading ? (
          <Skeletons view={view} />
        ) : shown.length ? (
          <>
            {view === 'list' ? (
              <ul>
                {shown.map((i) => (
                  <TrackRow key={i.work.id} item={i} ctl={ctl} />
                ))}
              </ul>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 min-[480px]:grid-cols-3 tablet:grid-cols-4 desktop:grid-cols-5 wide:grid-cols-6">
                {shown.map((i) => (
                  <TrackCard key={i.work.id} item={i} ctl={ctl} />
                ))}
              </ul>
            )}
            {rest > 0 && (
              <div ref={tail} className="flex justify-center pt-6">
                <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>
                  {t.track.more(Math.min(rest, PAGE))}
                </Button>
              </div>
            )}
          </>
        ) : (
          !(tab === 'FAV' && loose.length > 0 && !filtering) && (
            <EmptyState
              icon={filtering ? SearchX : tab === 'FAV' ? Heart : BookOpenCheck}
              title={empty.title}
              body={empty.body}
              className="py-12"
              action={
                filtering ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery('');
                      setType('ALL');
                    }}
                  >
                    {t.track.clear}
                  </Button>
                ) : tab === 'ALL' ? (
                  <Button asChild>
                    <Link to="/trang-chu">
                      <Compass aria-hidden />
                      {t.track.explore[mode]}
                    </Link>
                  </Button>
                ) : undefined
              }
            />
          )
        )}

        {tab === 'FAV' && !filtering && loose.length > 0 && (
          <div className="mt-8">
            <h2 className="t-meta mb-4">{t.track.favUntracked}</h2>
            <PosterGrid>
              {loose.map((w) => (
                <PosterCard key={w.id} work={w} sizes="grid" />
              ))}
            </PosterGrid>
          </div>
        )}
      </section>

      {!library.isLoading && mine.length > 0 && (
        <p className="mt-8 flex items-center gap-2 text-xs text-ink-faint">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
          {t.track.spoiler}
          {tab === 'FAV' && <span>{t.library.favNote}</span>}
        </p>
      )}

      {elsewhere > 0 && (
        <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-muted">
          {t.library.otherMode(elsewhere, t.mode.name[other])}
          <button
            type="button"
            onClick={() => setMode(other)}
            className="inline-flex items-center gap-1.5 rounded-md font-semibold text-ink hover:underline"
          >
            <ArrowLeftRight className="size-4" aria-hidden /> {t.discover.switchMode}
          </button>
        </p>
      )}

      <ProgressEditor
        item={find(editing?.id)}
        ctl={ctl}
        focusNote={editing?.note}
        onClose={() => setEditing(null)}
        onNote={(id, text) => {
          setNotes((all) => {
            const next = { ...all };
            if (text) next[id] = text;
            else delete next[id];
            return next;
          });
          toast.success(t.track.editor.noteSaved);
        }}
      />
      <ReviewPanel item={find(reviewing)} mode={mode} onClose={() => setReviewing(null)} />
    </div>
  );
}
