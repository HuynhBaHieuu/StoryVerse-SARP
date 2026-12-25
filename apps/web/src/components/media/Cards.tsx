import type { WorkSummary } from '@storyverse/shared';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Poster, WorkBackdrop } from '@/components/domain/Poster';
import { MockBadge } from '@/components/domain/States';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { prefersReducedMotion } from '@/lib/motion';
import { useLibrary, useQuickProgress } from '@/lib/queries';
import { cn } from '@/lib/utils';

type CardWork = Pick<
  WorkSummary,
  'id' | 'slug' | 'title' | 'type' | 'coverUrl' | 'backdropUrl' | 'releaseYear' | 'ratingAvg'
>;

export const workHref = (w: { slug: string }) => `/tac-pham/${w.slug}`;

/** Gold score chip; nothing when the work has no rating yet. */
export function ScoreChip({ value, className }: { value: number | null; className?: string }) {
  if (value === null) return null;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[13px] font-semibold tabular-nums text-gold',
        className,
      )}
      aria-label={vi.common.rating(Number(value.toFixed(1)))}
    >
      <Star className="size-3.5 fill-current" aria-hidden />
      {value.toFixed(1)}
    </span>
  );
}

/**
 * "Add to my list": saves the work as WANT through the real progress endpoint. Works already in
 * the library show a filled mark instead.
 */
export function useListToggle() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const library = useLibrary(undefined, !!user);
  const mutate = useQuickProgress();
  const ids = new Set(library.data?.map((i) => i.work.id));
  return {
    has: (id: string) => ids.has(id),
    pending: mutate.isPending,
    add: (work: { id: string; title: string }) => {
      if (!user) {
        toast(t.common.loginFirst);
        navigate('/dang-nhap', { state: { from: location.pathname } });
        return;
      }
      if (ids.has(work.id)) {
        toast(t.card.inList);
        return;
      }
      mutate.mutate(
        { workId: work.id, status: 'WANT' },
        {
          onSuccess: () => toast.success(t.card.added, { description: work.title }),
          onError: () => toast.error(t.card.addFailed),
        },
      );
    },
  };
}

export function ListButton({
  work,
  className,
}: {
  work: { id: string; title: string };
  className?: string;
}) {
  const list = useListToggle();
  const on = list.has(work.id);
  const Icon = on ? BookmarkCheck : Bookmark;
  return (
    <button
      type="button"
      onClick={() => list.add(work)}
      aria-label={on ? t.card.inList : `${t.card.add}: ${work.title}`}
      title={on ? t.card.inList : t.card.add}
      className={cn(
        'grid size-9 place-items-center rounded-full border border-white/20 bg-[#0d0a18]/70 text-ink backdrop-blur-md transition-[opacity,transform,background-color] duration-200 hover:bg-violet active:scale-90',
        on && 'border-transparent bg-violet/90',
        className,
      )}
    >
      <Icon key={String(on)} className="size-4 animate-[pop_.36s_var(--ease-spring)]" aria-hidden />
    </button>
  );
}

