import type { ProgressStatus, Role, WorkType } from './enums';

/** Every API response is wrapped in this envelope. */
export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PageMeta;
}
export interface ApiErrorBody {
  success: false;
  error: { statusCode: number; code: string; message: string; details?: unknown };
}
export type ApiEnvelope<T> = ApiSuccess<T> | ApiErrorBody;
export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export interface UserDto {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  role: Role;
  createdAt: string;
}
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
export interface AuthResponse {
  user: UserDto;
  tokens: AuthTokens;
}

export interface GenreDto {
  id: string;
  slug: string;
  name: string;
}
export interface WorkUnitDto {
  id: string;
  orderIndex: number;
  label: string;
  season: number | null;
  episode: number | null;
  volume: number | null;
  chapter: number | null;
}
export interface WorkSummary {
  id: string;
  slug: string;
  title: string;
  originalTitle: string | null;
  type: WorkType;
  coverUrl: string | null;
  releaseYear: number | null;
  genres: GenreDto[];
  ratingAvg: number | null;
  reviewCount: number;
  unitCount: number;
}
export interface WorkDetail extends WorkSummary {
  description: string;
  backdropUrl: string | null;
  units: WorkUnitDto[];
  myProgress: ProgressDto | null;
}

export interface ProgressDto {
  workId: string;
  currentOrderIndex: number;
  currentLabel: string | null;
  totalUnits: number;
  status: ProgressStatus;
  updatedAt: string;
}
export interface LibraryItem {
  progress: ProgressDto;
  work: WorkSummary;
}

export interface ReviewAuthor {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}
export interface ReviewDto {
  id: string;
  workId: string;
  author: ReviewAuthor;
  rating: number;
  milestoneOrderIndex: number;
  milestoneLabel: string | null;
  /** True when the review goes beyond the viewer's progress; `content` is then null. */
  isHidden: boolean;
  content: string | null;
  isOwn: boolean;
  createdAt: string;
}

export interface AdminUserRow extends UserDto {
  reviewCount: number;
}
