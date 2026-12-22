import type { ReaderBook } from '@storyverse/shared';
import { ArrowLeft, Bookmark, BookmarkPlus, Settings2 } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Logo } from '@/components/layout/Logo';
import { PILL, Words } from '@/components/layout/Sections';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RollText } from '@/components/ui/roll-text';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useAppear, useScrollSpy, useSmoothScroll } from '@/lib/motion';
import { workArt } from '@/lib/poster';
import { useReaderBook } from '@/lib/queries';
import { cn } from '@/lib/utils';

const THEMES = {
  paper: { bg: '#F7F6F2', ink: '#1F2430', muted: '#6B7080' },
  sepia: { bg: '#F1E7D0', ink: '#3B2F1E', muted: '#7A6A50' },
  night: { bg: '#121212', ink: '#E2E2E2', muted: '#9C9C9C' },
} as const;
type ThemeKey = keyof typeof THEMES;

interface Settings {
  font: 'serif' | 'sans';
  size: number;
  leading: number;
  theme: ThemeKey;
}
const DEFAULTS: Settings = { font: 'serif', size: 19, leading: 1.75, theme: 'night' };

/** Page gutter and width of the Draper layout, as in AppShell (the reader runs outside it). */
const CONTAINER = 'mx-auto w-full max-w-[1440px] px-5 tablet:px-10';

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

