import type { Genre, User, Work, WorkUnit } from '@prisma/client';
import type { UserDto, WorkSummary, WorkType, WorkUnitDto } from '@storyverse/shared';

export const toUserDto = (u: User): UserDto => ({
  id: u.id,
  email: u.email,
  displayName: u.displayName,
  avatarUrl: u.avatarUrl,
  bio: u.bio,
  role: u.role,
  emailVerified: !!u.emailVerifiedAt,
  createdAt: u.createdAt.toISOString(),
});

export type WorkWithGenres = Work & {
  genres: { genre: Genre }[];
  _count: { units: number };
};

export const workInclude = {
  genres: { include: { genre: true } },
  _count: { select: { units: true } },
} as const;

export const toWorkSummary = (w: WorkWithGenres): WorkSummary => ({
  id: w.id,
  slug: w.slug,
  title: w.title,
  originalTitle: w.originalTitle,
  type: w.type as WorkType,
  coverUrl: w.coverUrl,
  backdropUrl: w.backdropUrl,
  releaseYear: w.releaseYear,
  genres: w.genres.map(({ genre }) => ({ id: genre.id, slug: genre.slug, name: genre.name })),
  ratingAvg: w.ratingAvg === null ? null : Math.round(w.ratingAvg * 10) / 10,
  reviewCount: w.reviewCount,
  unitCount: w._count.units,
});

export const toUnitDto = (u: WorkUnit): WorkUnitDto => ({
  id: u.id,
  orderIndex: u.orderIndex,
  label: u.label,
  season: u.season,
  episode: u.episode,
  volume: u.volume,
  chapter: u.chapter,
});
