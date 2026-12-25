/**
 * The first demo seed's invented works. The app shows real films and books only, so these are
 * left out of every list; they stay in the shared demo database, which the earlier build of the
 * site still reads.
 */
const SAMPLE = new Set([
  'ben-do-cuoi',
  'bien-nien-su-tro-tan',
  'chuyen-tau-dem-thong-nhat',
  'hem-so-9',
  'kiem-khach-song-huong',
  'ky-uc-lam',
  'mua-ha-o-doi-thong',
  'nguoi-gac-hai-dang',
  'suong-tren-pho-co',
  'thanh-pho-khong-ngu-anime',
  'thanh-pho-khong-ngu-film',
  'thanh-pho-khong-ngu-ln',
  'thanh-pho-khong-ngu-manga',
]);

export const isSample = (work: { slug: string }) => SAMPLE.has(work.slug);
/** For mock items that only carry a link to the work. */
export const linksSample = (href: string) =>
  [...SAMPLE].some((slug) => href.startsWith(`/tac-pham/${slug}`));
export const withoutSamples = <T extends { slug: string }>(works: T[]) =>
  works.filter((w) => !isSample(w));
