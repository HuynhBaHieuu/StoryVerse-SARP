import type { WorkType } from '@storyverse/shared';
import type { OrbitCard } from '@/components/ui/orbit';
import { vi } from '@/i18n/vi';

/**
 * Generated key art for works without a cover: a flat, film-like base colour plus one bold
 * shape, picked deterministically per slug. Adaptations of the same story share a palette
 * (the slug prefix before the medium suffix).
 */
export const PALETTES = [
  { base: '#3b0f12', shape: '#8c2a22', ink: '#f7e6d8' }, // oxblood
  { base: '#0f2a1e', shape: '#2f6b4b', ink: '#e4f2e8' }, // forest
  { base: '#3a2508', shape: '#b07a1e', ink: '#fbefd6' }, // ochre
  { base: '#0b2a2e', shape: '#1f6e6e', ink: '#ddf3f1' }, // teal ink
  { base: '#3d160a', shape: '#b4502a', ink: '#fce7da' }, // rust
  { base: '#1c1c1c', shape: '#5a5a5a', ink: '#f0f0f0' }, // graphite
  { base: '#26290f', shape: '#6e7a2a', ink: '#f0f2da' }, // olive
  { base: '#2b1e14', shape: '#7a5a3a', ink: '#f4e9dc' }, // sepia
] as const;

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

export type PosterPalette = (typeof PALETTES)[number] & { motif: number };

export function posterPalette(slug: string): PosterPalette {
  const family = slug.replace(/-(ln|anime|manga|film|movie)$/, '');
  const h = Math.abs(hash(family));
  // Palette follows the story, the shape follows the edition, so adaptations look related, not identical.
  return { ...PALETTES[h % PALETTES.length]!, motif: (Math.abs(hash(slug)) >> 3) % 4 };
}

/** CSS background for the art: shape layer, vignette and a dark foot so titles stay legible. */
export function posterArt({ base, shape, motif }: PosterPalette, wide = false) {
  const shapes = [
    // sun sinking behind a horizon
    `linear-gradient(180deg, transparent ${wide ? 66 : 62}%, rgb(0 0 0 / 0.4) 0),
     radial-gradient(circle at ${wide ? '70% 64%' : '50% 50%'}, ${shape} 0 ${wide ? 22 : 30}%, transparent ${wide ? 22.3 : 30.4}%)`,
    // hard diagonal split
    `linear-gradient(${wide ? 108 : 152}deg, transparent 0 52%, ${shape} 52.2%)`,
    // ring
    `radial-gradient(circle at ${wide ? '74% 42%' : '62% 36%'}, transparent 0 18%, ${shape} 18.3% 23%, transparent 23.3%)`,
    // moon rising off the edge
    `radial-gradient(circle at ${wide ? '88% 8%' : '92% 6%'}, ${shape} 0 36%, transparent 36.3%)`,
  ];
  // Wide art gets two crossing ridgelines in front of the shape, like a landscape still.
  const ridges = wide
    ? `linear-gradient(172deg, transparent 58%, rgb(0 0 0 / 0.38) 58.2%),
       linear-gradient(-166deg, transparent 64%, rgb(0 0 0 / 0.5) 64.2%),`
    : '';
  return `linear-gradient(0deg, ${wide ? '#000' : 'rgb(0 0 0 / 0.8)'} 0%, transparent ${wide ? 50 : 48}%),
    radial-gradient(ellipse at 50% 40%, transparent 45%, rgb(0 0 0 / 0.5) 100%),
    ${ridges}
    ${shapes[motif]},
    ${base}`;
}

type ArtWork = { slug: string; coverUrl?: string | null; backdropUrl?: string | null };

/** A seed work's photos, named by its slug under /covers (credits in public/covers/CREDITS.md). */
export const seedArt = (slug: string) => ({
  slug,
  coverUrl: `/covers/${slug}.webp`,
  backdropUrl: `/covers/${slug}-backdrop.webp`,
});

/** CSS background for a work: its backdrop (wide) or cover photo, else the generated art. */
export function workArt(work: ArtWork, wide = false) {
  const photo = (wide && work.backdropUrl) || work.coverUrl;
  return photo
    ? `center / cover no-repeat url("${photo}")`
    : posterArt(posterPalette(work.slug), wide);
}

/**
 * Cards for the Orbit ring: wide art, with the work's type and title only on generated art
 * (a real poster or banner already carries its title).
 */
export const workCards = (works: (ArtWork & { title: string; type: WorkType })[]): OrbitCard[] =>
  works.map((w) => {
    const photo = w.backdropUrl || w.coverUrl;
    return {
      art: workArt(w, true),
      ink: posterPalette(w.slug).ink,
      kicker: photo ? '' : vi.workTypes[w.type],
      title: photo ? '' : w.title,
      href: `/tac-pham/${w.slug}`,
    };
  });
