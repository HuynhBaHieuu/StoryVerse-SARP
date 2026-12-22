# Guidelines (privacy template) specification

- **Target file:** `apps/web/src/pages/GuidelinesPage.tsx`, route `/quy-tac` under AppShell; strings `vi.guidelines`.
- **Interaction model:** scroll-driven (index progress + active entry), scroll reveal.
- Intro: `PageIntro` (h1 "Quy tắc", muted lead + ink strong) with the muted updated line as `data-appear`.
- Body grid ≥1200: `580px | 1fr`, gap 24, pt 60, pb 150 (80 tablet, 60 phone).
- Index `nav` (≥1200 only): sticky top 40, max 420; entry = `h-px bg-line` with `[data-rule-bar]` (ink, origin left, scaleX 0) + row `py-7 gap-3.5`: number `type-body w-7` muted, title `type-title` (muted → ink when active, 0.5s ease-draper).
- Sections: `id="quy-tac-N"`, `data-rule`, `data-reveal`, gap 24; title `type-title` (number prefix below 1200), answers `type-body` max 640, gap 20; sections 72px apart (60 on phones).
