import { MessagesSquare, Pin } from 'lucide-react';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { EmptyState, ErrorState, MockBadge } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useDiscussions } from '@/lib/queries';

export function DiscussionsTab({ slug }: { slug: string }) {
  const { data, isLoading, isError, error, refetch } = useDiscussions(slug);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="type-title">{vi.discussions.title}</h2>
          <MockBadge />
        </div>
        <Button variant="outline" disabled>
          {vi.discussions.newThread}
        </Button>
      </div>
      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="mt-4 space-y-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-20 animate-pulse bg-surface-2" />
          ))}
        </div>
      ) : data!.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title={vi.discussions.emptyTitle}
          body={vi.discussions.emptyBody}
        />
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {data!.map((t) => (
            <li key={t.id} className="flex items-start gap-4 py-6">
              <UserAvatar name={t.author.displayName} />
              <div className="min-w-0 flex-1">
                <p className="type-body">
                  {t.pinned && (
                    <Pin
                      className="mr-1.5 inline size-4 text-lantern"
                      aria-label={vi.discussions.pinned}
                    />
                  )}
                  {t.title}
                </p>
                <p className="type-body mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted">
                  <span>{t.author.displayName}</span>
                  <span>{timeAgo(t.lastActiveAt)}</span>
                  {t.milestoneLabel && (
                    <MilestoneBadge tone="neutral">{t.milestoneLabel}</MilestoneBadge>
                  )}
                </p>
              </div>
              <span className="type-body shrink-0 tabular-nums text-ink-muted">
                {vi.discussions.replies(t.replies)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