/** The standard portrait card: cover, title, type and year, score. Hover lifts and zooms inside its own box. */
export function PosterCard({
  work,
  rank,
  className,
  sizes = 'rail',
}: {
  work: CardWork;
  rank?: number;
  className?: string;
  sizes?: 'rail' | 'grid';
}) {
  return (
    <article
      className={cn(
        'group/card relative',
        sizes === 'rail' && 'w-[42vw] max-w-[190px] shrink-0 sm:w-[168px] desktop:w-[190px]',
        className,
      )}
    >
      <Link to={workHref(work)} className="block rounded-xl outline-offset-4">
        <div className="card-lift relative overflow-hidden rounded-xl bg-surface">
          <Poster
            work={work}
            className="w-full transition-transform duration-500 ease-(--ease-out) group-hover/card:scale-[1.05]"
          />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#090811]/85 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" />
          {rank !== undefined && (
            <span
              aria-label={t.home.rank(rank)}
              className="absolute left-0 top-0 grid h-8 min-w-8 place-items-center rounded-br-xl bg-[#0d0a18]/80 px-2 font-display text-sm font-bold text-lantern-soft backdrop-blur-md"
            >
              {rank}
            </span>
          )}
        </div>
        <div className="mt-2.5 space-y-0.5">
          <h3 className="t-card line-clamp-1 transition-colors group-hover/card:text-lantern-soft">
            {work.title}
          </h3>
          <p className="flex items-center gap-2 text-[13px] text-ink-muted">
            <span className="truncate">
              {[vi.workTypes[work.type], work.releaseYear].filter(Boolean).join(' · ')}
            </span>
            <ScoreChip value={work.ratingAvg} className="ml-auto shrink-0" />
          </p>
        </div>
      </Link>
      <ListButton
        work={work}
        className="absolute right-2 top-2 opacity-0 group-focus-within/card:opacity-100 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100"
      />
    </article>
  );
}

export function PosterCardSkeleton({ sizes = 'rail' }: { sizes?: 'rail' | 'grid' }) {
  return (
    <div
      aria-hidden
      className={cn(
        sizes === 'rail' && 'w-[42vw] max-w-[190px] shrink-0 sm:w-[168px] desktop:w-[190px]',
      )}
    >
      <div className="skeleton aspect-[2/3] rounded-xl" />
      <div className="skeleton mt-3 h-3.5 w-4/5 rounded-full" />
      <div className="skeleton mt-2 h-3 w-1/2 rounded-full" />
    </div>
  );
}

/** Landscape card with a progress bar: continue watching / reading, new episodes. */
export function WideCard({
  work,
  kicker,
  caption,
  progress,
  action,
  className,
}: {
  work: Pick<CardWork, 'slug' | 'title' | 'type'> & {
    coverUrl?: string | null;
    backdropUrl?: string | null;
  };
  kicker?: string;
  caption?: string;
  /** 0..1 */
  progress?: number;
  action?: string;
  className?: string;
}) {
  return (
    <Link
      to={workHref(work)}
      className={cn(
        'group/card block w-[78vw] max-w-[340px] shrink-0 rounded-xl outline-offset-4 sm:w-[320px]',
        className,
      )}
    >
      <div className="card-lift relative aspect-video overflow-hidden rounded-xl bg-surface">
        <WorkBackdrop
          work={work}
          className="transition-transform duration-500 ease-(--ease-out) group-hover/card:scale-[1.05]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#090811]/90 via-[#090811]/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3.5">
          {kicker && <p className="text-xs font-medium text-lantern-soft">{kicker}</p>}
          <h3 className="t-card line-clamp-1">{work.title}</h3>
          {caption && <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">{caption}</p>}
        </div>
        {action && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#120e20] opacity-0 transition-[opacity,transform] duration-200 group-hover/card:opacity-100 [@media(hover:none)]:opacity-100">
            {action}
          </span>
        )}
        {progress !== undefined && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
            <div
              className="h-full origin-left rounded-r-full bg-linear-to-r from-lantern-soft to-mode animate-[bar-fill_.9s_var(--ease-out)_both]"
              style={{ width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }}
            />
          </div>
        )}
      </div>
    </Link>
  );
}

