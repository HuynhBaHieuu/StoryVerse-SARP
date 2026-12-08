import { Lock } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { gsap, MOTION_OK, useGSAP } from '@/lib/motion';

interface SpoilerBlurProps {
  hidden: boolean;
  milestoneLabel: string | null;
  /** Called when the reader chooses to reveal; resolve once content is available. */
  onReveal: () => Promise<unknown> | void;
  children?: ReactNode;
  lines?: number;
}

/**
 * The veil. While hidden it renders placeholder lines (never the real text) behind frosted
 * glass. When `hidden` flips to false, the frost slides away and the text sharpens.
 */
export function SpoilerBlur({
  hidden,
  milestoneLabel,
  onReveal,
  children,
  lines = 3,
}: SpoilerBlurProps) {
  const root = useRef<HTMLDivElement>(null);
  const wasHidden = useRef(hidden);
  const [pending, setPending] = useState(false);

  useGSAP(
    () => {
      if (hidden || !wasHidden.current) return;
      wasHidden.current = false;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline()
          .fromTo(
            '[data-veil-exit]',
            { xPercent: 0, opacity: 1 },
            { xPercent: 102, opacity: 0, duration: 0.6, ease: 'expo.inOut' },
          )
          .fromTo(
            '[data-spoiler-content]',
            { filter: 'blur(10px)', opacity: 0.3 },
            { filter: 'blur(0px)', opacity: 1, duration: 0.7, clearProps: 'filter' },
            0.15,
          );
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('[data-veil-exit]', { display: 'none' });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [hidden] },
  );

  const reveal = async () => {
    setPending(true);
    try {
      await onReveal();
    } finally {
      setPending(false);
    }
  };

  if (!hidden) {
    return (
      <div ref={root} className="relative overflow-hidden">
        <div data-spoiler-content>{children}</div>
        {wasHidden.current && (
          <div
            data-veil-exit
            aria-hidden
            className="veil pointer-events-none absolute inset-0 rounded-md"
          />
        )}
      </div>
    );
  }

  return (
    <div ref={root} className="relative overflow-hidden rounded-md">
      <div
        aria-hidden
        className="absolute inset-0 space-y-2.5 overflow-hidden px-1 py-2 blur-[3px]"
      >
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className="h-3 rounded-full bg-ink-muted/25"
            style={{ width: `${92 - ((i * 23) % 40)}%` }}
          />
        ))}
      </div>
      <div className="veil relative flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3">
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <Lock className="size-4 shrink-0 text-cinnabar" aria-hidden />
          <span className="min-w-0">
            <span className="font-semibold">{vi.spoiler.upTo(milestoneLabel ?? '?')}</span>
            <span className="block text-xs text-ink-muted">{vi.spoiler.beyond}</span>
          </span>
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={reveal}
          disabled={pending}
          aria-label={`${vi.spoiler.reveal}: ${vi.spoiler.upTo(milestoneLabel ?? '?')}`}
          title={vi.spoiler.revealHint}
        >
          {pending ? vi.spoiler.revealing : vi.spoiler.reveal}
        </Button>
      </div>
    </div>
  );
}
