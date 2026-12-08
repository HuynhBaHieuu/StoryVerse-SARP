# StoryVerse – Design direction

## Subject, audience, job

StoryVerse is a Vietnamese review platform for films, series, anime, books, manga and light novels.
Its audience is Vietnamese fans in the middle of a story: they want opinions without having the
ending ruined. The primary job of every screen: **show as much as possible, and nothing beyond where
you are in the story.**

## Concept: "Màn sương" (the veil)

A screening room at night. Stories are lit like posters in a dark hall; anything past your progress
sits behind frosted glass. Two objects carry the identity:

1. **The veil** – a frosted, slightly grainy blur with a rose edge and the milestone it hides
   ("Có nội dung tới S2E5"). Revealing it is the one place we spend motion: the frost slides
   away and the text sharpens.
2. **The ribbon** – progress is a bookmark ribbon running along a track of units (episodes /
   chapters). Units you have passed are jade, the current one glows amber, the rest are fog.

Everything else stays quiet so these two read clearly.

## Color tokens

Each accent has one meaning. Do not use them decoratively.

| Token         | Name           | Dark      | Light     | Meaning                                                              |
| ------------- | -------------- | --------- | --------- | -------------------------------------------------------------------- |
| `--bg`        | Mực đêm / Giấy | `#121A2B` | `#EEF1F6` | page background (a real navy, not near-black; cool paper, not cream) |
| `--surface`   |                | `#1A2438` | `#FFFFFF` | cards, panels                                                        |
| `--surface-2` |                | `#222E46` | `#E3E8F0` | raised / hover / inputs                                              |
| `--line`      |                | `#2E3B57` | `#CCD4E1` | borders, dividers                                                    |
| `--ink`       |                | `#E8ECF4` | `#18203A` | primary text                                                         |
| `--ink-muted` |                | `#95A1B8` | `#56617A` | secondary text                                                       |
| `--lantern`   | Đèn lồng       | `#F0B23E` | `#B9780A` | primary action, "you are here"                                       |
| `--jade`      | Ngọc           | `#4CC2A4` | `#16866B` | safe: within your progress, success                                  |
| `--cinnabar`  | Son            | `#E2566B` | `#C2334A` | spoiler / locked / destructive                                       |

Text on `--lantern` uses `--bg` (dark navy) for contrast ≥ 7:1.

## Typography

All three families ship Vietnamese subsets and are self-hosted with Fontsource.

| Role      | Family                             | Use                                                                                              |
| --------- | ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| Display   | **Bricolage Grotesque** (variable) | page titles, work titles, poster typography – tight tracking, heavy weights, used large as image |
| Body / UI | **Be Vietnam Pro**                 | everything else; designed for Vietnamese diacritics                                              |
| Reading   | **Literata**                       | personal reader, long review text in reader mode                                                 |

Scale (major third, 16px base): 12 · 14 · 16 · 20 · 25 · 31 · 39 · 49 · 61 · 76.
Body line-height 1.6 (1.7 for Literata), headings 1.05–1.15. Line length ≤ 72ch for prose.
Rules: sentence case everywhere, no all-caps labels, no single-word color accents in headlines.

## Spacing, radius, elevation

- Spacing: 4px base – 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Radius follows hierarchy, not one value: posters 6px (printed object), inputs/buttons 10px,
  panels 16px, chips/pills full.
- Elevation: posters cast a long soft shadow (`0 24px 48px -20px rgb(4 8 20 / .65)`); panels use
  a 1px `--line` border instead of shadow. No shadow stacks on cards.

## Imagery

No copyrighted posters. Works without a `coverUrl` get a **generated typographic poster**: a
deterministic two-tone gradient from the work's slug, film grain, and the title set huge in
Bricolage Grotesque. It is the visual signature of the catalogue.

## Layout

- Home hero is left-aligned: featured work title set large over its generated backdrop, poster
  stack on the right on desktop, below the title on mobile.
- Content is left-aligned; centering is reserved for empty states and auth.
- Shelves (Trending, New units, Adaptations) differ by shape: tall posters / wide unit tickets /
  paired posters linked by a line – not the same card grid three times.

```
┌ header: logo · search ······················ theme  bell  avatar ┐
│                                                                  │
│  Thành Phố Không Ngủ          ┌──┐┌──┐                            │
│  anime / 2024 / 12 tập        │  ││  │  poster stack               │
│  [Xem chi tiết] [+ Thư viện]  └──┘└──┘                            │
├──────────────────────────────────────────────────────────────────┤
│ Đang được bàn tán   ▢ ▢ ▢ ▢ ▢ ▢ ▸                                  │
│ Tập/chương mới      [ticket][ticket][ticket]                      │
│ Chuyển thể nổi bật  ▢──▢   ▢──▢                                    │
│ Màn sương demo (scroll-scrubbed blur → reveal)                    │
└──────────────────────────────────────────────────────────────────┘
```

## Motion

- One orchestrated load moment: the home hero (title lines rise, poster stack fans out).
- Motion that answers an action: spoiler reveal, progress +1 (ribbon advances), tab switch.
- Scroll: the spoiler demo section is scrubbed; other sections appear without entrance effects.
- Page transitions: 200ms fade/translate on route change.
- Durations 150–600ms, ease `power3.out` / `expo.out`. Everything goes through `gsap.matchMedia()`;
  with `prefers-reduced-motion: reduce` animations are skipped and final states set directly.

## Accessibility floor

Visible 2px lantern focus ring on every interactive element, contrast AA (body AAA in dark),
hit targets ≥ 40px on mobile, hidden spoilers are real `<button>`s announcing what they hide,
`aria-live` for progress changes.

## Self-review against generic defaults

- Rejected: purple/indigo gradient hero, near-black + acid green, cream + terracotta.
  Navy-ink + lantern amber came from the subject (night screenings, Hội An lanterns).
- Rejected: identical rounded cards everywhere. Posters, tickets and panels have different shapes.
- Rejected: Inter/Roboto. Bricolage Grotesque gives the poster typography its voice.
