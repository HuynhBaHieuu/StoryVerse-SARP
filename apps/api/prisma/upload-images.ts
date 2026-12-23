/*
 * Moves work covers/backdrops that still point at apps/web/public (e.g. /covers/x.webp) to
 * Cloudinary and stores the Cloudinary URLs. Safe to re-run: same public_id, already-moved rows
 * are skipped. Re-seeding writes the local paths back, so run it again after `db:seed`.
 */
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCloudinaryUrl, uploadImage } from '../src/common/cloudinary';

const prisma = new PrismaClient();
const PUBLIC_DIR = join(__dirname, '../../web/public');

async function main() {
  const cfg = parseCloudinaryUrl(process.env.CLOUDINARY_URL);
  if (!cfg) throw new Error('Set CLOUDINARY_URL in .env first');

  const works = await prisma.work.findMany({
    where: { OR: [{ coverUrl: { startsWith: '/' } }, { backdropUrl: { startsWith: '/' } }] },
    select: { id: true, slug: true, coverUrl: true, backdropUrl: true },
  });
  // The same file can back several works; upload each path once.
  const done = new Map<string, string>();
  const upload = async (path: string) => {
    if (!done.has(path)) {
      const file = new Blob([readFileSync(join(PUBLIC_DIR, path))], { type: 'image/webp' });
      // /covers/abc.webp -> storyverse/works/covers/abc
      done.set(path, await uploadImage(cfg, file, `storyverse/works${path.replace(/\.\w+$/, '')}`));
      console.log(`  ${path} -> ${done.get(path)}`);
    }
    return done.get(path)!;
  };

  for (const w of works) {
    console.log(w.slug);
    const data: { coverUrl?: string; backdropUrl?: string } = {};
    if (w.coverUrl?.startsWith('/')) data.coverUrl = await upload(w.coverUrl);
    if (w.backdropUrl?.startsWith('/')) data.backdropUrl = await upload(w.backdropUrl);
    await prisma.work.update({ where: { id: w.id }, data });
  }
  console.log(`Moved ${done.size} images for ${works.length} works to Cloudinary.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
