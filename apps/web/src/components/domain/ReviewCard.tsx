import type { ReviewDto } from '@storyverse/shared';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { revealReview } from '@/lib/queries';
import { MilestoneBadge } from './MilestoneBadge';
import { SpoilerBlur } from './SpoilerBlur';

export function ReviewCard({ review }: { review: ReviewDto }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const hidden = review.isHidden && revealed === null;
  const content = revealed ?? review.content;

  return (
    <article className="border-t border-line py-7" data-testid="review-card">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className="type-title inline-flex items-center gap-2 tabular-nums"
          aria-label={`${vi.reviews.ratingLabel}: ${vi.common.rating(review.rating)}`}
        >
          <Star className="size-5 fill-ink text-ink" aria-hidden />
          <span>
            {review.rating}
            <span className="text-ink-muted">/10</span>
          </span>
        </span>
        {review.milestoneOrderIndex === 0 ? (
          <MilestoneBadge tone="safe">{vi.spoiler.general}</MilestoneBadge>
        ) : (
          <MilestoneBadge tone={review.isHidden ? 'locked' : 'safe'}>
            {review.milestoneLabel ?? review.milestoneOrderIndex}
          </MilestoneBadge>
        )}
        {review.isOwn && <MilestoneBadge tone="current">{vi.reviews.mine}</MilestoneBadge>}
      </header>
      <div className="mt-4">
        <SpoilerBlur
          hidden={hidden}
          milestoneLabel={review.milestoneLabel}
          onReveal={async () => setRevealed((await revealReview(review.id)).content ?? '')}
        >
          <p className="type-body max-w-[640px] text-pretty" data-testid="review-content">
            {content}
          </p>
        </SpoilerBlur>
      </div>
      <footer className="type-body mt-5 flex items-center gap-2.5">
        <UserAvatar
          name={review.author.displayName}
          src={review.author.avatarUrl}
          className="size-7"
        />
        <span>{review.author.displayName}</span>
        <time className="text-ink-muted" dateTime={review.createdAt}>
          {timeAgo(review.createdAt)}
        </time>
      </footer>
    </article>
  );
}
