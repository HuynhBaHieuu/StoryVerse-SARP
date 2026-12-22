# /journal/we-name-things-last-now — page topology (journal post template)

Source: https://draper.framer.website/journal/we-name-things-last-now (scans in `docs/design-references/draper-framer-website-6170c6fc/journal-we-name-things-last-now-61cce664/`).
StoryVerse target: `/doc/:bookId` (ReaderPage), which keeps its own reading themes, so it runs outside AppShell with a minimal sticky bar.

| #   | Section    | Layout (1440)                                                                                                                   | Interaction model   |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1   | Head       | padding 222/40/64, gap 32: meta row (date · topic · read time, 18px muted, gap 10), h1 150px (max 1120), excerpt 30px (max 780) | load appear         |
| 2   | Cover      | padding 0 40: 16:9 picture 1360×765                                                                                             | load appear (media) |
| 3   | Body       | padding 80/40/150, gap 24: side 696 ("All notes" 52px outline pill) and the article 640 (18px paragraphs)                       | static              |
| 4   | More notes | padding 150, gap 64: h2 64px, grid 3 × 437 (gap 56/24): 4:3 photo, meta, 30px title, 18px muted excerpt                         | scroll reveal       |

StoryVerse mapping: meta = "Sách bạn tải lên · author · N phút đọc"; h1 = book title; two-tone line = author + chapters/minutes; cover = generated wide poster art; side = "← Thư viện" pill + chapter contents that follow the page (scroll spy, desktop); article = chapters in the reader's font, size and line height. "More notes" is skipped: the reader has one book.
