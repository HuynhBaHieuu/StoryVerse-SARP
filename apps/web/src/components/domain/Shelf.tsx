import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { gsap, prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** A titled horizontal row with snap scrolling and GSAP-eased paging. */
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
  const page = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const target = el.scrollLeft + dir * el.clientWidth * 0.85;
    gsap.to(el, {
      scrollLeft: target,
      duration: prefersReducedMotion() ? 0 : 0.7,
      ease: 'power3.inOut',
      overwrite: true,
    });
  };

  return (
    <section className={cn('space-y-5', className)} aria-label={title}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
          {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          <Button
            variant="outline"
            size="icon"
            onClick={() => page(-1)}
            aria-label={vi.common.scrollLeft}
            className="hidden sm:inline-flex"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => page(1)}
            aria-label={vi.common.scrollRight}
            className="hidden sm:inline-flex"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div
        ref={track}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 [&>*]:snap-start"
      >
        {children}
      </div>
    </section>
  );
}
