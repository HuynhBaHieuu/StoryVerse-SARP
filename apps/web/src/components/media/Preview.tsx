import type { WorkSummary } from '@storyverse/shared';
import { Check, ChevronDown, Info, MessageSquareText, Play, Plus } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { WorkBackdrop } from '@/components/domain/Poster';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { prefersReducedMotion } from '@/lib/motion';
import { trailerOf } from '@/lib/trailers';
import { cn } from '@/lib/utils';
import { ScoreChip, useListToggle, workHref } from './Cards';
import { MuteButton, TrailerFrame } from './Trailer';

type Box = { left: number; top: number; width: number };
type Open = { work: WorkSummary; box: Box; touch: boolean };

const Ctx = createContext<{
  enter: (work: WorkSummary, el: HTMLElement) => void;
  leave: () => void;
  hold: (work: WorkSummary, el: HTMLElement) => void;
} | null>(null);

const OPEN_AFTER = 420;
const CLOSE_AFTER = 130;

/** Where the floating panel goes: grown from the card, kept inside the viewport. */
function place(el: HTMLElement, touch: boolean): Box {
  const r = el.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const width = touch ? Math.min(vw - 24, 420) : Math.min(Math.max(r.width * 1.42, 360), vw - 24);
  const left = Math.min(Math.max(r.left + r.width / 2 - width / 2, 12), vw - width - 12);
  const grown = (width * 9) / 16;
  const top = Math.max(r.top + window.scrollY - (grown - r.height) / 2 - 28, window.scrollY + 72);
  return { left, top, width };
}

/**
 * Hover previews for a page of film cards. Resting the pointer on a card (or pressing and holding
 * it on a touch screen) floats a larger panel over its neighbours: the trailer when the film has
 * one, its still when not, and the actions the app really offers.
 */
export function PreviewProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const { pathname } = useLocation();
  const close = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(null);
  }, []);

  useEffect(close, [pathname, close]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    // A rail scrolling sideways moves the card away from under the panel.
    const onScroll = (e: Event) => e.target !== document && close();
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    document.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, [open, close]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const api = useMemo(
    () => ({
      enter: (work: WorkSummary, el: HTMLElement) => {
        clearTimeout(timer.current);
        timer.current = setTimeout(
          () => setOpen({ work, box: place(el, false), touch: false }),
          OPEN_AFTER,
        );
      },
      leave: () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(null), CLOSE_AFTER);
      },
      hold: (work: WorkSummary, el: HTMLElement) => {
        clearTimeout(timer.current);
        setOpen({ work, box: place(el, true), touch: true });
      },
    }),
    [],
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      {open &&
        createPortal(
          <>
            {open.touch && (
              <button
                type="button"
                aria-label={vi.common.close}
                onClick={close}
                className="fixed inset-0 z-[60] cursor-default bg-[#060606]/70 backdrop-blur-[2px]"
              />
            )}
            <PreviewPanel
              key={open.work.id}
              {...open}
              onEnter={() => clearTimeout(timer.current)}
              onLeave={open.touch ? undefined : api.leave}
              onClose={close}
            />
          </>,
          document.body,
        )}
    </Ctx.Provider>
  );
}

