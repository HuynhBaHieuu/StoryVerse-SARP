import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  LayoutGrid,
  Maximize,
  Minimize,
  Settings2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import * as t from '@/i18n/app';
import { useLocal } from '@/lib/local';
import { shelf, useShelfBook } from '@/lib/shelf';
import { cn } from '@/lib/utils';

const r = t.imageReader;
type Layout = keyof typeof r.layouts;
type Fit = keyof typeof r.fits;
interface Prefs {
  layout: Layout;
  fit: Fit;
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

export default function ImageReaderPage() {
  const { id = '' } = useParams();
  const { data, isLoading } = useShelfBook(id);
  const [prefs, setPrefs] = useLocal<Prefs>('sv-image-reader', { layout: 'single', fit: 'height' });
  const [page, setPage] = useState(0);
  const [rtl, setRtl] = useState(true);
  const [marks, setMarks] = useState<number[]>([]);
  const [zoom, setZoom] = useState(1);
  const [chrome, setChrome] = useState(true);
  const [panel, setPanel] = useState<'thumbs' | 'marks' | null>(null);
  const [full, setFull] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const idle = useRef<number>();
  const ready = useRef(false);

  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = (data?.pages ?? []).map((b) => URL.createObjectURL(b));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [data]);
  const total = urls.length;
  const layout: Layout = prefs.layout === 'double' && innerWidth < 810 ? 'single' : prefs.layout;
  const step = layout === 'double' ? 2 : 1;

  useEffect(() => {
    if (!data || ready.current) return;
    ready.current = true;
    setPage(Math.min(data.book.page, data.pages.length - 1));
    setRtl(data.book.rtl);
    setMarks(data.book.bookmarks);
  }, [data]);

