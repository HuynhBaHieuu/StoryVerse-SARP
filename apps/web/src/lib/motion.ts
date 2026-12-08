import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);
gsap.defaults({ ease: 'power3.out', duration: 0.5 });

/** Media queries for gsap.matchMedia(): animate only when the user allows motion. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Entrances for `data-reveal="…"`. Transforms and opacity only, so scrolling stays on the compositor. */
const REVEAL_FROM: Record<string, gsap.TweenVars> = {
  up: { y: 32 },
  strip: { x: 56 }, // shelf cards roll in like a film strip
  rank: { x: -28 }, // chart rows slide in rank by rank
  deal: { y: 36, rotation: -4 }, // tickets dealt onto the table
};

/**
 * Scroll-driven entrances inside `scope`, each played once as it comes into view:
 * - `[data-reveal]` items fade in from their entrance (batched, so neighbours stagger together),
 * - `[data-fill]` bars grow from the left to their width,
 * - `.section-title` gold markers grow upward.
 * Hidden states use opacity (not visibility) so items stay clickable and visible to tests.
 * Pass the data the items depend on: when it changes the reveals are rebuilt for the new items.
 */
export function useScrollReveal(
  scope: RefObject<HTMLElement | null>,
  dependencies: unknown[] = [],
) {
  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const reveal = (
          selector: string,
          start: string,
          from: (el: HTMLElement) => gsap.TweenVars,
          to: gsap.TweenVars,
        ) => {
          const targets = gsap.utils.toArray<HTMLElement>(selector, root);
          if (!targets.length) return; // data not loaded yet; GSAP warns on empty targets
          for (const el of targets) gsap.set(el, from(el));
          ScrollTrigger.batch(targets, {
            start,
            once: true,
            onEnter: (batch) => gsap.to(batch, { ...to, overwrite: true }),
          });
        };
        // A bare `data-reveal` renders as "true": it falls back to rising up.
        reveal(
          '[data-reveal]',
          'top 92%',
          (el) => ({ opacity: 0, ...(REVEAL_FROM[el.dataset.reveal!] ?? REVEAL_FROM.up) }),
          { opacity: 1, x: 0, y: 0, rotation: 0, duration: 0.75, stagger: 0.07 },
        );
        reveal('[data-fill]', 'top 90%', () => ({ scaleX: 0, transformOrigin: 'left center' }), {
          scaleX: 1,
          duration: 1.1,
          ease: 'power2.out',
          stagger: 0.12,
        });
        reveal('.section-title', 'top 90%', () => ({ '--mark': 0 }), {
          '--mark': 1,
          duration: 0.8,
          ease: 'expo.out',
          stagger: 0.1,
        });
      });
      return () => mm.revert();
    },
    { scope, dependencies, revertOnUpdate: true },
  );
}

export { gsap, ScrollTrigger, useGSAP };
