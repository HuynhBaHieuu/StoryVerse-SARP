import type { WorkSummary } from '@storyverse/shared';
import { ChevronLeft, ChevronRight, Info, Plus, Check } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Poster, WorkBackdrop } from '@/components/domain/Poster';
import { Button } from '@/components/ui/button';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import type { Mode } from '@/lib/mode';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { ScoreChip, useListToggle, workHref } from './Cards';

const INTERVAL = 7000;

/**
 * The home hero. Films get a full-bleed backdrop that dissolves into the nebula; stories get a
 * cover-forward layout, the book standing in its own light. Both crossfade, autoplay while the
 * pointer is away, and can be driven with the arrows, the indicators or the keyboard.
 */
export function Hero({ works, mode }: { works: WorkSummary[]; mode: Mode }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const list = useListToggle();
  const count = works.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => setIndex(0), [mode]);
  useEffect(() => {
    if (paused || count < 2 || prefersReducedMotion()) return;
    const id = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(id);
  }, [index, paused, count, go]);

  if (!count) return <HeroSkeleton />;
  const work = works[Math.min(index, count - 1)]!;
  const inList = list.has(work.id);
  const book = mode === 'book';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.home.hero.label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
      className="relative -mt-16 flex h-[64svh] min-h-[480px] max-h-[760px] flex-col justify-end overflow-hidden"
    >
      {/* Backdrops: every slide stays mounted so the change is a crossfade, not a swap. The whole
          stack fades out at the bottom, so the image melts into the nebula instead of ending. */}
      <div
        aria-hidden
        className="absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_66%,transparent_99%)]"
      >
        <div className="absolute inset-0 bg-[#090811]" />
        <div className={cn('absolute inset-0', book ? 'opacity-45' : 'mask-hero')}>
          {works.map((w, i) => (
            <div
              key={w.id}
              className={cn(
                'absolute inset-0 transition-opacity duration-[900ms] ease-(--ease-out)',
                i === index ? 'opacity-100' : 'opacity-0',
              )}
            >
              <WorkBackdrop
                work={w}
                className={cn(
                  book && 'scale-110 blur-xl',
                  i === index && !book && 'animate-[kenburns_9s_ease-out_both]',
                )}
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-linear-to-r from-[#090811]/85 via-[#090811]/35 to-transparent" />
      </div>

      <div className="gutter relative flex items-end gap-10 pb-10 tablet:pb-14">
        <div key={work.id} className="stagger min-w-0 max-w-[640px] flex-1" aria-live="polite">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-lantern-soft">
            <span className="rounded-md bg-white/[0.12] px-2 py-0.5 text-xs font-semibold text-ink backdrop-blur-md">
              {vi.workTypes[work.type]}
            </span>
            {work.releaseYear && <span>{work.releaseYear}</span>}
            <ScoreChip value={work.ratingAvg} />
          </p>
          <h2 className="t-display mt-3 line-clamp-3 [text-shadow:0_2px_30px_rgb(9_8_17/0.6)]">
            <Link to={workHref(work)} className="rounded-lg outline-offset-8">
              {work.title}
            </Link>
          </h2>
          <p className="mt-3 text-[15px] text-ink-muted">
            {[
              ...work.genres.slice(0, 3).map((g) => g.name),
              work.unitCount > 0 && t.home.hero.units(work.unitCount, vi.unitWord[work.type]),
              work.reviewCount > 0 && t.card.reviews(work.reviewCount),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button asChild size="lg">
              <Link to={workHref(work)}>
                <Info /> {t.card.detail}
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="backdrop-blur-md"
              disabled={list.pending}
              onClick={() => list.add(work)}
            >
              {inList ? <Check /> : <Plus />} {inList ? t.card.inList : t.card.add}
            </Button>
          </div>
        </div>

        {book && (
          <div
            className="relative hidden h-[min(46svh,420px)] w-[300px] shrink-0 tablet:block desktop:mr-16 desktop:w-[340px]"
            aria-hidden
          >
            {works.map((w, i) => {
              // Offset from the active cover, wrapped so the stack is a loop.
              const d = (i - index + count) % count;
              const shown = d <= 2;
              return (
                <div
                  key={w.id}
                  className="absolute bottom-0 left-0 h-full origin-bottom transition-[transform,opacity,filter] duration-700 ease-(--ease-out)"
                  style={{
                    transform: `translateX(${d * 64}px) scale(${1 - d * 0.1}) rotate(${d * 2.5}deg)`,
                    opacity: shown ? 1 - d * 0.32 : 0,
                    zIndex: 10 - d,
                    filter: d ? `brightness(${1 - d * 0.22})` : undefined,
                  }}
                >
                  <Poster
                    work={w}
                    className="h-full w-auto rounded-xl shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9),0_0_0_1px_rgb(214_200_255/0.14)]"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {count > 1 && (
        <div className="gutter relative flex items-center gap-3 pb-5">
          <div
            className="flex flex-1 items-center gap-1.5"
            role="tablist"
            aria-label={t.home.hero.label}
          >
            {works.map((w, i) => (
              <button
                key={w.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${t.home.hero.goto(i + 1)}: ${w.title}`}
                onClick={() => go(i)}
                className="group/dot relative h-6 w-8 max-w-[56px] flex-1 sm:flex-none sm:w-12"
              >
                <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/20 transition-colors group-hover/dot:bg-white/35">
                  {i === index && (
                    <span
                      key={`${index}-${paused}`}
                      className="block h-full origin-left rounded-full bg-lantern-soft"
                      style={
                        paused || prefersReducedMotion()
                          ? undefined
                          : { animation: `bar-fill ${INTERVAL}ms linear both` }
                      }
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full backdrop-blur-md"
            onClick={() => go(index - 1)}
            aria-label={t.home.hero.prev}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full backdrop-blur-md"
            onClick={() => go(index + 1)}
            aria-label={t.home.hero.next}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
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
