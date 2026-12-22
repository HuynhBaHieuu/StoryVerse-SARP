# Journal pieces (StoryVerse) specification

- **Target files:** `apps/web/src/pages/FeedPage.tsx`, `apps/web/src/pages/LibraryPage.tsx`, `apps/web/src/components/domain/NoteCard.tsx`, `FilterBar` + `PILL` in `apps/web/src/components/layout/Sections.tsx`
- **Screenshots:** `docs/design-references/draper-framer-website-6170c6fc/journal-e8042337/desktop-1440-full.jpeg`, `mobile-390-full.jpeg`
- **Interaction model:** load appear; click-driven filters; scroll reveals

## Lead note

- grid `desktop:grid-cols-[minmax(0,780fr)_minmax(0,557fr)] gap-6 items-center`
- photo: aspect 3/2, overflow hidden, `bg-line`, art layer scales 1.03 on hover (0.7 s ease-draper)
- text column: flex col items-start gap-6: meta type-body muted; title type-h2 (64/48/36, lh 1.08, −.045em); excerpt type-body muted max-w 420; primary pill `h-13 px-[26px]` (Button size lg) label + Arrow

## Filter bar

- wrapper `sticky top-0 z-[5] bg-background py-3.5` (bleeds to the page edges: `-mx-5 px-5 tablet:-mx-10 tablet:px-10`)
- pills: `h-11 px-5 rounded-full border-[1.5px] border-line type-body`, hover border-ink, `aria-pressed` → `bg-ink text-background border-ink`; transition colors 0.5 s ease-draper
- count: type-body muted, right

## Grid

- `pt-10 pb-[60px] tablet:pb-20 desktop:pb-[150px]`; `grid gap-x-6 gap-y-12 tablet:grid-cols-2 desktop:grid-cols-3 desktop:gap-y-[72px]`
- NoteCard: link; art 4:3; text gap 10 (meta muted / title type-title / excerpt muted, 3 lines max)
