# Work detail (StoryVerse) specification

- **Target file:** `apps/web/src/pages/work/WorkDetailPage.tsx`
- **Screenshots:** `docs/design-references/draper-framer-website-6170c6fc/work-rune-d24b9e27/slices/d-00…d-04.jpeg`, `m-00…`
- **Interaction model:** load appear; click-driven contents (tabs) with a scroll-scrubbed progress line; scroll reveals

## Hero

- container: CONTAINER, `pt-[60px] tablet:pt-20 desktop:pt-[150px]`
- h1: type-h1 (150/104/64, lh .95, −.03em/−.055em) with an inline dot after the last word: 24 px desktop, 16 tablet, 11 phone, `rounded-full`, palette `shape` colour, `ml-2`
- statement block `mt-8`, max-w 780, gap 24: description type-title (30/28/24, lh 1.18); chips: h-9 (36) px-3.5, `border-[1.5px] border-line rounded-full`, type-body, hover border-ink
- facts `mt-14`: grid 2 cols (phone) / 4 cols (≥810), gap 24; each: `border-t border-line pt-4`, label type-body muted, value type-body ink
- cover `mt-20`: aspect 4/5 (phone) / 2/1 (≥810), overflow hidden, generated wide art, inner layer 124% tall drifting yPercent 0→12 scrubbed over the page (parallax); appear `media` (y56)

## Body

- `mt-[60px] tablet:mt-20 desktop:mt-[150px]`, grid `desktop:grid-cols-[432px_1fr] desktop:gap-x-16`
- contents (desktop): `sticky top-10`, each item = 1px `bg-line` divider holding a 1px ink line (`origin-left`, scaleX 0→1 scrubbed while the panel scrolls from `top 70%` to `bottom 70%`), then a row `py-7 flex items-end gap-3.5`: number type-body (muted) + label type-title; inactive muted, active ink, hover ink
- contents (<1200): horizontal pills (h-11, 1.5px hairline, active filled ink) in a scroll row
- right column: ProgressTracker, then the active panel

## More

- section `border-t border-line`, CONTAINER + SECTION; SectionHead h2 "Thêm {loại}" + outline pill "Tất cả ↗" (→ /kham-pha?type=…); then up to 3 WorkRow of the same type (current work excluded)
