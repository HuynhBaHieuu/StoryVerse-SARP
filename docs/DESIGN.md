# StoryVerse – Design direction

## Subject, audience, job

StoryVerse is a Vietnamese review platform for films, series, anime, books, manga and light novels.
Its audience is Vietnamese fans in the middle of a story: they want opinions without having the
ending ruined. The primary job of every screen: **show as much as possible, and nothing beyond where
you are in the story.**

## Concept: Draper-style monochrome

The interface follows the Draper Framer template (https://draper.framer.website), every page of it,
studied in `docs/research/draper-framer-website-6170c6fc/`: near-black page, off-white bold Inter, huge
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

| Utility        | Phone / ≥810 / ≥1200 | Use                                    |
| -------------- | -------------------- | -------------------------------------- |
| `type-h1`      | 64 / 104 / 150px     | page titles ("Khám phá")               |
| `type-metric`  | 56 / 80 / 104px      | bento numbers (tabular)                |
| `type-display` | 40 / 64 / 88px       | step titles in pinned stages           |
| `type-h2`      | 36 / 48 / 64px       | hero title, footer and demo headings   |
| `type-title`   | 24 / 28 / 30px       | section titles, row names, intro lines |
| `type-body`    | 18px                 | nav, pills, chips, row facts           |

Multi-line sizes get slightly more leading than Draper so stacked diacritics never touch.
Breakpoints `tablet` (810px) and `desktop` (1200px) match the reference.

## Shapes

- Buttons, inputs, selects, chips: pills (radius full), 1.5px hairline outlines; CTAs are 52px.
- Images and posters: square corners, no shadows.
- Page gutter: 20px on phones, 40px from 810px, content max 1440px (`CONTAINER`).

## Imagery

The films now in cinemas carry their real posters and banners, taken from Moveek for this class
project (`apps/web/public/moveek`, seeded by `prisma/seed-moveek.ts`). `workArt` uses the banner
for wide frames when there is one; **WorkBackdrop** otherwise stands the poster, never larger than
its own pixels, on a blurred copy of itself.

The seed works are fictional, so they carry photos that fit each story instead: Saigon at night,
a Mekong ferry at sunset, a lighthouse in a storm… They come from Wikimedia Commons, cropped to a
2:3 cover and a 16:9 backdrop (`apps/web/public/covers`, credits in `CREDITS.md` there; `seedArt`
gives a seed work's paths). The Premium plan cards and feature stages use the same photos. Real
posters and banners already carry their title, so the hero ring prints no title on a photo.

Works without any image still get a **generated one-sheet** (`lib/poster.ts`):
a flat, film-like base colour, one bold shape (sun on a horizon, diagonal split, ring, rising moon),
vignette, grain and the title. Adaptations share the palette, each edition gets its own shape. Wide
key art (hero, title band, browse rows) adds two ridgelines. The palette's shape colour is also the
work's dot in rows and the hero picker.

Draper's photos and 3D icons are not copied. Their places are taken by:

- **PosterWall** (`Poster.tsx`): a tilted grid of posters, the hero art on Premium and the
  profile.
- **IconTile** (`layout/Sections.tsx`): a rounded square lit with a palette gradient, holding a
  Lucide icon. It is used in bento tiles and Premium stages.

## Layout

```
┌ header: StoryVerse    Khám phá, Bảng tin, Thư viện, Premium    search theme bell user ┐
│ (phones: StoryVerse … Menu, the menu drops over the page)                            │
├ Khám phá ────────────────────────────────────────────────────────────────────────────┤
│ Khám phá (type-h2)   [search…………] [Thể loại] [Năm] [Sắp xếp]                         │
│ ┌──────── wide art 16:9 ────────┐  Tiếp theo                                         │
│ │‹                             ›│  [poster] title, meta, score                       │
│ │┌──────┐                       │  [poster] …                                        │
│ ││poster│ title, meta, score  ⏸ │  [poster] …                                        │
│ (Xem tất cả ›)(Điểm cao nhất ›)(Phim lẻ ›)…                                          │
│ Bộ sưu tập: cards of three posters per type                       ›                  │
│ Xem gì tiếp: cinema shelf, your library, Top 10 (3 cards + 7), reading               │
│ Khám phá thêm: genres, score chart (card left, bars right)                           │
├ footer ──────────────────────────────────────────────────────────────────────────────┤
│ Xem tới đâu, đọc review tới đó.            Sản phẩm   Cộng đồng   Tài khoản          │
│ (Tạo tài khoản ↗) (Premium)                                                          │
│ S t o r y V e r s e   (giant wordmark)                                               │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

Khám phá borrows the arrangement of IMDb's front page (`Discover.tsx`) and nothing else: colours,
type, square corners and motion are StoryVerse's. Any search or filter in the URL swaps the
sections for the result list (rows or grid, type pills, count); clearing brings them back. The
spotlight changes slide every 6s, crossfading over 0.7s; it has a pause button, waits while
hovered or focused, and starts paused with reduced motion. Shelves carry an arrow over each edge
that still has more to show.

Home keeps its sections (hero ring of the films now showing, a now-showing poster grid, trending
shelf, top rated, new units, adaptations, spoiler demo) under hairline section titles. Title page: dark title band, progress ribbon, tabs,
review cards.

Each Draper page template is the model for one or more StoryVerse routes:

| Draper            | StoryVerse                             |
| ----------------- | -------------------------------------- |
| `/`               | `/` Home                               |
| `/work`           | `/kham-pha` Browse, result rows        |
| `/work/rune`      | `/tac-pham/:slug` title page           |
| `/journal`        | `/bang-tin` Feed, `/thu-vien` Library  |
| `/journal/<post>` | `/doc/:bookId` Reader                  |
| `/studio`         | `/premium`, plus the bento on `/ho-so` |
| `/privacy`        | `/quy-tac` Guidelines                  |
| 404               | `*`, the error page and `/bao-tri`     |

Section patterns:

- **Studio hero** (Premium, Profile). The h1 sits above two columns: on the left a two-tone line
  and a ticker, on the right the art. Below 1200px the column dissolves (`contents`), so the art
  comes before the ticker.
- **Pinned stage** (Premium "Premium mở khoá gì"). From 1200px with motion allowed, the section
  pins and changes step every 810px of scroll (`useStepScroll`). The step title slides through a
  clipped slot and the art crossfades. The numbered index on the left jumps to a step with
  `scrollToY`. Smaller screens show the steps stacked.
- **Bento** (`Bento`, `Metric`). One tall tile holds a visual and the lead number; three wide
  tiles each hold a number and an IconTile.
- **Smoke split** (auth, `ui/smoke.tsx`). A sheet of WebGL smoke on two loose sheets of paper, the
  form beside it (above it below 1200px), no footer. It stands for the spoiler veil, follows the
  theme, is stirred by the pointer and holds still with reduced motion. Pill inputs, and both
  buttons filled with ink. The smoke is the cover of a book (`domain/FilmBook.tsx`) with a page per
  film: it turns itself with an e-reader page curl until the reader taps, swipes or uses the
  arrows. After "Smoke Login" by Aakash Mehra, without its green.
- **Privacy index** (Guidelines). The numbered contents column is sticky. Each entry's hairline
  fills while its rule is read, and the current rule turns ink.
- **Journal post** (Reader). Meta, h1, a one-tone subtitle and the cover. Below them sit two
  columns: a sticky contents list that follows the chapter, and the text.

## Motion

Timings sampled from the reference (see `BEHAVIORS.md` there):

- Hover: CSS on `--ease-draper` (`cubic-bezier(.2,.8,.2,1)`, 0.5s). Links roll their letters up
  (`RollText`, 22ms per letter); rows lift in the "Xem review ↗" pill and grow the dot.
- Load (`useAppear`): h1 words rise 48px, then each block rises 32px; 0.8s `power4.out`.
- Scroll: Lenis smooth wheel scrolling on GSAP's ticker; rows and cards rise 32px as they enter
  (`useScrollReveal`); the footer heading, copy and columns stagger in and the wordmark letters
  rise out of their mask. Hero parallax and the pinned spoiler demo stay as before.
- Numbers count up as they enter (`[data-count]`). Icon tiles pop from 0.8 scale
  (`data-reveal="pop"`). The reading goal ring draws its arc.
- Tables of contents follow the page through `useScrollSpy`, which reports the section under a
  reading line 40% down the viewport. `scrollToY` scrolls through Lenis when it runs.
- Page transitions: 250ms fade on route change, scroll reset without smoothing.
- Everything goes through `gsap.matchMedia()`; with `prefers-reduced-motion: reduce` there is no
  Lenis, no entrances, and CSS transitions are cut to zero.

## Accessibility floor

2px ink focus ring with offset, AA contrast in both themes, hit targets ≥ 44px, rolled text keeps
a single screen-reader copy, row links are named by the work title, filter pills use
`aria-pressed`, the phone menu toggle uses `aria-expanded` and closes on Escape and navigation,
hidden spoilers are real `<button>`s announcing what they hide.
