/**
 * Generated artwork for works without a cover: a deterministic duotone per slug.
 * Adaptations of the same story share a palette (the slug prefix before the medium suffix).
 */
const PALETTES: [string, string, string][] = [
  // [light, deep, ink-on-poster]
  ['#F0B23E', '#5B2314', '#FFF4DC'],
  ['#4CC2A4', '#0D3442', '#E6FFF7'],
  ['#E2566B', '#2A1338', '#FFE5EA'],
  ['#8FB8FF', '#18275A', '#EEF4FF'],
  ['#E8D9A8', '#3E3219', '#FFF9E6'],
  ['#B5D86A', '#1F3A28', '#F3FFE0'],
  ['#FF9661', '#3A1631', '#FFEDE3'],
  ['#9ED6E8', '#163B4E', '#EAFAFF'],
];

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

export function posterPalette(slug: string) {
  const family = slug.replace(/-(ln|anime|manga|film|movie)$/, '');
  const h = Math.abs(hash(family));
  const [light, deep, ink] = PALETTES[h % PALETTES.length]!;
  const angle = 140 + (h % 70);
  return { light, deep, ink, angle };
}
