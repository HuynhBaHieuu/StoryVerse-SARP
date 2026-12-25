import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  FileWarning,
  LibraryBig,
  List,
  Maximize,
  Minimize,
  Minus,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Type,
} from 'lucide-react';
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/domain/States';
import { Cover } from '@/components/shelf/parts';
import { VolumePicker } from '@/components/shelf/VolumePicker';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import * as t from '@/i18n/app';
import { reading as r } from '@/i18n/shelf';
import { openEpub, type Epub, type TocItem } from '@/lib/epub';
import { useLocal } from '@/lib/local';
import {
  readerPath,
  shelf,
  useSeriesList,
  useShelf,
  useShelfBook,
  volumesOf,
  type Mark,
} from '@/lib/shelf';
import { cn } from '@/lib/utils';

type Theme = keyof typeof r.themes;
type Font = keyof typeof r.fonts;
interface Prefs {
  theme: Theme;
  size: number;
  font: Font;
  weight: keyof typeof r.weights;
  leading: keyof typeof r.leadings;
  spacing: keyof typeof r.spacings;
  width: keyof typeof r.widths;
  align: keyof typeof r.aligns;
}
const DEFAULTS: Prefs = {
  theme: 'black',
  size: 19,
  font: 'serif',
  weight: 'normal',
  leading: 'normal',
  spacing: 'normal',
  width: 'normal',
  align: 'start',
};
const SIZES = [15, 17, 19, 21, 24, 28, 32];
/** How many parts stay on the page at once. */
const KEEP = 10;
const WIDTHS = { narrow: '34rem', normal: '42rem', wide: '52rem' };
const LEADINGS = { tight: 1.5, normal: 1.75, loose: 2.05 };
const FONTS: Record<Font, string> = {
  serif: 'font-serif',
  sans: 'font-sans',
  display: 'font-display',
};
/** Page, text, quiet text, faint text, hairline, strong line, toolbar, hover. */
const THEMES: Record<Theme, string[]> = {
  light:
    '#fbfaf7|#1d1c1a|#5d5b56|#8a8780|rgb(0 0 0/.12)|rgb(0 0 0/.26)|#f2f0ea|rgb(0 0 0/.07)'.split(
      '|',
    ),
  sepia:
    '#f4ecd8|#3f321f|#6d5c44|#96846a|rgb(63 50 31/.16)|rgb(63 50 31/.32)|#eadfc6|rgb(63 50 31/.09)'.split(
      '|',
    ),
  dark: '#1b1c1e|#dcdcd7|#a3a39e|#777772|rgb(255 255 255/.12)|rgb(255 255 255/.24)|#232427|rgb(255 255 255/.08)'.split(
    '|',
  ),
  black:
    '#000000|#d6d6d1|#9a9a95|#6c6c67|rgb(255 255 255/.12)|rgb(255 255 255/.24)|#0b0b0a|rgb(255 255 255/.09)'.split(
      '|',
    ),
};
const themeVars = (theme: Theme) => {
  const [bg, ink, muted, faint, line, strong, bar, hover] = THEMES[theme] ?? THEMES.black;
  return {
    '--bg': bg,
    '--ink': ink,
    '--ink-muted': muted,
    '--ink-faint': faint,
    '--line': line,
    '--line-strong': strong,
    '--rd-bar': bar,
    '--rd-hover': hover,
  } as CSSProperties;
};

function Screen({ children }: { children: ReactNode }) {
  return <div className="grid min-h-svh place-items-center bg-[#060606] px-5">{children}</div>;
}

const ICON =
  'grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-(--rd-hover) disabled:opacity-30 [&_svg]:size-[19px]';
const IconBtn = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, ...props }, ref) => (
    <button ref={ref} type="button" className={cn(ICON, className)} {...props} />
  ),
);
IconBtn.displayName = 'IconBtn';

