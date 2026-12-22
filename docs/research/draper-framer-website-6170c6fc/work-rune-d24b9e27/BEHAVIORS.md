# Draper /work/rune: behaviors

## Load (useAppear)

heading words y48 at 0 → statement y32 at +0.36 s → facts at +0.5/+0.6/+0.7/+0.8 s → cover y56 at +0.6 s; 0.8 s power4.out.

## Scroll

- Contents: sticky at top 40; the item whose section is in view turns ink (others 55%), its divider's 1px ink line scales X with the section's progress.
- Section headings rise y24, paragraphs y32, figures y56 at ~85% viewport.
- More work rows: info column sticky top 96 while the 3:2 image scrolls.

## Hover

- Contents items: muted → ink (`transition: all`).
- "All 10 projects ↗": letter roll 0.5 s `cubic-bezier(.2,.8,.2,1)`, 22 ms per letter.
- Project row: dot scale 1.5, "Read the story ↗" pill fades/rises in.

## Responsive

- ≥1200: two columns (432 + 864).
- <1200: contents hidden; single column. Phone: facts 2×2 (163 each, gap 24), cover 4:5, dot 11 px (gap 4), section headings stack (gap 12), More work padding 60/20.
