import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCheck,
  CircleDashed,
  FolderInput,
  FolderMinus,
  FolderPlus,
  Heart,
  ImagePlus,
  LibraryBig,
  Pencil,
  Plus,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import * as t from '@/i18n/app';
import { lib } from '@/i18n/shelf';
import {
  guessVolume,
  readerPath,
  statusOf,
  useShelfActions,
  type ShelfBook,
  type ShelfCollection,
  type ShelfSeries,
} from '@/lib/shelf';
import { cn } from '@/lib/utils';
import { Cover } from './parts';

type Ask =
  | { type: 'editBook'; book: ShelfBook }
  | { type: 'toSeries'; ids: string[] }
  | { type: 'toCollection'; items: string[] }
  | { type: 'removeBooks'; books: ShelfBook[] }
  | { type: 'series'; series?: ShelfSeries; adopt?: string[] }
  | { type: 'removeSeries'; series: ShelfSeries }
  | { type: 'collection' }
  | null;

const LABEL = 'block space-y-2 text-sm font-medium';
const HINT = 'text-xs font-normal text-ink-muted';
const isImage = (f: File) => f.type.startsWith('image/');

function CoverPicker({
  blob,
  title,
  onPick,
  onReset,
}: {
  blob?: Blob;
  title: string;
  onPick: (b: Blob) => void;
  onReset?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="w-28 shrink-0 space-y-2">
      <Cover blob={blob} title={title} lift={false} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => input.current?.click()}
      >
        <ImagePlus /> {lib.series.pickCover}
      </Button>
      {onReset && blob && (
        <button
          type="button"
          onClick={onReset}
          className="w-full text-xs text-ink-muted hover:text-ink"
        >
          {lib.series.resetCover}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={lib.series.pickCover}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && isImage(f)) onPick(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function EditBook({ book, onDone }: { book: ShelfBook; onDone: () => void }) {
  const act = useShelfActions();
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author ?? '');
  const [volume, setVolume] = useState(book.volume);
  const [number, setNumber] = useState(book.number === undefined ? '' : String(book.number));
  const [section, setSection] = useState(book.section ?? '');
  const [cover, setCover] = useState(book.cover);
  const save = async () => {
    if (!title.trim()) return;
    const n = Number(number.replace(',', '.'));
    await act.edit([book.id], {
      title: title.trim(),
      author: author.trim(),
      volume: volume.trim(),
      // With no number typed, read one from the label so "Tập 12" still sorts as 12.
      number: number.trim() && Number.isFinite(n) ? n : guessVolume(`x ${volume.trim()}`).number,
      section: section.trim() || undefined,
      cover,
    });
    toast.success(lib.done.saved);
    onDone();
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>{lib.editBook.title}</DialogTitle>
      </DialogHeader>
      <div className="flex gap-5 max-sm:flex-col">
        <CoverPicker blob={cover} title={title} onPick={setCover} />
        <div className="min-w-0 flex-1 space-y-4">
          <label className={LABEL}>
            {lib.editBook.name}
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
          </label>
          <label className={LABEL}>
            {lib.editBook.author}
            <Input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={120} />
          </label>
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <label className={LABEL}>
              {lib.editBook.volume}
              <Input
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                placeholder="Tập 04"
                maxLength={40}
              />
            </label>
            <label className={LABEL}>
              {lib.editBook.number}
              <Input
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                inputMode="decimal"
                placeholder="4"
              />
            </label>
          </div>
          <p className={HINT}>
            {lib.editBook.volumeHint}. {lib.editBook.numberHint}
          </p>
          {book.seriesId && (
            <label className={LABEL}>
              {lib.editBook.section}
              <Input
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="Arc 3"
                maxLength={60}
              />
              <span className={cn(HINT, 'block')}>{lib.editBook.sectionHint}</span>
            </label>
          )}
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button variant="ghost" onClick={onDone}>
          {t.common.cancel}
        </Button>
        <Button onClick={save} disabled={!title.trim()}>
          {t.common.save}
        </Button>
      </DialogFooter>
    </>
  );
}

function EditSeries({
  series,
  fallback,
  adopt,
  onDone,
}: {
  series?: ShelfSeries;
  fallback?: Blob;
  adopt?: string[];
  onDone: (created?: ShelfSeries) => void;
}) {
  const act = useShelfActions();
  const [title, setTitle] = useState(series?.title ?? '');
  const [author, setAuthor] = useState(series?.author ?? '');
  const [description, setDescription] = useState(series?.description ?? '');
  const [cover, setCover] = useState(series?.cover);
  const save = async () => {
    if (!title.trim()) return void toast.error(lib.series.needName);
    const next: ShelfSeries = {
      id: series?.id ?? crypto.randomUUID(),
      createdAt: series?.createdAt ?? Date.now(),
      favorite: series?.favorite,
      title: title.trim(),
      author: author.trim(),
      description: description.trim(),
      cover,
    };
    await act.saveSeries(next);
    if (adopt?.length) await adoptInto(act, next.id, adopt);
    toast.success(series ? lib.done.saved : lib.series.created(next.title));
    onDone(next);
  };
  const opt = <span className={HINT}> ({lib.series.optional})</span>;
  return (
    <>
      <DialogHeader>
        <DialogTitle>{series ? lib.series.edit : lib.series.create}</DialogTitle>
      </DialogHeader>
      <div className="flex gap-5 max-sm:flex-col">
        <CoverPicker
          blob={cover ?? fallback}
          title={title}
          onPick={setCover}
          onReset={cover ? () => setCover(undefined) : undefined}
        />
        <div className="min-w-0 flex-1 space-y-4">
          <label className={LABEL}>
            {lib.series.name}
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lib.series.namePlaceholder}
              maxLength={160}
              autoFocus
            />
          </label>
          <label className={LABEL}>
            {lib.series.author}
            {opt}
            <Input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={120} />
          </label>
          <label className={LABEL}>
            {lib.series.description}
            {opt}
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={600}
            />
          </label>
          <p className={HINT}>{lib.series.defaultCover}</p>
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button variant="ghost" onClick={() => onDone()}>
          {t.common.cancel}
        </Button>
        <Button onClick={save}>{series ? t.common.save : lib.series.create}</Button>
      </DialogFooter>
    </>
  );
}

/** Puts books into a series, reading a volume number from the title where none is set yet. */
export async function adoptInto(
  act: ReturnType<typeof useShelfActions>,
  seriesId: string,
  ids: string[],
) {
  await act.edit(ids, (b) => {
    if (b.volume || b.number !== undefined)
      return { seriesId, section: undefined, order: undefined };
    const guess = guessVolume(b.title);
    return {
      seriesId,
      section: undefined,
      order: undefined,
      volume: guess.label,
      number: guess.number,
    };
  });
}

function Pick({
  title,
  placeholder,
  options,
  onPick,
  onCreate,
}: {
  title: string;
  placeholder: string;
  options: { id: string; name: string; note?: string }[];
  onPick: (id: string, name: string) => void;
  onCreate: (name: string) => void;
}) {
  const [name, setName] = useState('');
  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onCreate(name.trim());
        }}
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={placeholder}
          maxLength={120}
        />
        <Button type="submit" disabled={!name.trim()}>
          <Plus /> {lib.pick.create}
        </Button>
      </form>
      <ul className="-mx-2 max-h-72 overflow-y-auto" data-lenis-prevent>
        {!options.length && <li className="px-2 py-3 text-sm text-ink-muted">{lib.pick.none}</li>}
        {options.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => onPick(o.id, o.name)}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-white/[0.07]"
            >
              <span className="truncate font-medium">{o.name}</span>
              {o.note && <span className="shrink-0 text-xs text-ink-muted">{o.note}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function RemoveSeries({
  series,
  count,
  onDone,
}: {
  series: ShelfSeries;
  count: number;
  onDone: (gone: boolean) => void;
}) {
  const act = useShelfActions();
  const [mode, setMode] = useState<'dissolve' | 'destroy'>('dissolve');
  const [sure, setSure] = useState(false);
  const go = async () => {
    await act.removeSeries(series.id, mode === 'destroy');
    toast.success(mode === 'destroy' ? lib.series.destroyed : lib.series.dissolved);
    onDone(true);
  };
  const option = (value: typeof mode, name: string, body: string) => (
    <label
      className={cn(
        'flex cursor-pointer gap-3 rounded-xl border px-4 py-3 transition-colors',
        mode === value ? 'border-ink/60 bg-white/[0.06]' : 'border-line hover:border-line-strong',
      )}
    >
      <input
        type="radio"
        name="remove-series"
        className="mt-1 accent-[#f2f2ef]"
        checked={mode === value}
        onChange={() => {
          setMode(value);
          setSure(false);
        }}
      />
      <span>
        <span className={cn('block text-sm font-semibold', value === 'destroy' && 'text-cinnabar')}>
          {name}
        </span>
        <span className="block text-sm text-ink-muted">{body}</span>
      </span>
    </label>
  );
  return (
    <>
      <DialogHeader>
        <DialogTitle>{lib.series.removeTitle(series.title)}</DialogTitle>
      </DialogHeader>
      <div className="space-y-2.5">
        {option('dissolve', lib.series.dissolve, lib.series.dissolveBody(count))}
        {option('destroy', lib.series.destroy, lib.series.destroyBody(count))}
        {mode === 'destroy' && count > 0 && (
          <label className="flex items-center gap-2.5 pt-1 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-[#f2f2ef]"
              checked={sure}
              onChange={(e) => setSure(e.target.checked)}
            />
            {lib.series.destroyConfirm(count)}
          </label>
        )}
      </div>
      <DialogFooter className="gap-2">
        <Button variant="ghost" onClick={() => onDone(false)}>
          {t.common.cancel}
        </Button>
        <Button
          variant={mode === 'destroy' ? 'destructive' : 'default'}
          disabled={mode === 'destroy' && count > 0 && !sure}
          onClick={go}
        >
          {mode === 'destroy' ? lib.series.destroy : lib.series.dissolve}
        </Button>
      </DialogFooter>
    </>
  );
}

/**
 * Every management action on the shelf, as menu items plus the dialogs they open. Pages render
 * `dialogs` once and build their menus from `bookMenu` / `seriesMenu`.
 */
export function useManage(data: {
  books: ShelfBook[];
  series: ShelfSeries[];
  collections: ShelfCollection[];
}) {
  const act = useShelfActions();
  const navigate = useNavigate();
  const [ask, setAsk] = useState<Ask>(null);
  const close = () => setAsk(null);
  // Radix returns focus to the menu button on close; opening a dialog in the same tick fights it.
  const later = (next: Ask) => window.setTimeout(() => setAsk(next), 0);
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  });

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of data.books) if (b.seriesId) m.set(b.seriesId, (m.get(b.seriesId) ?? 0) + 1);
    return m;
  }, [data.books]);

  const collect = async (collection: ShelfCollection, items: string[]) => {
    await act.saveCollection({
      ...collection,
      items: [...new Set([...collection.items, ...items])],
    });
    toast.success(lib.done.collected(collection.name));
  };
  const favorite = async (book: ShelfBook) => {
    await act.edit([book.id], { favorite: !book.favorite });
    toast.success(book.favorite ? lib.done.unfavorite : lib.done.favorite);
  };
  const finish = (ids: string[], finished: boolean) =>
    act.edit(ids, finished ? { finished: true } : { finished: false, page: 0, offset: 0 });

  const bookMenu = (
    book: ShelfBook,
    opts: { manual?: { up?: () => void; down?: () => void }; outOf?: ShelfCollection } = {},
  ): ReactNode => {
    const status = statusOf(book);
    return (
      <>
        <DropdownMenuItem onSelect={() => navigate(readerPath(book))}>
          <BookOpen /> {status === 'reading' ? lib.menu.continue : lib.menu.read}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => later({ type: 'editBook', book })}>
          <Pencil /> {book.seriesId ? lib.menu.editVolume : lib.menu.edit}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => later({ type: 'toSeries', ids: [book.id] })}>
          <FolderInput /> {book.seriesId ? lib.menu.moveSeries : lib.menu.toSeries}
        </DropdownMenuItem>
        {book.seriesId ? (
          <DropdownMenuItem
            onSelect={async () => {
              await act.edit([book.id], {
                seriesId: undefined,
                section: undefined,
                order: undefined,
              });
              toast.success(lib.done.detached);
            }}
          >
            <Unlink /> {lib.menu.detach}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            onSelect={() => later({ type: 'toCollection', items: [`b:${book.id}`] })}
          >
            <FolderPlus /> {lib.menu.toCollection}
          </DropdownMenuItem>
        )}
        {opts.manual && (
          <>
            <DropdownMenuItem disabled={!opts.manual.up} onSelect={opts.manual.up}>
              <ArrowUp /> {lib.menu.moveUp}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!opts.manual.down} onSelect={opts.manual.down}>
              <ArrowDown /> {lib.menu.moveDown}
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem onSelect={() => void favorite(book)}>
          <Heart /> {book.favorite ? lib.menu.unfavorite : lib.menu.favorite}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void finish([book.id], status !== 'done')}>
          {status === 'done' ? <CircleDashed /> : <CheckCheck />}
          {status === 'done' ? lib.menu.markNew : lib.menu.markDone}
        </DropdownMenuItem>
        {opts.outOf && (
          <DropdownMenuItem
            onSelect={() =>
              void act.saveCollection({
                ...opts.outOf!,
                items: opts.outOf!.items.filter((i) => i !== `b:${book.id}`),
              })
            }
          >
            <FolderMinus /> {lib.menu.removeFromCollection}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => later({ type: 'removeBooks', books: [book] })}
          className="text-cinnabar focus:text-cinnabar"
        >
          <Trash2 /> {lib.menu.remove}
        </DropdownMenuItem>
      </>
    );
  };

  const seriesMenu = (
    series: ShelfSeries,
    opts: { onAdd?: () => void; outOf?: ShelfCollection; detail?: boolean } = {},
  ): ReactNode => (
    <>
      {!opts.detail && (
        <DropdownMenuItem onSelect={() => navigate(`/tu-sach/bo/${series.id}`)}>
          <LibraryBig /> {lib.menu.open}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onSelect={() => later({ type: 'series', series })}>
        <Pencil /> {lib.series.edit}
      </DropdownMenuItem>
      {opts.onAdd && (
        <DropdownMenuItem onSelect={opts.onAdd}>
          <Plus /> {lib.menu.addVolumes}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onSelect={() => later({ type: 'toCollection', items: [`s:${series.id}`] })}>
        <FolderPlus /> {lib.menu.toCollection}
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={async () => {
          await act.saveSeries({ ...series, favorite: !series.favorite });
          toast.success(series.favorite ? lib.done.unfavorite : lib.done.favorite);
        }}
      >
        <Heart /> {series.favorite ? lib.menu.unfavorite : lib.menu.favorite}
      </DropdownMenuItem>
      {opts.outOf && (
        <DropdownMenuItem
          onSelect={() =>
            void act.saveCollection({
              ...opts.outOf!,
              items: opts.outOf!.items.filter((i) => i !== `s:${series.id}`),
            })
          }
        >
          <FolderMinus /> {lib.menu.removeFromCollection}
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onSelect={() => later({ type: 'removeSeries', series })}
        className="text-cinnabar focus:text-cinnabar"
      >
        <Trash2 /> {lib.menu.removeSeries}
      </DropdownMenuItem>
    </>
  );

  const [afterRemove, setAfterRemove] = useState<(() => void) | null>(null);
  const wide = ask?.type === 'editBook' || ask?.type === 'series';
  const dialogs = (
    <Dialog open={!!ask} onOpenChange={(o) => !o && close()}>
      <DialogContent className={wide ? 'max-w-xl' : 'max-w-md'}>
        {ask?.type === 'editBook' && <EditBook book={ask.book} onDone={close} />}
        {ask?.type === 'series' && (
          <EditSeries
            series={ask.series}
            adopt={ask.adopt}
            fallback={
              ask.series && data.books.find((b) => b.seriesId === ask.series!.id && b.cover)?.cover
            }
            onDone={close}
          />
        )}
        {ask?.type === 'toSeries' && (
          <Pick
            title={lib.pick.series}
            placeholder={lib.pick.newSeries}
            options={data.series.map((s) => ({
              id: s.id,
              name: s.title,
              note: lib.volumes(counts.get(s.id) ?? 0),
            }))}
            onPick={async (id, name) => {
              await adoptInto(act, id, ask.ids);
              toast.success(lib.done.moved(name));
              close();
            }}
            onCreate={async (name) => {
              const series: ShelfSeries = {
                id: crypto.randomUUID(),
                title: name,
                author: latest.current.books.find((b) => b.id === ask.ids[0])?.author ?? '',
                description: '',
                createdAt: Date.now(),
              };
              await act.saveSeries(series);
              await adoptInto(act, series.id, ask.ids);
              toast.success(lib.done.moved(name));
              close();
            }}
          />
        )}
        {ask?.type === 'toCollection' && (
          <Pick
            title={lib.pick.collection}
            placeholder={lib.pick.newCollection}
            options={data.collections.map((c) => ({
              id: c.id,
              name: c.name,
              note: lib.collection.items(c.items.length),
            }))}
            onPick={async (id) => {
              const c = data.collections.find((x) => x.id === id);
              if (c) await collect(c, ask.items);
              close();
            }}
            onCreate={async (name) => {
              await collect(
                { id: crypto.randomUUID(), name, items: [], createdAt: Date.now() },
                ask.items,
              );
              close();
            }}
          />
        )}
        {ask?.type === 'collection' && (
          <Pick
            title={lib.collection.create}
            placeholder={lib.pick.newCollection}
            options={[]}
            onPick={close}
            onCreate={async (name) => {
              await act.saveCollection({
                id: crypto.randomUUID(),
                name,
                items: [],
                createdAt: Date.now(),
              });
              close();
            }}
          />
        )}
        {ask?.type === 'removeBooks' && (
          <>
            <DialogHeader>
              <DialogTitle>
                {lib.remove.title(ask.books.length, ask.books[0]?.title ?? '')}
              </DialogTitle>
              <DialogDescription>{lib.remove.body}</DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
              <Button variant="ghost" onClick={close}>
                {t.common.cancel}
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  await act.remove(ask.books.map((b) => b.id));
                  toast.success(lib.done.removed);
                  close();
                  afterRemove?.();
                }}
              >
                <Trash2 /> {lib.remove.confirm}
              </Button>
            </DialogFooter>
          </>
        )}
        {ask?.type === 'removeSeries' && (
          <RemoveSeries
            series={ask.series}
            count={counts.get(ask.series.id) ?? 0}
            onDone={(gone) => {
              close();
              if (gone) navigate('/tu-sach', { replace: true });
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );

  return {
    act,
    counts,
    bookMenu,
    seriesMenu,
    dialogs,
    finish,
    createSeries: (adopt?: string[]) => setAsk({ type: 'series', adopt }),
    createCollection: () => setAsk({ type: 'collection' }),
    toSeries: (ids: string[]) => setAsk({ type: 'toSeries', ids }),
    toCollection: (items: string[]) => setAsk({ type: 'toCollection', items }),
    removeBooks: (books: ShelfBook[], then?: () => void) => {
      setAfterRemove(() => then ?? null);
      setAsk({ type: 'removeBooks', books });
    },
  };
}
