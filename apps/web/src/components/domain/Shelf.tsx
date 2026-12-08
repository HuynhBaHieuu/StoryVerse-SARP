import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { gsap, prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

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
    gsap.to(el, {
      scrollLeft: el.scrollLeft + dir * el.clientWidth * 0.85,
      duration: prefersReducedMotion() ? 0 : 0.7,
      ease: 'power3.inOut',
      overwrite: true,
    });
  };

  return (
    <section className={cn('space-y-5', className)} aria-label={title}>
      <SectionHeading
        title={title}
        hint={hint}
        action={
          <>
            {action}
            <Button
              variant="outline"
              size="icon"
              onClick={() => page(-1)}
              aria-label={vi.common.scrollLeft}
              className="hidden rounded-full sm:inline-flex"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => page(1)}
              aria-label={vi.common.scrollRight}
              className="hidden rounded-full sm:inline-flex"
            >
              <ChevronRight />
            </Button>
          </>
        }
      />
      <div
        ref={track}
        className="scrollbar-none -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 tablet:-mx-10 tablet:scroll-px-10 tablet:px-10 [&>*]:snap-start"
      >
        {children}
      </div>
    </section>
  );
}
