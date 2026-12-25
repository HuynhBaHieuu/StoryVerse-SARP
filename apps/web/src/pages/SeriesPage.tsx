import {
  ArrowLeft,
  BookOpen,
  CheckCheck,
  FileQuestion,
  FolderInput,
  Heart,
  LayoutGrid,
  List,
  ListChecks,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/domain/States';
import { ImportDialog } from '@/components/shelf/ImportDialog';
import { useManage } from '@/components/shelf/Manage';
import { Bar, BookCard, Cover, GRID, Row, Stack, StatusText } from '@/components/shelf/parts';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { lib } from '@/i18n/shelf';
import { useLocal } from '@/lib/local';
import {
  byVolume,
  progressOf,
  readerPath,
  resumeOf,
  statusOf,
  useCollections,
  useSeriesList,
  useShelf,
  type ShelfBook,
} from '@/lib/shelf';
import { cn } from '@/lib/utils';

const s = lib.series;
type Sort = keyof typeof s.sort;

export default function SeriesPage() {
  const { id = '' } = useParams();
  const booksQ = useShelf();
  const seriesQ = useSeriesList();
  const collectionsQ = useCollections();
  const books = useMemo(() => booksQ.data ?? [], [booksQ.data]);
  const all = useMemo(() => seriesQ.data ?? [], [seriesQ.data]);
  const manage = useManage({ books, series: all, collections: collectionsQ.data ?? [] });
  const [sort, setSort] = useLocal<Sort>(`sv-series-sort`, 'asc');
  const [view, setView] = useLocal<'grid' | 'list'>('sv-series-view', 'grid');
  // The reader links here with ?nhap=1 when the next volume is missing.
  const [params] = useSearchParams();
  const [importing, setImporting] = useState(params.get('nhap') === '1');
  const [picked, setPicked] = useState<Set<string> | null>(null);

  const series = all.find((x) => x.id === id);
  const natural = useMemo(() => books.filter((b) => b.seriesId === id).sort(byVolume), [books, id]);
  const volumes = useMemo(() => {
    const list = [...natural];
    if (sort === 'desc') list.reverse();
    else if (sort === 'read') list.sort((a, b) => b.updatedAt - a.updatedAt);
    else if (sort === 'added') list.sort((a, b) => b.createdAt - a.createdAt);
    else if (sort === 'manual')
      list.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || byVolume(a, b));
    return list;
  }, [natural, sort]);

  if (booksQ.isLoading || seriesQ.isLoading)
    return (
      <div className="gutter pt-9">
        <div className="skeleton h-40 rounded-2xl" />
      </div>
    );
  if (!series)
    return (
      <div className="gutter pt-16">
        <EmptyState
          icon={FileQuestion}
          title={s.notFound}
          body={s.notFoundBody}
          action={
            <Button asChild>
              <Link to="/tu-sach">{s.back}</Link>
            </Button>
          }
        />
      </div>
    );

  const done = natural.filter((v) => statusOf(v) === 'done').length;
  const progress = natural.length
    ? Math.round(natural.reduce((a, v) => a + progressOf(v), 0) / natural.length)
    : 0;
  const resume = resumeOf(natural);
  const cover = series.cover ?? natural.find((v) => v.cover)?.cover;
  const toggle = (bookId: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(bookId)) next.add(bookId);
      return next;
    });

  // Manual order: writing every position keeps the list stable after one move.
  const move = (index: number, by: number) => async () => {
    const next = [...volumes];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    const at = new Map(next.map((v, i) => [v.id, i]));
    await manage.act.edit(
      next.map((v) => v.id),
      (b) => ({ order: at.get(b.id) }),
    );
  };

  // Optional sections ("Arc 1", "Ngoại truyện"): only shown once a volume has one.
  const sectioned = natural.some((v) => v.section);
  const groups: [string, ShelfBook[]][] = [];
  if (sectioned && sort !== 'read' && sort !== 'added') {
    for (const v of volumes) {
      const name = v.section ?? '';
      const group = groups.find((g) => g[0] === name);
      if (group) group[1].push(v);
      else groups.push([name, [v]]);
    }
  } else groups.push(['', volumes]);

  const render = (list: ShelfBook[]) => {
    const common = (v: ShelfBook) => {
      const i = volumes.indexOf(v);
      return {
        menu: manage.bookMenu(v, {
          manual:
            sort === 'manual'
              ? {
                  up: i > 0 ? move(i, -1) : undefined,
                  down: i < volumes.length - 1 ? move(i, 1) : undefined,
                }
              : undefined,
        }),
        selecting: !!picked,
        selected: picked?.has(v.id),
        onToggle: () => toggle(v.id),
      };
    };
    return view === 'list' ? (
      <ul className="-mx-2">
        {list.map((v) => (
          <Row
            key={v.id}
            to={readerPath(v)}
            cover={v.cover}
            title={v.volume || v.title}
            sub={v.volume && v.title !== v.volume ? v.title : undefined}
            right={<StatusText book={v} />}
            progress={progressOf(v)}
            {...common(v)}
          />
        ))}
      </ul>
    ) : (
      <ul className={GRID}>
        {list.map((v) => (
          <BookCard key={v.id} book={v} asVolume {...common(v)} />
        ))}
      </ul>
    );
  };

  const tool = 'size-10 shrink-0 rounded-full';
  const pickedBooks = natural.filter((v) => picked?.has(v.id));
  return (
    <div className="gutter animate-[rise_.35s_var(--ease-out)_both] pb-28 pt-5 tablet:pt-7">
      <Link
        to="/tu-sach"
        className="inline-flex items-center gap-1.5 rounded text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> {s.back}
      </Link>

      <header className="mt-4 flex gap-5 sm:gap-7">
        <div className="w-24 shrink-0 sm:w-32">
          <Stack>
            <Cover blob={cover} title={series.title} author={series.author} lift={false} />
          </Stack>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-end">
          <h1 className="font-display text-[clamp(1.4rem,3vw,2.1rem)] font-semibold leading-tight text-balance">
            {series.title}
            {series.favorite && (
              <Heart
                className="ml-2.5 inline size-5 fill-cinnabar text-cinnabar"
                aria-label={lib.menu.favorite}
              />
            )}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {[
              series.author,
              lib.volumes(natural.length),
              natural.length > 0 && lib.volumesDone(done, natural.length),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {series.description && (
            <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-ink-muted">
              {series.description}
            </p>
          )}
          {natural.length > 0 && (
            <div className="mt-3 flex max-w-xs items-center gap-3">
              <Bar value={progress} className="flex-1" />
              <span className="text-xs tabular-nums text-ink-muted">{s.progress(progress)}</span>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {resume && (
              <Button asChild>
                <Link to={readerPath(resume)}>
                  <BookOpen />
                  {statusOf(resume) === 'reading' ? lib.continue : lib.read}
                  {resume.volume && (
                    <span className="font-normal opacity-70">· {resume.volume}</span>
                  )}
                </Link>
              </Button>
            )}
            <Button variant="outline" onClick={() => setImporting(true)}>
              <Plus /> {lib.menu.addVolumes}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className={tool} aria-label={lib.more}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-52">
                {manage.seriesMenu(series, { detail: true })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {natural.length > 0 && (
        <div className="mt-8 flex items-center justify-between gap-2 border-b border-line pb-3">
          <p className="t-caption">{lib.volumes(natural.length)}</p>
          <div className="flex items-center gap-1">
            <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
              <SelectTrigger aria-label={lib.sortLabel} className="h-10 w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(s.sort) as Sort[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {s.sort[k]}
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
            >
              <ListChecks />
            </Button>
          </div>
        </div>
      )}
      {sort === 'manual' && natural.length > 1 && (
        <p className="mt-3 text-xs text-ink-faint">{s.manualHint}</p>
      )}

      {natural.length ? (
        groups.map(([name, list]) => (
          <section key={name} className="mt-6">
            {sectioned && groups.length > 1 && (
              <h2 className="mb-4 font-display text-base font-semibold">
                {name || s.unsectioned}
                <span className="ml-2 text-xs font-normal text-ink-muted">
                  {lib.volumes(list.length)}
                </span>
              </h2>
            )}
            {render(list)}
          </section>
        ))
      ) : (
        <div className="mt-10">
          <EmptyState
            icon={FolderInput}
            title={s.emptyTitle}
            body={s.emptyBody}
            action={
              <Button onClick={() => setImporting(true)}>
                <Plus /> {lib.menu.addVolumes}
              </Button>
            }
          />
        </div>
      )}

      {picked && (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] z-30 flex justify-center px-3 tablet:bottom-6">
          <div className="flex max-w-full animate-[rise_.2s_var(--ease-out)_both] items-center gap-1 overflow-x-auto rounded-2xl border border-line-strong bg-[#171815]/95 p-1.5 shadow-[0_20px_50px_-10px_rgb(0_0_0)] backdrop-blur-md">
            <p className="shrink-0 px-3 text-sm font-medium tabular-nums">
              {lib.selected(picked.size)}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              disabled={!picked.size}
              onClick={() => manage.toSeries([...picked])}
            >
              <FolderInput /> <span className="max-sm:sr-only">{lib.menu.moveSeries}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              disabled={!picked.size}
              onClick={() =>
                void manage.finish([...picked], true).then(() => toast.success(lib.done.saved))
              }
            >
              <CheckCheck /> <span className="max-sm:sr-only">{lib.menu.markDone}</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              disabled={!picked.size}
              onClick={() => manage.removeBooks(pickedBooks, () => setPicked(null))}
            >
              <Trash2 /> <span className="max-sm:sr-only">{lib.menu.remove}</span>
            </Button>
            <Button size="sm" className="shrink-0" onClick={() => setPicked(null)}>
              {lib.selectDone}
            </Button>
          </div>
        </div>
      )}

      <ImportDialog
        open={importing}
        onOpenChange={setImporting}
        books={books}
        series={all}
        intoSeries={series.id}
      />
      {manage.dialogs}
    </div>
  );
}
