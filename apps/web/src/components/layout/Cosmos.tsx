import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/**
 * The nebula backdrop behind every page. Looks: `intro` (the vivid ribbon of the introduction),
 * `movie` (violet into cosmic blue), `book` (orchid and magenta clouds) and `app` (barely lit,
 * for text-heavy pages). The textures are StoryVerse's own, drawn by scripts/nebula.
 */
export type CosmosLook = 'intro' | 'movie' | 'book' | 'app';
const LOOKS: CosmosLook[] = ['intro', 'movie', 'book', 'app'];

/** How bright each look burns and how much shade lies over it. */
const TUNING: Record<CosmosLook, { glow: number; top: number; mid: number; end: number }> = {
  intro: { glow: 1, top: 0.05, mid: 0.2, end: 0.55 },
  movie: { glow: 1, top: 0.1, mid: 0.74, end: 0.93 },
  book: { glow: 0.85, top: 0.18, mid: 0.76, end: 0.93 },
  app: { glow: 1, top: 0.2, mid: 0.7, end: 0.9 },
};

export function Cosmos({ look, dim = false }: { look: CosmosLook; dim?: boolean }) {
  // A look's image is fetched the first time it is shown and then stays, so later switches crossfade.
  const [seen, setSeen] = useState<CosmosLook[]>([look]);
  useEffect(() => setSeen((s) => (s.includes(look) ? s : [...s, look])), [look]);
  const drift = useRef<HTMLDivElement>(null);

  // A few pixels of parallax while scrolling; off under reduced motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const on = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY * 0.035, 60);
        if (drift.current) drift.current.style.transform = `translate3d(0, ${-y}px, 0)`;
      });
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      window.removeEventListener('scroll', on);
      cancelAnimationFrame(frame);
    };
  }, []);

  const t = TUNING[look];
  const k = dim ? 0.12 : 0;
  return (
    <div
      aria-hidden
      className="cosmos"
      style={
        {
          '--shade-top': Math.min(1, t.top + k),
          '--shade-mid': Math.min(1, t.mid + k),
          '--shade-end': Math.min(1, t.end + k),
        } as CSSProperties
      }
    >
      <div ref={drift} className="absolute inset-0 will-change-transform">
        {LOOKS.filter((l) => seen.includes(l)).map((l) => (
          <div
            key={l}
            className="cosmos-look"
            data-on={l === look}
            style={{ '--glow': TUNING[l].glow } as CSSProperties}
          >
            <i className={cn('nebula-img', `nebula-${l}`)} />
            <i className={cn('nebula-img', `nebula-${l}`)} />
          </div>
        ))}
        <div className="cosmos-stars" />
        <div className="cosmos-stars" />
      </div>
      <div className="cosmos-shade" />
      <div className="cosmos-grain" />
    </div>
  );
}