function SettingsPanel({ s, update }: { s: Settings; update: (patch: Partial<Settings>) => void }) {
  return (
    <PopoverContent align="end" className="w-80 space-y-6 p-5">
      <div className="space-y-3">
        <Label>{vi.reader.font}</Label>
        <div className="flex gap-2">
          {(['serif', 'sans'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={s.font === f}
              onClick={() => update({ font: f })}
              className={cn(PILL, 'h-10 flex-1 justify-center', f === 'serif' && 'font-serif')}
            >
              {f === 'serif' ? vi.reader.fontSerif : vi.reader.fontSans}
            </button>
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
      <div className="space-y-3">
        <Label>{vi.reader.background}</Label>
        <div className="flex gap-2">
          {(Object.keys(THEMES) as ThemeKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => update({ theme: k })}
              aria-pressed={s.theme === k}
              className={cn(
                'type-body h-11 flex-1 rounded-full border-[1.5px] transition-colors duration-500 ease-(--ease-draper)',
                s.theme === k ? 'border-ink' : 'border-line hover:border-ink-muted',
              )}
              style={{ background: THEMES[k].bg, color: THEMES[k].ink }}
            >
              {vi.reader.themes[k]}
            </button>
          ))}
        </div>
      </div>
    </PopoverContent>
  );
}

/** Draper's journal post head: meta line, giant title, two-tone line, then the 16:9 cover. */
function Head({ book }: { book: ReaderBook }) {
  const root = useRef<HTMLDivElement>(null);
  useAppear(root);
  const words = book.chapters
    .flatMap((c) => c.paragraphs)
    .join(' ')
    .split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return (
    <div ref={root}>
      <header
        className={cn(
          CONTAINER,
          'flex flex-col gap-6 pb-10 pt-[60px] tablet:gap-8 tablet:pb-16 tablet:pt-20 desktop:pt-[150px]',
        )}
      >
        <p data-appear className="type-body flex flex-wrap gap-x-2.5 text-ink-muted">
          <span>{vi.reader.uploaded}</span>
          <span>{book.author}</span>
          <span>{vi.reader.minutes(minutes)}</span>
        </p>
        <h1 className="type-h1 max-w-[1120px]">
          <Words text={book.title} mode="appear" />
        </h1>
        <p data-appear className="type-title max-w-[780px]">
          {vi.reader.byAuthor(book.author)} {vi.reader.length(book.chapters.length, minutes)}
        </p>
      </header>
      <div className={CONTAINER}>
        <div
          data-appear="media"
          aria-hidden
          className="grain relative aspect-[4/3] overflow-hidden tablet:aspect-video"
          style={{ background: workArt({ slug: book.id, backdropUrl: book.backdropUrl }, true) }}
        />
      </div>
    </div>
  );
}

export default function ReaderPage() {
  const { bookId = '' } = useParams();
  const { data: book, isLoading, isError, error, refetch } = useReaderBook(bookId);
  const [s, update] = useReaderSettings();
  const progress = useScrollProgress();
  const body = useRef<HTMLDivElement>(null);
  const chapter = useScrollSpy(body, '[data-chapter]', [book]);
  useSmoothScroll();
  const theme = THEMES[s.theme];

  // The app's colour tokens follow the reading theme here, so shared components match the page.
  const tokens = {
    '--bg': theme.bg,
    '--ink': theme.ink,
    '--ink-muted': theme.muted,
    '--line': `${theme.muted}40`,
    '--surface-2': `${theme.muted}1f`,
    background: theme.bg,
    color: theme.ink,
  } as CSSProperties;

  return (
    <div className="min-h-dvh transition-colors duration-500" style={tokens}>
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 bg-line">
        <div className="h-full bg-ink transition-[width]" style={{ width: `${progress}%` }} />
      </div>
      <header
        className="sticky top-0 z-40 backdrop-blur-md"
        style={{ background: `${theme.bg}e6` }}
      >
        <div
          className={cn(
            CONTAINER,
            'grid h-16 grid-cols-[1fr_auto] items-center gap-4 tablet:h-[72px] tablet:grid-cols-[1fr_auto_1fr]',
          )}
        >
          <Logo />
          <p className="type-body hidden max-w-[44ch] truncate text-center tablet:block">
            {book?.title ?? vi.reader.title}{' '}
            <span className="text-ink-muted">· {vi.reader.progress(progress)}</span>
          </p>
          <div className="flex items-center gap-1 justify-self-end">
            <span className="mr-2 hidden sm:inline-flex">
              <MockBadge />
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={vi.reader.addBookmark}
              onClick={() => toast.success(vi.reader.bookmarkAdded)}
            >
              <BookmarkPlus />
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={vi.reader.settings}>
                  <Settings2 />
                </Button>
              </PopoverTrigger>
              <SettingsPanel s={s} update={update} />
            </Popover>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={vi.reader.bookmarks}>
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
                        className="block rounded-lg border p-3 hover:border-ink"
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
        </div>
      </header>

      <main>
        {isError ? (
          <div className={cn(CONTAINER, 'py-20')}>
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        ) : isLoading || !book ? (
          <div className={cn(CONTAINER, 'space-y-6 pt-[60px] tablet:pt-20 desktop:pt-[150px]')}>
            <div className="h-6 w-64 animate-pulse bg-surface-2" />
            <div className="h-32 max-w-[1120px] animate-pulse bg-surface-2" />
            <div className="aspect-video animate-pulse bg-surface-2" />
          </div>
        ) : (
          <>
            <Head book={book} />
            {/* Draper's post body: a side column (back pill, contents that follow the page) and a 640px article. */}
            <div
              ref={body}
              className={cn(
                CONTAINER,
                'grid gap-10 pb-[60px] pt-10 tablet:pb-20 tablet:pt-20 desktop:grid-cols-[minmax(0,696fr)_minmax(0,640fr)] desktop:gap-6 desktop:pb-[150px]',
              )}
            >
              <aside className="flex flex-col items-start gap-10 desktop:sticky desktop:top-24 desktop:self-start">
                <Button asChild variant="outline" size="lg">
                  <Link to="/thu-vien">
                    <ArrowLeft />
                    <RollText>{vi.nav.library}</RollText>
                  </Link>
                </Button>
                <nav aria-label={vi.reader.chapters} className="hidden desktop:block">
                  <ol className="flex flex-col gap-2.5">
                    {book.chapters.map((c, i) => (
                      <li key={c.id}>
                        <a
                          href={`#${c.id}`}
                          aria-current={i === chapter ? 'location' : undefined}
                          className={cn(
                            'type-body flex gap-3 rounded-sm transition-colors duration-500 ease-(--ease-draper) hover:text-ink',
                            i === chapter ? 'text-ink' : 'text-ink-muted',
                          )}
                        >
                          <span className="w-6 shrink-0 tabular-nums text-ink-muted">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          {c.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </aside>
              <article
                className={cn(
                  'max-w-[640px] font-normal',
                  s.font === 'serif' ? 'font-serif' : 'font-sans',
                )}
                style={{ fontSize: s.size, lineHeight: s.leading }}
              >
                {book.chapters.map((c, i) => (
                  <section key={c.id} id={c.id} data-chapter className="scroll-mt-24">
                    <h2 className={cn('type-title mb-6 font-sans', i > 0 && 'mt-16')}>{c.title}</h2>
                    {c.paragraphs.map((p, j) => (
                      <p
                        key={j}
                        className="mb-[1em] text-pretty [hanging-punctuation:first] first-of-type:first-letter:float-left first-of-type:first-letter:mr-2 first-of-type:first-letter:text-[3.2em] first-of-type:first-letter:font-bold first-of-type:first-letter:leading-[0.85]"
                      >
                        {p}
                      </p>
                    ))}
                  </section>
                ))}
              </article>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
