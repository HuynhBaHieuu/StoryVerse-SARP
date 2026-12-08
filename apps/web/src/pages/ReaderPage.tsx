import { ArrowLeft, Bookmark, BookmarkPlus, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useReaderBook } from '@/lib/queries';
import { cn } from '@/lib/utils';

const THEMES = {
  paper: { bg: '#F7F6F2', ink: '#1F2430', muted: '#6B7080' },
  sepia: { bg: '#F1E7D0', ink: '#3B2F1E', muted: '#7A6A50' },
  night: { bg: '#141B2A', ink: '#D9DEE8', muted: '#8C97AD' },
} as const;
type ThemeKey = keyof typeof THEMES;

interface Settings {
  font: 'serif' | 'sans';
  size: number;
  leading: number;
  theme: ThemeKey;
}
const DEFAULTS: Settings = { font: 'serif', size: 19, leading: 1.75, theme: 'night' };

function useReaderSettings() {
  const [s, set] = useState<Settings>(() => ({
    ...DEFAULTS,
    ...JSON.parse(localStorage.getItem('sv-reader') ?? '{}'),
  }));
  useEffect(() => localStorage.setItem('sv-reader', JSON.stringify(s)), [s]);
  return [s, (patch: Partial<Settings>) => set((prev) => ({ ...prev, ...patch }))] as const;
}

function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setP(max > 0 ? Math.round((scrollY / max) * 100) : 0);
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return p;
}

export default function ReaderPage() {
  const { bookId = '' } = useParams();
  const { data: book, isLoading, isError, error, refetch } = useReaderBook(bookId);
  const [s, update] = useReaderSettings();
  const progress = useScrollProgress();
  const theme = THEMES[s.theme];

  return (
    <div className="min-h-dvh transition-colors" style={{ background: theme.bg, color: theme.ink }}>
      <div className="fixed inset-x-0 top-0 z-50 h-0.5" style={{ background: `${theme.muted}33` }}>
        <div className="h-full bg-lantern transition-[width]" style={{ width: `${progress}%` }} />
      </div>
      <header
        className="sticky top-0 z-40 backdrop-blur-md"
        style={{ background: `${theme.bg}e6` }}
      >
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-2 px-4">
          <Button variant="ghost" size="icon" asChild className="hover:bg-black/10">
            <Link to="/thu-vien" aria-label={vi.common.back}>
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{book?.title ?? vi.reader.title}</p>
            <p className="text-xs" style={{ color: theme.muted }}>
              {vi.reader.progress(progress)}
            </p>
          </div>
          <span className="hidden sm:inline-flex">
            <MockBadge />
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="hover:bg-black/10"
            aria-label={vi.reader.addBookmark}
            onClick={() => toast.success(vi.reader.bookmarkAdded)}
          >
            <BookmarkPlus />
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-black/10"
                aria-label={vi.reader.settings}
              >
                <Settings2 />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 space-y-5">
              <div className="space-y-2">
                <Label>{vi.reader.font}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(['serif', 'sans'] as const).map((f) => (
                    <Button
                      key={f}
                      variant={s.font === f ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => update({ font: f })}
                      className={f === 'serif' ? 'font-serif' : 'font-sans'}
                    >
                      {f === 'serif' ? vi.reader.fontSerif : vi.reader.fontSans}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <Label>
                  {vi.reader.size}: {s.size}px
                </Label>
                <Slider
                  min={15}
                  max={26}
                  step={1}
                  value={[s.size]}
                  onValueChange={([v]) => update({ size: v })}
                  aria-label={vi.reader.size}
                />
              </div>
              <div className="space-y-3">
                <Label>
                  {vi.reader.lineHeight}: {s.leading.toFixed(2)}
                </Label>
                <Slider
                  min={1.4}
                  max={2.2}
                  step={0.05}
                  value={[s.leading]}
                  onValueChange={([v]) => update({ leading: v })}
                  aria-label={vi.reader.lineHeight}
                />
              </div>
              <div className="space-y-2">
                <Label>{vi.reader.background}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(THEMES) as ThemeKey[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => update({ theme: k })}
                      aria-pressed={s.theme === k}
                      className={cn(
                        'h-12 rounded-md border-2 text-sm font-medium',
                        s.theme === k ? 'border-lantern' : 'border-transparent',
                      )}
                      style={{ background: THEMES[k].bg, color: THEMES[k].ink }}
                    >
                      {vi.reader.themes[k]}
                    </button>
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="hover:bg-black/10"
                aria-label={vi.reader.bookmarks}
              >
                <Bookmark />
              </Button>
            </SheetTrigger>
            <SheetContent className="w-[min(90vw,380px)] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{vi.reader.chapters}</SheetTitle>
              </SheetHeader>
              <ul className="mt-3 space-y-1">
                {book?.chapters.map((c) => (
                  <li key={c.id}>
                    <a
                      href={`#${c.id}`}
                      className="block rounded-md px-3 py-2 text-sm hover:bg-surface-2"
                    >
                      {c.title}
                    </a>
                  </li>
                ))}
              </ul>
              <h3 className="mt-8 font-sans text-base font-semibold tracking-normal">
                {vi.reader.bookmarks}
              </h3>
              <ul className="mt-3 space-y-3">
                {book?.bookmarks.length === 0 && (
                  <li className="text-sm text-ink-muted">{vi.reader.noBookmarks}</li>
                )}
                {book?.bookmarks.map((b) => (
                  <li key={b.id}>
                    <a
                      href={`#${b.chapterId}`}
                      className="block rounded-lg border p-3 hover:border-lantern"
                    >
                      <span className="block font-serif text-sm italic">“{b.excerpt}”</span>
                      <span className="mt-1 block text-xs text-ink-muted">
                        {timeAgo(b.createdAt)}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="mx-auto max-w-[68ch] px-5 pb-32 pt-10">
        {isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : isLoading || !book ? (
          <div className="space-y-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-4 animate-pulse rounded bg-black/10" />
            ))}
          </div>
        ) : (
          <article
            className={s.font === 'serif' ? 'font-serif' : 'font-sans'}
            style={{ fontSize: s.size, lineHeight: s.leading }}
          >
            <p className="text-sm" style={{ color: theme.muted }}>
              {vi.reader.uploaded}
            </p>
            <h1 className="mt-2 font-serif text-[2em] font-bold leading-tight tracking-normal">
              {book.title}
            </h1>
            <p className="mt-1" style={{ color: theme.muted }}>
              {book.author}
            </p>
            {book.chapters.map((c) => (
              <section key={c.id} id={c.id} className="scroll-mt-20">
                <h2 className="mb-6 mt-14 font-serif text-[1.3em] font-semibold tracking-normal">
                  {c.title}
                </h2>
                {c.paragraphs.map((p, i) => (
                  <p
                    key={i}
                    className="mb-[1em] text-pretty [hanging-punctuation:first] first-of-type:first-letter:float-left first-of-type:first-letter:mr-2 first-of-type:first-letter:text-[3.2em] first-of-type:first-letter:font-bold first-of-type:first-letter:leading-[0.85]"
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </article>
        )}
      </main>
    </div>
  );
}
