import {
  ArrowLeft,
  FileQuestion,
  FileWarning,
  List,
  Minus,
  Plus,
  Settings2,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import * as t from '@/i18n/app';
import { openEpub, type Epub, type TocItem } from '@/lib/epub';
import { useLocal } from '@/lib/local';
import { shelf, useShelfBook } from '@/lib/shelf';
import { cn } from '@/lib/utils';

const r = t.epubReader;
type Font = keyof typeof r.fonts;
type Width = keyof typeof r.widths;
interface Prefs {
  size: number;
  font: Font;
  width: Width;
}
const SIZES = [15, 17, 19, 21, 24, 28];
/** How many parts stay on the page at once. */
const KEEP = 10;
const WIDTHS: Record<Width, string> = { narrow: '34rem', normal: '42rem', wide: '52rem' };

function Screen({ children }: { children: ReactNode }) {
  return <div className="grid min-h-svh place-items-center bg-[#060606] px-5">{children}</div>;
}

function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="t-caption mb-2">{label}</legend>
      <div className="flex rounded-xl border border-line-strong p-1">
        {options.map(([k, name]) => (
          <button
            key={k}
            type="button"
            aria-pressed={value === k}
            onClick={() => onChange(k)}
            className={cn(
              'h-9 flex-1 rounded-lg px-2 text-[13px] font-medium transition-colors',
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

export default function EpubReaderPage() {
  const { id = '' } = useParams();
  const { data, isLoading } = useShelfBook(id);
  const [prefs, setPrefs] = useLocal<Prefs>('sv-epub-reader', {
    size: 19,
    font: 'serif',
    width: 'normal',
  });
  const [book, setBook] = useState<Epub | null>(null);
  const [failed, setFailed] = useState(false);
  /** The part under the top of the screen, and how far through it the reader is. */
  const [chapter, setChapter] = useState(0);
  const [fraction, setFraction] = useState(0);
  const [ready, setReady] = useState(false);
  const [tail, setTail] = useState(false);
  /** Index of the table-of-contents entry being read, or -1 before the first one. */
  const [entry, setEntry] = useState(-1);
  const [tocOpen, setTocOpen] = useState(false);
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

  const measure = useCallback(() => {
    const box = scroller.current;
    const host = page.current;
    if (!box || !host || flow.current.end < 0) return;
    const line = box.getBoundingClientRect().top + 96;
    let at: HTMLElement | null = null;
    for (const el of host.children) {
      if (el.getBoundingClientRect().top <= line) at = el as HTMLElement;
    }
    at ??= host.firstElementChild as HTMLElement | null;
    if (!at) return;
    const rect = at.getBoundingClientRect();
    const here = Number(at.dataset.part);
    setChapter(here);
    // Several entries can point into one part; the one being read is the last already passed.
    let found = -1;
    (book?.toc ?? []).forEach((item, i) => {
      if (item.chapter > here) return;
      const anchor =
        item.chapter === here && item.fragment
          ? at!.querySelector(`[data-anchor="${CSS.escape(item.fragment)}"]`)
          : null;
      if (!anchor || anchor.getBoundingClientRect().top <= line) found = i;
    });
    setEntry(found);
    setFraction(rect.height ? Math.max(0, Math.min(1, (line - 96 - rect.top) / rect.height)) : 0);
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
        setTail(at === book.length - 1);
        setReady(true);
        const anchor = land.fragment
          ? first.el.querySelector(`[data-anchor="${CSS.escape(land.fragment)}"]`)
          : null;
        box.scrollTop = anchor
          ? topOf(anchor) - 24
          : land.offset
            ? topOf(first.el) + land.offset * first.el.offsetHeight
            : at === 0
              ? 0
              : topOf(first.el) - 24;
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
      scroller.current!.scrollTop = next === 0 && !anchor ? 0 : topOf(anchor ?? here) - 24;
    },
    [book, open],
  );

  const frame = useRef(0);
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      measure();
      void fill();
    });
  };

  // Changing the type size reflows the book; keep the reader on the same passage.
  const spot = useRef({ chapter, fraction });
  spot.current = { chapter, fraction };
  useLayoutEffect(() => {
    const here = part(spot.current.chapter);
    if (here && scroller.current)
      scroller.current.scrollTop = topOf(here) + spot.current.fraction * here.offsetHeight;
    void fill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.size, prefs.font, prefs.width]);

  // The reading position is remembered with the book, in this browser.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(
      () => void shelf.patch(id, { page: chapter, offset: fraction }),
      600,
    );
    return () => clearTimeout(timer);
  }, [id, ready, chapter, fraction]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,[role="dialog"],[data-radix-popper-content-wrapper]',
        )
      )
        return;
      if (e.key === 'ArrowRight') go(chapter + 1);
      else if (e.key === 'ArrowLeft') go(fraction > 0.02 ? chapter : chapter - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, chapter, fraction]);

  // Links inside the book move the reader; nothing in a book can navigate the app itself.
  const follow = (target: EventTarget) => {
    const link = (target as HTMLElement).closest<HTMLElement>('[data-chapter]');
    if (!link) return false;
    go(Number(link.dataset.chapter), link.dataset.fragment);
    return true;
  };

  if (isLoading) return <Screen>{<p className="text-ink-muted">{t.common.loading}</p>}</Screen>;
  const backButton = (
    <Button asChild>
      <Link to="/tu-sach">{r.back}</Link>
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
  if (!book) return <Screen>{<p className="text-ink-muted">{r.opening}</p>}</Screen>;

  const total = book.length;
  const percent = Math.round(((chapter + fraction) / total) * 100);
  const toc: TocItem[] = book.toc.length
    ? book.toc
    : Array.from({ length: total }, (_, i) => ({ label: r.part(i + 1), chapter: i, depth: 0 }));
  const current = book.toc.length ? entry : chapter;
  const heading = toc[current]?.label;
  const sizeAt = Math.max(0, SIZES.indexOf(prefs.size));
  const icon = 'size-10 shrink-0 rounded-full';

  return (
    <div className="flex h-svh flex-col bg-[#060606] text-ink">
      <header className="relative z-20 flex h-14 shrink-0 items-center gap-1 border-b border-white/10 bg-[#0a0a09] px-2 sm:gap-2 sm:px-5">
        <Button asChild variant="ghost" size="icon" className={icon}>
          <Link to="/tu-sach" aria-label={r.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{data.book.title}</p>
          <p className="truncate text-xs text-ink-muted">
            {[heading, r.percent(percent)].filter(Boolean).join(' · ')}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className={icon}
          onClick={() => setTocOpen(true)}
          aria-label={r.toc}
        >
          <List />
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className={icon} aria-label={r.settings}>
              <Settings2 />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 space-y-4">
            <fieldset>
              <legend className="t-caption mb-2">{r.size}</legend>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full"
                  disabled={sizeAt === 0}
                  onClick={() => setPrefs({ ...prefs, size: SIZES[sizeAt - 1]! })}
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
                  disabled={sizeAt === SIZES.length - 1}
                  onClick={() => setPrefs({ ...prefs, size: SIZES[sizeAt + 1]! })}
                  aria-label={r.larger}
                >
                  <Plus />
                </Button>
              </div>
            </fieldset>
            <Seg
              label={r.font}
              value={prefs.font}
              options={Object.entries(r.fonts) as [Font, string][]}
              onChange={(font) => setPrefs({ ...prefs, font })}
            />
            <Seg
              label={r.width}
              value={prefs.width}
              options={Object.entries(r.widths) as [Width, string][]}
              onChange={(width) => setPrefs({ ...prefs, width })}
            />
            <p className="t-meta flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {r.safeNote}
            </p>
          </PopoverContent>
        </Popover>
        <div className="absolute inset-x-0 -bottom-px h-0.5 bg-white/10" aria-hidden>
          <div className="h-full bg-ink transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      </header>

      <div
        ref={scroller}
        onScroll={onScroll}
        data-lenis-prevent
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-anchor:none]"
      >
        <div
          className="mx-auto px-5 pb-10 pt-8 sm:px-8 sm:pt-12"
          style={{ maxWidth: WIDTHS[prefs.width] }}
        >
          <div
            ref={page}
            lang="vi"
            onClick={(e) => follow(e.target)}
            onKeyDown={(e) => e.key === 'Enter' && follow(e.target)}
            className={cn('epub-page', prefs.font === 'serif' ? 'font-serif' : 'font-sans')}
            style={{ fontSize: prefs.size }}
          />
          {tail ? (
            <div className="mt-14 flex flex-col items-center gap-4 border-t border-line pt-8 text-center">
              <p className="t-caption">{r.end}</p>
              <Button asChild variant="outline">
                <Link to="/tu-sach">
                  <ArrowLeft /> {r.back}
                </Link>
              </Button>
            </div>
          ) : (
            <p className="t-meta py-10 text-center" aria-live="polite">
              {ready ? r.loadingNext : r.opening}
            </p>
          )}
        </div>
      </div>

      <Sheet open={tocOpen} onOpenChange={setTocOpen}>
        <SheetContent side="left" className="flex w-[min(88vw,380px)] flex-col gap-0 p-0">
          <SheetHeader className="border-b border-line px-5 py-4 text-left">
            <SheetTitle>{r.toc}</SheetTitle>
            <p className="truncate text-sm text-ink-muted">
              {[data.book.title, data.book.author].filter(Boolean).join(' · ')}
            </p>
          </SheetHeader>
          <ol className="min-h-0 flex-1 overflow-y-auto p-2" data-lenis-prevent>
            {!book.toc.length && <li className="t-meta px-3 py-2">{r.noToc}</li>}
            {toc.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-current={i === current ? 'true' : undefined}
                  onClick={() => {
                    go(item.chapter, item.fragment);
                    setTocOpen(false);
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
        </SheetContent>
      </Sheet>
    </div>
  );
}
