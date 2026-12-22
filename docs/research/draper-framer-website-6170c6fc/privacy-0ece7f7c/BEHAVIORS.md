# /privacy — behaviours

- Load: h1 words y 48; statement y 32 at +0.36s; "Updated" line after it.
- Index progress bars: each entry's hairline holds an ink bar whose scaleX follows the reading of its section (sampled 0.295 → 0.958 between scrollY 800 and 1000) — scroll-scrubbed. StoryVerse: ScrollTrigger per section, `top 40%` → `bottom 40%`, `scaleX = progress`.
- Active entry: the entry whose section holds the reading line turns ink (`useScrollSpy`, same 40% line); clicking an entry jumps to its section.
- Sections: rise 32px with opacity as they enter (`top 88%`).
- Lenis smooth scroll, as site-wide.
