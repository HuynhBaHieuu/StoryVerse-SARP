import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  FileWarning,
  List,
  Minus,
  Plus,
  Settings2,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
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
  const [chapter, setChapter] = useState(0);
  const [shown, setShown] = useState(-1);
  const [fraction, setFraction] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  /** Where to land once the chapter is on screen: a fraction of its height, or an anchor. */
  const landing = useRef<{ offset?: number; fragment?: string }>({});

  const file = data?.book.kind === 'epub' ? data.pages[0] : undefined;
  useEffect(() => {
    if (!file || !data) return;
    let alive = true;
    openEpub(file)
      .then((b) => {
        if (!alive) return;
        landing.current = { offset: data.book.offset ?? 0 };
        setChapter(Math.min(data.book.page, b.length - 1));
        setBook(b);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
    // The saved position is only read once, when the file opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  // Build the chapter as safe DOM and place the reader where they left off.
  useEffect(() => {
    if (!book) return;
    let alive = true;
    let release = () => {};
    book
      .chapter(chapter)
      .then((c) => {
        if (!alive) return c.release();
        release = c.release;
        page.current?.replaceChildren(c.content);
        setShown(chapter);
        const box = scroller.current;
        if (!box) return;
        const { offset, fragment } = landing.current;
        landing.current = {};
        const anchor = fragment
          ? page.current?.querySelector(`[data-anchor="${CSS.escape(fragment)}"]`)
          : null;
        if (anchor) anchor.scrollIntoView({ block: 'start' });
        else box.scrollTop = (offset ?? 0) * Math.max(0, box.scrollHeight - box.clientHeight);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      release();
    };
  }, [book, chapter]);

  const go = useCallback(
    (to: number, fragment?: string) => {
      if (!book) return;
      const next = Math.max(0, Math.min(book.length - 1, to));
      if (next === chapter) {
        const anchor = fragment
          ? page.current?.querySelector(`[data-anchor="${CSS.escape(fragment)}"]`)
          : null;
        if (anchor) anchor.scrollIntoView({ block: 'start' });
        else scroller.current?.scrollTo({ top: 0 });
        return;
      }
      landing.current = { fragment };
      setFraction(0);
      setChapter(next);
    },
    [book, chapter],
  );

  const onScroll = () => {
    const box = scroller.current;
    if (!box || shown !== chapter) return;
    const room = box.scrollHeight - box.clientHeight;
    setFraction(room > 0 ? Math.min(1, box.scrollTop / room) : 1);
  };

  // The reading position is remembered with the book, in this browser.
  useEffect(() => {
    if (!book || shown !== chapter) return;
    const timer = window.setTimeout(
      () => void shelf.patch(id, { page: chapter, offset: fraction }),
      600,
    );
    return () => clearTimeout(timer);
  }, [id, book, shown, chapter, fraction]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,[role="dialog"],[data-radix-popper-content-wrapper]',
        )
      )
        return;
      if (e.key === 'ArrowRight') go(chapter + 1);
      else if (e.key === 'ArrowLeft') go(chapter - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, chapter]);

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
  const percent = Math.round(((chapter + (shown === chapter ? fraction : 0)) / total) * 100);
  const toc: TocItem[] = book.toc.length
    ? book.toc
    : Array.from({ length: total }, (_, i) => ({ label: r.part(i + 1), chapter: i, depth: 0 }));
  // The entry the reader is in: the last one that starts at or before this chapter.
  const current = toc.reduce((best, item, i) => (item.chapter <= chapter ? i : best), -1);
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
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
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
          <nav className="mt-12 flex items-center justify-between gap-3 border-t border-line pt-6">
            <Button variant="outline" disabled={chapter === 0} onClick={() => go(chapter - 1)}>
              <ChevronLeft /> {r.prev}
            </Button>
            <p className="t-meta tabular-nums">{r.position(chapter + 1, total)}</p>
            {chapter < total - 1 ? (
              <Button onClick={() => go(chapter + 1)}>
                {r.next} <ChevronRight />
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/tu-sach">{r.end}</Link>
              </Button>
            )}
          </nav>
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
