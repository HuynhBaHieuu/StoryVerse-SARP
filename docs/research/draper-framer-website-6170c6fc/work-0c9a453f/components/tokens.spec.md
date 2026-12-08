# Tokens and type

## Color (computed)

| Token      | Value                    |
| ---------- | ------------------------ |
| Page       | `#060606`                |
| Text       | `#f2f2ef`                |
| Muted text | `rgba(242,242,239,0.55)` |
| Hairline   | `rgba(242,242,239,0.16)` |

Defined but unused on /work: `#171815`, `#f4f2ea`, `#e7fb44`, `#14161c`, `#e7e9f1`.
StoryVerse light theme inverts the pair (page `#f2f2ef`, text `#060606`, same alphas).

## Type: Inter Variable (opsz + wght), weight 700 everywhere

| Role                            | ≥1200            | 810–1199          | <810             |
| ------------------------------- | ---------------- | ----------------- | ---------------- |
| Body / nav / pills              | 18/1.2, -0.03em  | same              | same             |
| Title (row name, result, intro) | 30/1.08, -0.04em | 28                | 24               |
| Footer h2                       | 64/1, -0.045em   | 48                | 36               |
| h1                              | 150/0.9, -0.03em | 104/0.9, -0.055em | 64/0.9, -0.055em |

StoryVerse adaptation: Vietnamese stacked diacritics need more room, so multi-line text uses
line-height 1.3 instead of 1.08–1.2; single-line display sizes keep Draper's values.

## Shapes

- Pills: radius 999, border 1.5px hairline, 44 px (filters) or 52 px (CTA) tall, 18 px bold.
- Chips: 36 px tall, padding 0 14px.
- Images: square corners, no shadow.

## Arrow icon

`viewBox="0 0 24 24"`, two paths `M 0 0 L 10 0 L 10 10` and `M 0 10 L 10 0`, both
`transform="translate(7 7)"`, stroke-width 2.75, round caps and joins, drawn at 18 px.
