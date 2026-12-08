# Intro, filter bar, project row

## Intro

- Section padding 222/40/80 (tablet 152/40/80, phone 124/20/40), column gap 32 (phone 24).
- h1 "Work": see tokens.spec.md.
- Paragraph: title size, max-width 780 px, two tones: muted lead-in, then a bright span.
  StoryVerse: "Phim, anime, sách, manga và light novel." + "Review nào cũng che theo tiến độ của bạn."

## Filter bar (click-driven)

- Row: pills left (gap 6), count right (muted, 18 px). Hairline under the row.
- Pill: 44 px tall, padding `0 20px`, radius 999, 1.5 px hairline, 18 px bold.
  Active pill: background = text color, text = page color.
- Phone: pills scroll sideways, count drops below.
- StoryVerse pills = work types (Tất cả, Phim lẻ, Phim bộ, Anime, Sách, Manga, Light novel);
  count = "N tác phẩm" (aria-live). Search, genre, year and sort sit in a pill-styled tools row above.

## Project row (scroll reveal + hover)

- Link element, border-top 1 px hairline, padding 24/0/80 (phone 24/0/48), gap 24.
- Left: `flex: 1; padding-right: 24px`, sticky block `top: 96px`, gap 40 between two groups:
  1. dot (14 px circle) + name (title size), gap 12; muted description (max 340 px, 18 px);
     tag chips (36 px, padding 0 14px, hairline, gap 6). Group gap 16.
  2. muted "Type, Year" (18 px) and the result line (title size), gap 8.
- Right: `flex: 2`, image 3:2, square corners. Overlay padding 20, content bottom-right:
  pill "Read the story ↗", background = text color, 52 px, padding `0 26px`, gap 10.
- Hover: pill `opacity 0 → 1`, `translateY(10px) → 0`; dot `scale(1.5)`; 0.5 s `cubic-bezier(.2,.8,.2,1)`.
- Phone: column, image first, gap 20.
- StoryVerse: name = title, description = units + review count, chips = genres,
  meta = "Anime, 2024", result = community score, pill = "Xem review ↗" (also on keyboard focus).
