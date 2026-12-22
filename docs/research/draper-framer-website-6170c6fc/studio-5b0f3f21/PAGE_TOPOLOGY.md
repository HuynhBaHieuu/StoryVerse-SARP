# /studio — page topology

Source: https://draper.framer.website/studio (scans in `docs/design-references/draper-framer-website-6170c6fc/studio-5b0f3f21/`).
StoryVerse targets: `/premium` (PricingPage) for the whole template; the metrics bento is reused on `/ho-so`.

| #   | Section     | Layout (1440)                                                                                                                                                                                           | Interaction model                              |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1   | Hero        | padding 222/40/150 (72 header + 150), gap 80; h1 150px; row: description column 476 (space-between: 30px two-tone statement, then logo ticker with 32px top padding + hairline) and photo 816×544 (3:2) | load appear; ticker time-driven                |
| 2   | Services    | padding 150/40/70; intro (h2 64 + 460px muted lead, gap 24); scroll run 3870 = sticky stage 900 (100svh) + 3 × 810 triggers + 540 hold                                                                  | scroll-driven (sticky + step index)            |
| 3   | Metrics     | padding 150, gap 80; bento: tall tile 670×760 (icon 280, metric bottom-left) + three wide tiles 670×240 (metric bottom-left, icon 112 top-right), gap 20, padding 32, 1px hairline                      | scroll reveal + counters                       |
| 4   | How we work | same scroll run as Services; accordion list (bars fill per step) + 816×740 photo                                                                                                                        | scroll-driven (StoryVerse: Home "VeilProcess") |
| 5   | Team        | padding 150, gap 80; grid 4 × 322, gap 24; card: photo 4:5, then name 30px and role 18px muted (gap 6), 20px below the photo                                                                            | scroll reveal; image hover                     |

Responsive: below 1200 the services become a stacked list (title 40–64px, 3:2 photo, text, chips; gap 48 on phones), the hero stacks description → photo → ticker, the bento stacks, team → 2 columns (tablet) / 1 (phone).

StoryVerse mapping (`/premium`): Hero (h1 "Premium", two-tone statement, perks ticker, poster collage) → Plans (team grid: 4 plans, 4:5 poster-palette art with the price) → Features (services stage: AI, reader, stats, wiki) → Numbers (bento) → Compare (hairline table).
