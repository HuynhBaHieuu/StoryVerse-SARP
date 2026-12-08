import { posterArt, posterPalette } from './poster';

describe('posterPalette', () => {
  it('is deterministic per slug', () => {
    expect(posterPalette('ben-do-cuoi')).toEqual(posterPalette('ben-do-cuoi'));
  });

  it('gives adaptations of the same story the same palette', () => {
    const ln = posterPalette('thanh-pho-khong-ngu-ln');
    expect(posterPalette('thanh-pho-khong-ngu-anime').base).toBe(ln.base);
    expect(posterPalette('thanh-pho-khong-ngu-manga').shape).toBe(ln.shape);
  });

  it('builds art from the palette colours', () => {
    const p = posterPalette('ben-do-cuoi');
    expect(posterArt(p)).toContain(p.base);
    expect(posterArt(p, true)).toContain(p.shape);
  });
});
