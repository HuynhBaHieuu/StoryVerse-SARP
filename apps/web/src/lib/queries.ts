import type {
  AdaptationMap,
  AdaptationPair,
  AdminStats,
  AdminUserRow,
  ChatReply,
  ChatRequest,
  CreateReviewInput,
  DiscussionThread,
  FeedItem,
  GenreDto,
  LibraryItem,
  NewUnitItem,
  NotificationItem,
  Paginated,
  Plan,
  ProgressDto,
  ProgressStatus,
  ReaderBook,
  ReviewDto,
  UpdateProgressInput,
  UserStats,
  WikiEntry,
  WorkDetail,
  WorksQuery,
  WorkSummary,
} from '@storyverse/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { isSample, linksSample, withoutSamples } from './samples';

/* ---------- REAL endpoints (NestJS) ---------- */

export const useWorks = (query: WorksQuery) =>
  useQuery({
    queryKey: ['works', query],
    queryFn: () => api.get<Paginated<WorkSummary>>('/works', query),
    placeholderData: keepPreviousData,
    select: (d) => ({ ...d, items: withoutSamples(d.items) }),
  });

export const useGenres = () =>
  useQuery({
    queryKey: ['genres'],
    queryFn: () => api.get<GenreDto[]>('/genres'),
    staleTime: Infinity,
  });

export const useWork = (slug: string) =>
  useQuery({ queryKey: ['work', slug], queryFn: () => api.get<WorkDetail>(`/works/${slug}`) });

export const useReviews = (workId: string | undefined) =>
  useQuery({
    queryKey: ['reviews', workId],
    queryFn: () => api.get<Paginated<ReviewDto>>(`/works/${workId}/reviews`, { pageSize: 50 }),
    enabled: !!workId,
  });

export const useLibrary = (status?: ProgressStatus, enabled = true) =>
  useQuery({
    queryKey: ['library', status ?? 'ALL'],
    queryFn: () => api.get<LibraryItem[]>('/progress/me', status ? { status } : undefined),
    enabled,
    select: (d) => d.filter((i) => !isSample(i.work)),
  });

/** The whole catalogue in one order, for rails that slice it by space, type or genre. */
export const useCatalog = (sort: 'popular' | 'rating' | 'newest' = 'popular') =>
  useQuery({
    queryKey: ['works', 'catalog', sort],
    // The API serves at most 50 a page; the catalogue is a few pages, read one after another.
    queryFn: async () => {
      const all: WorkSummary[] = [];
      for (let page = 1; page <= 6; page++) {
        const d = await api.get<Paginated<WorkSummary>>('/works', { sort, pageSize: 50, page });
        all.push(...d.items);
        if (d.items.length < 50) break;
      }
      return all;
    },
    staleTime: 60_000,
    select: withoutSamples,
  });

/** Set a work's status or milestone from anywhere (cards, quick actions). */
export const useQuickProgress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ workId, ...input }: UpdateProgressInput & { workId: string }) =>
      api.put<ProgressDto>(`/progress/${workId}`, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['library'] });
      qc.invalidateQueries({ queryKey: ['work'] });
      qc.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
};

/** The status the server gives a work when only its position changes. */
export const statusAfter = (p: ProgressDto, at: number): ProgressStatus =>
  p.totalUnits > 0 && at === p.totalUnits
    ? 'COMPLETED'
    : at > 0
      ? p.status === 'DROPPED'
        ? 'DROPPED'
        : 'IN_PROGRESS'
      : p.status;

/** One change to a tracked work, written by the list itself: a step forward or a set value. */
export type TrackChange = { workId: string } & (
  { step: true } | { currentOrderIndex?: number; status?: ProgressStatus }
);

/**
 * Progress edits made from the tracking list. The row moves at once and falls back if the server
 * refuses; the server's answer then replaces the guess.
 */
export const useTrack = () => {
  const qc = useQueryClient();
  const key = ['library', 'ALL'];
  const put = (workId: string, progress: (p: ProgressDto) => ProgressDto) =>
    qc.setQueryData<LibraryItem[]>(key, (list) =>
      list?.map((i) => (i.work.id === workId ? { ...i, progress: progress(i.progress) } : i)),
    );
  return useMutation({
    mutationFn: ({ workId, ...change }: TrackChange) =>
      'step' in change
        ? api.post<ProgressDto>(`/progress/${workId}/increment`)
        : api.put<ProgressDto>(`/progress/${workId}`, change),
    onMutate: async ({ workId, ...change }) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<LibraryItem[]>(key);
      put(workId, (p) => {
        const total = p.totalUnits;
        if ('step' in change) {
          const at = Math.min(p.currentOrderIndex + 1, total);
          return {
            ...p,
            currentOrderIndex: at,
            status: statusAfter(p, at),
          };
        }
        const at =
          change.currentOrderIndex ?? (change.status === 'COMPLETED' ? total : p.currentOrderIndex);
        return { ...p, currentOrderIndex: at, status: change.status ?? statusAfter(p, at) };
      });
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(key, ctx.before);
    },
    onSuccess: (progress, { workId }) => {
      // Keep the row where it is: only its own figures are replaced.
      put(workId, () => progress);
      qc.invalidateQueries({ queryKey: ['work'] });
      qc.invalidateQueries({ queryKey: ['reviews', workId] });
    },
  });
};

