# StoryVerse – Design direction

## Subject, audience, job

StoryVerse is a Vietnamese review platform for films, series, anime, books, manga and light novels.
Its audience is Vietnamese fans in the middle of a story: they want opinions without having the
ending ruined. The primary job of every screen: **show as much as possible, and nothing beyond where
you are in the story.**

## Concept: "Phòng chiếu" (the screening room)

A film-review site in the family of IMDb and Letterboxd (referenced, not copied): black chrome,
posters carry the colour, gold means a score or an action. Two objects carry the identity:

1. **The veil** – a frosted blur with a red edge and the milestone it hides ("Có nội dung tới
   S2E5"). Revealing it is where we spend motion: the frost slides away and the text sharpens.
2. **The ribbon** – progress is a track of units (episodes / chapters). Units you have passed are
   green, the current one glows gold, the rest are dark.

## Color tokens

Each accent has one meaning. Do not use them decoratively. Header, footer, the home hero and the
title band are always black (they carry the `dark` class), in both themes.

| Token            | Dark      | Light     | Meaning                                         |
| ---------------- | --------- | --------- | ----------------------------------------------- |
| `--bg`           | `#0A0A0A` | `#F4F4F4` | page background                                 |
| `--surface`      | `#141414` | `#FFFFFF` | cards, panels                                   |
| `--surface-2`    | `#1F1F1F` | `#E8E8E8` | raised / hover / inputs                         |
| `--line`         | `#2A2A2A` | `#D4D4D4` | borders, dividers                               |
| `--ink`          | `#F2F2F2` | `#111111` | primary text                                    |
| `--ink-muted`    | `#A3A3A3` | `#595959` | secondary text                                  |
| `--lantern-soft` | `#F5B83D` | `#F5B83D` | gold fills: primary buttons, stars, marker bars |
| `--lantern`      | `#F5B83D` | `#8A5A00` | gold as text/links (darker in light for AA)     |
| `--jade`         | `#3DBF7F` | `#1D7A4C` | safe: within your progress, watched             |
| `--cinnabar`     | `#EF5A5F` | `#C62F3A` | spoiler / locked / destructive                  |

Text on gold fills is `#0A0A0A`.

## Typography

All families ship Vietnamese subsets and are self-hosted with Fontsource.

| Role      | Family                | Use                                                          |
| --------- | --------------------- | ------------------------------------------------------------ |
| Display   | **Oswald** (variable) | h1/h2, poster titles, rank numbers – condensed, marquee feel |
| Body / UI | **Be Vietnam Pro**    | everything else, including card titles (h3)                  |
| Reading   | **Literata**          | personal reader                                              |

Body line-height 1.6, headings 1.1–1.15 (room for stacked diacritics). Prose ≤ 72ch.
Sentence case everywhere, no all-caps labels. Section titles carry a 4px gold marker bar
(`.section-title`).

## Spacing, radius, elevation

- Spacing: 4px base – 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: posters 4px, buttons/inputs/cards 6px, pills full.
- Cards use a 1px `--line` border or ring, no shadows; only posters cast a shadow.

## Imagery

No copyrighted posters. Works without a `coverUrl` get a **generated one-sheet** (`lib/poster.ts`):
a flat, film-like base colour (oxblood, forest, ochre, teal ink, rust, graphite, olive, sepia –
no purple or navy), one bold shape (sun on a horizon, diagonal split, ring, rising moon), vignette,
grain and the title in Oswald. Adaptations share the palette, each edition gets its own shape.
Wide key art (home hero, title band) adds two ridgelines so it reads like a landscape still.

## Layout

```
┌ black header: logo  nav  [ search ··························· ]  theme  bell  user ┐
├ black hero ──────────────────────────────────────────────┬─────────────────────┤
│  key art 2.39:1                                          │ Nổi bật tuần này     │
│  ┌──┐ Bến Đò Cuối                                         │ [▢ title ★ 8.4] ←on │
│  └──┘ Phim bộ 2022 16 tập ★ 8.4   [Xem chi tiết] [+ …]    │ [▢ title ★ 8.7]     │
├──────────────────────────────────────────────────────────┴─────────────────────┤
│ ▌Đang được bàn tán     poster cards: poster / ★ score / title / type, year     │
│ ▌Điểm cao nhất         ranked chart 1–10 in two columns                        │
│ ▌Tập và chương mới     ticket stubs                                            │
│ ▌Chuyển thể nổi bật    paired posters                                          │
│  Spoiler demo (scroll-scrubbed)                                                │
└────────────────────────────────────────────────────────────────────────────────┘
```

Title page: black title band (title, meta, score box + your progress top right; poster, genres,
synopsis, facts list), then the progress ribbon, tabs, review cards (score + milestone, veil,
author).

## Motion

- One orchestrated load moment: the home hero (art settles, copy rises, the pick list slides in).
- Motion that answers an action: picking a featured work cross-fades the hero, spoiler reveal,
  progress +1 (ribbon advances), shelf paging.
- Scroll (ScrollTrigger):
  - Parallax: the hero art drifts while its copy lifts and dims; the title band backdrop on a
    work page drifts as it scrolls away.
  - Spoiler demo: pinned and scrubbed on desktop, scrubbed in place on mobile. Progress steps
    S2E3 → S2E5, then the veil slides off.
  - Entrances via `useScrollReveal` (`lib/motion.ts`), played once: `data-reveal` items
    (`up`, `strip` for shelves, `rank` for the chart, `deal` for tickets), `data-fill` bars grow,
    `.section-title` markers grow. The progress ribbon draws itself in.
  - Transforms and opacity only. Hidden states use opacity, not visibility, so items stay
    clickable.
- Page transitions: 250ms fade/translate on route change.
- Everything goes through `gsap.matchMedia()`; with `prefers-reduced-motion: reduce` animations
  are skipped and final states set directly.

## Accessibility floor

Visible 2px gold focus ring, contrast AA in both themes (gold text switches to `#8A5A00` in light),
hit targets ≥ 40px, hidden spoilers are real `<button>`s announcing what they hide, `aria-live`
for progress changes, the hero picker uses `aria-pressed`.