function PreviewPanel({
  work,
  box,
  onEnter,
  onLeave,
  onClose,
}: Open & { onEnter: () => void; onLeave?: () => void; onClose: () => void }) {
  const trailer = trailerOf(work);
  const [playing, setPlaying] = useState(!!trailer && !prefersReducedMotion());
  const [muted, setMuted] = useState(true);
  const list = useListToggle();
  const inList = list.has(work.id);
  const round =
    'grid size-10 place-items-center rounded-full border border-white/35 bg-white/[0.06] text-ink transition-[background-color,border-color,transform] duration-200 hover:border-white hover:bg-white/[0.14] active:scale-90';
  const facts = [
    work.releaseYear,
    work.unitCount > 0 && t.home.hero.units(work.unitCount, vi.unitWord[work.type]),
    work.reviewCount > 0 && t.card.reviews(work.reviewCount),
  ].filter(Boolean);

  return (
    <div
      role="dialog"
      aria-label={work.title}
      data-testid="work-preview"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{ left: box.left, top: box.top, width: box.width }}
      className="absolute z-[61] origin-center animate-[preview-in_.24s_var(--ease-out)_both] overflow-hidden rounded-xl bg-[#171815] shadow-[0_28px_70px_-12px_rgb(0_0_0/0.9),0_0_0_1px_rgb(242_242_239/0.16)]"
    >
      <div className="relative aspect-video overflow-hidden bg-black">
        <WorkBackdrop work={work} />
        {trailer && playing && <TrailerFrame id={trailer} title={work.title} muted={muted} />}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#171815] via-transparent to-transparent" />
        <h3 className="t-section absolute bottom-3 left-4 right-16 line-clamp-2 [text-shadow:0_2px_14px_rgb(0_0_0/0.85)]">
          {work.title}
        </h3>
        {trailer && playing && (
          <MuteButton
            muted={muted}
            onToggle={() => setMuted((m) => !m)}
            className="absolute bottom-3 right-3"
          />
        )}
        {trailer && !playing && (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-[#111110]"
          >
            <Play className="size-3.5 fill-current" aria-hidden /> {t.card.trailer}
          </button>
        )}
        {!trailer && (
          <span className="absolute right-3 top-3 rounded-full bg-[#0b0b0a]/75 px-2.5 py-1 text-[11px] font-medium text-ink-muted backdrop-blur-md">
            {t.card.noTrailer}
          </span>
        )}
      </div>
      <div className="space-y-3 p-4 pt-3">
        <div className="flex items-center gap-2">
          <Link
            to={workHref(work)}
            onClick={onClose}
            aria-label={`${t.card.detail}: ${work.title}`}
            title={t.card.detail}
            className={cn(round, 'border-transparent bg-white text-[#111110] hover:bg-white/85')}
          >
            <Info className="size-[18px]" aria-hidden />
          </Link>
          <button
            type="button"
            disabled={list.pending}
            onClick={() => list.add(work)}
            aria-label={inList ? t.card.inList : `${t.card.add}: ${work.title}`}
            title={inList ? t.card.inList : t.card.add}
            className={cn(round, inList && 'border-mode bg-mode-soft')}
          >
            {inList ? (
              <Check className="size-[18px]" aria-hidden />
            ) : (
              <Plus className="size-[18px]" aria-hidden />
            )}
          </button>
          <Link
            to={`${workHref(work)}?tab=danh-gia`}
            onClick={onClose}
            aria-label={`${t.card.openReviews}: ${work.title}`}
            title={t.card.openReviews}
            className={round}
          >
            <MessageSquareText className="size-[18px]" aria-hidden />
          </Link>
          <Link
            to={workHref(work)}
            onClick={onClose}
            aria-label={t.card.detail}
            title={t.card.detail}
            className={cn(round, 'ml-auto')}
          >
            <ChevronDown className="size-[18px]" aria-hidden />
          </Link>
        </div>
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-ink-muted">
          <span className="rounded border border-white/30 px-1.5 py-px text-xs font-semibold text-ink">
            {vi.workTypes[work.type]}
          </span>
          {facts.map((f) => (
            <span key={String(f)}>{f}</span>
          ))}
          {work.ratingAvg === null ? (
            <span>{t.card.noScore}</span>
          ) : (
            <ScoreChip value={work.ratingAvg} />
          )}
        </p>
        {work.genres.length > 0 && (
          <p className="text-sm text-ink">
            {work.genres
              .slice(0, 3)
              .map((g) => g.name)
              .join('  •  ')}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Landscape film card with the title on its artwork. Inside a PreviewProvider it opens the
 * floating preview on hover, on keyboard focus is a plain link, and on touch answers a long press.
 */
export function LandscapeCard({
  work,
  rank,
  className,
}: {
  work: WorkSummary;
  rank?: number;
  className?: string;
}) {
  const preview = useContext(Ctx);
  const press = useRef<ReturnType<typeof setTimeout>>();
  const held = useRef(false);
  const cancel = () => clearTimeout(press.current);
  useEffect(() => cancel, []);
  const hasTrailer = !!trailerOf(work);

  return (
    <Link
      to={workHref(work)}
      onMouseEnter={(e) => {
        if (window.matchMedia('(hover: hover)').matches) preview?.enter(work, e.currentTarget);
      }}
      onMouseLeave={() => preview?.leave()}
      onTouchStart={(e) => {
        const el = e.currentTarget;
        held.current = false;
        cancel();
        press.current = setTimeout(() => {
          held.current = true;
          preview?.hold(work, el);
        }, 480);
      }}
      onTouchMove={cancel}
      onTouchEnd={cancel}
      onTouchCancel={cancel}
      onContextMenu={(e) => held.current && e.preventDefault()}
      onClick={(e) => {
        // The tap that ends a long press must not also open the page.
        if (held.current) {
          e.preventDefault();
          held.current = false;
        }
      }}
      className={cn(
        'group/card block w-[66vw] max-w-[300px] shrink-0 select-none rounded-lg outline-offset-4 [-webkit-touch-callout:none] sm:w-[264px] desktop:w-[288px]',
        className,
      )}
    >
      <div className="card-lift relative aspect-video overflow-hidden rounded-lg bg-surface">
        <WorkBackdrop
          work={work}
          className="transition-transform duration-500 ease-(--ease-out) group-hover/card:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#060606]/92 via-[#060606]/10 to-transparent" />
        {rank !== undefined && (
          <span
            aria-label={t.home.rank(rank)}
            className="absolute left-0 top-0 grid h-8 min-w-8 place-items-center rounded-br-lg bg-[#0b0b0a]/85 px-2 font-display text-sm font-bold text-lantern-soft"
          >
            {rank}
          </span>
        )}
        {hasTrailer && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#0b0b0a]/80 px-2 py-0.5 text-[11px] font-semibold text-ink">
            <Play className="size-3 fill-current" aria-hidden /> Trailer
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-3">
          <h3 className="t-card line-clamp-2 [text-shadow:0_1px_10px_rgb(0_0_0/0.8)]">
            {work.title}
          </h3>
        </div>
      </div>
    </Link>
  );
}