/** The member's own review of a work, if they wrote one. Asked for only once the row is seen. */
export const useMyReview = (workId: string, enabled: boolean) =>
  useQuery({
    queryKey: ['reviews', workId],
    queryFn: () => api.get<Paginated<ReviewDto>>(`/works/${workId}/reviews`, { pageSize: 50 }),
    enabled,
    staleTime: 5 * 60_000,
    select: (d) => d.items.find((r) => r.isOwn) ?? null,
  });

export const useAdminUsers = (q: string, page: number) =>
  useQuery({
    queryKey: ['admin-users', q, page],
    queryFn: () => api.get<Paginated<AdminUserRow>>('/users', { q: q || undefined, page }),
    placeholderData: keepPreviousData,
  });

/** Progress changes alter which reviews are hidden, so both caches are refreshed. */
function useProgressSuccess(slug: string, workId: string) {
  const qc = useQueryClient();
  return (progress: ProgressDto) => {
    qc.setQueryData<WorkDetail>(['work', slug], (w) => (w ? { ...w, myProgress: progress } : w));
    qc.invalidateQueries({ queryKey: ['reviews', workId] });
    qc.invalidateQueries({ queryKey: ['library'] });
  };
}

export const useIncrementProgress = (slug: string, workId: string) =>
  useMutation({
    mutationFn: () => api.post<ProgressDto>(`/progress/${workId}/increment`),
    onSuccess: useProgressSuccess(slug, workId),
  });

export const useSetProgress = (slug: string, workId: string) =>
  useMutation({
    mutationFn: (input: UpdateProgressInput) => api.put<ProgressDto>(`/progress/${workId}`, input),
    onSuccess: useProgressSuccess(slug, workId),
  });

export const useCreateReview = (workId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReviewInput) =>
      api.post<ReviewDto>(`/works/${workId}/reviews`, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', workId] });
      qc.invalidateQueries({ queryKey: ['work'] });
    },
  });
};

export const revealReview = (id: string) => api.post<ReviewDto>(`/reviews/${id}/reveal`);

/* ---------- MOCK endpoints (MSW in Phase 1, same contract later) ---------- */

const useMock = <T>(key: unknown[], url: string, enabled = true) =>
  useQuery({ queryKey: key, queryFn: () => api.get<T>(url), enabled, staleTime: 60_000 });

/** Mock lists are about the invented sample works; with those gone they are empty for now. */
const useMockList = <T extends { work: { slug: string } }>(
  key: unknown[],
  url: string,
  enabled = true,
) =>
  useQuery({
    queryKey: key,
    queryFn: () => api.get<T[]>(url),
    enabled,
    staleTime: 60_000,
    select: (d) => d.filter((i) => !isSample(i.work)),
  });

export const useNewUnits = () => useMockList<NewUnitItem>(['home', 'new-units'], '/home/new-units');
export const useAdaptationPairs = () =>
  useMock<AdaptationPair[]>(['home', 'adaptations'], '/home/adaptations');
export const useAdaptationMap = (slug: string) =>
  useMock<AdaptationMap | null>(['adaptations', slug], `/works/${slug}/adaptations`);
export const useWiki = (slug: string) =>
  useMock<WikiEntry[]>(['wiki', slug], `/works/${slug}/wiki`);
export const useDiscussions = (slug: string) =>
  useMock<DiscussionThread[]>(['discussions', slug], `/works/${slug}/discussions`);
export const useFeed = () => useMockList<FeedItem>(['feed'], '/feed');
export const useNotifications = (enabled: boolean) =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<NotificationItem[]>('/notifications'),
    enabled,
    staleTime: 60_000,
    select: (d) => d.filter((n) => !linksSample(n.href)),
  });
export const useUserStats = (enabled: boolean) =>
  useQuery({
    queryKey: ['user-stats'],
    queryFn: () => api.get<UserStats>('/users/me/stats'),
    enabled,
    staleTime: 60_000,
    select: (d) => ({ ...d, diary: d.diary.filter((e) => !isSample(e.work)) }),
  });
export const usePlans = () => useMock<Plan[]>(['plans'], '/plans');
export const useAdminStats = () => useMock<AdminStats>(['admin-stats'], '/admin/stats');
export const useReaderBook = (id: string) =>
  useMock<ReaderBook>(['reader', id], `/reader/books/${id}`);
export const askAssistant = (body: ChatRequest) => api.post<ChatReply>('/ai/chat', body);
