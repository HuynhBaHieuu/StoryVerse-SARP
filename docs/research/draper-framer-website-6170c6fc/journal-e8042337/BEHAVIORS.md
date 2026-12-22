# Draper /journal: behaviors

- Load: h1 words y48 from 0 (0.06 stagger) → description y32 at +0.36 s → lead note blocks after (0.12 apart), 0.8 s power4.out.
- Scroll: cards rise y32 + fade as they reach ~88% of the viewport (batched, 0.07 stagger). Filter bar sticks to the top (z 5, opaque background).
- Hover: card photo `scale(1.03)` (lead and grid; Framer `transition: all`, we use 0.7 s `cubic-bezier(.2,.8,.2,1)`); pills border → ink, letter roll on CTA labels.
- Click: filter pills swap the grid (pressed pill filled ink); count updates.
- Responsive: tablet 2 columns, phone 1; lead note stacks (photo first); filter pills scroll horizontally on phones.
