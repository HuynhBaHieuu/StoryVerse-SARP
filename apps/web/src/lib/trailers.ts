/**
 * Official trailers, by work slug. The catalogue API carries no trailer field, so the pairing
 * lives here: each id was checked to be an upload by the studio, the distributor or a cinema
 * chain (named beside it), and is played through YouTube's own embed. A work that is not listed
 * has no trailer in the app, and its still image is shown instead.
 */
const TRAILERS: Record<string, string> = {
  'con-mat-thu-ba': 'ygQ2JIRJ0EU', // CGV Cinemas Vietnam
  'me-min': 'XBKp2AWzqNY', // CGV Cinemas Vietnam
  'trai-giam-hanh-phuc': 'gXfaBKCL9z4', // Galaxy Studio
  'dune-part-three': '_k6RThkfv_c', // Warner Bros. UK & Ireland
  'godzilla-tru-khong': 'Pu0pH5BuCPM', // GODZILLA OFFICIAL by TOHO
  'spirited-away': '1fkHzj9a2XE', // GKIDS Films
  'look-back-lieu-ta-co-dam-nhin-lai': 'H6HOnlTnVwc', // GKIDS Films
  'look-back-lieu-ta-co-dam-nhin-lai-2026': 'uqA6_UdBjMU', // GKIDS Films
};

export const trailerOf = (work: { slug: string }): string | null => TRAILERS[work.slug] ?? null;
