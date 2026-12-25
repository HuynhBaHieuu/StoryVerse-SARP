import type { WorkSummary } from '@storyverse/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { WorkBackdrop } from '@/components/domain/Poster';
import { vi } from '@/i18n/vi';
import { gsap, prefersReducedMotion } from '@/lib/motion';
import { useWorks } from '@/lib/queries';

/** Seconds a page rests before the book turns itself. */
const REST = 3.5;
const SWIPE_PX = 40;
const CAPTION =
  'absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-5 pr-32 pt-20 tablet:p-8 tablet:pr-36 tablet:pt-28';

function FilmPage({ film, active }: { film: WorkSummary; active: boolean }) {
  return (
    <div className="dark absolute inset-0 bg-background text-ink">
      {/* The poster, not the banner: every page of the book then has the same layout. */}
      <WorkBackdrop work={{ ...film, backdropUrl: null }} />
      <div className={CAPTION}>
        <Link
          to={`/tac-pham/${film.slug}`}
          tabIndex={active ? undefined : -1}
          className="type-title line-clamp-2 max-w-[420px] underline-offset-4 hover:underline"
        >
          {film.title}
        </Link>
        {film.releaseYear && <p className="mt-1 text-sm text-ink-muted">{film.releaseYear}</p>}
      </div>
    </div>
  );
}

/**
 * A book filling its parent: `cover` first, then one page per film, turned with an e-reader's
 * page curl. It turns itself until the reader does (tap, swipe or arrows), and rests while
 * hovered or focused. With reduced motion pages change at once, and only by hand.
 */
