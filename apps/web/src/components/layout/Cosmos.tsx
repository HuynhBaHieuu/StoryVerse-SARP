/**
 * The page backdrop. The site is plain near-black again, as in the original design; the nebula
 * looks are kept as names so callers do not change (the textures and their CSS are still in the
 * repo, see git history for the galaxy version).
 */
export type CosmosLook = 'intro' | 'movie' | 'book' | 'app';

export function Cosmos(_props: { look: CosmosLook; dim?: boolean }) {
  return <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-background" />;
}
