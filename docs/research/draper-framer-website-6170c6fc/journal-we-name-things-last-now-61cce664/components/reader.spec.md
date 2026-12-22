# Reader (journal post template) specification

- **Target file:** `apps/web/src/pages/ReaderPage.tsx` (route `/doc/:bookId`, outside AppShell).
- **Theme:** the reading theme (paper / sepia / night, `localStorage["sv-reader"]`) also sets `--bg`, `--ink`, `--ink-muted`, `--line`, `--surface-2` on the page root, so shared utilities follow it.
- **Bar:** sticky, 64/72px, Draper header grid: Logo | title · progress | mock badge, bookmark, settings (Draper pills for font and background), contents sheet. 2px progress line on top (ink).
- **Head:** CONTAINER, pt 60/80/150, pb 40/64, gap 24/32: meta `type-body` muted (gap 10), h1 `type-h1` max 1120 (words appear), `type-title` max 780 in ink (one tone, as the post subtitle: 24px rgb(242,242,239)); cover 4:3 (16:9 from 810) posterArt wide + grain, `data-appear="media"`.
- **Body:** grid ≥1200 `696fr | 640fr`, gap 24, pt 80, pb 150; side sticky top 96: `Button outline lg` "← Thư viện" (letter roll), contents `ol` (number muted w-6, title muted → ink for the current chapter); article max 640, `font-normal`, reader font/size/leading, chapter titles `type-title` sans, drop cap on each chapter's first paragraph.
