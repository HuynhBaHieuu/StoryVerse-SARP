# Orbit specification

- **Target file:** `apps/web/src/components/ui/orbit.tsx` (+ `.orbit-*` rules in `apps/web/src/index.css`)
- **Screenshots:** `docs/design-references/draper-framer-website-6170c6fc/root-8a5edab2/desktop-1440-top.jpeg`, `mobile-390-top.jpeg`
- **Interaction model:** time-driven spin + hover/drag/wheel/click; load intro

## DOM

```
host (absolute inset 0, overflow hidden, pointer-events none, aria-hidden, touch-action pan-y)
└ scene (absolute, left 50%, top = H*centreY, 0×0, perspective = W*1.7px, perspective-origin 0 0)
  ├ word (absolute, flex nowrap, z 0, Inter 700, line-height 1, letter-spacing −.045em, colour ink)
  │  └ span (mask) > i (letter) … one per character
  └ slice × (cards × slicesPerCard)  (absolute, preserve-3d, pointer-events auto, cursor pointer)
     ├ b.front (inset 0, overflow hidden, backface hidden, opacity 0 → 1 with .on, transition filter .5s, opacity .4s)
     │  └ art (absolute top 0, left −k*sliceW, width cardW, height band) — the card, clipped to this slice
     └ b.back  (rotateY(180deg), filter grayscale(1) brightness(.5)) > art (another card)
```

## Geometry (W, H = host size)

- Word: measure at 400 px; ink box from first letter's `actualBoundingBoxLeft` to last letter's `actualBoundingBoxRight`;
  `fontSize = 400*(W − 2*inset)/inkWidth`; `left = −W/2 + inset − inkStart*fontSize/400`; `top = −.56*fontSize`.
- Radius `R = min(W*ringSize, H*.6)`; band `B = R*bandHeight`.
- Cards `n = max(6, round(2πR/(1.4B)))`; slices per card `s = max(4, round(132/n))`; slice width `w = 2R·tan(π/(n·s))`; card width `k = w*s`.
- Slice j of card c: angle `((c*s + j + .5)·2π)/(n·s)`; size `(w+1) × B`, centred on the scene origin.
- Per frame: `transform = rotateZ(tiltZ) rotateX(tiltX) rotateY(angle + A) translateZ(R)`.
- Depth: `d = clamp(R/(W*1.7*cos(tiltX)), 0, .9)`; `cos > d` → z-index `1 + round((cos+1)*499)` (in front of the word) else `−1 − round((1−cos)*499)`.
- Faces drawn: front only when the card's cos > .35, back only when < −.35, both in between.
- Card assignment: front `(c*3) % L`, back `(c*3 + floor(L/2)) % L`, bumped forward while equal to the previous card's (or, for the last card, the first card's).
- Seeded PRNG (Park–Miller, seed 5): per card phase `0..6.28`, per face zoom `1.1..1.4`.

## Settings

| Page | ≥1200                                                            | 810–1199                        | <810                                      |
| ---- | ---------------------------------------------------------------- | ------------------------------- | ----------------------------------------- |
| Home | tiltX −16, tiltZ −20, band .35, centreY .44, ring .34, inset 40  | band .36, centreY .42, ring .40 | band .46, centreY .40, ring .46, inset 20 |
| 404  | tiltX −14, tiltZ −10, band .24, centreY .44, ring .34, inset 200 | centreY .42, ring .40, inset 80 | band .28, centreY .40, ring .46, inset 20 |

Constants: speed .12 rad/s, grey .45 (back faces .5).

## StoryVerse adaptation

Faces show generated poster art (`posterArt(palette, true)`) with the work type (kicker) and title in the palette ink, instead of Draper's CMS photos. The art is zoomed once per card (more while hovered) and does not drift: animating it every frame repainted every slice (~11 fps on an Iris Xe).
