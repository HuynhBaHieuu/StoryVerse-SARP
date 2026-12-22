import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { gsap, prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

/**
 * Draper's home hero ring, rebuilt for StoryVerse (spec:
 * docs/research/draper-framer-website-6170c6fc/root-8a5edab2/components/orbit.spec.md).
 * A giant word sits at z 0; a ring of cards, cut into thin CSS 3D slices, spins around it so the
 * near side passes in front of the letters and the far side (greyed) behind them.
 * Purely decorative (aria-hidden): every card links to a page that is reachable another way.
 */
export interface OrbitCard {
  /** CSS background of the card art. */
  art: string;
  /** Text colour on the art. */
  ink: string;
  kicker: string;
  title: string;
  href: string;
}

export interface OrbitShape {
  tiltX: number;
  tiltZ: number;
  /** Band height as a share of the radius. */
  bandHeight: number;
  /** Ring centre as a share of the host height. */
  centerY: number;
  /** Radius as a share of the host width (capped at 60% of its height). */
  ringSize: number;
  /** Space between the word and the host's sides, in px. */
  inset: number;
}

export interface OrbitShapes {
  desktop: OrbitShape;
  tablet?: Partial<OrbitShape>;
  phone?: Partial<OrbitShape>;
}

const SPEED = 0.12; // rad/s
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const easeInOutCubic = (t: number) => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
// Draper's breakpoints, cascading like Framer's: desktop, then tablet overrides, then phone.
const shapeFor = (s: OrbitShapes, viewport: number): OrbitShape =>
  viewport >= 1200
    ? s.desktop
    : viewport >= 810
      ? { ...s.desktop, ...s.tablet }
      : { ...s.desktop, ...s.tablet, ...s.phone };

interface Slice extends HTMLDivElement {
  card: Ring;
  angle: number;
  z: number;
}
interface Ring {
  angle: number;
  slices: Slice[];
  art: { front: HTMLElement[]; back: HTMLElement[] };
  pick: { front: number; back: number };
  zoom: { front: number; back: number };
  hover: number;
  grey: boolean;
}

function mountOrbit(
  host: HTMLElement,
  word: string,
  cards: OrbitCard[],
  shapes: OrbitShapes,
  open: (href: string) => void,
) {
  const still = prefersReducedMotion();
  const scene = document.createElement('div');
  scene.className = 'orbit-scene';
  const name = document.createElement('div');
  name.className = 'orbit-word';
  const letters = [...word.normalize('NFC')].map((c) => {
    const mask = document.createElement('span');
    const letter = document.createElement('i');
    letter.textContent = c === ' ' ? ' ' : c;
    mask.append(letter);
    name.append(mask);
    return letter;
  });
  scene.append(name);
  host.append(scene);
  const measure = document.createElement('canvas').getContext('2d');

  let seed = 5; // Park–Miller, so every visit draws the same ring
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let ring: Ring[] = [];
  let radius = 500;
  let band = 120;
  let width = 0;
  let height = 0;
  let shape = shapeFor(shapes, window.innerWidth);
  let spin = 0; // ring angle
  let velocity = still ? 0 : SPEED * 2.5; // the intro starts fast and settles
  let tiltX = shape.tiltX;
  let tiltZ = shape.tiltZ;
  let hovered: Ring | null = null;
  let ready = still; // hover and drag wait for the intro
  let lit = still || cards.length < 2;
  let pointerX = -1e4;
  let pointerY = -1e4;
  let pressed = false;
  let dragging = false;
  let lastX = 0;
  let travel = 0;

  const paint = (card: Ring, side: 'front' | 'back', index: number) => {
    const item = cards[index]!;
    card.pick[side] = index;
    card.zoom[side] = 1.1 + random() * 0.3;
    for (const art of card.art[side]) {
      art.style.color = item.ink;
      (art.firstChild as HTMLElement).style.background = item.art;
      art.children[1]!.textContent = item.kicker;
      art.children[2]!.textContent = item.title;
    }
  };
  // The art is zoomed by growing its box around the card centre (a negative inset), once, and again
  // only while its card is hovered. A transform per face, or one that changes every frame, makes
  // every frame recomposite or repaint every slice (the hero fell to ~11 fps on an Iris Xe).
  const zoomArt = (card: Ring) => {
    const lift = easeInOutCubic(card.hover) * 0.08;
    for (const side of ['front', 'back'] as const) {
      const inset = `${(-(card.zoom[side] + lift - 1) * 50).toFixed(2)}%`;
      for (const art of card.art[side]) (art.firstChild as HTMLElement).style.inset = inset;
    }
  };

  function build() {
    for (const card of ring) for (const slice of card.slices) slice.remove();
    ring = [];
    hovered = null;
    seed = 5;
    if (cards.length < 2) return;
    const count = Math.max(6, Math.round((Math.PI * 2 * radius) / (band * 1.4)));
    // ~52 slices: at 4 per card the faceting stays under 1px, and every slice costs compositing.
    const per = Math.max(4, Math.round(52 / count));
    const total = count * per;
    const sliceWidth = 2 * radius * Math.tan(Math.PI / total);
    const cardWidth = sliceWidth * per;
    for (let c = 0; c < count; c++) {
      const card: Ring = {
        angle: ((c + 0.5) * Math.PI * 2) / count,
        slices: [],
        art: { front: [], back: [] },
        pick: { front: 0, back: 0 },
        zoom: { front: 1.2, back: 1.2 },
        hover: 0,
        grey: false,
      };
      for (let s = 0; s < per; s++) {
        const slice = document.createElement('div') as Slice;
        slice.className = 'orbit-slice' + (lit ? ' on' : '');
        slice.card = card;
        slice.angle = ((c * per + s + 0.5) * Math.PI * 2) / total;
        slice.z = 0;
        slice.style.cssText = `width:${sliceWidth + 1}px;height:${band}px;left:${-(sliceWidth + 1) / 2}px;top:${-band / 2}px`;
        for (const [side, offset] of [
          ['front', s],
          ['back', per - 1 - s],
        ] as const) {
          const face = document.createElement('b');
          const art = document.createElement('div');
          art.className = 'orbit-card';
          art.style.cssText = `left:${(-offset * sliceWidth).toFixed(2)}px;width:${cardWidth.toFixed(2)}px;height:${band}px;font-size:${(band / 10).toFixed(1)}px`;
          art.append(
            document.createElement('i'),
            document.createElement('span'),
            document.createElement('span'),
          );
          face.append(art);
          slice.append(face);
          card.art[side].push(art);
        }
        slice.onmouseenter = () => {
          if (ready && !dragging && Math.cos(card.angle + spin) > 0.2) hovered = card;
        };
        scene.append(slice);
        card.slices.push(slice);
      }
      ring.push(card);
    }
    // Spread the cards (stride 3) and show a different one on the far side; never twice in a row.
    const half = Math.max(1, Math.floor(cards.length / 2));
    ring.forEach((card, c) => {
      for (const [side, shift] of [
        ['front', 0],
        ['back', half],
      ] as const) {
        let index = (c * 3 + shift) % cards.length;
        const prev = ring[c - 1];
        const first = c === ring.length - 1 ? ring[0] : undefined;
        for (
          let guard = 0;
          (prev?.pick[side] === index || first?.pick[side] === index) && guard < 40;
          guard++
        )
          index = (index + 1) % cards.length;
        paint(card, side, index);
      }
      zoomArt(card);
    });
  }

  function fit(force = false) {
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    if (!w || !h) return;
    if (!force && Math.abs(w - width) < 1 && Math.abs(h - height) < 1) return;
    width = w;
    height = h;
    shape = shapeFor(shapes, window.innerWidth);
    // Fit the word's ink (not its advance box) between the insets.
    name.style.fontSize = '400px';
    name.style.left = '0px';
    const first = letters[0]!.parentElement!;
    const last = letters[letters.length - 1]!.parentElement!;
    let bearing = 0;
    let right = last.offsetWidth;
    if (measure) {
      const css = getComputedStyle(name);
      measure.font = `${css.fontWeight} 400px ${css.fontFamily}`;
      bearing = measure.measureText(letters[0]!.textContent ?? ' ').actualBoundingBoxLeft || 0;
      const m = measure.measureText(letters[letters.length - 1]!.textContent ?? ' ');
      if (m.actualBoundingBoxRight) right = m.actualBoundingBoxRight;
    }
    const start = first.offsetLeft - bearing;
    const ink = Math.max(1, last.offsetLeft + right - start);
    const size = (400 * Math.max(40, w - 2 * shape.inset)) / ink;
    name.style.fontSize = `${size.toFixed(2)}px`;
    name.style.left = `${(-w / 2 + shape.inset - (start * size) / 400).toFixed(1)}px`;
    name.style.top = `${(-size * 0.56).toFixed(1)}px`;

    const before = radius;
    radius = Math.min(w * shape.ringSize, h * 0.6);
    band = radius * shape.bandHeight;
    scene.style.top = `${h * shape.centerY}px`;
    scene.style.perspective = `${w * 1.7}px`;
    if (!ring.length || Math.abs(radius - before) > 0.5) build();
    frame(0);
  }

  function frame(dt: number) {
    velocity += ((hovered || still ? 0 : SPEED) - velocity) * Math.min(1, dt * 1.2);
    if (!dragging) spin += velocity * dt;
    const ease = Math.min(1, dt * 2 || 1);
    if (pointerX > -1e3 && !still) {
      const r = host.getBoundingClientRect();
      const x = clamp((pointerX - r.left) / (r.width || 1) - 0.5, -0.5, 0.5);
      const y = clamp((pointerY - r.top) / (r.height || 1) - 0.5, -0.5, 0.5);
      tiltX += (shape.tiltX + y * 7 - tiltX) * ease;
      tiltZ += (shape.tiltZ - x * 4 - tiltZ) * ease;
    } else {
      tiltX += (shape.tiltX - tiltX) * ease;
      tiltZ += (shape.tiltZ - tiltZ) * ease;
    }
    if (hovered) {
      // Let go once the pointer is no longer over the hovered card.
      const under = pointerX > -1e3 ? document.elementFromPoint(pointerX, pointerY) : null;
      const slice = under?.closest<Slice>('.orbit-slice');
      if (slice?.card !== hovered) hovered = null;
    }
    const tilt = `rotateZ(${tiltZ.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg) `;
    const depth = radius.toFixed(1);
    const front = clamp(
      radius / (Math.max(1, width * 1.7) * Math.cos((tiltX * Math.PI) / 180)),
      0,
      0.9,
    );
    for (const card of ring) {
      const target = +(card === hovered);
      if (card.hover !== target) {
        const next = card.hover + (target - card.hover) * Math.min(1, dt * 7);
        card.hover = Math.abs(target - next) < 0.002 ? target : next;
        zoomArt(card);
      }
      for (const slice of card.slices) {
        const a = slice.angle + spin;
        slice.style.transform = `${tilt}rotateY(${a.toFixed(4)}rad) translateZ(${depth}px)`;
        const cos = Math.cos(a);
        const z = cos > front ? 1 + Math.round((cos + 1) * 499) : -1 - Math.round((1 - cos) * 499);
        if (slice.z !== z) {
          slice.z = z;
          slice.style.zIndex = String(z);
        }
      }
      const grey = !!hovered && card !== hovered;
      if (grey !== card.grey) {
        card.grey = grey;
        for (const slice of card.slices) slice.classList.toggle('g', grey);
      }
    }
  }

  const cleanups: (() => void)[] = [];
  const listen = (
    target: EventTarget,
    type: string,
    fn: (e: never) => void,
    options?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, fn as EventListener, options);
    cleanups.push(() => target.removeEventListener(type, fn as EventListener));
  };

  const resize = new ResizeObserver(() => fit());
  resize.observe(host);
  const refit = () => fit(true); // web font arrived: the word's metrics changed
  if (document.fonts) {
    document.fonts.ready.then(refit).catch(() => {});
    listen(document.fonts, 'loadingdone', refit);
  }
  fit(true);

  // Frame loop on GSAP's ticker (the same clock Lenis and ScrollTrigger use), paused off screen.
  let started = 0;
  const tick = (_time: number, deltaMs: number) => {
    const dt = Math.min(0.05, deltaMs / 1000);
    if (!lit) {
      // Intro: slices light up one after another from 450 ms over 1.5 s.
      const t = (performance.now() - started - 450) / 1500;
      const all = ring.flatMap((c) => c.slices);
      const on = Math.floor(easeInOutCubic(t) * all.length);
      for (let i = 0; i < on; i++) all[i]!.classList.add('on');
      if (t >= 1) lit = true;
    }
    frame(dt);
  };
  let running = false;
  const run = (on: boolean) => {
    if (on === running || still) return;
    running = on;
    if (on) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  };
  const visible = new IntersectionObserver(([entry]) => run(!entry || entry.isIntersecting));
  visible.observe(host);

  const timers: number[] = [];
  let intro: gsap.core.Tween | null = null;
  if (!still) {
    started = performance.now();
    intro = gsap.fromTo(
      letters,
      { yPercent: 112 },
      { yPercent: 0, duration: 1.1, delay: 0.08, stagger: 0.055, ease: 'power4.out' },
    );
    timers.push(window.setTimeout(() => (ready = true), 1800));
    timers.push(
      window.setTimeout(() => {
        lit = true;
        for (const card of ring) for (const slice of card.slices) slice.classList.add('on');
      }, 2000),
    );

    listen(
      window,
      'wheel',
      (e: WheelEvent) => {
        const r = host.getBoundingClientRect();
        if (ready && r.bottom > 0 && r.top < window.innerHeight)
          velocity += clamp(e.deltaY, -80, 80) * 0.004;
      },
      { passive: true },
    );
    listen(window, 'pointermove', (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!pressed || !ready) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      travel += Math.abs(dx);
      if (travel > 5) {
        dragging = true;
        hovered = null;
        spin += (dx / radius) * 1.4;
        velocity = (dx / radius) * 80;
      }
    });
    const release = () => {
      pressed = false;
      dragging = false;
    };
    listen(window, 'pointerup', release);
    listen(window, 'pointercancel', release);
    listen(document, 'mouseleave', () => (pointerX = pointerY = -1e4));
    listen(host, 'pointerdown', (e: PointerEvent) => {
      pressed = true;
      lastX = e.clientX;
      travel = 0;
    });
  }
  listen(host, 'click', (e: MouseEvent) => {
    if (travel > 5) return; // that was a drag
    const target = e.target as HTMLElement;
    const card = target.closest<Slice>('.orbit-slice')?.card;
    if (!card) return;
    const index = target.closest('b + b') ? card.pick.back : card.pick.front;
    const href = cards[index]?.href;
    if (href) {
      e.preventDefault();
      open(href);
    }
  });

  return () => {
    run(false);
    intro?.kill();
    timers.forEach(clearTimeout);
    cleanups.forEach((fn) => fn());
    resize.disconnect();
    visible.disconnect();
    host.replaceChildren();
  };
}

export function Orbit({
  word,
  cards,
  shapes,
  className,
}: {
  word: string;
  cards: OrbitCard[];
  shapes: OrbitShapes;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const open = useRef(navigate);
  open.current = navigate;
  // Rebuild only when the content really changes, not on every parent render.
  const key = JSON.stringify([word, cards, shapes]);

  useEffect(
    () => mountOrbit(host.current!, word, cards, shapes, (href) => open.current(href)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return (
    <div
      ref={host}
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 touch-pan-y select-none overflow-hidden text-ink [content-visibility:auto]',
        className,
      )}
    />
  );
}
