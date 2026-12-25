import type { WorkSummary } from '@storyverse/shared';
import { ChevronLeft, ChevronRight, Info, Plus, Check, Play, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Poster, WorkBackdrop } from '@/components/domain/Poster';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import type { Mode } from '@/lib/mode';
import { prefersReducedMotion } from '@/lib/motion';
import { formatOf } from '@/lib/formats';
import { trailerOf } from '@/lib/trailers';
import { cn } from '@/lib/utils';
import { ScoreChip, useListToggle, workHref } from './Cards';
import { MuteButton, TrailerFrame } from './Trailer';

const INTERVAL = 7000;

/**
 * The featured story: the same wide inset panel as the film side, built around the cover. The
 * cover stands at full height with the next ones fanned behind it, over a wash of its own colour.
 */
function CoverHero({ works }: { works: WorkSummary[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const list = useListToggle();
  const count = works.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2 || prefersReducedMotion()) return;
    const id = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(id);
  }, [index, paused, count, go]);

  if (!count) return <HeroSkeleton />;
  const at = Math.min(index, count - 1);
  const work = works[at]!;
  const inList = list.has(work.id);
  const pill =
    'inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.97]';
  const nav =
    'grid size-10 place-items-center rounded-full border border-white/30 bg-[#0d0a18]/55 text-ink backdrop-blur-md hover:bg-white/[0.16]';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.home.hero.label}
      className="gutter pt-1"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div className="relative flex min-h-[520px] flex-col overflow-hidden rounded-[20px] bg-[#120e20] shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(214_200_255/0.12)] tablet:h-[min(80svh,860px)]">
        <div aria-hidden className="absolute inset-0">
          {works.map((w, i) => (
            <div
              key={w.id}
              className={cn(
                'absolute inset-0 transition-opacity duration-[900ms] ease-(--ease-out)',
                i === at ? 'opacity-50' : 'opacity-0',
              )}
            >
              {w.coverUrl && (
                <img
                  src={w.coverUrl}
                  alt=""
                  className="size-full scale-125 object-cover blur-3xl saturate-150"
                />
              )}
            </div>
          ))}
          <div className="absolute inset-0 bg-mode opacity-[0.14] mix-blend-screen" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(18_14_32/0.94),rgb(18_14_32/0.62)_50%,rgb(18_14_32/0.25)),linear-gradient(to_top,rgb(18_14_32/0.85),transparent_45%)]" />
        </div>

        <div className="relative flex flex-1 flex-col-reverse items-center gap-8 p-5 tablet:flex-row tablet:items-stretch tablet:gap-12 tablet:p-10 desktop:p-14">
          <div className="flex min-w-0 flex-1 flex-col justify-end self-stretch">
            <div key={work.id} className="stagger max-w-[620px]" aria-live="polite">
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-semibold text-ink">
                <span className="rounded-md bg-mode-soft px-2.5 py-1 text-xs font-bold uppercase tracking-[0.08em] text-mode">
                  {formatOf(work)}
                </span>
                {work.releaseYear && <span>{work.releaseYear}</span>}
                <ScoreChip value={work.ratingAvg} />
              </p>
              <h2 className="t-display mt-4 line-clamp-3">
                <Link to={workHref(work)} className="rounded-lg outline-offset-8">
                  {work.title}
                </Link>
              </h2>
              {work.originalTitle && (
                <p className="mt-2 font-serif text-lg italic text-ink-muted">
                  {work.originalTitle}
                </p>
              )}
              <p className="mt-4 text-[15px] text-ink-muted">
                {[
                  ...work.genres.slice(0, 3).map((g) => g.name),
                  work.unitCount > 0 && t.home.hero.units(work.unitCount, vi.unitWord[work.type]),
                  work.reviewCount > 0 && t.card.reviews(work.reviewCount),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={workHref(work)}
                  className={cn(pill, 'bg-white text-[#120e20] hover:bg-white/85')}
                >
                  <Info className="size-5" aria-hidden /> {t.card.detail}
                </Link>
                <button
                  type="button"
                  disabled={list.pending}
                  onClick={() => list.add(work)}
                  className={cn(
                    pill,
                    'bg-white/[0.16] text-ink backdrop-blur-md hover:bg-white/[0.26]',
                  )}
                >
                  {inList ? <Check className="size-5" /> : <Plus className="size-5" />}
                  {inList ? t.card.inList : t.card.add}
                </button>
              </div>
            </div>
            {count > 1 && (
              <div className="mt-8 flex items-center gap-2.5">
                <div
                  className="flex items-center gap-1.5"
                  role="tablist"
                  aria-label={t.home.hero.label}
                >
                  {works.map((w, i) => (
                    <button
                      key={w.id}
                      type="button"
                      role="tab"
                      aria-selected={i === at}
                      aria-label={`${t.home.hero.goto(i + 1)}: ${w.title}`}
                      onClick={() => go(i)}
                      className="group/dot relative h-6 w-7"
                    >
                      <span
                        className={cn(
                          'absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full transition-colors',
                          i === at ? 'bg-white' : 'bg-white/30 group-hover/dot:bg-white/55',
                        )}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => go(index - 1)}
                  aria-label={t.home.hero.prev}
                  className={cn(nav, 'ml-2')}
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  aria-label={t.home.hero.next}
                  className={nav}
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
            )}
          </div>

          {/* The shelf: every featured cover fanned across the free side, the current one in front. */}
          <div className="relative h-[300px] w-full shrink-0 [container-type:size] tablet:h-auto tablet:w-[56%] tablet:self-stretch desktop:w-[58%]">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-[4%] bottom-[-6%] h-[38%] rounded-[50%] bg-mode opacity-25 blur-3xl"
            />
            {works.map((w, i) => {
              const d = (i - at + count) % count;
              // Five at a time, so each one behind still shows enough to be recognised; the
              // arrows bring the rest forward.
              const shown = Math.min(count, 5);
              const hidden = d >= shown;
              const step = shown > 1 ? Math.min(d, shown - 1) / (shown - 1) : 0;
              return (
                <button
                  key={w.id}
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  onClick={() => go(i)}
                  className="absolute bottom-0 origin-bottom-left cursor-pointer transition-[left,transform,filter,opacity] duration-700 ease-(--ease-out) hover:brightness-125"
                  style={{
                    height: '94cqh',
                    width: '62.667cqh',
                    left: `calc(${step} * (100cqw - 62.667cqh * ${1 - 0.07 * (shown - 1)}))`,
                    opacity: hidden ? 0 : 1,
                    pointerEvents: hidden ? 'none' : undefined,
                    transform: `scale(${1 - d * 0.07})`,
                    zIndex: 20 - d,
                    filter: d
                      ? `brightness(${Math.max(0.55, 1 - d * 0.1)}) saturate(${Math.max(0.7, 1 - d * 0.08)})`
                      : undefined,
                  }}
                >
                  <Poster
                    work={w}
                    vivid={d === 0}
                    className={cn(
                      'size-full rounded-lg bg-[#1d1735] shadow-[0_40px_70px_-24px_rgb(0_0_0/0.95),-18px_0_40px_-18px_rgb(0_0_0/0.8)] ring-1 ring-white/15',
                      d === 0 &&
                        'ring-2 ring-mode/70 shadow-[0_40px_80px_-24px_rgb(0_0_0/0.95),0_0_60px_-10px_var(--mode)]',
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The home hero: films get the inset feature panel, stories the cover-forward layout. */
export function Hero(props: { works: WorkSummary[]; mode: Mode }) {
  return props.mode === 'movie' ? (
    <FeaturePanel works={props.works} />
  ) : (
    <CoverHero works={props.works} />
  );
}

/**
 * The featured film as one large rounded panel, inset from the page edges. Resting the pointer on
 * it (or pressing "Xem trailer") plays the film's official trailer in place, silent until the
 * viewer turns the sound on. A film without a trailer keeps its still.
 */
function FeaturePanel({ works }: { works: WorkSummary[] }) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  // 'hover' stops again when the pointer leaves; 'pinned' was asked for and stays.
  const [play, setPlay] = useState<'hover' | 'pinned' | null>(null);
  const [muted, setMuted] = useState(true);
  const rest = useRef<ReturnType<typeof setTimeout>>();
  const list = useListToggle();
  const count = works.length;
  const go = useCallback(
    (i: number) => {
      setIndex(((i % count) + count) % count);
      setPlay(null);
      setMuted(true);
    },
    [count],
  );

  useEffect(() => {
    if (hover || play || count < 2 || prefersReducedMotion()) return;
    const id = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(id);
  }, [index, hover, play, count, go]);
  useEffect(() => () => clearTimeout(rest.current), []);

  if (!count) return <HeroSkeleton />;
  const at = Math.min(index, count - 1);
  const work = works[at]!;
  const trailer = trailerOf(work);
  const inList = list.has(work.id);
  const pill =
    'inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.97]';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.home.hero.label}
      className="gutter pt-1"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div
        onMouseEnter={() => {
          setHover(true);
          if (trailer && !play && !prefersReducedMotion())
            rest.current = setTimeout(() => setPlay((p) => p ?? 'hover'), 900);
        }}
        onMouseLeave={() => {
          setHover(false);
          clearTimeout(rest.current);
          setPlay((p) => (p === 'hover' ? null : p));
        }}
        className="relative flex h-[min(86svh,1000px)] min-h-[480px] flex-col justify-end overflow-hidden rounded-[20px] bg-[#090811] shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(214_200_255/0.12)]"
      >
        <div aria-hidden className="absolute inset-0">
          {works.map((w, i) => (
            <div
              key={w.id}
              className={cn(
                'absolute inset-0 transition-opacity duration-[900ms] ease-(--ease-out)',
                i === at ? 'opacity-100' : 'opacity-0',
              )}
            >
              <WorkBackdrop
                work={w}
                className={cn(
                  // Stills are poster crops: keep the faces, crop the poster's own lettering.
                  'object-[50%_10%]',
                  i === at && 'animate-[kenburns_9s_ease-out_both]',
                )}
              />
            </div>
          ))}
        </div>
        {trailer && play && (
          <TrailerFrame key={trailer} id={trailer} title={work.title} muted={muted} />
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(9_8_17/0.88),rgb(9_8_17/0.4)_45%,transparent_72%),linear-gradient(to_top,rgb(9_8_17/0.92),transparent_52%)]"
        />

        {trailer && play && (
          <MuteButton
            muted={muted}
            onToggle={() => {
              setMuted((m) => !m);
              setPlay('pinned');
            }}
            className="absolute right-5 top-5 size-11 tablet:right-8 tablet:top-8"
          />
        )}

        <div className="relative flex flex-col gap-6 p-5 tablet:p-10 desktop:flex-row desktop:items-end desktop:justify-between">
          <div key={work.id} className="stagger min-w-0 max-w-[680px]" aria-live="polite">
            <h2 className="t-display line-clamp-3 [text-shadow:0_2px_30px_rgb(9_8_17/0.7)]">
              <Link to={workHref(work)} className="rounded-lg outline-offset-8">
                {work.title}
              </Link>
            </h2>
            <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] font-semibold text-ink">
              {[
                vi.workTypes[work.type],
                ...work.genres.slice(0, 2).map((g) => g.name),
                work.releaseYear,
                work.unitCount > 0 && t.home.hero.units(work.unitCount, vi.unitWord[work.type]),
              ]
                .filter(Boolean)
                .map((f, i) => (
                  <span key={String(f)} className="inline-flex items-center gap-2.5">
                    {i > 0 && <span className="size-1 rounded-full bg-white/50" />}
                    {f}
                  </span>
                ))}
              <ScoreChip value={work.ratingAvg} className="ml-1" />
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {trailer ? (
                <button
                  type="button"
                  onClick={() => setPlay((p) => (p === 'pinned' ? null : 'pinned'))}
                  className={cn(pill, 'bg-white text-[#120e20] hover:bg-white/85')}
                >
                  {play === 'pinned' ? (
                    <Square className="size-4 fill-current" aria-hidden />
                  ) : (
                    <Play className="size-5 fill-current" aria-hidden />
                  )}
                  {play === 'pinned' ? t.card.stopTrailer : t.card.trailer}
                </button>
              ) : (
                <Link
                  to={workHref(work)}
                  className={cn(pill, 'bg-white text-[#120e20] hover:bg-white/85')}
                >
                  <Info className="size-5" aria-hidden /> {t.card.detail}
                </Link>
              )}
              {trailer && (
                <Link
                  to={workHref(work)}
                  className={cn(
                    pill,
                    'bg-white/[0.18] text-ink backdrop-blur-md hover:bg-white/[0.28]',
                  )}
                >
                  {t.card.more}
                </Link>
              )}
              <button
                type="button"
                disabled={list.pending}
                onClick={() => list.add(work)}
                aria-label={inList ? t.card.inList : `${t.card.add}: ${work.title}`}
                title={inList ? t.card.inList : t.card.add}
                className="grid size-12 place-items-center rounded-full border border-white/40 bg-[#0d0a18]/50 text-ink backdrop-blur-md transition-[background-color,transform] duration-200 hover:bg-white/[0.16] active:scale-90"
              >
                {inList ? <Check className="size-5" /> : <Plus className="size-5" />}
              </button>
            </div>
          </div>

          {count > 1 && (
            <div className="flex items-center gap-2.5">
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label={t.home.hero.label}
              >
                {works.map((w, i) => (
                  <button
                    key={w.id}
                    type="button"
                    role="tab"
                    aria-selected={i === at}
                    aria-label={`${t.home.hero.goto(i + 1)}: ${w.title}`}
                    onClick={() => go(i)}
                    className="group/dot relative h-6 w-7"
                  >
                    <span
                      className={cn(
                        'absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full transition-colors',
                        i === at ? 'bg-white' : 'bg-white/30 group-hover/dot:bg-white/55',
                      )}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label={t.home.hero.prev}
                className="grid size-10 place-items-center rounded-full border border-white/30 bg-[#0d0a18]/55 text-ink backdrop-blur-md hover:bg-white/[0.16]"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label={t.home.hero.next}
                className="grid size-10 place-items-center rounded-full border border-white/30 bg-[#0d0a18]/55 text-ink backdrop-blur-md hover:bg-white/[0.16]"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <div
      aria-hidden
      className="relative -mt-16 flex h-[64svh] min-h-[480px] max-h-[760px] flex-col justify-end"
    >
      <div className="gutter space-y-4 pb-16">
        <div className="skeleton h-5 w-40 rounded-full" />
        <div className="skeleton h-14 w-[min(80%,520px)] rounded-2xl" />
        <div className="skeleton h-4 w-64 rounded-full" />
        <div className="flex gap-3 pt-2">
          <div className="skeleton h-12 w-40 rounded-xl" />
          <div className="skeleton h-12 w-48 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
