import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  BookText,
  HardDrive,
  ImagePlus,
  LibraryBig,
  MoreVertical,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState, MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import * as t from '@/i18n/app';
import { EpubError, openEpub } from '@/lib/epub';
import { shelf, useRemoveShelfBook, useShelf, type ShelfBook } from '@/lib/shelf';
import { cn } from '@/lib/utils';

const s = t.shelfPage;
const isJpeg = (f: File) => f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name);
const isEpub = (f: File) => f.type === 'application/epub+zip' || /\.epub$/i.test(f.name);
/** Browser storage is shared with everything else the site keeps; stay well inside it. */
const EPUB_LIMIT = 80 * 1024 * 1024;
const megabytes = (bytes: number) =>
  bytes < 1_048_576
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1_048_576).toLocaleString('vi', { maximumFractionDigits: bytes < 10_485_760 ? 1 : 0 })} MB`;
const isQuota = (e: unknown) => e instanceof DOMException && e.name === 'QuotaExceededError';

/** An object URL for a blob, released when the blob changes or the component leaves. */
export function useBlobUrl(blob: Blob | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return void setUrl(undefined);
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

interface Draft {
  key: string;
  file: File;
  url: string;
}
interface EpubDraft {
  file: File;
  chapters: number;
  cover?: Blob;
}

function ImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<Draft[]>([]);
  const [cover, setCover] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [volume, setVolume] = useState('');
  const [author, setAuthor] = useState('');
  const [epub, setEpub] = useState<EpubDraft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const epubCover = useBlobUrl(epub?.cover);
  const [rtl, setRtl] = useState(true);
  const [over, setOver] = useState(false);
  const [saving, setSaving] = useState<number | null>(null);
  const cancelled = useRef(false);

  const reset = () => {
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    setPages([]);
    setCover(null);
    setTitle('');
    setVolume('');
    setAuthor('');
    setEpub(null);
    setProblem(null);
    setReading(false);
    setSaving(null);
  };
  const close = (o: boolean) => {
    if (!o) {
      cancelled.current = true;
      reset();
    }
    onOpenChange(o);
  };

  // An EPUB is opened right away, so a locked or broken file is refused before anything is saved.
  const addEpub = async (file: File) => {
    reset();
    if (file.size > EPUB_LIMIT) return void setProblem(s.importer.tooBig(megabytes(EPUB_LIMIT)));
    cancelled.current = false;
    setReading(true);
    try {
      const book = await openEpub(file);
      if (cancelled.current) return;
      setEpub({ file, chapters: book.length, cover: book.cover });
      setTitle((book.title || file.name.replace(/\.epub$/i, '')).slice(0, 120));
      setAuthor(book.author.slice(0, 120));
    } catch (e) {
      if (cancelled.current) return;
      const kind = e instanceof EpubError ? e.problem : 'broken';
      setProblem(
        kind === 'drm'
          ? s.importer.drm
          : kind === 'empty'
            ? s.importer.emptyBook
            : s.importer.broken,
      );
    } finally {
      setReading(false);
    }
  };

  const add = (list: FileList | File[]) => {
    const files = [...list];
    const books = files.filter(isEpub);
    if (books.length) {
      if (books.length > 1) toast.warning(s.importer.oneEpub);
      return void addEpub(books[0]!);
    }
    const good = files.filter(isJpeg);
    if (good.length < files.length) toast.warning(s.importer.rejected(files.length - good.length));
    if (!good.length) return;
    setEpub(null);
    setProblem(null);
    const next = good.map((file) => ({
      key: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      url: URL.createObjectURL(file),
    }));
    setPages((prev) => [...prev, ...next]);
    setCover((c) => c ?? next[0]!.key);
    setTitle((v) => v || good[0]!.name.replace(/[-_ ]*\d*\.jpe?g$/i, '').trim());
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    add(e.dataTransfer.files);
  };
  const move = (i: number, d: number) =>
    setPages((prev) => {
      const j = i + d;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });
  const remove = (key: string) =>
    setPages((prev) => {
      const gone = prev.find((p) => p.key === key);
      if (gone) URL.revokeObjectURL(gone.url);
      const next = prev.filter((p) => p.key !== key);
      if (cover === key) setCover(next[0]?.key ?? null);
      return next;
    });

  const saveEpub = async (draft: EpubDraft) => {
    if (!title.trim()) return void toast.error(s.importer.needName);
    cancelled.current = false;
    setSaving(10);
    try {
      // Ask the browser how much room is left before writing a large file.
      const room = await navigator.storage?.estimate?.().catch(() => undefined);
      if (room?.quota && room.quota - (room.usage ?? 0) < draft.file.size * 1.2) {
        setSaving(null);
        return void setProblem(s.importer.noSpace);
      }
      const data = new Blob([await draft.file.arrayBuffer()], { type: 'application/epub+zip' });
      if (cancelled.current) return;
      setSaving(60);
      const now = Date.now();
      const book: ShelfBook = {
        id: crypto.randomUUID(),
        kind: 'epub',
        title: title.trim(),
        volume: '',
        author: author.trim(),
        cover: draft.cover,
        pageCount: draft.chapters,
        page: 0,
        offset: 0,
        bookmarks: [],
        rtl: false,
        createdAt: now,
        updatedAt: now,
      };
      await shelf.add(book, [data]);
      if (cancelled.current) return void shelf.remove(book.id);
      setSaving(100);
      await qc.invalidateQueries({ queryKey: ['shelf'] });
      toast.success(s.importer.saved);
      close(false);
    } catch (e) {
      setSaving(null);
      setProblem(isQuota(e) ? s.importer.noSpace : s.importer.failed);
    }
  };

  const save = async () => {
    if (epub) return saveEpub(epub);
    if (!pages.length) return void toast.error(s.importer.needPages);
    if (!title.trim()) return void toast.error(s.importer.needName);
    cancelled.current = false;
    setSaving(0);
    try {
      // Read each file into memory first so progress is real, then write once.
      const blobs: Blob[] = [];
      for (const [i, p] of pages.entries()) {
        blobs.push(new Blob([await p.file.arrayBuffer()], { type: 'image/jpeg' }));
        if (cancelled.current) return;
        setSaving(Math.round(((i + 1) / pages.length) * 90));
      }
      const now = Date.now();
      const coverAt = Math.max(
        0,
        pages.findIndex((p) => p.key === cover),
      );
      const book: ShelfBook = {
        id: crypto.randomUUID(),
        title: title.trim(),
        volume: volume.trim(),
        cover: blobs[coverAt]!,
        pageCount: blobs.length,
        page: 0,
        bookmarks: [],
        rtl,
        createdAt: now,
        updatedAt: now,
      };
      await shelf.add(book, blobs);
      if (cancelled.current) return void shelf.remove(book.id);
      setSaving(100);
      await qc.invalidateQueries({ queryKey: ['shelf'] });
      toast.success(s.importer.saved);
      close(false);
    } catch {
      setSaving(null);
      toast.error(s.importer.failed);
    }
  };

  const busy = saving !== null;
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[92svh] max-w-3xl flex-col gap-0 p-0">
        <DialogHeader className="border-b border-line px-6 py-5">
          <DialogTitle>{s.importer.title}</DialogTitle>
          <DialogDescription>{s.importer.lead}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5" data-lenis-prevent>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={drop}
            className={cn(
              'flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors duration-200',
              over ? 'border-mode bg-mode-soft' : 'border-line-strong bg-white/[0.03]',
            )}
          >
            <ImagePlus
              className={cn(
                'size-8 transition-transform',
                over ? 'scale-110 text-mode' : 'text-ink-muted',
              )}
              aria-hidden
            />
            <p className="font-medium">{reading ? s.importer.reading : s.importer.drop}</p>
            <p className="t-meta">{s.importer.or}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => input.current?.click()}
              disabled={busy || reading}
            >
              {epub ? s.importer.pickAnother : s.importer.browse}
            </Button>
            <p className="t-meta">{s.importer.formats}</p>
            <input
              ref={input}
              type="file"
              accept="image/jpeg,.jpg,.jpeg,application/epub+zip,.epub"
              multiple
              className="sr-only"
              aria-label={s.importer.browse}
              onChange={(e) => {
                if (e.target.files) add(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {problem && (
            <p
              role="alert"
              className="rounded-xl border border-cinnabar/40 bg-cinnabar/10 px-4 py-3 text-sm text-cinnabar"
            >
              {problem}
            </p>
          )}

          {epub && (
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="mx-auto aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-lg bg-surface ring-1 ring-line sm:mx-0">
                {epubCover ? (
                  <img src={epubCover} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-ink-muted">
                    <BookText className="size-7" aria-hidden />
                    <span className="text-xs">{s.importer.noCover}</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-4">
                <label className="block space-y-2 text-sm font-medium">
                  {s.importer.bookName}
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={s.importer.bookNamePlaceholder}
                    maxLength={120}
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  {s.importer.author}
                  <Input
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder={s.importer.authorPlaceholder}
                    maxLength={120}
                  />
                </label>
                <p className="t-meta break-all">
                  {s.importer.epubInfo(epub.chapters, megabytes(epub.file.size))} · {epub.file.name}
                </p>
              </div>
            </div>
          )}

          {pages.length > 0 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-2 text-sm font-medium">
                  {s.importer.name}
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={s.importer.namePlaceholder}
                    maxLength={120}
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  {s.importer.volume}
                  <Input
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    placeholder={s.importer.volumePlaceholder}
                    maxLength={40}
                  />
                </label>
              </div>
              <label className="flex items-center justify-between gap-4 text-sm font-medium">
                {s.importer.rtl}
                <Switch checked={rtl} onCheckedChange={setRtl} />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="t-caption">{s.importer.count(pages.length)}</p>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setPages((prev) =>
                        [...prev].sort((a, b) =>
                          a.file.name.localeCompare(b.file.name, undefined, { numeric: true }),
                        ),
                      )
                    }
                  >
                    {s.importer.sortName}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={reset}>
                    {s.importer.clear}
                  </Button>
                </div>
              </div>
              <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4 tablet:grid-cols-5">
                {pages.map((p, i) => (
                  <li key={p.key} className="group/p relative">
                    <div
                      className={cn(
                        'relative aspect-[2/3] overflow-hidden rounded-lg bg-surface ring-1 ring-line',
                        cover === p.key && 'ring-2 ring-gold',
                      )}
                    >
                      <img
                        src={p.url}
                        alt={s.importer.page(i + 1)}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded-md bg-[#0b0b0a]/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
                        {i + 1}
                      </span>
                      {cover === p.key && (
                        <span className="absolute inset-x-0 bottom-0 bg-gold py-0.5 text-center text-[11px] font-semibold text-[#1a1a18]">
                          {s.importer.cover}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex justify-between">
                      {(
                        [
                          [ArrowUp, s.importer.moveUp, () => move(i, -1), i === 0],
                          [
                            ArrowDown,
                            s.importer.moveDown,
                            () => move(i, 1),
                            i === pages.length - 1,
                          ],
                          [Star, s.importer.setCover, () => setCover(p.key), cover === p.key],
                          [X, s.importer.removePage, () => remove(p.key), false],
                        ] as const
                      ).map(([Icon, label, act, off]) => (
                        <button
                          key={label}
                          type="button"
                          onClick={act}
                          disabled={off || busy}
                          aria-label={`${label}: ${s.importer.page(i + 1)}`}
                          title={label}
                          className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors enabled:hover:bg-white/10 enabled:hover:text-ink disabled:opacity-30"
                        >
                          <Icon className="size-3.5" aria-hidden />
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
        <DialogFooter className="flex-col gap-3 border-t border-line px-6 py-4 sm:flex-col">
          {busy && (
            <div role="status" className="w-full">
              <p className="t-meta">{s.importer.saving(saving)}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-linear-to-r from-lantern-soft to-mode transition-[width] duration-200"
                  style={{ width: `${saving}%` }}
                />
              </div>
            </div>
          )}
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="t-meta flex items-center gap-2">
              <HardDrive className="size-3.5" aria-hidden /> {t.common.localOnly}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => close(false)}>
                {t.common.cancel}
              </Button>
              <Button onClick={save} disabled={busy || reading || (!pages.length && !epub)}>
                {s.importer.save}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BookCard({ book, onRemove }: { book: ShelfBook; onRemove: () => void }) {
  const cover = useBlobUrl(book.cover);
  const epub = book.kind === 'epub';
  const started = book.page > 0 || (book.offset ?? 0) > 0;
  const pct = epub
    ? Math.round(((book.page + (book.offset ?? 0)) / Math.max(1, book.pageCount)) * 100)
    : imagePct(book);
  return (
    <li className="group/b relative animate-[rise_.4s_var(--ease-out)_both]">
      <Link
        to={`${epub ? '/doc-sach' : '/doc-anh'}/${book.id}`}
        className="block rounded-lg outline-offset-4"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface shadow-[0_18px_30px_-14px_rgb(0_0_0/0.95),0_0_0_1px_rgb(242_242_239/0.14)] transition-transform duration-300 ease-(--ease-out) group-hover/b:-translate-y-1.5">
          {cover ? (
            <img src={cover} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full flex-col justify-between bg-linear-to-b from-[#1d1d1a] to-[#0e0e0d] p-4">
              <BookText className="size-5 text-ink-faint" aria-hidden />
              <div>
                <p className="t-card line-clamp-4 text-balance">{book.title}</p>
                {book.author && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">{book.author}</p>
                )}
              </div>
            </div>
          )}
          {epub && (
            <span className="absolute left-2 top-2 rounded-md bg-[#0b0b0a]/85 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide">
              {s.epub}
            </span>
          )}
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-2 bg-linear-to-r from-black/45 to-transparent"
          />
          <span className="absolute inset-0 grid place-items-center bg-[#060606]/55 opacity-0 transition-opacity duration-200 group-hover/b:opacity-100 group-focus-within/b:opacity-100">
            <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-[#111110]">
              <BookOpen className="size-4" aria-hidden /> {started ? s.continue : s.read}
            </span>
          </span>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-mode" style={{ width: `${pct}%` }} />
        </div>
        <h3 className="t-card mt-2 line-clamp-1">{book.title}</h3>
        <p className="truncate text-[13px] text-ink-muted">
          {[
            epub ? book.author : book.volume,
            epub ? s.chapters(book.pageCount) : s.pages(book.pageCount),
            started ? s.progress(pct) : s.notStarted,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </Link>
      <CardMenu title={book.title} onRemove={onRemove} />
    </li>
  );
}

const imagePct = (book: ShelfBook) =>
  book.pageCount > 1 ? Math.round((book.page / (book.pageCount - 1)) * 100) : book.page ? 100 : 0;

function CardMenu({ title, onRemove }: { title: string; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${title}: ${t.work.actions.more}`}
          className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-[#0b0b0a]/80 text-ink opacity-0 backdrop-blur-md transition-opacity focus-visible:opacity-100 group-hover/b:opacity-100 data-[state=open]:opacity-100 max-tablet:opacity-100"
        >
          <MoreVertical className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onRemove} className="text-cinnabar focus:text-cinnabar">
          <Trash2 /> {s.remove}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type Sort = keyof typeof s.sort;

