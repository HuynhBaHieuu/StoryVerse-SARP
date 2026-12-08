import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);
// Draper's entrances: 0.8s on power4.out (sampled from the reference, see docs/research/draper-*).
gsap.defaults({ ease: 'power4.out', duration: 0.8 });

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
 * - `[data-fill]` bars grow from the left to their width.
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
          { opacity: 1, x: 0, y: 0, rotation: 0, stagger: 0.07 },
        );
        reveal('[data-fill]', 'top 90%', () => ({ scaleX: 0, transformOrigin: 'left center' }), {
          scaleX: 1,
          duration: 1.1,
          ease: 'power2.out',
          stagger: 0.12,
        });
      });
      return () => mm.revert();
    },
    { scope, dependencies, revertOnUpdate: true },
  );
}

/**
 * Draper's page-load entrance inside `scope`: `[data-appear-word]` items rise 48px one after
 * another, then each `[data-appear]` block rises 32px in document order.
 */
export function useAppear(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { opacity: 0 } })
          .from('[data-appear-word]', { y: 48, stagger: 0.06 }, 0.1)
          .from('[data-appear]', { y: 32, stagger: 0.15 }, 0.46);
      });
      return () => mm.revert();
    },
    { scope },
  );
}

let lenis: Lenis | null = null;

/**
 * Smooth wheel scrolling like the Draper reference (Lenis), driven by GSAP's ticker so
 * ScrollTrigger reads the same position. Off when the user prefers reduced motion.
 */
export function useSmoothScroll() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const instance = new Lenis({
        duration: 1,
        autoRaf: false,
        allowNestedScroll: true, // menus, shelves and dialogs keep their own native scrolling
        prevent: () => document.body.hasAttribute('data-scroll-locked'), // a Radix modal is open
      });
      lenis = instance;
      instance.on('scroll', ScrollTrigger.update);
      const tick = (time: number) => instance.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        instance.destroy();
        lenis = null;
      };
    });
    return () => mm.revert();
  });
}

/** Jump to the top without smoothing (route changes), cancelling any smooth scroll in flight. */
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0 });
}

export { gsap, ScrollTrigger, useGSAP };
