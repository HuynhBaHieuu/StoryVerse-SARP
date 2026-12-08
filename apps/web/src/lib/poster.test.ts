import { posterPalette } from './poster';

describe('posterPalette', () => {
  it('is deterministic per slug', () => {
    expect(posterPalette('ben-do-cuoi')).toEqual(posterPalette('ben-do-cuoi'));
  });

  it('gives adaptations of the same story the same palette', () => {
    const ln = posterPalette('thanh-pho-khong-ngu-ln');
    expect(posterPalette('thanh-pho-khong-ngu-anime').light).toBe(ln.light);
    expect(posterPalette('thanh-pho-khong-ngu-manga').deep).toBe(ln.deep);
  });
});
