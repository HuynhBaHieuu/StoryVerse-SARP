import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useState, type RefObject } from 'react';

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
  word: { y: 48 }, // Draper: section headings, word by word
  title: { y: 24 }, // Draper: short lines
  media: { y: 56 }, // Draper: images and big tiles
  strip: { x: 56 }, // shelf cards roll in like a film strip
  rank: { x: -28 }, // chart rows slide in rank by rank
  deal: { y: 36, rotation: -4 }, // tickets dealt onto the table
  pop: { scale: 0.8 }, // Draper: icons in the metric tiles
};

/**
 * Scroll-driven entrances inside `scope`, each played once as it comes into view:
 * - `[data-reveal]` items fade in from their entrance (batched, so neighbours stagger together),
 * - `[data-fill]` bars grow from the left to their width,
 * - `[data-count]` numbers count up to their value (`data-decimals` for fractions).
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
          'top 88%',
          (el) => ({ opacity: 0, ...(REVEAL_FROM[el.dataset.reveal!] ?? REVEAL_FROM.up) }),
          { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, stagger: 0.07 },
        );
        reveal('[data-fill]', 'top 90%', () => ({ scaleX: 0, transformOrigin: 'left center' }), {
          scaleX: 1,
          duration: 1.1,
          ease: 'power2.out',
          stagger: 0.12,
        });
        const counters = gsap.utils.toArray<HTMLElement>('[data-count]', root);
        // React rendered the final text; keep it to put back when the tweens are reverted.
        const finals = counters.map((el) => el.textContent);
        for (const el of counters) {
          const to = Number(el.dataset.count);
          const format = new Intl.NumberFormat('vi-VN', {
            minimumFractionDigits: Number(el.dataset.decimals ?? 0),
            maximumFractionDigits: Number(el.dataset.decimals ?? 0),
          });
          const value = { n: 0 };
          el.textContent = format.format(0);
          gsap.to(value, {
            n: to,
            duration: 1.6,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            onUpdate: () => (el.textContent = format.format(value.n)),
          });
        }
        return () => counters.forEach((el, i) => (el.textContent = finals[i]!));
      });
      return () => mm.revert();
    },
    { scope, dependencies, revertOnUpdate: true },
  );
}

/**
 * Draper's page-load entrance inside `scope`: `[data-appear-word]` items rise 48px one after
 * another, then from +0.36s each `[data-appear]` block rises 32px (56px for `data-appear="media"`)
 * in document order.
 */
export function useAppear(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { opacity: 0 } })
          .from('[data-appear-word]', { y: 48, stagger: 0.06 }, 0.1)
          .from(
            '[data-appear]',
            {
              y: (_: number, el: HTMLElement) => (el.dataset.appear === 'media' ? 56 : 32),
              stagger: 0.12,
            },
            0.36,
          );
      });
      return () => mm.revert();
    },
    { scope },
  );
}

/** Scroll per step and the hold after the last one in Draper's pinned Studio sections. */
export const STEP_PX = 810;
export const HOLD_PX = 540;
/** Extra height that gives a pinned section of `count` steps its scroll room. */
export const stepRoom = (count: number) => (count - 1) * STEP_PX + HOLD_PX;

/**
 * Draper's pinned step sections (Studio services and process). On desktop with motion allowed,
 * the section is `100vh + stepRoom(count)` tall with a sticky stage inside; scrolling through it
 * moves the active step every STEP_PX, and `[data-step-bar]` elements (one per step) fill with
 * their step's progress. On smaller screens a `[data-step-scrub]` element, if there is one, steps
 * through in place as it crosses the viewport. Otherwise it returns -1: lay the steps out stacked,
 * all open.
 */
export function useStepScroll(scope: RefObject<HTMLElement | null>, count: number) {
  const [step, setStep] = useState(-1);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`(min-width: 1200px) and ${MOTION_OK}`, () => {
        const bars = gsap.utils.toArray<HTMLElement>('[data-step-bar]', scope.current);
        setStep(0);
        ScrollTrigger.create({
          trigger: scope.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            const px = self.progress * (self.end - self.start);
            setStep(Math.min(count - 1, Math.floor(px / STEP_PX)));
            bars.forEach((bar, i) => {
              const span = i === count - 1 ? HOLD_PX : STEP_PX;
              gsap.set(bar, { scaleX: gsap.utils.clamp(0, 1, (px - i * STEP_PX) / span) });
            });
          },
        });
        return () => setStep(-1);
      });
      mm.add(`(max-width: 1199px) and ${MOTION_OK}`, () => {
        const scrub = scope.current?.querySelector('[data-step-scrub]');
        if (!scrub) return;
        setStep(0);
        ScrollTrigger.create({
          trigger: scrub,
          start: 'top 75%',
          end: 'bottom 35%',
          onUpdate: (self) => setStep(Math.min(count - 1, Math.floor(self.progress * count))),
        });
        return () => setStep(-1);
      });
      return () => mm.revert();
    },
    { scope, dependencies: [count] },
  );
  return step;
}

/**
 * Index of the `selector` section inside `scope` that holds the reading line (40% down the
 * viewport), for tables of contents that follow the page (Draper's privacy page). -1 before
 * the first one. Pass the data the sections depend on.
 */
export function useScrollSpy(
  scope: RefObject<HTMLElement | null>,
  selector: string,
  dependencies: unknown[] = [],
) {
  const [active, setActive] = useState(-1);
  useGSAP(
    () => {
      if (!scope.current) return; // not rendered yet (data loading)
      gsap.utils.toArray<HTMLElement>(selector, scope.current).forEach((el, i) =>
        ScrollTrigger.create({
          trigger: el,
          start: 'top 40%',
          end: 'bottom 40%',
          onToggle: (self) => self.isActive && setActive(i),
        }),
      );
    },
    { scope, dependencies, revertOnUpdate: true },
  );
  return active;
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

/** Scrolls the page to `y`: eased by Lenis when it runs, instantly otherwise. */
export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y);
  else window.scrollTo({ top: y });
}

export { gsap, ScrollTrigger, useGSAP };
