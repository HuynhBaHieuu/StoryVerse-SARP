# StoryVerse – Design direction

## Subject, audience, job

StoryVerse is a Vietnamese review platform for films, series, anime, books, manga and light novels.
Its audience is Vietnamese fans in the middle of a story: they want opinions without having the
ending ruined. The primary job of every screen: **show as much as possible, and nothing beyond where
you are in the story.**

## Concept: Draper-style monochrome

The interface follows the Draper Framer template (https://draper.framer.website/work), studied in
`docs/research/draper-framer-website-6170c6fc/`: near-black page, off-white bold Inter, huge
headings, pill controls with 1.5px hairlines, image-led rows. The chrome is monochrome; colour comes
from the generated art and a few semantic accents. Two StoryVerse objects carry the identity:

1. **The veil** – a frosted blur with a red edge and the milestone it hides ("Có nội dung tới
   S2E5"). Revealing it is where we spend motion: the frost slides away and the text sharpens.
2. **The ribbon** – progress is a track of units (episodes / chapters). Units you have passed are
   green, the current one is ink, the rest are dark.

## Color tokens

Light swaps the dark pair. The home hero and the title band keep the `dark` class in both themes.

| Token                         | Dark                  | Light                 | Meaning                              |
| ----------------------------- | --------------------- | --------------------- | ------------------------------------ |
| `--bg`                        | `#060606`             | `#F2F2EF`             | page background                      |
| `--surface` / `--surface-2`   | `#171815` / `#22231F` | `#FAFAF8` / `#E6E6E1` | cards, panels / raised, skeletons    |
| `--line`                      | ink 16%               | ink 16%               | hairlines, pill outlines             |
| `--field`                     | ink 34%               | ink 34%               | input outlines                       |
| `--ink`                       | `#F2F2EF`             | `#060606`             | text, primary pills, focus ring      |
| `--ink-muted`                 | ink 55%               | ink 60% (AA)          | secondary text                       |
| `--lantern`, `--lantern-soft` | = ink                 | = ink                 | former gold accent, now an ink alias |
| `--jade`                      | `#3DBF7F`             | `#1D7A4C`             | safe: within your progress, watched  |
| `--cinnabar`                  | `#EF5A5F`             | `#C62F3A`             | spoiler / locked / destructive       |

## Typography

Inter Variable with optical sizes (Fontsource, Vietnamese subset); Literata for the reader.
Body is 600, everything Draper-like is 700 with tight tracking. Utilities in `index.css`:

| Utility      | Phone / ≥810 / ≥1200 | Use                                    |
| ------------ | -------------------- | -------------------------------------- |
| `type-h1`    | 64 / 104 / 150px     | page titles ("Khám phá")               |
| `type-h2`    | 36 / 48 / 64px       | hero title, footer and demo headings   |
| `type-title` | 24 / 28 / 30px       | section titles, row names, intro lines |
| `type-body`  | 18px                 | nav, pills, chips, row facts           |

Multi-line sizes get slightly more leading than Draper so stacked diacritics never touch.
Breakpoints `tablet` (810px) and `desktop` (1200px) match the reference.

## Shapes

- Buttons, inputs, selects, chips: pills (radius full), 1.5px hairline outlines; CTAs are 52px.
- Images and posters: square corners, no shadows.
- Page gutter: 20px on phones, 40px from 810px, content max 1440px (`CONTAINER`).

## Imagery

No copyrighted posters. Works without a `coverUrl` get a **generated one-sheet** (`lib/poster.ts`):
a flat, film-like base colour, one bold shape (sun on a horizon, diagonal split, ring, rising moon),
vignette, grain and the title. Adaptations share the palette, each edition gets its own shape. Wide
key art (hero, title band, browse rows) adds two ridgelines. The palette's shape colour is also the
work's dot in rows and the hero picker.

## Layout

```
┌ header: StoryVerse    Khám phá, Bảng tin, Thư viện, Premium    search theme bell user ┐
│ (phones: StoryVerse … Menu, the menu drops over the page)                            │
├ Khám phá ────────────────────────────────────────────────────────────────────────────┤
│ Khám phá                                       (type-h1)                            │
│ Phim, anime… Review nào cũng che theo tiến độ   (muted + ink)                        │
│ [search] [Thể loại] [Năm] [Sắp xếp]                              [rows] [grid]       │
│ (Tất cả)(Phim lẻ)(Phim bộ)(Anime)…                                   13 tác phẩm     │
│ ● Bến Đò Cuối      ┌──────────── wide art 3:2 ─────────────┐   ← left column sticks  │
│ 16 tập. 5 review…  │                                        │                        │
│ (Tâm lý)(Trinh…)   │                       (Xem review ↗)   │   ← pill on hover       │
│ Phim bộ, 2022      └────────────────────────────────────────┘                        │
│ Điểm 8.4/10                                                                          │
├ footer ──────────────────────────────────────────────────────────────────────────────┤
│ Xem tới đâu, đọc review tới đó.            Sản phẩm   Cộng đồng   Tài khoản          │
│ (Tạo tài khoản ↗) (Premium)                                                          │
│ S t o r y V e r s e   (giant wordmark)                                               │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

Home keeps its sections (hero + picker, trending shelf, top rated, new units, adaptations,
spoiler demo) under hairline section titles. Title page: dark title band, progress ribbon, tabs,
review cards.

## Motion

Timings sampled from the reference (see `BEHAVIORS.md` there):

- Hover: CSS on `--ease-draper` (`cubic-bezier(.2,.8,.2,1)`, 0.5s). Links roll their letters up
  (`RollText`, 22ms per letter); rows lift in the "Xem review ↗" pill and grow the dot.
- Load (`useAppear`): h1 words rise 48px, then each block rises 32px; 0.8s `power4.out`.
- Scroll: Lenis smooth wheel scrolling on GSAP's ticker; rows and cards rise 32px as they enter
  (`useScrollReveal`); the footer heading, copy and columns stagger in and the wordmark letters
  rise out of their mask. Hero parallax and the pinned spoiler demo stay as before.
- Page transitions: 250ms fade on route change, scroll reset without smoothing.
- Everything goes through `gsap.matchMedia()`; with `prefers-reduced-motion: reduce` there is no
  Lenis, no entrances, and CSS transitions are cut to zero.

## Accessibility floor

2px ink focus ring with offset, AA contrast in both themes, hit targets ≥ 44px, rolled text keeps
a single screen-reader copy, row links are named by the work title, filter pills use
`aria-pressed`, the phone menu toggle uses `aria-expanded` and closes on Escape and navigation,
hidden spoilers are real `<button>`s announcing what they hide.