function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="t-caption mb-2">{label}</legend>
      <div className="flex rounded-xl border border-line-strong p-1">
        {(Object.entries(options) as [T, string][]).map(([k, name]) => (
          <button
            key={k}
            type="button"
            aria-pressed={value === k}
            onClick={() => onChange(k)}
            className={cn(
              'h-9 flex-1 rounded-lg px-1.5 text-[13px] font-medium transition-colors',
              value === k ? 'bg-ink text-[#111110]' : 'text-ink-muted hover:text-ink',
            )}
          >
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Appearance({ prefs, set }: { prefs: Prefs; set: (p: Partial<Prefs>) => void }) {
  const at = Math.max(0, SIZES.indexOf(prefs.size));
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="t-caption mb-2">{r.theme}</legend>
        <div className="flex gap-2">
          {(Object.keys(r.themes) as Theme[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={prefs.theme === k}
              aria-label={r.themes[k]}
              title={r.themes[k]}
              onClick={() => set({ theme: k })}
              style={{ background: THEMES[k][0], color: THEMES[k][1] }}
              className={cn(
                'grid h-11 flex-1 place-items-center rounded-xl border text-sm font-semibold transition-shadow',
                prefs.theme === k
                  ? 'border-transparent ring-2 ring-ink ring-offset-2 ring-offset-surface'
                  : 'border-line-strong',
              )}
            >
              Aa
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="t-caption mb-2">{r.size}</legend>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            disabled={at === 0}
            onClick={() => set({ size: SIZES[at - 1]! })}
            aria-label={r.smaller}
          >
            <Minus />
          </Button>
          <p className="flex-1 text-center text-sm tabular-nums" aria-live="polite">
            {prefs.size}px
          </p>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            disabled={at === SIZES.length - 1}
            onClick={() => set({ size: SIZES[at + 1]! })}
            aria-label={r.larger}
          >
            <Plus />
          </Button>
        </div>
      </fieldset>
      <Seg label={r.font} value={prefs.font} options={r.fonts} onChange={(font) => set({ font })} />
      <div className="grid grid-cols-2 gap-3">
        <Seg
          label={r.weight}
          value={prefs.weight}
          options={r.weights}
          onChange={(weight) => set({ weight })}
        />
        <Seg
          label={r.align}
          value={prefs.align}
          options={r.aligns}
          onChange={(align) => set({ align })}
        />
      </div>
      <Seg
        label={r.leading}
        value={prefs.leading}
        options={r.leadings}
        onChange={(leading) => set({ leading })}
      />
      <Seg
        label={r.spacing}
        value={prefs.spacing}
        options={r.spacings}
        onChange={(spacing) => set({ spacing })}
      />
      <Seg
        label={r.width}
        value={prefs.width}
        options={r.widths}
        onChange={(width) => set({ width })}
      />
      <div className="flex items-start justify-between gap-3 border-t border-line pt-3">
        <p className="t-meta flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {r.safeNote}
        </p>
        <Button variant="ghost" size="sm" className="shrink-0" onClick={() => set(DEFAULTS)}>
          <RotateCcw /> {r.reset}
        </Button>
      </div>
    </div>
  );
}

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

export default function EpubReaderPage() {
  const { id = '' } = useParams();
  // Switching volume opens another book: start from a clean reader.
  return <Reader key={id} id={id} />;
}

function Reader({ id }: { id: string }) {
  const { data, isLoading } = useShelfBook(id);
  const [saved, setSaved] = useLocal<Partial<Prefs>>('sv-epub-reader', DEFAULTS);
  const prefs = useMemo(() => ({ ...DEFAULTS, ...saved }), [saved]);
  const setPrefs = (p: Partial<Prefs>) => setSaved({ ...prefs, ...p });
  const wide = useWide();

  const [book, setBook] = useState<Epub | null>(null);
  const [failed, setFailed] = useState(false);
  /** The part under the top of the screen, and how far through it the reader is. */
  const [chapter, setChapter] = useState(0);
  const [fraction, setFraction] = useState(0);
  const [ready, setReady] = useState(false);
  const [tail, setTail] = useState(false);
  /** Unknown until the reader moves: only then is the saved "read" flag touched. */
  const [finished, setFinished] = useState<boolean | null>(null);
  const landed = useRef<number | null>(null);
  /** Index of the table-of-contents entry being read, or -1 before the first one. */
  const [entry, setEntry] = useState(-1);
  const [chrome, setChrome] = useState(true);
  const [drawer, setDrawer] = useState<'toc' | 'marks' | null>(null);
  const [tocQuery, setTocQuery] = useState('');
  const [looks, setLooks] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [marks, setMarks] = useState<Mark[] | null>(null);
  const [full, setFull] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  /**
   * The book reads as one continuous scroll. Parts `start..end` are on the page; more are
   * added as the reader nears either edge and far ones are dropped, so a long book stays light.
   */
  const flow = useRef({
    gen: 0,
    start: 0,
    end: -1,
    busy: false,
    releases: new Map<number, () => void>(),
  });

  // The other volumes of the series, for switching without leaving the reader.
  const seriesId = data?.book.seriesId;
  const booksQ = useShelf();
  const seriesQ = useSeriesList();
  const series = seriesQ.data?.find((s) => s.id === seriesId);
  const volumes = useMemo(
    () => (series && booksQ.data ? volumesOf(booksQ.data, series.id) : []),
    [series, booksQ.data],
  );
  const nextVolume = volumes[volumes.findIndex((v) => v.id === id) + 1];

  const file = data?.book.kind === 'epub' ? data.pages[0] : undefined;
  useEffect(() => {
    if (!file) return;
    let alive = true;
    openEpub(file)
      .then((b) => alive && setBook(b))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [file]);

  const part = (i: number) =>
    page.current?.querySelector<HTMLElement>(`:scope > section[data-part="${i}"]`) ?? null;
  /** Distance from the top of the scrolled content to an element. */
  const topOf = (el: Element) => {
    const box = scroller.current!;
    return el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  };

  const build = useCallback(
    async (i: number, settle: boolean) => {
      const c = await book!.chapter(i);
      const el = document.createElement('section');
      el.dataset.part = String(i);
      el.appendChild(c.content);
      // Content placed above the reader must not change height later, or the text would jump.
      if (settle)
        await Promise.all(
          [...el.querySelectorAll('img')].map((img) => {
            img.loading = 'eager';
            return img.decode().catch(() => undefined);
          }),
        );
      return { el, release: c.release };
    },
    [book],
  );

  /** The part crossing the reading line near the top of the screen. */
  const locate = () => {
    const box = scroller.current;
    const host = page.current;
    if (!box || !host || flow.current.end < 0) return null;
    const line = box.getBoundingClientRect().top + 96;
    let at: HTMLElement | null = null;
    for (const el of host.children) {
      if (el.getBoundingClientRect().top <= line) at = el as HTMLElement;
    }
    at ??= host.firstElementChild as HTMLElement | null;
    return at ? { at, line, box } : null;
  };

  const measure = useCallback(() => {
    const found = locate();
    if (!found) return;
    const { at, line, box } = found;
    const rect = at.getBoundingClientRect();
    const here = Number(at.dataset.part);
    setChapter(here);
    // Several entries can point into one part; the one being read is the last already passed.
    let index = -1;
    (book?.toc ?? []).forEach((item, i) => {
      if (item.chapter > here) return;
      const anchor =
        item.chapter === here && item.fragment
          ? at.querySelector(`[data-anchor="${CSS.escape(item.fragment)}"]`)
          : null;
      if (!anchor || anchor.getBoundingClientRect().top <= line) index = i;
    });
    setEntry(index);
    setFraction(rect.height ? Math.max(0, Math.min(1, (line - 96 - rect.top) / rect.height)) : 0);
    // Read means standing at the very end. Moving back into the book (reading it again, or
    // having only peeked at the end) makes it a book in progress again.
    const left = box.scrollHeight - box.scrollTop - box.clientHeight;
    const last = !!book && flow.current.end === book.length - 1;
    landed.current ??= box.scrollTop;
    if (last && left < 160) setFinished(true);
    else if (
      (!last || left > box.clientHeight * 1.5) &&
      Math.abs(box.scrollTop - landed.current) > box.clientHeight / 2
    )
      setFinished(false);
  }, [book]);

  const fill = useCallback(async () => {
    const f = flow.current;
    const box = scroller.current;
    const host = page.current;
    if (!book || !box || !host || f.busy || f.end < 0) return;
    f.busy = true;
    const gen = f.gen;
    try {
      for (let guard = 0; guard < 6; guard++) {
        const view = box.clientHeight;
        if (box.scrollHeight - box.scrollTop - view < view * 2 && f.end < book.length - 1) {
          const next = await build(f.end + 1, false);
          if (gen !== f.gen) return next.release();
          host.appendChild(next.el);
          f.releases.set(++f.end, next.release);
          const first = part(f.start);
          if (
            f.end - f.start >= KEEP &&
            first &&
            topOf(first) + first.offsetHeight < box.scrollTop - view
          ) {
            const height = first.offsetHeight;
            first.remove();
            box.scrollTop -= height;
            f.releases.get(f.start)?.();
            f.releases.delete(f.start++);
          }
        } else if (box.scrollTop < view && f.start > 0) {
          const prev = await build(f.start - 1, true);
          if (gen !== f.gen) return prev.release();
          const before = box.scrollHeight;
          host.prepend(prev.el);
          box.scrollTop += box.scrollHeight - before;
          f.releases.set(--f.start, prev.release);
          const last = part(f.end);
          if (f.end - f.start >= KEEP && last && topOf(last) > box.scrollTop + view * 2) {
            last.remove();
            f.releases.get(f.end)?.();
            f.releases.delete(f.end--);
          }
        } else break;
      }
      setTail(f.end === book.length - 1);
    } catch {
      setFailed(true);
    } finally {
      if (gen === f.gen) f.busy = false;
    }
  }, [book, build]);

  /** Starts the page over at one part: on opening, and for jumps to a part not on the page. */
  const open = useCallback(
    async (at: number, land: { offset?: number; fragment?: string }) => {
      const f = flow.current;
      const box = scroller.current;
      const host = page.current;
      if (!book || !box || !host) return;
      const gen = ++f.gen;
      f.busy = true;
      f.releases.forEach((release) => release());
      f.releases.clear();
      f.end = -1;
      try {
        const first = await build(at, true);
        if (gen !== f.gen) return first.release();
        host.replaceChildren(first.el);
        f.releases.set(at, first.release);
        f.start = f.end = at;
        landed.current = null;
        setTail(at === book.length - 1);
        setReady(true);
        const anchor = land.fragment
          ? first.el.querySelector(`[data-anchor="${CSS.escape(land.fragment)}"]`)
          : null;
        box.scrollTop = anchor
          ? topOf(anchor) - 72
          : land.offset
            ? topOf(first.el) + land.offset * first.el.offsetHeight
            : at === 0
              ? 0
              : topOf(first.el) - 72;
      } catch {
        return void setFailed(true);
      } finally {
        if (gen === f.gen) f.busy = false;
      }
      await fill();
      measure();
    },
    [book, build, fill, measure],
  );

  // Open where the reader left off. The saved position is only read once per book.
  const opened = useRef(false);
  useEffect(() => {
    if (!book || !data || opened.current) return;
    opened.current = true;
    setMarks(data.book.marks ?? []);
    void open(Math.min(data.book.page, book.length - 1), { offset: data.book.offset ?? 0 });
  }, [book, data, open]);
  useEffect(() => {
    const f = flow.current;
    return () => {
      f.gen++;
      f.releases.forEach((release) => release());
    };
  }, []);

  const go = useCallback(
    (to: number, fragment?: string) => {
      if (!book) return;
      const next = Math.max(0, Math.min(book.length - 1, to));
      const here = part(next);
      if (!here) return void open(next, { fragment });
      const anchor = fragment
        ? here.querySelector(`[data-anchor="${CSS.escape(fragment)}"]`)
        : null;
      scroller.current!.scrollTop = next === 0 && !anchor ? 0 : topOf(anchor ?? here) - 72;
    },
    [book, open],
  );
  /** Lands on an exact spot: a bookmark, or a point on the progress slider. */
  const goAt = (to: number, offset: number) => {
    const here = part(to);
    if (!here) return void open(to, { offset });
    scroller.current!.scrollTop = topOf(here) + offset * here.offsetHeight;
  };

  const frame = useRef(0);
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      measure();
      void fill();
    });
  };

  // Changing the typography reflows the book; keep the reader on the same passage.
  const spot = useRef({ chapter, fraction, place: '' });
  const look = [
    prefs.size,
    prefs.font,
    prefs.width,
    prefs.weight,
    prefs.leading,
    prefs.spacing,
    prefs.align,
  ].join();
  useLayoutEffect(() => {
    const here = part(spot.current.chapter);
    if (here && scroller.current)
      scroller.current.scrollTop = topOf(here) + spot.current.fraction * here.offsetHeight;
    void fill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look]);

  // The reading position is remembered with the book, in this browser. It is also written
  // when the reader leaves, so switching volume never loses the last few lines.
  const dirty = useRef(false);
  const save = useCallback(() => {
    if (!dirty.current) return;
    dirty.current = false;
    const s = spot.current;
    void shelf.patch(id, { page: s.chapter, offset: s.fraction, place: s.place });
  }, [id]);
  useEffect(() => {
    if (!ready) return;
    dirty.current = true;
    const timer = window.setTimeout(save, 600);
    return () => clearTimeout(timer);
  }, [ready, chapter, fraction, save]);
  useEffect(() => {
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [save]);
  const stored = useRef<boolean | null>(null);
  useEffect(() => {
    if (!data || finished === null) return;
    stored.current ??= !!data.book.finished;
    if (stored.current === finished) return;
    stored.current = finished;
    void shelf.edit([id], { finished });
  }, [finished, data, id]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,[role="dialog"],[role="slider"],[data-radix-popper-content-wrapper]',
        )
      )
        return;
      if (e.key === 'ArrowRight') go(chapter + 1);
      else if (e.key === 'ArrowLeft') go(fraction > 0.02 ? chapter : chapter - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, chapter, fraction]);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  useEffect(() => {
    if (ready) scroller.current?.focus({ preventScroll: true });
  }, [ready]);

  // Links inside the book move the reader; nothing in a book can navigate the app itself.
  const follow = (target: EventTarget) => {
    const link = (target as HTMLElement).closest<HTMLElement>('[data-chapter]');
    if (!link) return false;
    go(Number(link.dataset.chapter), link.dataset.fragment);
    return true;
  };
  /** A tap on the text shows or hides the toolbars; on a phone the side edges turn the page. */
  const tap = (e: MouseEvent) => {
    if (follow(e.target)) return;
    if ((e.target as HTMLElement).closest('a,button,[data-end]')) return;
    if (window.getSelection()?.toString()) return;
    const box = scroller.current!;
    const x = e.clientX / window.innerWidth;
    if (window.matchMedia('(pointer: coarse)').matches && (x < 0.22 || x > 0.78)) {
      box.scrollBy({ top: (x < 0.5 ? -1 : 1) * (box.clientHeight - 64) });
      return setChrome(false);
    }
    setChrome((c) => !c);
  };
  const touchY = useRef(0);

  if (isLoading) return <Screen>{<p className="text-ink-muted">{t.common.loading}</p>}</Screen>;
  const backButton = (
    <Button asChild>
      <Link to="/tu-sach">{r.toShelf}</Link>
    </Button>
  );
  if (!data || !file)
    return (
      <Screen>
        <EmptyState
          icon={FileQuestion}
          title={r.notFound}
          body={r.notFoundBody}
          action={backButton}
        />
      </Screen>
    );
  if (failed)
    return (
      <Screen>
        <EmptyState
          icon={FileWarning}
          title={r.unreadable}
          body={r.unreadableBody}
          action={backButton}
        />
      </Screen>
    );
  if (!book)
    return (
      <div className="grid h-svh place-items-center bg-(--bg)" style={themeVars(prefs.theme)}>
        <p className="text-ink-muted">{r.opening}</p>
      </div>
    );

  const total = book.length;
  const position = (chapter + fraction) / total;
  const percent = (finished ?? data.book.finished) ? 100 : Math.round(position * 100);
  const toc: TocItem[] = book.toc.length
    ? book.toc
    : Array.from({ length: total }, (_, i) => ({ label: r.part(i + 1), chapter: i, depth: 0 }));
  const current = book.toc.length ? entry : chapter;
  const heading = toc[current]?.label ?? '';
  spot.current = { chapter, fraction, place: heading };
  const home = series ? `/tu-sach/bo/${series.id}` : '/tu-sach';
  const volumeName = data.book.volume || data.book.title;
  const marked = marks?.find((m) => m.chapter === chapter && Math.abs(m.offset - fraction) < 0.004);

  const saveMarks = (next: Mark[]) => {
    setMarks(next);
    void shelf.edit([id], { marks: next });
  };
  const toggleMark = () => {
    if (marked) return saveMarks(marks!.filter((m) => m.id !== marked.id));
    const here = locate();
    let preview = '';
    if (here)
      for (const el of here.at.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote')) {
        if (el.getBoundingClientRect().bottom < here.line - 40) continue;
        preview = (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
        if (preview) break;
      }
    saveMarks(
      [
        ...(marks ?? []),
        {
          id: crypto.randomUUID(),
          chapter,
          offset: fraction,
          label: heading || r.part(chapter + 1),
          preview,
          at: Date.now(),
        },
      ].sort((a, b) => a.chapter - b.chapter || a.offset - b.offset),
    );
    toast.success(r.bookmarked);
  };
  const jump = (value: number) => {
    const x = Math.min(total - 0.0001, Math.max(0, (value / 1000) * total));
    goAt(Math.floor(x), x - Math.floor(x));
  };
  const needle = tocQuery.trim().toLowerCase();
  const tocShown = toc
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => !needle || item.label.toLowerCase().includes(needle));
  const pill =
    'inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors duration-150';
  const field =
    'h-9 w-full rounded-lg bg-white/[0.06] pl-9 pr-3 text-sm outline-none placeholder:text-ink-faint focus:bg-white/10';
  const looksPanel = <Appearance prefs={prefs} set={setPrefs} />;

  return (
    <div
      className="relative h-svh overflow-hidden bg-(--bg) text-ink transition-colors duration-300"
      style={themeVars(prefs.theme)}
      onMouseMove={(e) => {
        if (!chrome && (e.clientY < 56 || e.clientY > window.innerHeight - 56)) setChrome(true);
      }}
    >
      <div
        ref={scroller}
        tabIndex={0}
        onScroll={onScroll}
        onClick={tap}
        onWheel={(e) => {
          if (e.deltaY > 4 && chrome && e.currentTarget.scrollTop > 80) setChrome(false);
        }}
        onTouchStart={(e) => {
          touchY.current = e.touches[0]!.clientY;
        }}
        onTouchMove={(e) => {
          if (chrome && touchY.current - e.touches[0]!.clientY > 24) setChrome(false);
        }}
        data-lenis-prevent
        className="absolute inset-0 overflow-y-auto overscroll-contain outline-none [overflow-anchor:none]"
      >
        <div
          className="mx-auto px-5 pb-32 pt-20 sm:px-8 sm:pt-24"
          style={{ maxWidth: WIDTHS[prefs.width] ?? WIDTHS.normal }}
        >
          <div
            ref={page}
            lang={book.language || 'vi'}
            onKeyDown={(e) => {
              if (e.key === 'Enter') follow(e.target);
            }}
            className={cn('epub-page', FONTS[prefs.font] ?? FONTS.serif)}
            style={
              {
                fontSize: prefs.size,
                fontWeight: prefs.weight === 'medium' ? 500 : 400,
                textAlign: prefs.align,
                '--rd-leading': LEADINGS[prefs.leading] ?? 1.75,
                '--rd-gap':
                  prefs.spacing === 'none' ? '0' : prefs.spacing === 'wide' ? '1.5em' : '1em',
                '--rd-indent': prefs.spacing === 'none' ? '1.6em' : '0',
              } as CSSProperties
            }
          />
          {tail ? (
            <div
              data-end
              className="mt-16 flex flex-col items-center gap-5 border-t border-line pt-10 text-center font-sans"
            >
              <BookmarkCheck className="size-7 text-ink-muted" aria-hidden />
              <div>
                <p className="font-display text-xl font-semibold">
                  {series ? r.finished(volumeName) : r.finishedBook}
                </p>
                {series && <p className="mt-1 text-sm text-ink-muted">{series.title}</p>}
                {series && !nextVolume && <p className="mt-3 text-sm text-ink-muted">{r.noNext}</p>}
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                {nextVolume ? (
                  <Link to={readerPath(nextVolume)} className={cn(pill, 'bg-(--ink) text-(--bg)')}>
                    {r.next(nextVolume.volume || nextVolume.title)}
                    <ChevronRight className="size-4" />
                  </Link>
                ) : (
                  series && (
                    <Link to={`${home}?nhap=1`} className={cn(pill, 'bg-(--ink) text-(--bg)')}>
                      <Plus className="size-4" /> {r.importNext}
                    </Link>
                  )
                )}
                <Link
                  to={home}
                  className={cn(
                    pill,
                    series
                      ? 'border border-line-strong hover:bg-(--rd-hover)'
                      : 'bg-(--ink) text-(--bg)',
                  )}
                >
                  {series ? r.toSeries : r.toShelf}
                </Link>
                <button
                  type="button"
                  onClick={() => go(0)}
                  className={cn(pill, 'text-ink-muted hover:bg-(--rd-hover) hover:text-ink')}
                >
                  <RotateCcw className="size-4" /> {series ? r.again : r.againBook}
                </button>
              </div>
            </div>
          ) : (
            <p className="t-meta py-10 text-center font-sans" aria-live="polite">
              {ready ? r.loadingNext : r.opening}
            </p>
          )}
        </div>
      </div>

      {/* Toolbars float over the page, so showing or hiding them never moves the text. */}
      <header
        onFocus={() => setChrome(true)}
        className={cn(
          'absolute inset-x-0 top-0 z-20 border-b border-line bg-(--rd-bar) pt-[env(safe-area-inset-top)] transition-transform duration-200 ease-(--ease-out) motion-reduce:transition-none',
          !chrome && '-translate-y-full',
        )}
      >
        <div className="flex h-14 items-center gap-0.5 px-1.5 sm:px-4">
          <Link to={home} aria-label={series ? r.toSeries : r.toShelf} className={ICON}>
            <ArrowLeft />
          </Link>
          {series && volumes.length > 1 ? (
            <VolumePicker
              series={series}
              volumes={volumes}
              id={id}
              sub={[volumeName, heading].filter(Boolean).join(' · ')}
              here={r.percent(percent)}
            />
          ) : (
            <div className="min-w-0 px-2">
              <p className="truncate text-sm font-semibold">{series?.title ?? data.book.title}</p>
              <p className="truncate text-xs text-ink-muted">
                {[series && volumeName, heading].filter(Boolean).join(' · ') || data.book.author}
              </p>
            </div>
          )}
          <div className="ml-auto flex shrink-0 items-center">
            <IconBtn aria-label={r.toc} title={r.toc} onClick={() => setDrawer('toc')}>
              <List />
            </IconBtn>
            {wide ? (
              <Popover>
                <PopoverTrigger asChild>
                  <IconBtn aria-label={r.appearance} title={r.appearance}>
                    <Type />
                  </IconBtn>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="max-h-[80svh] w-[22rem] overflow-y-auto"
                  data-lenis-prevent
                >
                  {looksPanel}
                </PopoverContent>
              </Popover>
            ) : (
              <IconBtn
                aria-label={r.appearance}
                title={r.appearance}
                onClick={() => setLooks(true)}
              >
                <Type />
              </IconBtn>
            )}
            <IconBtn
              aria-label={marked ? r.unbookmark : r.bookmark}
              title={marked ? r.unbookmark : r.bookmark}
              aria-pressed={!!marked}
              onClick={toggleMark}
            >
              <Bookmark className={cn(marked && 'fill-current')} />
            </IconBtn>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconBtn aria-label={r.more} title={r.more}>
                  <MoreVertical />
                </IconBtn>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                <DropdownMenuItem onSelect={() => setDrawer('marks')}>
                  <Bookmark /> {r.marksTab}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => go(0)}>
                  <RotateCcw /> {r.restart}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    void (
                      full
                        ? document.exitFullscreen()
                        : document.documentElement.requestFullscreen()
                    ).catch(() => undefined)
                  }
                >
                  {full ? <Minimize /> : <Maximize />} {full ? r.exitFullscreen : r.fullscreen}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {series && (
                  <DropdownMenuItem asChild>
                    <Link to={home}>
                      <ArrowLeft /> {r.toSeries}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link to="/tu-sach">
                    <LibraryBig /> {r.toShelf}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <footer
        onFocus={() => setChrome(true)}
        className={cn(
          'absolute inset-x-0 bottom-0 z-20 border-t border-line bg-(--rd-bar) px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 transition-transform duration-200 ease-(--ease-out) motion-reduce:transition-none sm:px-5',
          !chrome && 'translate-y-full',
        )}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-1 sm:gap-2">
          <IconBtn
            aria-label={r.prevPart}
            title={r.prevPart}
            disabled={chapter === 0 && fraction < 0.02}
            onClick={() => go(fraction > 0.02 ? chapter : chapter - 1)}
          >
            <ChevronLeft />
          </IconBtn>
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
              <span className="truncate text-ink-muted">{heading || r.part(chapter + 1)}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {r.percent(drag === null ? percent : Math.round(drag / 10))}
              </span>
            </div>
            <Slider
              aria-label={r.slider}
              min={0}
              max={1000}
              step={1}
              value={[drag ?? Math.round(position * 1000)]}
              onValueChange={([v]) => setDrag(v!)}
              onValueCommit={([v]) => {
                jump(v!);
                setDrag(null);
              }}
              className="h-5 [&>span:first-child]:bg-(--line-strong) [&>span:first-child>span]:bg-(--ink) [&_[role=slider]]:border-(--bg) [&_[role=slider]]:bg-(--ink)"
            />
          </div>
          <IconBtn
            aria-label={r.nextPart}
            title={r.nextPart}
            disabled={chapter >= total - 1}
            onClick={() => go(chapter + 1)}
          >
            <ChevronRight />
          </IconBtn>
        </div>
      </footer>
      {/* With the toolbars away, a hairline still shows how far along the book is. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-0.5 bg-(--line)"
        aria-hidden
      >
        <div className="h-full bg-(--ink-faint)" style={{ width: `${percent}%` }} />
      </div>

      <Sheet open={looks && !wide} onOpenChange={setLooks}>
        <SheetContent
          side="bottom"
          className="max-h-[85svh] overflow-y-auto rounded-t-3xl px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5"
          data-lenis-prevent
        >
          <SheetHeader className="mb-4 text-left">
            <SheetTitle>{r.appearance}</SheetTitle>
          </SheetHeader>
          {looksPanel}
        </SheetContent>
      </Sheet>

      <Sheet
        open={!!drawer}
        onOpenChange={(o) => {
          if (o) return;
          setDrawer(null);
          setTocQuery('');
        }}
      >
        <SheetContent
          side="left"
          className="flex w-[min(88vw,380px)] flex-col gap-0 p-0 sm:max-w-none"
        >
          <SheetHeader className="flex-row items-center gap-3 space-y-0 border-b border-line px-5 py-4 pr-14 text-left">
            <div className="w-11 shrink-0">
              <Cover blob={data.book.cover} title="" lift={false} className="rounded-[4px]" />
            </div>
            <div className="min-w-0">
              <SheetTitle className="truncate text-base">
                {series?.title ?? data.book.title}
              </SheetTitle>
              <p className="truncate text-sm text-ink-muted">
                {[series && volumeName, data.book.author].filter(Boolean).join(' · ')}
              </p>
            </div>
          </SheetHeader>
          <div className="flex gap-1 border-b border-line px-3 pt-2" role="tablist">
            {(
              [
                ['toc', r.tocTab],
                ['marks', `${r.marksTab}${marks?.length ? ` (${marks.length})` : ''}`],
              ] as const
            ).map(([k, name]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={drawer === k}
                onClick={() => setDrawer(k)}
                className={cn(
                  '-mb-px border-b-2 px-3 pb-2.5 pt-1.5 text-sm font-medium transition-colors',
                  drawer === k
                    ? 'border-ink text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink',
                )}
              >
                {name}
              </button>
            ))}
          </div>
          {drawer === 'marks' ? (
            <ul className="min-h-0 flex-1 overflow-y-auto p-2" data-lenis-prevent>
              {!marks?.length && <li className="t-meta px-3 py-3">{r.noMarks}</li>}
              {marks?.map((m) => (
                <li key={m.id} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      goAt(Math.min(m.chapter, total - 1), m.offset);
                      setDrawer(null);
                    }}
                    className="w-full rounded-lg py-2.5 pl-3 pr-11 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <span className="block truncate text-sm font-semibold">{m.label}</span>
                    {m.preview && (
                      <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-ink-muted">
                        {m.preview}
                      </span>
                    )}
                    <span className="mt-1 block text-[11px] text-ink-faint">
                      {new Date(m.at).toLocaleDateString('vi-VN')} ·{' '}
                      {r.percent(Math.round(((m.chapter + m.offset) / total) * 100))}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => saveMarks(marks.filter((x) => x.id !== m.id))}
                    aria-label={`${r.removeMark}: ${m.label}`}
                    title={r.removeMark}
                    className="absolute right-1.5 top-2 grid size-8 place-items-center rounded-full text-ink-muted hover:bg-white/10 hover:text-ink"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              {toc.length > 12 && (
                <div className="relative border-b border-line p-2">
                  <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    value={tocQuery}
                    onChange={(e) => setTocQuery(e.target.value)}
                    placeholder={r.tocSearch}
                    aria-label={r.tocSearch}
                    className={field}
                  />
                </div>
              )}
              <ol className="min-h-0 flex-1 overflow-y-auto p-2" data-lenis-prevent>
                {!book.toc.length && <li className="t-meta px-3 py-2">{r.tocNone}</li>}
                {!tocShown.length && <li className="t-meta px-3 py-2">{r.tocNoMatch}</li>}
                {tocShown.map(({ item, i }) => (
                  <li key={i}>
                    <button
                      type="button"
                      aria-current={i === current ? 'true' : undefined}
                      onClick={() => {
                        go(item.chapter, item.fragment);
                        setDrawer(null);
                        setTocQuery('');
                      }}
                      style={{ paddingLeft: 12 + Math.min(item.depth, 3) * 16 }}
                      className={cn(
                        'w-full rounded-lg py-2.5 pr-3 text-left text-sm transition-colors hover:bg-white/[0.06]',
                        i === current ? 'bg-white/[0.08] font-semibold text-ink' : 'text-ink-muted',
                      )}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
