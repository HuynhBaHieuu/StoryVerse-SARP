# Draper /work: behaviors

Source: https://draper.framer.website/work (Framer template), inspected 2026-12-08 with Playwright
(computed styles, rAF sampling) and REA (`inspect_web_event_listeners`). Reference captures live in
`docs/design-references/draper-framer-website-6170c6fc/work-0c9a453f/` (gitignored).

## Global

- **Smooth scroll:** Lenis (REA: `transitionend` listener on `<html>` from `toplevel-deps.*.mjs`,
  Lenis constructor options in the bundle). Duration not observed; ~1 s inferred from feel.
- **Hover model:** React-delegated (Framer Motion variants). Rows only carry a `click` listener.
- **Ease for every hover:** `cubic-bezier(.2,.8,.2,1)`, 0.5 s.
- No scroll-snap, no sticky header, no theme switch (dark only).

## Load (page appear)

Sampled with requestAnimationFrame, all `opacity 0 → 1` plus a rise, 0.8 s, fits `power4.out`:

| Element         | From | Starts at |
| --------------- | ---- | --------- |
| h1 words        | y 48 | ~0.10 s   |
| Intro paragraph | y 32 | ~0.46 s   |
| Filter bar      | y 32 | ~0.61 s   |
| Project count   | y 32 | ~0.71 s   |

## Scroll

- Project rows rise into view: y 32, opacity, 0.8 s `power4.out`, when ~10 % visible.
- Left column of each row is `position: sticky; top: 96px` while its image scrolls by.
- Footer, when it enters view:
  1. heading words rise (y 48, 60 ms stagger),
  2. paragraph at +0.35 s, buttons and first link column at +0.5 s, each next column +0.1 s,
  3. giant wordmark letters rise 200 px, `power3.inOut` ~1 s, 60 ms stagger, when the wordmark is in view,
  4. copyright row 0.2 s after the letters.

## Hover

- **Letter roll** (nav, CTA, footer links): each letter is an inline-block with its glyph in
  `::before` and a copy in `::after` at `top: 100%`; the wrapper clips (`overflow: hidden`).
  On hover every letter goes to `translateY(-100%)` with
  `transition: transform .5s cubic-bezier(.2,.8,.2,1) calc(i * 0.022s)`.
- **Project row:** "Read the story ↗" pill goes from `opacity 0; translateY(10px)` to visible;
  the colored dot scales to 1.5. The image does not zoom.

## Click

- Filter pills switch the active pill (filled) and filter the list in place.
- Mobile "Menu" toggles to "Close" and expands the header over the content.

## Responsive

| Range    | Changes                                                                                                                            |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 1200   | Desktop: h1 150 px, rows side by side (1 : 2)                                                                                      |
| 810–1199 | Tablet: h1 104 px, title 28 px, footer h2 48 px, rows still side by side, footer top row stacks                                    |
| < 810    | Phone: h1 64 px, title 24 px, footer h2 36 px, header 64 px with Menu toggle, rows stack image first, filter pills scroll sideways |

Ignored: the fixed "Download ↗" promo pill and the "Made in Framer" badge (template chrome).