/** Compact horizontal row: small cover, title, meta, score. For ranked lists and side panels. */
export function CompactRow({
  work,
  rank,
  extra,
}: {
  work: CardWork & { reviewCount?: number };
  rank?: number;
  extra?: ReactNode;
}) {
  return (
    <Link
      to={workHref(work)}
      className="group/card flex items-center gap-3.5 rounded-xl p-2 transition-colors hover:bg-white/[0.06]"
    >
      {rank !== undefined && (
        <span className="w-7 shrink-0 text-center font-display text-xl font-bold tabular-nums text-ink-faint transition-colors group-hover/card:text-lantern-soft">
          {rank}
        </span>
      )}
      <Poster work={work} showTitle={false} className="w-12 shrink-0 rounded-lg" />
      <span className="min-w-0 flex-1">
        <span className="t-card block truncate">{work.title}</span>
        <span className="block truncate text-[13px] text-ink-muted">
          {[vi.workTypes[work.type], work.releaseYear].filter(Boolean).join(' · ')}
        </span>
      </span>
      {extra ?? <ScoreChip value={work.ratingAvg} className="shrink-0" />}
    </Link>
  );
}

export function SectionHeader({
  title,
  hint,
  to,
  mock,
  children,
  id,
}: {
  title: string;
  hint?: string;
  to?: string;
  mock?: boolean;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="t-section flex flex-wrap items-center gap-x-3 gap-y-1">
          {title}
          {mock && <MockBadge />}
        </h2>
        {hint && <p className="t-meta mt-0.5">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {to && (
          <Link
            to={to}
            className="group/more inline-flex items-center gap-1 rounded-md text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            {t.home.seeAll}
            <ChevronRight
              className="size-4 transition-transform duration-200 group-hover/more:translate-x-0.5"
              aria-hidden
            />
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}

/**
 * Horizontal rail: native scroll with snapping (touch, trackpad, keyboard), plus paging arrows
 * that appear on pointer devices and hide at either end. Bleeds to the page gutter.
 */
export function Rail({
  title,
  hint,
  to,
  mock,
  children,
  className,
  empty,
}: {
  title: string;
  hint?: string;
  to?: string;
  mock?: boolean;
  children: ReactNode;
  className?: string;
  empty?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const on = () =>
      setEdge({
        start: el.scrollLeft < 8,
        end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
      });
    on();
    el.addEventListener('scroll', on, { passive: true });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', on);
      ro.disconnect();
    };
  }, [children]);
  const page = (dir: 1 | -1) => {
    const el = track.current;
    el?.scrollBy({
      left: dir * el.clientWidth * 0.82,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };
  const arrow =
    'absolute top-[38%] z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full glass text-ink transition-[opacity,transform] duration-200 hover:scale-105 disabled:pointer-events-none disabled:opacity-0 [@media(hover:hover)]:grid opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100';
  return (
    <section className={cn('group/rail space-y-4', className)} aria-label={title}>
      <div className="gutter">
        <SectionHeader title={title} hint={hint} to={to} mock={mock} />
      </div>
      {empty ? (
        <p className="gutter t-meta">{t.home.emptyRail}</p>
      ) : (
        <div className="relative">
          <div
            ref={track}
            className="scrollbar-none flex snap-x snap-proximity gap-3.5 overflow-x-auto scroll-px-4 px-4 pb-3 pt-1.5 sm:scroll-px-6 sm:gap-4 sm:px-6 desktop:scroll-px-10 desktop:px-10 min-[1560px]:scroll-px-[calc((100vw-1480px)/2+40px)] min-[1560px]:px-[calc((100vw-1480px)/2+40px)] [&>*]:snap-start"
          >
            {children}
          </div>
          <button
            type="button"
            className={cn(arrow, 'left-2 desktop:left-4')}
            disabled={edge.start}
            onClick={() => page(-1)}
            aria-label={vi.common.scrollLeft}
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            className={cn(arrow, 'right-2 desktop:right-4')}
            disabled={edge.end}
            onClick={() => page(1)}
            aria-label={vi.common.scrollRight}
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
    </section>
  );
}

/** Responsive poster grid used by discovery and the library. */
export function PosterGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-x-3.5 gap-y-7 min-[480px]:grid-cols-3 sm:gap-x-4 tablet:grid-cols-4 desktop:grid-cols-5 wide:grid-cols-6',
        className,
      )}
    >
      {children}
    </div>
  );
}