export function FilmBook({ cover, title }: { cover: ReactNode; title: string }) {
  // ponytail: 50 is the API's largest page; fetch further pages once there are more films.
  const films = useWorks({ type: 'MOVIE', sort: 'newest', pageSize: 50 }).data?.items ?? [];
  const count = films.length + 1;
  const [page, setPage] = useState(0);
  const [auto, setAuto] = useState(() => !prefersReducedMotion());
  const [held, setHeld] = useState(false);

  const top = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const gloss = useRef<HTMLDivElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const back = useRef(false);
  const down = useRef<number | null>(null);

  /**
   * Draws the top page turned by `p` (0 flat, 1 gone). The page is cut along a slanted fold; the
   * cut-off part is mirrored across the fold and shows the back of the paper.
   */
  const draw = useCallback((p: number) => {
    const sheet = top.current;
    if (!sheet || !flap.current || !paper.current || !shade.current || !gloss.current) return;
    if (under.current) under.current.style.clipPath = '';
    const turning = p > 0;
    flap.current.style.visibility = shade.current.style.visibility = turning ? '' : 'hidden';
    if (!turning) {
      sheet.style.clipPath = '';
      return;
    }
    const w = sheet.offsetWidth;
    const h = sheet.offsetHeight;
    // Where the fold meets the bottom and top edges: the bottom corner leads.
    const xb = w * (1 - Math.sin((p * Math.PI) / 2));
    const xt = Math.min(w * (1 - p * p), xb + h / 2);
    const far = 4 * w;
    sheet.style.clipPath = `polygon(${-far}px 0, ${xt}px 0, ${xb}px ${h}px, ${-far}px ${h}px)`;
    paper.current.style.clipPath = `polygon(${xt}px 0, ${far}px 0, ${far}px ${h}px, ${xb}px ${h}px)`;
    // Mirror across the fold: R = 2dd' - I around the point (xt, 0), d along the fold.
    const len = Math.hypot(xb - xt, h);
    const dx = (xb - xt) / len;
    const dy = h / len;
    const a = 2 * dx * dx - 1;
    const b = 2 * dx * dy;
    paper.current.style.transform = `matrix(${a}, ${b}, ${b}, ${-a}, ${xt - a * xt}, ${-b * xt})`;
    // Both shadows are strips whose left edge lies on the fold.
    const along = `translate(${xt}px, 0) rotate(${Math.atan2(-dx, dy)}rad) translateY(-50%)`;
    shade.current.style.transform = gloss.current.style.transform = along;
  }, []);

  // A page turned back lands from the left; otherwise the new top page already lies flat.
  useLayoutEffect(() => {
    if (!back.current) return draw(0);
    back.current = false;
    const state = { p: 1 };
    draw(1);
    tween.current = gsap.to(state, {
      p: 0,
      duration: 1,
      ease: 'power2.inOut',
      onUpdate: () => draw(state.p),
    });
  }, [page, draw]);
  useEffect(() => () => void tween.current?.kill(), []);

  const turn = useCallback(
    (step: 1 | -1) => {
      if (count < 2 || tween.current?.isActive()) return;
      const go = () => setPage((page + step + count) % count);
      if (prefersReducedMotion()) return go();
      if (step < 0) {
        back.current = true;
        return go();
      }
      const state = { p: 0 };
      tween.current = gsap.to(state, {
        p: 1,
        duration: 1.1,
        ease: 'power2.inOut',
        onUpdate: () => draw(state.p),
        onComplete: go,
      });
    },
    [count, page, draw],
  );

  useEffect(() => {
    if (!auto || held) return;
    const timer = setTimeout(() => turn(1), REST * 1000);
    return () => clearTimeout(timer);
  }, [auto, held, turn]);

  const turnByHand = (step: 1 | -1) => {
    setAuto(false);
    turn(step);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (down.current === null) return;
    const dx = e.clientX - down.current;
    down.current = null;
    if (Math.abs(dx) > SWIPE_PX) return turnByHand(dx < 0 ? 1 : -1);
    const box = e.currentTarget.getBoundingClientRect();
    turnByHand(e.clientX - box.left < box.width / 3 ? -1 : 1); // like tapping a Kindle
  };

  const sheet = (index: number, active: boolean) => (
    <div
      key={index}
      ref={active ? top : under}
      aria-hidden={!active}
      className={active ? 'absolute inset-0 z-[2]' : 'absolute inset-0'}
    >
      {index === 0 ? (
        <div className="grain absolute inset-0 bg-surface">
          {cover}
          <div className={`pointer-events-none ${CAPTION}`}>
            <p className="type-title max-w-[420px]">{title}</p>
          </div>
        </div>
      ) : (
        <FilmPage film={films[index - 1]!} active={active} />
      )}
    </div>
  );
  const arrow =
    'grid size-11 place-items-center rounded-full bg-background/70 text-ink transition-colors hover:bg-background';

  return (
    <div
      role="group"
      aria-label={vi.auth.book}
      className="relative h-full cursor-pointer touch-pan-y select-none overflow-hidden bg-surface"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => {
        setHeld(false);
        down.current = null;
      }}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onPointerDown={(e) => {
        const control = (e.target as Element).closest('a, button');
        down.current = control || e.button !== 0 ? null : e.clientX;
      }}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (down.current = null)}
      onDragStart={(e) => e.preventDefault()}
    >
      {count > 1 && sheet((page + 1) % count, false)}
      <div
        ref={shade}
        aria-hidden
        style={{ visibility: 'hidden' }}
        className="pointer-events-none absolute left-0 top-0 z-[1] h-[400%] w-1/4 origin-[0_0] bg-gradient-to-r from-black/60 to-transparent"
      />
      {sheet(page, true)}
      <div
        ref={flap}
        aria-hidden
        style={{ visibility: 'hidden' }}
        className="pointer-events-none absolute inset-0 z-[3] drop-shadow-[0_0_14px_rgb(0_0_0/0.45)]"
      >
        <div ref={paper} className="absolute inset-0 origin-[0_0] overflow-hidden bg-[#dcd9cf]">
          <div
            ref={gloss}
            className="absolute left-0 top-0 h-[400%] w-full origin-[0_0] bg-[linear-gradient(90deg,rgb(0_0_0/0.45),rgb(255_255_255/0.5)_12%,rgb(0_0_0/0.06)_35%,rgb(0_0_0/0.22))]"
          />
        </div>
      </div>
      {count > 1 && (
        <div className="absolute bottom-5 right-5 z-[4] flex gap-2 tablet:bottom-8 tablet:right-8">
          <button
            type="button"
            className={arrow}
            aria-label={vi.auth.prevPage}
            onClick={() => turnByHand(-1)}
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            className={arrow}
            aria-label={vi.auth.nextPage}
            onClick={() => turnByHand(1)}
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
