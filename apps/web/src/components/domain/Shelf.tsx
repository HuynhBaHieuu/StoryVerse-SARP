import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { vi } from '@/i18n/vi';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** Tall arrow over the edge of a carousel or shelf (IMDb's pager in StoryVerse ink). */
export const EDGE_ARROW =
  'absolute top-1/2 z-[2] h-16 w-12 -translate-y-1/2 place-items-center border-[1.5px] border-line bg-background/70 text-ink backdrop-blur-sm transition duration-500 ease-(--ease-draper) hover:border-ink hover:bg-ink hover:text-background';

/** Section title on a hairline, with an optional muted hint and right-aligned actions. */
export function SectionHeading({
  id,
  title,
  hint,
  action,
}: {
  id?: string;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 border-t border-line pt-6">
      <div className="min-w-0">
        <h2 id={id} className="type-title">
          {title}
        </h2>
        {hint && <p className="type-body mt-2 text-ink-muted">{hint}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * A titled horizontal row that snaps, with IMDb-style arrows over its edges. Each arrow shows
 * only while there is more to see on its side; phones swipe instead.
 */
export function Shelf({
  title,
  hint,
  action,
  children,
  className,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);
  // Fires once on observe, then whenever the row is resized; new items re-run the effect.
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(track.current!);
    return () => observer.disconnect();
  }, [measure, children]);

  const page = (dir: 1 | -1) =>
    track.current?.scrollBy({
      left: dir * track.current.clientWidth * 0.85,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });

  return (
    <section className={cn('space-y-5', className)} aria-label={title}>
      <SectionHeading title={title} hint={hint} action={action} />
      <div className="relative">
        {/* `relative` so the cards' absolute sr-only text is clipped here, not left to widen the page. */}
        <div
          ref={track}
          onScroll={measure}
          className="scrollbar-none relative -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 tablet:-mx-10 tablet:scroll-px-10 tablet:px-10 [&>*]:shrink-0 [&>*]:snap-start"
        >
          {children}
        </div>
        {([-1, 1] as const).map((dir) => {
          const Icon = dir < 0 ? ChevronLeft : ChevronRight;
          const shown = dir < 0 ? more.left : more.right;
          return (
            <button
              key={dir}
              type="button"
              onClick={() => page(dir)}
              disabled={!shown}
              aria-label={dir < 0 ? vi.common.scrollLeft : vi.common.scrollRight}
              className={cn(
                EDGE_ARROW,
                'hidden disabled:pointer-events-none disabled:opacity-0 sm:grid',
                dir < 0 ? 'left-0 tablet:-left-5' : 'right-0 tablet:-right-5',
              )}
            >
              <Icon className="size-6" aria-hidden />
            </button>
          );
        })}
      </div>
    </section>
  );
}
