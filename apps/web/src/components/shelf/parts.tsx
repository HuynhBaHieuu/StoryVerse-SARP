import { BookOpen, BookText, Check, Heart, MoreVertical } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { lib } from '@/i18n/shelf';
import {
  progressOf,
  readerPath,
  statusOf,
  type ShelfBook,
  type ShelfSeries,
  type Status,
} from '@/lib/shelf';
import { cn } from '@/lib/utils';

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

export const GRID =
  'grid grid-cols-2 gap-x-4 gap-y-7 min-[420px]:grid-cols-3 sm:gap-x-5 tablet:grid-cols-4 desktop:grid-cols-6 min-[1500px]:grid-cols-7';

/** A 2:3 cover. Books without one get a quiet title card instead of a blank. */
export function Cover({
  blob,
  title,
  author,
  className,
  lift = true,
}: {
  blob?: Blob;
  title: string;
  author?: string;
  className?: string;
  lift?: boolean;
}) {
  const url = useBlobUrl(blob);
  return (
    <div
      className={cn(
        'relative aspect-[2/3] overflow-hidden rounded-lg bg-surface shadow-[0_14px_26px_-14px_rgb(0_0_0/0.95),0_0_0_1px_rgb(242_242_239/0.12)]',
        lift &&
          'transition-[transform,box-shadow] duration-200 ease-(--ease-out) group-hover/c:-translate-y-1 group-hover/c:shadow-[0_24px_34px_-16px_rgb(0_0_0),0_0_0_1px_rgb(242_242_239/0.22)] motion-reduce:transition-none',
        className,
      )}
    >
      {blob ? (
        url && (
          <img
            src={url}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-300 ease-(--ease-out) group-hover/c:scale-[1.03] motion-reduce:transition-none"
          />
        )
      ) : (
        <div className="flex size-full flex-col justify-between bg-linear-to-b from-[#1d1d1a] to-[#0e0e0d] p-[9%]">
          <BookText className="size-[14%] min-h-4 min-w-4 text-ink-faint" aria-hidden />
          <div>
            <p className="line-clamp-4 text-balance font-display text-[clamp(11px,1.1vw,15px)] font-semibold leading-snug">
              {title}
            </p>
            {author && <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted">{author}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Two sheets peeking out above the cover: this item holds several volumes. */
export function Stack({ children }: { children: ReactNode }) {
  return (
    <div className="relative pt-[7px]">
      <span
        aria-hidden
        className="absolute inset-x-[10%] top-0 h-5 rounded-t-[5px] bg-[#3a3b36] shadow-[inset_0_1px_0_rgb(255_255_255/0.14)]"
      />
      <span
        aria-hidden
        className="absolute inset-x-[5%] top-[3.5px] h-5 rounded-t-[6px] bg-[#55564f] shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"
      />
      <div className="relative">{children}</div>
    </div>
  );
}

export function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-[3px] overflow-hidden rounded-full bg-white/10', className)}>
      <div
        className="h-full rounded-full bg-ink transition-[width] duration-300"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

const STATUS: Record<Status, string> = {
  new: 'text-ink-faint',
  reading: 'text-ink',
  done: 'text-jade',
};
export function StatusText({ book }: { book: ShelfBook }) {
  const status = statusOf(book);
  return (
    <span className={STATUS[status]}>
      {status === 'reading'
        ? `${lib.status.reading} · ${lib.percent(progressOf(book))}`
        : lib.status[status]}
    </span>
  );
}

/** The three-dot button and its menu, or a tick box while several items are being selected. */
export function CardCorner({
  label,
  menu,
  selecting,
  selected,
  onToggle,
  inline,
}: {
  label: string;
  menu?: ReactNode;
  selecting?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  /** Sits in the flow of a list row instead of over a cover. */
  inline?: boolean;
}) {
  if (selecting)
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={!!selected}
        aria-label={label}
        onClick={onToggle}
        className={cn(
          'z-10 rounded-lg',
          inline ? 'absolute -inset-y-2 -left-[100vw] right-0' : 'absolute inset-0',
        )}
      >
        <span
          className={cn(
            'absolute grid size-7 place-items-center rounded-full border-2 transition-colors',
            inline ? 'right-0.5 top-1/2 -translate-y-1/2' : 'right-2 top-2',
            selected ? 'border-ink bg-ink text-[#111110]' : 'border-white/70 bg-[#0b0b0a]/70',
          )}
        >
          {selected && <Check className="size-4" strokeWidth={3} aria-hidden />}
        </span>
      </button>
    );
  if (!menu) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${lib.more}`}
          className={
            inline
              ? 'grid size-8 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-ink'
              : 'absolute right-1.5 top-1.5 z-10 grid size-8 place-items-center rounded-full bg-[#0b0b0a]/85 text-ink opacity-0 backdrop-blur-md transition-opacity duration-150 hover:bg-[#0b0b0a] focus-visible:opacity-100 group-hover/c:opacity-100 data-[state=open]:opacity-100 max-tablet:opacity-100'
          }
        >
          <MoreVertical className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {menu}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface CornerProps {
  menu?: ReactNode;
  selecting?: boolean;
  selected?: boolean;
  onToggle?: () => void;
}

const fav = (
  <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-[#0b0b0a]/80">
    <Heart className="size-3.5 fill-cinnabar text-cinnabar" aria-hidden />
  </span>
);

/** One book: a standalone book in the library, or a volume on its series page. */
export function BookCard({
  book,
  asVolume,
  ...corner
}: { book: ShelfBook; asVolume?: boolean } & CornerProps) {
  const pct = progressOf(book);
  const title = asVolume ? book.volume || book.title : book.title;
  const status = statusOf(book);
  // "Tập 21" reads as a plain 21 on the cover; other labels (EX 01) stay as written.
  const short = book.volume.replace(/^(tập|tap|vol\.?|volume|quyển)\s*/i, '').slice(0, 9);
  return (
    <li className="group/c relative min-w-0">
      <Link to={readerPath(book)} className="block rounded-lg outline-offset-4">
        <div className={cn('relative', corner.selecting && 'pt-0')}>
          <Cover blob={book.cover} title={book.title} author={book.author} />
          {book.favorite && fav}
          {asVolume && short && (
            <span className="absolute left-0 top-3 rounded-r-md bg-[#0b0b0a]/90 px-2 py-0.5 text-[13px] font-bold tabular-nums text-ink shadow-md backdrop-blur-sm">
              {short}
            </span>
          )}
          {status !== 'new' && (
            <span
              className={cn(
                'absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-md backdrop-blur-sm transition-opacity duration-150 group-hover/c:opacity-0 max-tablet:group-hover/c:opacity-100',
                status === 'done' ? 'bg-jade text-[#06140e]' : 'bg-ink text-[#111110]',
              )}
            >
              {status === 'done' && <Check className="size-3" strokeWidth={3} aria-hidden />}
              {status === 'done' ? lib.status.done : `${lib.status.reading} ${lib.percent(pct)}`}
            </span>
          )}
          {!corner.selecting && (
            <span className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 transition-opacity duration-150 group-hover/c:opacity-100 max-tablet:hidden">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-[#111110] shadow-lg">
                <BookOpen className="size-3.5" aria-hidden />
                {statusOf(book) === 'reading' ? lib.continue : lib.read}
              </span>
            </span>
          )}
        </div>
        <Bar value={pct} className="mt-2.5" />
        <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{title}</h3>
        <p className="mt-0.5 truncate text-xs text-ink-muted">
          <StatusText book={book} />
          {asVolume
            ? book.volume && book.title !== book.volume && <> · {book.title}</>
            : book.author && <> · {book.author}</>}
        </p>
      </Link>
      <CardCorner label={title} {...corner} />
    </li>
  );
}

export interface SeriesSummary {
  series: ShelfSeries;
  volumes: ShelfBook[];
  cover?: Blob;
  done: number;
  /** 0 to 100 across all volumes. */
  progress: number;
  /** Most recent read among the volumes. */
  readAt: number;
  addedAt: number;
}

/** A whole series as one item, however many volumes it holds. */
export function SeriesCard({ item, ...corner }: { item: SeriesSummary } & CornerProps) {
  const { series, volumes } = item;
  return (
    <li className="group/c relative min-w-0">
      <Link to={`/tu-sach/bo/${series.id}`} className="block rounded-lg outline-offset-4">
        <Stack>
          <Cover blob={item.cover} title={series.title} author={series.author} />
          {series.favorite && fav}
        </Stack>
        <Bar value={item.progress} className="mt-2.5" />
        <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{series.title}</h3>
        <p className="mt-0.5 truncate text-xs text-ink-muted">
          {item.done ? lib.volumesDone(item.done, volumes.length) : lib.volumes(volumes.length)}
        </p>
      </Link>
      <CardCorner label={series.title} {...corner} />
    </li>
  );
}

/** Compact row for the list view: built for series with a hundred volumes or more. */
export function Row({
  to,
  cover,
  title,
  sub,
  right,
  progress,
  stacked,
  ...corner
}: {
  to: string;
  cover?: Blob;
  title: string;
  sub?: ReactNode;
  right?: ReactNode;
  progress: number;
  stacked?: boolean;
} & CornerProps) {
  return (
    <li className="group/c relative flex items-center gap-3 overflow-hidden rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-white/[0.05]">
      <Link
        to={to}
        className="flex min-w-0 flex-1 items-center gap-3.5 rounded-lg outline-offset-2"
      >
        <div className="w-10 shrink-0">
          {stacked ? (
            <div className="relative pt-1">
              <span
                aria-hidden
                className="absolute inset-x-1 top-0 h-3 rounded-t-sm bg-white/[0.12]"
              />
              <Cover blob={cover} title="" lift={false} className="relative rounded-[5px]" />
            </div>
          ) : (
            <Cover blob={cover} title="" lift={false} className="rounded-[5px]" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          {sub && <p className="truncate text-xs text-ink-muted">{sub}</p>}
        </div>
        <div className="hidden w-28 shrink-0 sm:block">
          <Bar value={progress} />
        </div>
        <div className="w-24 shrink-0 text-right text-xs text-ink-muted max-sm:w-auto">{right}</div>
      </Link>
      <div className="relative size-8 shrink-0">
        <CardCorner label={title} inline {...corner} />
      </div>
    </li>
  );
}