  // Progress, direction and bookmarks are remembered with the book, in this browser.
  useEffect(() => {
    if (!ready.current) return;
    const id2 = window.setTimeout(() => void shelf.patch(id, { page, rtl, bookmarks: marks }), 400);
    return () => clearTimeout(id2);
  }, [id, page, rtl, marks]);

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(total - 1, to));
      setPage(next);
      if (layout === 'vertical')
        document.getElementById(`pg-${next}`)?.scrollIntoView({ block: 'start' });
      else stage.current?.scrollTo({ top: 0, left: 0 });
    },
    [total, layout],
  );

  // The toolbars fade out while reading and return on any pointer or key activity.
  const wake = useCallback(() => {
    setChrome(true);
    clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setChrome(false), 3200);
  }, []);
  useEffect(() => {
    wake();
    return () => clearTimeout(idle.current);
  }, [wake]);
  useEffect(() => {
    if (panel) {
      clearTimeout(idle.current);
      setChrome(true);
    }
  }, [panel]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,[role="slider"],[role="dialog"]')) return;
      const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
      const back = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (layout !== 'vertical' && (e.key === fwd || e.key === ' ' || e.key === 'PageDown')) {
        e.preventDefault();
        go(page + step);
      } else if (layout !== 'vertical' && (e.key === back || e.key === 'PageUp')) {
        e.preventDefault();
        go(page - step);
      } else if (e.key === 'f') void toggleFull();
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, z + 0.25));
      else if (e.key === '-') setZoom((z) => Math.max(0.5, z - 0.25));
      else if (e.key === '0') setZoom(1);
      wake();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggleFull = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : root.current?.requestFullscreen().catch(() => undefined);

  // Vertical mode: the page in view is the current one.
  useEffect(() => {
    if (layout !== 'vertical' || !total) return;
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (top) setPage(Number((top.target as HTMLElement).dataset.i));
      },
      { root: stage.current, threshold: [0.3, 0.6] },
    );
    stage.current?.querySelectorAll('[data-i]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [layout, total]);

  if (isLoading)
    return (
      <div className="grid h-svh place-items-center bg-black text-ink-muted">
        {t.common.loading}
      </div>
    );
  if (!data)
    return (
      <div className="grid min-h-svh place-items-center bg-[#060606]">
        <EmptyState
          icon={FileQuestion}
          title={r.notFound}
          body={r.notFoundBody}
          action={
            <Button asChild>
              <Link to="/tu-sach">{r.back}</Link>
            </Button>
          }
        />
      </div>
    );

  if (data.book.kind === 'epub') return <Navigate to={`/doc-sach/${id}`} replace />;

  const marked = marks.includes(page);
  const toggleMark = () =>
    setMarks((m) => (marked ? m.filter((x) => x !== page) : [...m, page].sort((a, b) => a - b)));
  const spread = layout === 'double' ? [page, page + 1].filter((i) => i < total) : [page];
  const shown = rtl ? [...spread].reverse() : spread;
  const img = cn(
    'block select-none bg-[#111]',
    prefs.fit === 'height' ? 'h-full w-auto max-w-none' : 'h-auto w-full',
  );
  const bar =
    'absolute inset-x-0 z-20 flex items-center gap-2 bg-[#0a0a09]/92 px-3 text-ink backdrop-blur-md transition-[opacity,transform] duration-300 sm:px-5';
  const icon = 'size-10 shrink-0 rounded-full';

  return (
    <div
      ref={root}
      onPointerMove={wake}
      onPointerDown={wake}
      className={cn('relative h-svh overflow-hidden bg-black text-ink', !chrome && 'cursor-none')}
    >
      <header
        className={cn(
          bar,
          'top-0 h-14 border-b border-white/10',
          !chrome && 'pointer-events-none -translate-y-full opacity-0',
        )}
      >
        <Button asChild variant="ghost" size="icon" className={icon}>
          <Link to="/tu-sach" aria-label={r.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{data.book.title}</p>
          {data.book.volume && (
            <p className="truncate text-xs text-ink-muted">{data.book.volume}</p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className={cn(icon, 'max-sm:hidden')}
          onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
          aria-label={r.zoomOut}
        >
          <ZoomOut />
        </Button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          aria-label={r.zoomReset}
          className="w-12 rounded-md text-center text-xs font-medium tabular-nums text-ink-muted hover:text-ink max-sm:hidden"
        >
          {Math.round(zoom * 100)}%
        </button>
        <Button
          variant="ghost"
          size="icon"
          className={cn(icon, 'max-sm:hidden')}
          onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
          aria-label={r.zoomIn}
        >
          <ZoomIn />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={icon}
          onClick={toggleMark}
          aria-pressed={marked}
          aria-label={marked ? r.removeBookmark : r.addBookmark}
        >
          {marked ? <BookmarkCheck className="text-gold" /> : <Bookmark />}
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className={icon} aria-label={r.settings}>
              <Settings2 />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 space-y-4">
            <Seg
              label={r.layout}
              value={prefs.layout}
              options={Object.entries(r.layouts) as [Layout, string][]}
              onChange={(v) => setPrefs({ ...prefs, layout: v })}
            />
            <Seg
              label={r.direction}
              value={rtl ? 'rtl' : 'ltr'}
              options={[
                ['ltr', r.ltr],
                ['rtl', r.rtl],
              ]}
              onChange={(v) => setRtl(v === 'rtl')}
            />
            <Seg
              label={r.fit}
              value={prefs.fit}
              options={Object.entries(r.fits) as [Fit, string][]}
              onChange={(v) => setPrefs({ ...prefs, fit: v })}
            />
          </PopoverContent>
        </Popover>
        <Button
          variant="ghost"
          size="icon"
          className={cn(icon, 'max-sm:hidden')}
          onClick={() => void toggleFull()}
          aria-label={full ? r.exitFullscreen : r.fullscreen}
        >
          {full ? <Minimize /> : <Maximize />}
        </Button>
      </header>

      <div
        ref={stage}
        data-lenis-prevent
        onClick={(e) => {
          if (layout === 'vertical') return void setChrome((c) => !c);
          const x = e.clientX / innerWidth;
          if (x > 0.36 && x < 0.64) return void setChrome((c) => !c);
          const fwd = rtl ? x < 0.5 : x > 0.5;
          go(page + (fwd ? step : -step));
        }}
        className={cn('size-full overflow-auto', layout !== 'vertical' && 'flex')}
      >
        {layout === 'vertical' ? (
          <div className="mx-auto py-14" style={{ width: `min(100%, ${760 * zoom}px)` }}>
            {urls.map((u, i) => (
              <img
                key={u}
                id={`pg-${i}`}
                data-i={i}
                src={u}
                alt={t.shelfPage.importer.page(i + 1)}
                loading={Math.abs(i - page) < 3 ? 'eager' : 'lazy'}
                className="block w-full bg-[#111]"
              />
            ))}
            <p className="py-10 text-center text-sm text-ink-muted">{r.end}</p>
          </div>
        ) : (
          <div
            key={page}
            className="m-auto flex animate-[page-in_.28s_var(--ease-out)] items-center justify-center"
            style={
              prefs.fit === 'height'
                ? { height: `${100 * zoom}%`, minWidth: 'min-content' }
                : { width: `${(layout === 'double' ? 100 : Math.min(100, 62)) * zoom}%` }
            }
          >
            {shown.map((i) => (
              <img
                key={i}
                src={urls[i]}
                alt={t.shelfPage.importer.page(i + 1)}
                draggable={false}
                className={cn(img, prefs.fit === 'width' && layout === 'double' && 'w-1/2')}
              />
            ))}
          </div>
        )}
      </div>

      {layout !== 'vertical' && (
        <>
          {(
            [
              ['left', rtl ? r.next : r.prev, rtl ? step : -step, ChevronLeft],
              ['right', rtl ? r.prev : r.next, rtl ? -step : step, ChevronRight],
            ] as const
          ).map(([side, label, d, Icon]) => (
            <button
              key={side}
              type="button"
              aria-label={label}
              disabled={page + d < 0 || page + d > total - 1 + (step - 1)}
              onClick={() => go(page + d)}
              className={cn(
                'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-[#0a0a09]/80 text-ink backdrop-blur-md transition-opacity duration-300 hover:bg-[#1a1a18] disabled:opacity-0 max-tablet:hidden',
                side === 'left' ? 'left-4' : 'right-4',
                !chrome && 'opacity-0',
              )}
            >
              <Icon className="size-5" aria-hidden />
            </button>
          ))}
        </>
      )}

      <footer
        className={cn(
          bar,
          'bottom-0 h-16 border-t border-white/10',
          !chrome && 'pointer-events-none translate-y-full opacity-0',
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          className={icon}
          onClick={() => setPanel('thumbs')}
          aria-label={r.thumbnails}
        >
          <LayoutGrid />
        </Button>
        <Slider
          aria-label={r.slider}
          min={1}
          max={Math.max(1, total)}
          step={1}
          dir={rtl ? 'rtl' : 'ltr'}
          inverted={false}
          value={[page + 1]}
          onValueChange={([v]) => go((v ?? 1) - 1)}
          className="flex-1"
        />
        <p className="w-16 shrink-0 text-right text-sm font-medium tabular-nums">
          {r.page(page + 1, total)}
        </p>
        <Button
          variant="ghost"
          size="icon"
          className={icon}
          onClick={() => setPanel('marks')}
          aria-label={r.bookmarks}
        >
          <Bookmark />
        </Button>
      </footer>

      <Sheet open={!!panel} onOpenChange={(o) => !o && setPanel(null)}>
        <SheetContent
          side={panel === 'marks' ? 'right' : 'left'}
          className="flex w-full flex-col gap-0 p-0 sm:max-w-sm"
        >
          <SheetHeader className="border-b border-line px-5 py-4">
            <SheetTitle>{panel === 'marks' ? r.bookmarks : r.thumbnails}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4" data-lenis-prevent>
            {panel === 'marks' && !marks.length ? (
              <p className="t-meta p-2">{r.noBookmarks}</p>
            ) : (
              <ol className="grid grid-cols-3 gap-3">
                {(panel === 'marks' ? marks : urls.map((_, i) => i)).map((i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => {
                        setPanel(null);
                        // Wait for the sheet to release scroll before jumping.
                        setTimeout(() => go(i), 60);
                      }}
                      aria-current={i === page ? 'page' : undefined}
                      className={cn(
                        'relative block w-full overflow-hidden rounded-md ring-1 ring-line transition-shadow hover:ring-lantern',
                        i === page && 'ring-2 ring-mode',
                      )}
                    >
                      <img
                        src={urls[i]}
                        alt={t.shelfPage.importer.page(i + 1)}
                        loading="lazy"
                        className="aspect-[2/3] w-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-[#0a0a09]/85 py-0.5 text-center text-[11px] font-medium tabular-nums">
                        {i + 1}
                        {marks.includes(i) && (
                          <Bookmark
                            className="ml-1 inline size-3 fill-gold text-gold"
                            aria-hidden
                          />
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
