import { ChevronDown, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { reading as r } from '@/i18n/shelf';
import { readerPath, type ShelfBook, type ShelfSeries } from '@/lib/shelf';
import { cn } from '@/lib/utils';
import { Cover, StatusText } from './parts';

/**
 * The reader's title, which opens the other volumes of the series. Picking one replaces the
 * open book; each reader saves its own position as it closes, so nothing is lost on the way.
 */
export function VolumePicker({
  series,
  volumes,
  id,
  sub,
  here,
  className,
}: {
  series: ShelfSeries;
  volumes: ShelfBook[];
  /** The volume being read. */
  id: string;
  /** Second line under the series title: volume and chapter. */
  sub: string;
  /** Shown beside the open volume instead of its saved status. */
  here: ReactNode;
  className?: string;
}) {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const name = (v: ShelfBook) => v.volume || v.title;
  return (
    <Popover onOpenChange={(o) => !o && setQuery('')}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${r.volumes}: ${sub}`}
          className={cn(
            'min-w-0 rounded-xl px-2 py-1 text-left transition-colors hover:bg-(--rd-hover,rgb(255_255_255/0.09))',
            className,
          )}
        >
          <span className="block truncate text-sm font-semibold">{series.title}</span>
          <span className="flex items-center gap-1 text-xs text-ink-muted">
            <span className="truncate">{sub}</span>
            <ChevronDown className="size-3.5 shrink-0" aria-hidden />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex max-h-[70svh] w-[min(92vw,340px)] flex-col p-0">
        {volumes.length > 8 && (
          <div className="relative border-b border-line p-2">
            <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={r.volumeSearch}
              aria-label={r.volumeSearch}
              className="h-9 w-full rounded-lg bg-white/[0.06] pl-9 pr-3 text-sm outline-none placeholder:text-ink-faint focus:bg-white/10"
            />
          </div>
        )}
        <ol className="min-h-0 flex-1 overflow-y-auto p-1.5" data-lenis-prevent>
          {volumes
            .filter((v) => !needle || `${v.volume} ${v.title}`.toLowerCase().includes(needle))
            .map((v) => (
              <li key={v.id}>
                <Link
                  to={readerPath(v)}
                  replace
                  aria-current={v.id === id ? 'true' : undefined}
                  ref={v.id === id ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-white/[0.07]',
                    v.id === id && 'bg-white/[0.09] font-semibold',
                  )}
                >
                  <div className="w-7 shrink-0">
                    <Cover blob={v.cover} title="" lift={false} className="rounded-[3px]" />
                  </div>
                  <span className="min-w-0 flex-1 truncate">{name(v)}</span>
                  <span className="shrink-0 text-xs font-normal text-ink-muted">
                    {v.id === id ? here : <StatusText book={v} />}
                  </span>
                </Link>
              </li>
            ))}
        </ol>
      </PopoverContent>
    </Popover>
  );
}
