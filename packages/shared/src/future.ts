/**
 * Contracts for features served by MSW mocks in Phase 1. The real endpoints must return
 * exactly these shapes, so switching from mock to real is just turning MSW off.
 */
import type { ReviewAuthor } from './api';
import type { WorkType } from './enums';

export interface WorkRef {
  slug: string;
  title: string;
  type: WorkType;
  coverUrl?: string | null;
  backdropUrl?: string | null;
}

/** GET /home/new-units */
export interface NewUnitItem {
  id: string;
  work: WorkRef;
  unitLabel: string;
  releasedAt: string;
  note: string;
}

/** GET /home/adaptations */
export interface AdaptationPair {
  id: string;
  source: WorkRef;
  adaptation: WorkRef;
  coverage: string;
  fidelity: number; // 0..100, community-rated faithfulness
}

/** GET /works/:slug/adaptations */
export interface AdaptationSegment {
  unitFrom: string;
  unitTo: string;
  /** Range on the source work's orderIndex axis. */
  sourceFrom: number;
  sourceTo: number;
}
export interface AdaptationTrack {
  work: WorkRef;
  year: number;
  segments: AdaptationSegment[];
}
export interface AdaptationMap {
  source: WorkRef & { totalUnits: number; unitLabels: string[] };
  tracks: AdaptationTrack[];
  continueFrom: {
    afterLabel: string;
    sourceOrderIndex: number;
    suggestions: { work: WorkRef; startLabel: string }[];
  } | null;
}

/** GET /works/:slug/wiki */
export interface WikiFact {
  text: string;
  revealAt: number; // orderIndex at which this fact becomes safe
  revealLabel: string;
}
export interface WikiEntry {
  id: string;
  kind: 'CHARACTER' | 'PLACE' | 'ITEM';
  name: string;
  summary: string;
  facts: WikiFact[];
}

/** GET /works/:slug/discussions */
export interface DiscussionThread {
  id: string;
  title: string;
  author: ReviewAuthor;
  milestoneLabel: string | null;
  replies: number;
  lastActiveAt: string;
  pinned: boolean;
}

/** POST /ai/chat */
export interface ChatRequest {
  workSlug: string;
  message: string;
  progressLabel: string | null;
}
export interface ChatReply {
  id: string;
  answer: string;
  basedOnLabel: string | null;
  withheld: boolean; // true when the honest answer would be a spoiler
}

/** GET /feed */
export interface FeedItem {
  id: string;
  kind: 'REVIEW' | 'PROGRESS' | 'COMPLETED';
  user: ReviewAuthor;
  work: WorkRef;
  createdAt: string;
  unitLabel: string | null;
  rating: number | null;
  excerpt: string | null;
  isHidden: boolean;
  likes: number;
  comments: number;
}

/** GET /notifications */
export interface NotificationItem {
  id: string;
  kind: 'NEW_UNIT' | 'REPLY' | 'LIKE' | 'SYSTEM';
  text: string;
  href: string;
  createdAt: string;
  read: boolean;
}

/** GET /users/me/stats */
export interface DiaryEntry {
  id: string;
  date: string;
  work: WorkRef;
  action: 'STARTED' | 'PROGRESS' | 'COMPLETED' | 'REVIEWED';
  unitLabel: string | null;
  rating: number | null;
}
export interface UserStats {
  reviews: number;
  completed: number;
  hoursWatched: number;
  pagesRead: number;
  streakDays: number;
  yearlyGoal: { year: number; target: number; done: number };
  topGenres: { name: string; count: number }[];
  diary: DiaryEntry[];
}

/** GET /plans */
export interface Plan {
  id: 'FREE' | 'PREMIUM_MONTHLY' | 'PREMIUM_YEARLY' | 'STUDENT';
  name: string;
  priceVnd: number;
  period: 'month' | 'year' | null;
  tagline: string;
  features: string[];
  highlighted: boolean;
}

/** GET /admin/stats */
export interface AdminStats {
  cards: { key: 'users' | 'reviews' | 'hiddenRate' | 'reports'; value: number; delta: number }[];
  signups: { date: string; count: number }[];
  reviewsByType: { type: WorkType; count: number }[];
  reports: {
    id: string;
    reason: string;
    target: string;
    reporter: string;
    createdAt: string;
    status: 'OPEN' | 'RESOLVED';
  }[];
}

/** GET /reader/books/:id */
export interface ReaderBook {
  id: string;
  title: string;
  author: string;
  backdropUrl?: string | null;
  chapters: { id: string; title: string; paragraphs: string[] }[];
  bookmarks: { id: string; chapterId: string; excerpt: string; createdAt: string }[];
}
