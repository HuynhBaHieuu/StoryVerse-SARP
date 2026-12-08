export const Role = { USER: 'USER', MODERATOR: 'MODERATOR', ADMIN: 'ADMIN' } as const;
export type Role = (typeof Role)[keyof typeof Role];

export const WorkType = {
  MOVIE: 'MOVIE',
  SERIES: 'SERIES',
  ANIME: 'ANIME',
  BOOK: 'BOOK',
  MANGA: 'MANGA',
  LIGHT_NOVEL: 'LIGHT_NOVEL',
} as const;
export type WorkType = (typeof WorkType)[keyof typeof WorkType];
export const WORK_TYPES = Object.values(WorkType);

export const ProgressStatus = {
  WANT: 'WANT',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  DROPPED: 'DROPPED',
} as const;
export type ProgressStatus = (typeof ProgressStatus)[keyof typeof ProgressStatus];
export const PROGRESS_STATUSES = Object.values(ProgressStatus);

export const WORK_SORTS = ['popular', 'newest', 'rating', 'title'] as const;
export type WorkSort = (typeof WORK_SORTS)[number];
