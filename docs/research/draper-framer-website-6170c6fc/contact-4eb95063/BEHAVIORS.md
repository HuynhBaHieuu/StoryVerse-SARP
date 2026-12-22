# /contact — behaviours

## Load (no scroll needed)

Measured start → end (ms after navigation), all `opacity 0 → 1` with a translateY:

- h1 "Contact" span: y 48 → 0, 1278 → 2087 (0.8s).
- Description: y 32 → 0, +0.36s after the heading.
- Next steps column: y 32 → 0, +0.51s.
- Form: y 32 → 0, +0.61s.
  → `useAppear`: `[data-appear-word]` for the h1 words, then `[data-appear]` blocks with a 0.12s stagger from 0.36s.

## Scroll

- Next-steps column is `position: sticky; top: 110px` on desktop while the taller form scrolls past.
- No scroll-driven animation inside the enquiry; footer reveals as on every page.
- Lenis smooth scroll (`html.lenis`), as site-wide.

## Hover / focus / checked

- Choice pill (checkbox or radio): `label` padding 12/18, radius 999, page background. The `input` covers it (`position:absolute; inset:0; appearance:none`), 1px border `#f2f2ef29`.
  - checked: background + border `#f2f2ef` (ink); the label text sits above with `mix-blend-mode: difference`, so it turns dark.
  - transition `all .3s cubic-bezier(.25,1,.5,1)`; focus: border `#f2f2ef8c` (muted).
  - StoryVerse uses `peer-checked:text-background` instead of the blend mode, so the light theme works too.
- Text input: transparent, no border except a 1px bottom `#f2f2ef29`; focused bottom border `#f2f2ef`. Font 30px/500 (24px on phones, 28 on tablet), line-height 1.08em, letter-spacing −.03em, padding 14/0/18, height 68 (60 on phones); placeholder `#f2f2ef8c`. Textarea height 140 (128 on phones).
- Field label: 18px muted, 6px above the input; fields 28px apart.
- Submit (Primary): 52px pill, padding 0 26, ink background; hover rolls the letters up (0.5s `cubic-bezier(.2,.8,.2,1)`, +22ms per letter) and shows the ↗ arrow.
- Header links: the same letter roll; logo fades to muted over 0.2s.

## Responsive

- 1440: two columns (517 | 803), gap 40.
- 810: one column; h1 104px, titles 28px; form gap 64; next-steps block after the form with a top hairline.
- 390: gutter 20; h1 64px, titles 24px; choices wrap (gap 8); form gap 48; enquiry gap 60.
