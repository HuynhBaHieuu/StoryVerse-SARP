import type { ReviewDto } from '@storyverse/shared';
import { useState } from 'react';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { revealReview } from '@/lib/queries';
import { MilestoneBadge } from './MilestoneBadge';
import { RatingStars } from './RatingStars';
import { SpoilerBlur } from './SpoilerBlur';

export function ReviewCard({ review }: { review: ReviewDto }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const hidden = review.isHidden && revealed === null;
  const content = revealed ?? review.content;

  return (
    <article className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 py-6" data-testid="review-card">
      <UserAvatar
        name={review.author.displayName}
        src={review.author.avatarUrl}
        className="size-10"
      />
      <div className="min-w-0 space-y-2">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-semibold">{review.author.displayName}</span>
          {review.isOwn && <MilestoneBadge tone="current">{vi.reviews.mine}</MilestoneBadge>}
          <time className="text-sm text-ink-muted" dateTime={review.createdAt}>
            {timeAgo(review.createdAt)}
          </time>
        </header>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2">
            <RatingStars value={review.rating} />
            <span className="text-sm font-semibold tabular-nums">
              {vi.common.rating(review.rating)}
            </span>
          </span>
          {review.milestoneOrderIndex === 0 ? (
            <MilestoneBadge tone="safe">{vi.spoiler.general}</MilestoneBadge>
          ) : (
            <MilestoneBadge tone={review.isHidden ? 'locked' : 'safe'}>
              {review.milestoneLabel ?? review.milestoneOrderIndex}
            </MilestoneBadge>
          )}
        </div>
        <SpoilerBlur
          hidden={hidden}
          milestoneLabel={review.milestoneLabel}
          onReveal={async () => setRevealed((await revealReview(review.id)).content ?? '')}
        >
          <p className="max-w-[68ch] leading-relaxed text-pretty" data-testid="review-content">
            {content}
          </p>
        </SpoilerBlur>
      </div>
    </article>
  );
}
