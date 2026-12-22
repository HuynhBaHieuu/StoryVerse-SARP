/**
 * Films showing in Vietnamese cinemas, taken from moveek.com/dang-chieu on 17/12/2026, with their
 * Moveek posters (served from apps/web/public/moveek). Upserts by slug, so it can run again.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { normalizeVi } from '../src/common/text';

interface Film {
  rank: number;
  slug: string;
  title: string;
  /** "dd/mm" as Moveek shows it ("Từ 18/12"), or null. */
  since: string | null;
  cover: string;
  backdrop: string | null;
}

const films: Film[] = JSON.parse(
  readFileSync(join(__dirname, 'data/moveek-dang-chieu.json'), 'utf8'),
);
const prisma = new PrismaClient();
const acts = ['Hồi 1', 'Hồi 2', 'Hồi 3'].map((label, i) => ({
  label,
  chapter: i + 1,
  orderIndex: i + 1,
}));

async function main() {
  const now = Date.now();
  for (const f of films) {
    const data = {
      title: f.title,
      searchText: normalizeVi(f.title),
      type: 'MOVIE' as const,
      description: `Đang chiếu tại rạp${f.since ? ` từ ${f.since}` : ''}. Thông tin và poster lấy từ Moveek.`,
      coverUrl: f.cover,
      backdropUrl: f.backdrop,
      releaseYear: 2026,
      // "Newest" lists them in Moveek's order: rank 1 gets the latest createdAt.
      createdAt: new Date(now - f.rank * 1000),
    };
    await prisma.work.upsert({
      where: { slug: f.slug },
      update: data,
      create: { slug: f.slug, ...data, units: { create: acts } },
    });
  }
  console.log(`Seeded ${films.length} films from Moveek.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
