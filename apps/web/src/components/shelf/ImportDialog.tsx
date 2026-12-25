import { AlertTriangle, Check, FilePlus2, HardDrive, Star, X } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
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
import { lib } from '@/i18n/shelf';
import { guessVolume, useShelfActions, type ShelfBook, type ShelfSeries } from '@/lib/shelf';
import {
  EPUB_LIMIT,
  hasRoom,
  inspectEpub,
  isEpub,
  isJpeg,
  isQuota,
  markDuplicates,
  natural,
  saveEpubs,
  saveImages,
  sizeText,
  suggestPlacement,
  type EpubDraft,
  type Incoming,
  type Placement,
} from '@/lib/shelfImport';
import { cn } from '@/lib/utils';
import { Cover } from './parts';

const m = lib.importer;
const old = t.shelfPage.importer;

interface PageDraft {
  key: string;
  file: File;
  url: string;
}
type Where = Placement['kind'];

/**
 * One dialog for every import: a single EPUB goes in with one press, thirty volumes are listed,
 * numbered and placed together, and a pile of JPEGs becomes one volume of pages.
 */
export function ImportDialog({
  open,
  onOpenChange,
  books,
  series,
  intoSeries,
  onImported,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  books: ShelfBook[];
  series: ShelfSeries[];
  /** Opened from a series page: new volumes go there unless the user says otherwise. */
  intoSeries?: string;
  onImported?: (seriesId?: string) => void;
}) {
  const act = useShelfActions();
  const input = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState<EpubDraft[]>([]);
  const [reading, setReading] = useState<[number, number] | null>(null);
  const [pages, setPages] = useState<PageDraft[]>([]);
  const [cover, setCover] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [volume, setVolume] = useState('');
  const [rtl, setRtl] = useState(true);
  const [where, setWhere] = useState<Where>('standalone');
  const [seriesId, setSeriesId] = useState('');
  const [seriesName, setSeriesName] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [saving, setSaving] = useState<[number, number] | null>(null);
  const cancelled = useRef(false);
  const dragged = useRef<number | null>(null);
  // The picker was touched by hand: stop replacing the choice with new suggestions.
  const chosen = useRef(false);
  const first = books.length === 0;

  const reset = () => {
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    setDrafts([]);
    setPages([]);
    setCover(null);
    setTitle('');
    setVolume('');
    setNote(null);
    setProblem(null);
    setReading(null);
    setSaving(null);
    chosen.current = false;
  };
  useEffect(() => {
    if (!open) return;
    setWhere(intoSeries ? 'series' : 'standalone');
    setSeriesId(intoSeries ?? '');
    setSeriesName('');
    chosen.current = !!intoSeries;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const close = (o: boolean) => {
    if (!o) {
      cancelled.current = true;
      reset();
    }
    onOpenChange(o);
  };

  const place = (list: EpubDraft[]) => {
    if (chosen.current) return;
    const s = suggestPlacement(list, series);
    setWhere(s.placement.kind);
    if (s.placement.kind === 'series') setSeriesId(s.placement.id);
    if (s.placement.kind === 'new') setSeriesName(s.placement.title);
    const n = list.filter((d) => !d.problem && d.include).length;
    setNote(
      s.note === 'group'
        ? m.suggest(n, s.name!)
        : s.note === 'existing'
          ? m.suggestExisting(s.name!)
          : s.note === 'partial'
            ? m.partialGroup(s.count!, n, s.name!)
            : s.note === 'mixed'
              ? m.mixed
              : null,
    );
  };

  /** The entry point for any source of files; see `Incoming`. */
  const addEpubs = async (files: Incoming[]) => {
    cancelled.current = false;
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    setPages([]);
    setProblem(null);
    const sorted = [...files].sort((a, b) => natural.compare(a.name, b.name));
    let list = drafts;
    for (const [i, f] of sorted.entries()) {
      setReading([i, sorted.length]);
      const d = await inspectEpub(f);
      if (cancelled.current) return;
      list = markDuplicates([...list, d], books);
      setDrafts(list);
    }
    setReading(null);
    list = [...list].sort(
      (a, b) => (a.number ?? Infinity) - (b.number ?? Infinity) || natural.compare(a.name, b.name),
    );
    setDrafts(list);
    place(list);
  };

  const addPages = (files: File[]) => {
    const next = files.map((file) => ({
      key: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
    }));
    setPages((prev) =>
      [...prev, ...next].sort((a, b) => natural.compare(a.file.name, b.file.name)),
    );
    setCover((c) => c ?? next[0]!.key);
    if (!title) {
      const guess = guessVolume(files[0]!.name.replace(/[-_ ]*\d*\.jpe?g$/i, ''));
      setTitle(guess.series);
      setVolume((v) => v || guess.label);
    }
  };

  const add = (list: FileList | File[]) => {
    const files = [...list];
    const epubs = files.filter(isEpub);
    const jpegs = files.filter(isJpeg);
    const other = files.length - epubs.length - jpegs.length;
    if (other) toast.warning(m.rejected(other));
    if (epubs.length) {
      if (jpegs.length) toast.warning(m.imagesIgnored);
      void addEpubs(epubs.map((f) => ({ name: f.name, data: f })));
    } else if (jpegs.length) {
      setDrafts([]);
      addPages(jpegs);
    }
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) add(e.dataTransfer.files);
  };

  const edit = (key: string, patch: Partial<EpubDraft>) =>
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const good = drafts.filter((d) => !d.problem);
  const picked = good.filter((d) => d.include);
  const dupes = good.filter((d) => d.duplicate).length;
  const count = pages.length ? 1 : picked.length;

  const placement = (): Placement | null =>
    where === 'series'
      ? seriesId
        ? { kind: 'series', id: seriesId }
        : null
      : where === 'new'
        ? seriesName.trim()
          ? { kind: 'new', title: seriesName }
          : null
        : { kind: 'standalone' };

  const save = async () => {
    const to = placement();
    if (!to) return void toast.error(m.needSeries);
    cancelled.current = false;
    setProblem(null);
    try {
      if (pages.length) {
        if (!title.trim()) return void toast.error(old.needName);
        setSaving([0, 1]);
        const blobs: Blob[] = [];
        for (const p of pages)
          blobs.push(new Blob([await p.file.arrayBuffer()], { type: 'image/jpeg' }));
        if (cancelled.current) return;
        const at = Math.max(
          0,
          pages.findIndex((p) => p.key === cover),
        );
        const done = await saveImages(blobs, at, { title, volume, rtl }, to);
        await act.refresh();
        toast.success(m.saved(1));
        onImported?.(done.seriesId);
        return close(false);
      }
      const size = picked.reduce((a, d) => a + d.data.size, 0);
      if (!(await hasRoom(size))) return void setProblem(m.noSpace);
      setSaving([0, picked.length]);
      const done = await saveEpubs(
        drafts,
        to,
        (n) => setSaving([n, picked.length]),
        () => cancelled.current,
      );
      await act.refresh();
      if (done.saved === done.total) {
        toast.success(m.saved(done.saved));
        onImported?.(done.seriesId);
        return close(false);
      }
      setSaving(null);
      setProblem(done.quota ? m.noSpace : m.partial(done.saved, done.total));
    } catch (e) {
      setSaving(null);
      setProblem(isQuota(e) ? m.noSpace : m.failed);
    }
  };

  const busy = !!saving || !!reading;
  const has = drafts.length > 0 || pages.length > 0;
  const why = (d: EpubDraft) =>
    d.problem === 'drm'
      ? m.drm
      : d.problem === 'empty'
        ? m.empty
        : d.problem === 'big'
          ? m.tooBig(sizeText(EPUB_LIMIT))
          : m.broken;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[92svh] max-w-2xl flex-col gap-0 p-0">
        <DialogHeader className="border-b border-line px-6 py-4">
          <DialogTitle>{m.title}</DialogTitle>
          <DialogDescription className={has ? 'sr-only' : undefined}>{m.formats}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5" data-lenis-prevent>
          <div
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes('Files')) return;
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={drop}
            className={cn(
              'flex items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-center transition-colors duration-200',
              has ? 'flex-wrap px-4 py-3' : 'flex-col px-6 py-10',
              over ? 'border-ink bg-white/[0.07]' : 'border-line-strong bg-white/[0.03]',
            )}
          >
            {!has && <FilePlus2 className="size-8 text-ink-muted" aria-hidden />}
            <p className={cn('font-medium', has && 'text-sm text-ink-muted')}>
              {reading ? m.reading(reading[0] + 1, reading[1]) : has ? m.dropMore : m.drop}
            </p>
            <Button
              type="button"
              variant="outline"
              size={has ? 'sm' : 'default'}
              onClick={() => input.current?.click()}
              disabled={busy}
            >
              {m.browse}
            </Button>
            <input
              ref={input}
              type="file"
              accept="image/jpeg,.jpg,.jpeg,application/epub+zip,.epub"
              multiple
              className="sr-only"
              aria-label={m.browse}
              onChange={(e) => {
                if (e.target.files) add(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {first && (
            <div className="flex gap-3 rounded-xl border border-gold/40 bg-gold/[0.07] px-4 py-3">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <div className="text-sm">
                <p className="font-semibold">{lib.storage.firstTitle}</p>
                <p className="mt-0.5 text-ink-muted">{lib.storage.firstBody}</p>
              </div>
            </div>
          )}
          {problem && (
            <p
              role="alert"
              className="rounded-xl border border-cinnabar/40 bg-cinnabar/10 px-4 py-3 text-sm text-cinnabar"
            >
              {problem}
            </p>
          )}

          {drafts.length > 0 && (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <p className="t-caption">{m.books(picked.length)}</p>
                {dupes > 0 && <p className="text-xs text-gold">{m.duplicateNote(dupes)}</p>}
              </div>
              <ul className="-mx-2 space-y-0.5">
                {drafts.map((d) => (
                  <li
                    key={d.key}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-2 py-1.5',
                      !d.problem && !d.include && 'opacity-55',
                    )}
                  >
                    {d.problem ? (
                      <span className="grid size-6 shrink-0 place-items-center text-cinnabar">
                        <AlertTriangle className="size-4" aria-hidden />
                      </span>
                    ) : (
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={d.include}
                        aria-label={`${m.include}: ${d.title}`}
                        onClick={() => edit(d.key, { include: !d.include })}
                        className={cn(
                          'grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors',
                          d.include ? 'border-ink bg-ink text-[#111110]' : 'border-line-strong',
                        )}
                      >
                        {d.include && <Check className="size-4" strokeWidth={3} aria-hidden />}
                      </button>
                    )}
                    <div className="w-9 shrink-0">
                      <Cover blob={d.cover} title="" lift={false} className="rounded-[4px]" />
                    </div>
                    {d.problem ? (
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{d.name}</p>
                        <p className="text-xs text-cinnabar">{why(d)}</p>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <Input
                            value={d.title}
                            onChange={(e) => edit(d.key, { title: e.target.value })}
                            aria-label={m.bookTitle}
                            maxLength={160}
                            className="h-9"
                          />
                          <p className="mt-1 truncate px-1 text-[11px] text-ink-faint">
                            {d.duplicate ? (
                              <span className="text-gold">
                                {d.duplicate === 'shelf' ? m.duplicate : m.duplicateBatch} ·{' '}
                              </span>
                            ) : null}
                            {[d.author, sizeText(d.data.size), d.name].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <Input
                          value={d.label}
                          onChange={(e) =>
                            edit(d.key, { label: e.target.value, number: undefined })
                          }
                          aria-label={m.volume}
                          placeholder={m.volumePlaceholder}
                          maxLength={40}
                          className="h-9 w-24 shrink-0 self-start"
                        />
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setDrafts((prev) => prev.filter((x) => x.key !== d.key))}
                      aria-label={`${m.remove}: ${d.name}`}
                      className="grid size-8 shrink-0 place-items-center self-start rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-ink"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {pages.length > 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
                <label className="block space-y-2 text-sm font-medium">
                  {old.name}
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="One Piece"
                    maxLength={160}
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  {m.volume}
                  <Input
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    placeholder={m.volumePlaceholder}
                    maxLength={40}
                  />
                </label>
              </div>
              <label className="flex items-center justify-between gap-4 text-sm font-medium">
                {old.rtl}
                <Switch checked={rtl} onCheckedChange={setRtl} />
              </label>
              <div className="flex items-baseline justify-between gap-3">
                <p className="t-caption">{m.images(pages.length)}</p>
                <p className="text-xs text-ink-faint">{m.drag}</p>
              </div>
              <ol className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {pages.map((p, i) => (
                  <li
                    key={p.key}
                    draggable={!busy}
                    onDragStart={() => (dragged.current = i)}
                    onDragOver={(e) => dragged.current !== null && e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const from = dragged.current;
                      dragged.current = null;
                      if (from === null || from === i) return;
                      setPages((prev) => {
                        const next = [...prev];
                        next.splice(i, 0, next.splice(from, 1)[0]!);
                        return next;
                      });
                    }}
                    className="group/p relative cursor-grab active:cursor-grabbing"
                  >
                    <div
                      className={cn(
                        'relative aspect-[2/3] overflow-hidden rounded-md bg-surface ring-1 ring-line',
                        cover === p.key && 'ring-2 ring-gold',
                      )}
                    >
                      <img
                        src={p.url}
                        alt={old.page(i + 1)}
                        loading="lazy"
                        draggable={false}
                        className="size-full object-cover"
                      />
                      <span className="absolute left-1 top-1 rounded bg-[#0b0b0a]/80 px-1 text-[10px] font-semibold tabular-nums">
                        {i + 1}
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 flex justify-between p-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/p:opacity-100 max-tablet:opacity-100">
                      <button
                        type="button"
                        onClick={() => setCover(p.key)}
                        aria-label={`${old.setCover}: ${old.page(i + 1)}`}
                        title={old.setCover}
                        className="grid size-6 place-items-center rounded bg-[#0b0b0a]/85"
                      >
                        <Star
                          className={cn('size-3.5', cover === p.key && 'fill-gold text-gold')}
                          aria-hidden
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPages((prev) => {
                            URL.revokeObjectURL(p.url);
                            const next = prev.filter((x) => x.key !== p.key);
                            if (cover === p.key) setCover(next[0]?.key ?? null);
                            return next;
                          })
                        }
                        aria-label={`${old.removePage}: ${old.page(i + 1)}`}
                        title={old.removePage}
                        className="grid size-6 place-items-center rounded bg-[#0b0b0a]/85"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}

          {count > 0 && (
            <fieldset className="space-y-2.5 border-t border-line pt-4">
              <legend className="t-caption float-left mb-2.5 w-full">{m.where}</legend>
              <div className="flex clear-both rounded-xl border border-line-strong p-1">
                {(
                  [
                    ['standalone', m.standalone],
                    ['series', m.existing],
                    ['new', m.fresh],
                  ] as [Where, string][]
                ).map(([k, name]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={where === k}
                    disabled={k === 'series' && !series.length}
                    onClick={() => {
                      chosen.current = true;
                      setWhere(k);
                      if (k === 'new' && !seriesName)
                        setSeriesName(picked.find((d) => d.seriesHint)?.seriesHint ?? title);
                    }}
                    className={cn(
                      'h-9 flex-1 rounded-lg px-2 text-[13px] font-medium transition-colors disabled:opacity-35',
                      where === k ? 'bg-ink text-[#111110]' : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    {name}
                  </button>
                ))}
              </div>
              {where === 'series' && (
                <Select
                  value={seriesId}
                  onValueChange={(v) => {
                    chosen.current = true;
                    setSeriesId(v);
                  }}
                >
                  <SelectTrigger aria-label={m.pickSeries} className="h-10">
                    <SelectValue placeholder={m.pickSeries} />
                  </SelectTrigger>
                  <SelectContent>
                    {series.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {where === 'new' && (
                <Input
                  value={seriesName}
                  onChange={(e) => {
                    chosen.current = true;
                    setSeriesName(e.target.value);
                  }}
                  aria-label={lib.series.name}
                  placeholder={lib.series.namePlaceholder}
                  maxLength={160}
                />
              )}
              {note && <p className="text-xs text-ink-muted">{note}</p>}
            </fieldset>
          )}
        </div>
        <DialogFooter className="flex-col gap-3 border-t border-line px-6 py-4 sm:flex-col">
          {saving && (
            <div role="status" className="w-full">
              <p className="t-meta">{m.saving(saving[0], saving[1])}</p>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-ink transition-[width] duration-200"
                  style={{ width: `${(saving[0] / Math.max(1, saving[1])) * 100}%` }}
                />
              </div>
            </div>
          )}
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="t-meta flex items-center gap-2">
              <HardDrive className="size-3.5" aria-hidden /> {lib.storage.chip}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => close(false)}>
                {t.common.cancel}
              </Button>
              <Button onClick={save} disabled={busy || !count}>
                {m.save(count)}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
