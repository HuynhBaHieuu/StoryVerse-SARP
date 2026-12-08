import type { ProgressStatus } from '@storyverse/shared';

export interface ViewerProgress {
  currentOrderIndex: number;
  status: ProgressStatus;
}

/**
 * The single rule behind spoiler-aware reviews.
 * - Authors always see their own review.
 * - COMPLETED viewers see everything.
 * - Guests and viewers without progress count as progress 0, so only
 *   milestone-0 reviews (general impressions, no plot) are visible to them.
 * - Otherwise a review is hidden when it goes past the viewer's progress.
 */
export function isReviewHidden(
  milestoneOrderIndex: number,
  viewer: ViewerProgress | null,
  isOwn = false,
): boolean {
  if (isOwn || viewer?.status === 'COMPLETED') return false;
  return milestoneOrderIndex > (viewer?.currentOrderIndex ?? 0);
}