export default function ShelfPage() {
  const [params, setParams] = useSearchParams();
  const importing = params.get('nhap') === '1';
  const setImporting = (o: boolean) => setParams(o ? { nhap: '1' } : {}, { replace: true });
  const books = useShelf();
  const remove = useRemoveShelfBook();
  const [sort, setSort] = useState<Sort>('recent');
  const [doomed, setDoomed] = useState<ShelfBook | null>(null);
  const list = [...(books.data ?? [])].sort((a, b) =>
    sort === 'title'
      ? a.title.localeCompare(b.title, 'vi')
      : sort === 'added'
        ? b.createdAt - a.createdAt
        : b.updatedAt - a.updatedAt,
  );

  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="t-page">{s.title}</h1>
          <p className="mt-2 text-ink-muted">{s.lead}</p>
        </div>
        <Button onClick={() => setImporting(true)}>
          <Plus /> {s.import}
        </Button>
      </header>
      <p className="panel mt-6 flex items-start gap-3 px-5 py-3.5 text-sm text-ink-muted">
        <HardDrive className="mt-0.5 size-4 shrink-0 text-lantern" aria-hidden />
        {s.localNote}
      </p>

      <div className="mt-8 flex items-center justify-between gap-3">
        <p className="t-caption">{list.length ? `${list.length} · ${s.title}` : ''}</p>
        {list.length > 1 && (
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger aria-label={t.library.sort} className="h-10 w-[170px]">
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
        )}
      </div>

      {books.isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 tablet:grid-cols-4 desktop:grid-cols-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton aspect-[2/3] rounded-lg" />
          ))}
        </div>
      ) : list.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 tablet:grid-cols-4 desktop:grid-cols-6">
          {list.map((b) => (
            <BookCard key={b.id} book={b} onRemove={() => setDoomed(b)} />
          ))}
        </ul>
      ) : (
        <div className="panel mt-5">
          <EmptyState
            icon={LibraryBig}
            title={s.emptyTitle}
            body={s.emptyBody}
            action={
              <Button onClick={() => setImporting(true)}>
                <Plus /> {s.import}
              </Button>
            }
          />
        </div>
      )}

      <section className="mt-12" aria-labelledby="sample-title">
        <h2 id="sample-title" className="t-section flex items-center gap-2.5">
          {s.sample} <MockBadge />
        </h2>
        <p className="t-meta mt-1">{s.sampleNote}</p>
        <Link
          to="/doc/nguoi-gac-hai-dang"
          className="panel mt-4 inline-flex items-center gap-3 px-5 py-3.5 text-sm font-medium transition-colors hover:border-mode/60"
        >
          <BookOpen className="size-4 text-mode" aria-hidden /> Người Gác Hải Đăng
        </Link>
      </section>

      <ImportDialog open={importing} onOpenChange={setImporting} />
      <Dialog open={!!doomed} onOpenChange={(o) => !o && setDoomed(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{doomed && s.removeTitle(doomed.title)}</DialogTitle>
            <DialogDescription>{s.removeBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDoomed(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                doomed &&
                remove.mutate(doomed.id, {
                  onSuccess: () => {
                    toast.success(s.removed);
                    setDoomed(null);
                  },
                })
              }
            >
              <Trash2 /> {s.remove}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
