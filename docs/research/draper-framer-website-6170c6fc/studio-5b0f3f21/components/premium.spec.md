# Premium (studio template) specification

## Overview

- **Target file:** `apps/web/src/pages/PricingPage.tsx`
- **Screenshots:** `docs/design-references/draper-framer-website-6170c6fc/studio-5b0f3f21/desktop-1440-full.jpeg`, `states/grid-services.jpeg`, `mobile-390-full.jpeg`
- **Interaction model:** load appear (hero); scroll-driven pinned stage (features); scroll reveal + counters (plans, numbers, compare)

## Hero

- `section` CONTAINER, pt 60/80/150, pb 60/80/150, gap 40/80.
- h1 `type-h1` words (`data-appear-word`).
- Row ≥1200: description column 476 (space-between) | art 816 (3:2). Below: description → art → ticker (the column uses `display: contents`).
- Statement `type-title` muted + ink ending; MockBadge under it.
- Ticker: `border-t border-line pt-8`, perks in `type-body` muted separated by ✦, 30s loop.
- Art: rotated 4-column grid of generated posters on black (`data-appear="media"`).

## Plans (team grid)

- SectionHead (h2 + payment note), grid `gap-x-6 gap-y-14`, 1 / 2 / 4 columns.
- Card `flex-col gap-5`: art 4:5 with posterArt (FREE graphite, STUDENT teal, monthly oxblood, yearly ochre), price 40/44px bold bottom-left, "popular" chip top-left (highlighted plan only); hover scales the art 1.03 over 0.7s.
- Name `type-title`, tagline `type-body` muted (gap 6); features list with jade checks above a hairline; CTA `Button lg` (primary when highlighted, outline otherwise; FREE disabled "Gói hiện tại").

## Features (services stage)

- Run height `100svh + (n−1)·810 + 540` on desktop with motion; inner sticky `h-svh`, items centred.
- Index 334px (`type-body`, gap 14, pt 8): number muted, active title ink; click → `scrollToY(stageTop + i·810 + 1)`.
- Slides absolutely stacked after the first: title `type-display` in a clipped slot (translateY ±130%), art 57% wide 4:3 (3:2 below 1200) = posterArt + 112/160px IconTile, text column: body `type-body` muted (max 440) + 36px chips.
- Stacked fallback (<1200 or reduced motion): every slide shown in order, gap 48/64, `data-reveal`.

## Numbers (bento)

- Grid 2 columns ≥1200, gap 20; tiles `border border-line p-8`.
- Tall tile (row-span 3): IconTile 160/280 centred (`data-reveal="pop"`), metric bottom-left.
- Wide tiles min-h 240: metric bottom-left, IconTile 80/112 top-right.
- Metric: `type-metric` number with `data-count`, suffix after it, label `type-body` muted.

## Compare

- Hairline table (`type-body`), header muted, Premium column ink; jade checks, muted dashes; horizontal scroll under 640px.
