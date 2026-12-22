# Draper / (home): page topology

One full-viewport hero, then the shared footer. Header overlays the hero (transparent over #060606).

| #   | Section | Layout                                                                                     | Interaction model                                    |
| --- | ------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| 1   | Header  | shared (see `../work-0c9a453f/components/header.spec.md`)                                  | hover letter roll                                    |
| 2   | Hero    | `section` 100vh, flex column, content at the bottom, padding 0 40 30 (phone 0 20 30), clip | time-driven ring, hover/drag/wheel/click on the ring |
| 2a  | Orbit   | absolute inset 0: giant word at z 0, ring slices above (front) and below (back) the word   | see `components/orbit.spec.md`                       |
| 2b  | Bottom  | row, space-between, align end, z 1: tagline (520 max) left, question + CTA right           | load appear                                          |
| 3   | Footer  | shared                                                                                     | scroll reveal                                        |

## StoryVerse mapping (`/`)

| Draper                                  | StoryVerse                                                                                                                                                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Word "Draper"                           | "StoryVerse"                                                                                                                                                                                        |
| Ring photos (CMS, link to each project) | Generated wide poster art of the 12 most popular works, title on the art, click → work page                                                                                                         |
| Tagline                                 | `vi.home.tagline`                                                                                                                                                                                   |
| "Starting something new? Book a call ↗" | `vi.home.question` + "Khám phá ↗" → /kham-pha                                                                                                                                                       |
| (nothing after the hero)                | StoryVerse sections restyled with Draper patterns: journal grid (trending), numbered list (top rated), marquee (new units), image pairs (adaptations), studio process accordion (spoiler veil demo) |
