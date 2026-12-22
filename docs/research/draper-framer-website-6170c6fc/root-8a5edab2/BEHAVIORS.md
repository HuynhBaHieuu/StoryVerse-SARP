# Draper / (home): behaviors

Sampled with `scan.mjs` (rAF sampler, 200 px scroll sweep) at 1440 / 810 / 390.

## Load

- Word letters rise from `translateY(112%)` to none inside per-letter masks
  (`overflow:hidden; padding:.08em 0 .16em; margin:-.08em 0 -.16em`), 1100 ms,
  delay `80 + i*55` ms, `cubic-bezier(.2,.8,.2,1)`.
- Ring: starts at 2.5x speed and eases down; slices fade in one by one from 450 ms over 1500 ms
  (easeInOutCubic on the count); opacity transition .4s; everything on at 2 s; interactive at 1.8 s.
- Bottom row: tagline rises y32 → 0 with opacity at about +0.36 s, question/CTA about 0.35 s later (0.8 s power4.out).

## Time

- Ring spins at 0.12 rad/s; velocity eases to the target with `v += (target - v) * min(1, 1.2*dt)`.
- Each face "breathes": `scale(z * (1 + .045 sin(.3t + ph)) + hover*.08) translate(2 sin(.17t+ph)%, 1.6 cos(.13t+ph)%)`, z random 1.1–1.4.

## Pointer

- Hover a card whose centre faces the viewer (`cos > .2`): ring target speed 0, that card scales +0.08 (easeInOutCubic of an eased 0→1, rate 7/s), every other card's front face `grayscale(1) brightness(.45)` (filter transition .5s).
- Mouse position tilts the ring: rotateX target `tiltX + y*7`, rotateZ `tiltZ - x*4` (x, y in −.5….5 of the hero), eased at 2/s.
- Drag horizontally (after 5 px) spins the ring: `angle += dx/R*1.4`, then inertia `v = dx/R*80`.
- Wheel over the visible hero adds `clamp(deltaY, -80, 80) * .004` rad/s (page still scrolls, Lenis on).
- Click (no drag) on a card opens its link.
- Off screen: IntersectionObserver stops the frame loop.
- Reduced motion: static ring, no intro.

## Responsive

| Width    | Word size (fitted)   | Ring tiltX/Z | band | centreY | ring size | inset |
| -------- | -------------------- | ------------ | ---- | ------- | --------- | ----- |
| ≥1200    | 447.64 px ("Draper") | −16 / −20    | .35  | .44     | .34       | 40    |
| 810–1199 | 240.28 px            | −16 / −20    | .36  | .42     | .40       | 40    |
| <810     | 115.2 px             | −16 / −20    | .46  | .40     | .46       | 20    |

Bottom row: desktop one row (tagline 520 wide left, question right-aligned); tablet and phone stack, gap 20.
Text: 30 / 28 / 24 px, line-height 1.08, −0.04em, Inter 700 (opsz 30). CTA "Book a call ↗" same size, ink.
