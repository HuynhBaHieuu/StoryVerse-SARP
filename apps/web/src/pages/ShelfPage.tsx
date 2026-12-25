import {
  ArrowLeft,
  BookOpen,
  CheckCheck,
  FolderInput,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  LibraryBig,
  List,
  ListChecks,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/domain/States';
import { ImportDialog } from '@/components/shelf/ImportDialog';
import { useManage } from '@/components/shelf/Manage';
import {
  Bar,
  BookCard,
  Cover,
  GRID,
  Row,
  SeriesCard,
  StatusText,
  type SeriesSummary,
} from '@/components/shelf/parts';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import * as t from '@/i18n/app';
import { lib } from '@/i18n/shelf';
import { useLocal } from '@/lib/local';
import {
  byVolume,
  progressOf,
  readerPath,
  statusOf,
  useCollections,
  useSeriesList,
  useShelf,
  type ShelfBook,
  type ShelfCollection,
  type ShelfSeries,
} from '@/lib/shelf';
import { sizeText } from '@/lib/shelfImport';
import { cn } from '@/lib/utils';

type Tab = keyof typeof lib.tabs;
type Sort = keyof typeof lib.sort;
type View = keyof typeof lib.view;
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

/** Builds the per-series figures every view of the library shows. */
export function summarise(series: ShelfSeries[], books: ShelfBook[]): SeriesSummary[] {
  return series.map((s) => {
    const volumes = books.filter((b) => b.seriesId === s.id).sort(byVolume);
    return {
      series: s,
      volumes,
      cover: s.cover ?? volumes.find((v) => v.cover)?.cover,
      done: volumes.filter((v) => statusOf(v) === 'done').length,
      progress: volumes.length
        ? Math.round(volumes.reduce((a, v) => a + progressOf(v), 0) / volumes.length)
        : 0,
      readAt: Math.max(0, ...volumes.filter((v) => statusOf(v) !== 'new').map((v) => v.updatedAt)),
      addedAt: Math.max(s.createdAt, ...volumes.map((v) => v.createdAt)),
    };
  });
}

function StorageChip() {
  const [usage, setUsage] = useState<string | null>(null);
  const load = () =>
    void navigator.storage
      ?.estimate?.()
      .then((e) => e.quota && setUsage(lib.storage.used(sizeText(e.usage ?? 0), sizeText(e.quota))))
      .catch(() => undefined);
  return (
    <Popover onOpenChange={(o) => o && load()}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-8 items-center gap-2 rounded-full border border-line px-3 text-xs text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <HardDrive className="size-3.5" aria-hidden /> {lib.storage.chip}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <p className="text-sm font-semibold">{lib.storage.title}</p>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-sm text-ink-muted">
          {lib.storage.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        {usage && <p className="mt-3 border-t border-line pt-3 text-xs text-ink-faint">{usage}</p>}
      </PopoverContent>
    </Popover>
  );
}

function ContinueCard({ book, series }: { book: ShelfBook; series?: ShelfSeries }) {
  const pct = progressOf(book);
  return (
    <li className="group/c w-[min(78vw,320px)] shrink-0 snap-start">
      <Link
        to={readerPath(book)}
        className="flex h-full gap-3.5 rounded-2xl border border-line bg-white/[0.035] p-3 transition-colors duration-200 hover:border-line-strong hover:bg-white/[0.06]"
      >
        <div className="w-[72px] shrink-0">
          <Cover blob={book.cover} title="" lift={false} className="rounded-md" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col py-0.5">
          <p className="line-clamp-2 text-sm font-semibold leading-snug">
            {series?.title ?? book.title}
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {[series && (book.volume || book.title), book.place].filter(Boolean).join(' · ') ||
              book.author}
          </p>
          <div className="mt-auto pt-3">
            <div className="flex items-center gap-2.5">
              <Bar value={pct} className="flex-1" />
              <span className="text-[11px] tabular-nums text-ink-muted">{lib.percent(pct)}</span>
            </div>
            <span className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
              <BookOpen className="size-3.5" aria-hidden /> {lib.continue}
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}

function Heading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 mt-10 flex items-center justify-between gap-3 first:mt-6">
      <h2 className="font-display text-lg font-semibold">{children}</h2>
      {action}
    </div>
  );
}

export default function ShelfPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') ?? 'all') as Tab;
  const openId = params.get('bst');
  const importing = params.get('nhap') === '1';
  const set = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    setParams(p, { replace: true });
  };

  const booksQ = useShelf();
  const seriesQ = useSeriesList();
  const collectionsQ = useCollections();
  const books = useMemo(() => booksQ.data ?? [], [booksQ.data]);
  const series = useMemo(() => seriesQ.data ?? [], [seriesQ.data]);
  const collections = useMemo(() => collectionsQ.data ?? [], [collectionsQ.data]);
  const manage = useManage({ books, series, collections });

  const [sort, setSort] = useLocal<Sort>('sv-shelf-sort', 'recent');
  const [view, setView] = useLocal<View>('sv-shelf-view', 'grid');
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [doomed, setDoomed] = useState<ShelfCollection | null>(null);
  useEffect(() => setPicked(null), [tab, openId]);

  const data = useMemo(() => {
    const known = new Set(series.map((s) => s.id));
    const needle = fold(q.trim());
    const hit = (...texts: (string | undefined)[]) =>
      !needle || texts.some((x) => x && fold(x).includes(needle));
    const order = <T,>(
      list: T[],
      title: (x: T) => string,
      read: (x: T) => number,
      added: (x: T) => number,
    ) =>
      [...list].sort((a, b) =>
        sort === 'title'
          ? title(a).localeCompare(title(b), 'vi', { numeric: true })
          : sort === 'added'
            ? added(b) - added(a)
            : read(b) - read(a) || added(b) - added(a),
      );
    const summaries = order(
      summarise(series, books).filter((s) =>
        hit(s.series.title, s.series.author, ...s.volumes.map((v) => v.title)),
      ),
      (s) => s.series.title,
      (s) => s.readAt,
      (s) => s.addedAt,
    );
    // A book whose series record is gone is still a book: show it as standalone.
    const loose = order(
      books.filter((b) => (!b.seriesId || !known.has(b.seriesId)) && hit(b.title, b.author)),
      (b) => b.title,
      (b) => (statusOf(b) === 'new' ? 0 : b.updatedAt),
      (b) => b.createdAt,
    );
    const resume: ShelfBook[] = [];
    const seen = new Set<string>();
    for (const b of books) {
      if (statusOf(b) !== 'reading') continue;
      const key = b.seriesId && known.has(b.seriesId) ? b.seriesId : b.id;
      if (!seen.has(key)) resume.push(b);
      seen.add(key);
    }
    return { summaries, loose, resume: resume.slice(0, 12) };
  }, [books, series, q, sort]);
  const seriesById = useMemo(() => new Map(series.map((s) => [s.id, s])), [series]);

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const pickedBooks = books.filter((b) => picked?.has(b.id));

  const items = (
    list: { series?: SeriesSummary[]; books?: ShelfBook[] },
    outOf?: ShelfCollection,
  ) => {
    const s = list.series ?? [];
    const b = list.books ?? [];
    if (view === 'list')
      return (
        <ul className="-mx-2">
          {s.map((it) => (
            <Row
              key={it.series.id}
              to={`/tu-sach/bo/${it.series.id}`}
              stacked
              cover={it.cover}
              title={it.series.title}
              sub={[it.series.author, lib.volumes(it.volumes.length)].filter(Boolean).join(' · ')}
              right={it.done ? lib.volumesDone(it.done, it.volumes.length) : null}
              progress={it.progress}
              menu={picked ? undefined : manage.seriesMenu(it.series, { outOf })}
            />
          ))}
          {b.map((book) => (
            <Row
              key={book.id}
              to={readerPath(book)}
              cover={book.cover}
              title={book.title}
              sub={book.author}
              right={<StatusText book={book} />}
              progress={progressOf(book)}
              menu={manage.bookMenu(book, { outOf })}
              selecting={!!picked}
              selected={picked?.has(book.id)}
              onToggle={() => toggle(book.id)}
            />
          ))}
        </ul>
      );
    return (
      <ul className={GRID}>
        {s.map((it) => (
          <SeriesCard
            key={it.series.id}
            item={it}
            menu={picked ? undefined : manage.seriesMenu(it.series, { outOf })}
          />
        ))}
        {b.map((book) => (
          <BookCard
            key={book.id}
            book={book}
            menu={manage.bookMenu(book, { outOf })}
            selecting={!!picked}
            selected={picked?.has(book.id)}
            onToggle={() => toggle(book.id)}
          />
        ))}
      </ul>
    );
  };
  const hint = (text: string, action?: ReactNode) => (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-line px-5 py-6 text-sm text-ink-muted">
      {text}
      {action}
    </div>
  );
  const newSeries = (
    <Button variant="outline" size="sm" onClick={() => manage.createSeries()}>
      <Plus /> {lib.series.create}
    </Button>
  );

  const loading = booksQ.isLoading || seriesQ.isLoading;
  const empty = !loading && !books.length && !series.length;
  const collection = collections.find((c) => c.id === openId);
  const noMatch = !!q.trim() && !data.summaries.length && !data.loose.length;
  const favorites = {
    series: data.summaries.filter((s) => s.series.favorite),
    books: books.filter((b) => b.favorite),
  };

  let body: ReactNode;
  if (loading)
    body = (
      <div className={cn(GRID, 'mt-8')}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton aspect-[2/3] rounded-lg" />
        ))}
      </div>
    );
  else if (empty)
    body = (
      <div className="mt-10">
        <EmptyState
          icon={LibraryBig}
          title={lib.empty.title}
          body={lib.empty.body}
          action={
            <Button onClick={() => set({ nhap: '1' })}>
              <Plus /> {lib.import}
            </Button>
          }
        />
      </div>
    );
  else if (noMatch && tab !== 'collections')
    body = <p className="mt-10 text-sm text-ink-muted">{lib.searchEmpty(q.trim())}</p>;
  else if (tab === 'series')
    body = (
      <>
        <Heading action={newSeries}>{lib.sections.series}</Heading>
        {data.summaries.length ? items({ series: data.summaries }) : hint(lib.empty.series)}
      </>
    );
  else if (tab === 'books')
    body = (
      <>
        <Heading>{lib.sections.books}</Heading>
        {data.loose.length ? items({ books: data.loose }) : hint(lib.empty.books)}
      </>
    );
  else if (tab === 'favorites')
    body = (
      <>
        <Heading>{lib.sections.favorites}</Heading>
        {favorites.series.length || favorites.books.length
          ? items(favorites)
          : hint(lib.empty.favorites)}
      </>
    );
  else if (tab === 'collections' && collection) {
    const inside = {
      series: data.summaries.filter((s) => collection.items.includes(`s:${s.series.id}`)),
      books: books.filter((b) => collection.items.includes(`b:${b.id}`)),
    };
    body = (
      <>
        <button
          type="button"
          onClick={() => set({ bst: null })}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> {lib.collection.back}
        </button>
        <Heading
          action={
            <Button variant="ghost" size="sm" onClick={() => setDoomed(collection)}>
              <Trash2 /> {lib.menu.remove}
            </Button>
          }
        >
          {collection.name}
        </Heading>
        {inside.series.length || inside.books.length
          ? items(inside, collection)
          : hint(lib.empty.collection)}
      </>
    );
  } else if (tab === 'collections')
    body = (
      <>
        <Heading
          action={
            <Button variant="outline" size="sm" onClick={manage.createCollection}>
              <Plus /> {lib.collection.create}
            </Button>
          }
        >
          {lib.tabs.collections}
        </Heading>
        {collections.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 desktop:grid-cols-3">
            {collections.map((c) => {
              const covers = c.items
                .map((i) =>
                  i.startsWith('s:')
                    ? data.summaries.find((s) => s.series.id === i.slice(2))?.cover
                    : books.find((b) => b.id === i.slice(2))?.cover,
                )
                .filter((x): x is Blob => !!x)
                .slice(0, 4);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => set({ bst: c.id })}
                    className="flex w-full items-center gap-4 rounded-2xl border border-line bg-white/[0.035] p-4 text-left transition-colors duration-200 hover:border-line-strong hover:bg-white/[0.06]"
                  >
                    <div className="flex w-28 shrink-0 -space-x-6">
                      {covers.length ? (
                        covers.map((blob, i) => (
                          <div key={i} className="w-12 shrink-0" style={{ zIndex: 4 - i }}>
                            <Cover blob={blob} title="" lift={false} className="rounded-[5px]" />
                          </div>
                        ))
                      ) : (
                        <div className="grid aspect-[2/3] w-12 place-items-center rounded-[5px] bg-white/[0.06]">
                          <FolderPlus className="size-4 text-ink-faint" aria-hidden />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{c.name}</p>
                      <p className="text-xs text-ink-muted">
                        {lib.collection.items(c.items.length)}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          hint(lib.empty.collections)
        )}
      </>
    );
  else
    body = (
      <>
        {data.resume.length > 0 && !q.trim() && (
          <>
            <Heading>{lib.sections.continue}</Heading>
            <ul
              className="-mx-(--gut) flex snap-x gap-3 overflow-x-auto px-(--gut) pb-2 [scrollbar-width:none]"
              data-lenis-prevent
            >
              {data.resume.map((b) => (
                <ContinueCard key={b.id} book={b} series={seriesById.get(b.seriesId ?? '')} />
              ))}
            </ul>
          </>
        )}
        {(data.summaries.length > 0 || !data.loose.length) && (
          <>
            <Heading action={newSeries}>{lib.sections.series}</Heading>
            {data.summaries.length ? items({ series: data.summaries }) : hint(lib.empty.series)}
          </>
        )}
        {data.loose.length > 0 && (
          <>
            <Heading>{lib.sections.books}</Heading>
            {items({ books: data.loose })}
          </>
        )}
      </>
    );

  const tool = 'size-10 shrink-0 rounded-full';
  return (
    <div className="gutter animate-[rise_.35s_var(--ease-out)_both] pb-28 pt-6 tablet:pt-9">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold leading-tight">
            {lib.title}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">{lib.lead}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {!empty && !loading && (
              <p className="text-sm text-ink-muted">{lib.stats(series.length, books.length)}</p>
            )}
            <StorageChip />
          </div>
        </div>
        <div className="flex items-center gap-1">
          {searching ? (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
              <Input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && (setQ(''), setSearching(false))}
                placeholder={lib.search}
                aria-label={lib.search}
                className="h-10 w-[min(60vw,260px)] pl-9 pr-9"
              />
              <button
                type="button"
                onClick={() => (setQ(''), setSearching(false))}
                aria-label={t.common.close}
                className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className={tool}
              onClick={() => setSearching(true)}
              aria-label={lib.search}
            >
              <Search />
            </Button>
          )}
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger aria-label={lib.sortLabel} className="h-10 w-[150px] max-sm:hidden">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(lib.sort) as Sort[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {lib.sort[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="icon"
            className={tool}
            onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
            aria-label={view === 'grid' ? lib.view.list : lib.view.grid}
            title={view === 'grid' ? lib.view.list : lib.view.grid}
          >
            {view === 'grid' ? <List /> : <LayoutGrid />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn(tool, picked && 'bg-white/[0.12] text-ink')}
            onClick={() => setPicked(picked ? null : new Set())}
            aria-pressed={!!picked}
            aria-label={lib.select}
            title={lib.select}
            disabled={!books.length}
          >
            <ListChecks />
          </Button>
          <Button className="ml-1.5" onClick={() => set({ nhap: '1' })}>
            <Plus /> {lib.import}
          </Button>
        </div>
      </header>

      <nav
        aria-label={lib.title}
        className="-mx-(--gut) mt-6 flex gap-1 overflow-x-auto border-b border-line px-(--gut) [scrollbar-width:none]"
      >
        {(Object.keys(lib.tabs) as Tab[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-current={tab === k ? 'page' : undefined}
            onClick={() => set({ tab: k === 'all' ? null : k, bst: null })}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors duration-150',
              tab === k
                ? 'border-ink text-ink'
                : 'border-transparent text-ink-muted hover:text-ink',
            )}
          >
            {lib.tabs[k]}
          </button>
        ))}
      </nav>

      {body}

      {picked && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] z-30 flex justify-center px-3 tablet:bottom-6">
          <div className="flex max-w-full animate-[rise_.2s_var(--ease-out)_both] items-center gap-1 overflow-x-auto rounded-2xl border border-line-strong bg-[#171815]/95 p-1.5 shadow-[0_20px_50px_-10px_rgb(0_0_0)] backdrop-blur-md">
            <p className="shrink-0 px-3 text-sm font-medium tabular-nums">
              {lib.selected(picked.size)}
            </p>
            {(
              [
                [FolderInput, lib.menu.toSeries, () => manage.toSeries([...picked])],
                [
                  FolderPlus,
                  lib.menu.toCollection,
                  () => manage.toCollection([...picked].map((id) => `b:${id}`)),
                ],
                [
                  CheckCheck,
                  lib.menu.markDone,
                  () =>
                    void manage.finish([...picked], true).then(() => toast.success(lib.done.saved)),
                ],
                [
                  Trash2,
                  lib.menu.remove,
                  () => manage.removeBooks(pickedBooks, () => setPicked(null)),
                ],
              ] as const
            ).map(([Icon, label, run]) => (
              <Button
                key={label}
                variant="ghost"
                size="sm"
                className="shrink-0"
                disabled={!picked.size}
                onClick={run}
              >
                <Icon /> <span className="max-sm:sr-only">{label}</span>
              </Button>
            ))}
            <Button size="sm" className="shrink-0" onClick={() => setPicked(null)}>
              {lib.selectDone}
            </Button>
          </div>
        </div>
      )}

      <ImportDialog
        open={importing}
        onOpenChange={(o) => set({ nhap: o ? '1' : null })}
        books={books}
        series={series}
      />
      {manage.dialogs}
      <Dialog open={!!doomed} onOpenChange={(o) => !o && setDoomed(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{doomed && lib.collection.removeTitle(doomed.name)}</DialogTitle>
            <DialogDescription>{lib.collection.removeBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDoomed(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (doomed) await manage.act.removeCollection(doomed.id);
                toast.success(lib.collection.removed);
                setDoomed(null);
                set({ bst: null });
              }}
            >
              <Trash2 /> {lib.menu.remove}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
