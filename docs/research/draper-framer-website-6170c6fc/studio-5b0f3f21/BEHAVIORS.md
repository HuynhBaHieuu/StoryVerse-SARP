# /studio — behaviours

## Load

- h1 words: y 48 → 0, opacity 0 → 1, ~52ms stagger (start ≈ 0.1s).
- Description: y 32, +0.37s. Photo: y 56, +0.5s. Logo ticker: opacity only, ≈ +1.5s.
  → `useAppear` (`data-appear` description, `data-appear="media"` photo).

## Scroll

- Section intros: h2 words y 48 and the lead y 32 as they enter (`top 88%`).
- Services stage (`position: sticky; top: 0`, height 100svh): step = floor(px / 810) after the run's top reaches the viewport top; the last step holds 540px.
  - Index (left, 334 wide, items 22px tall, gap 14): active item ink, others muted (number always muted). Items are links: clicking jumps to that step.
  - Slide (1002 wide): title in an overflow-clipped slot slides from y +140 (below) to 0, and out to −140 (above) when passed; photo (571×428, 4:3) cross-fades (opacity); description and chips beside it, bottom-aligned (gap 24).
  - Implementation: CSS transitions on transform/opacity (0.8s / 0.7s `cubic-bezier(.2,.8,.2,1)`), state from `useStepScroll`.
- Metric tiles: y 56 → 0 (media reveal); icons: scale 0.8 → 1 with opacity; numbers count up (e.g. "0.0×" → "2.4×").
- Team cards: rise as they enter; photos fade in.

## Hover

- Photos inside cards scale to 1.03 (0.7s ease-draper); links and buttons: letter roll.

## Responsive

- 810: hero stacks; services stacked (no pin, no index); bento one column; team two columns.
- 390: gutter 20, h1 64px; services list gap 48, photo 3:2, title 40px; team one column.
