import { Heart, MessageCircle } from 'lucide-react';
import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Page } from '@/components/layout/AppShell';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { Poster } from '@/components/domain/Poster';
import { RatingStars } from '@/components/domain/RatingStars';
import { SpoilerBlur } from '@/components/domain/SpoilerBlur';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useScrollReveal } from '@/lib/motion';
import { useFeed } from '@/lib/queries';
import { followSuggestions } from '@/mocks/data';

export default function FeedPage() {
  const { data, isLoading, isError, error, refetch } = useFeed();
  const navigate = useNavigate();
  const list = useRef<HTMLOListElement>(null);
  useScrollReveal(list, [data]);

  return (
    <Page className="grid gap-10 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h1 className="text-4xl font-semibold sm:text-5xl">{vi.feed.title}</h1>
          <MockBadge />
        </div>
        <p className="mt-3 text-ink-muted">{vi.feed.subtitle}</p>
        {isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : (
          <ol ref={list} className="mt-8 space-y-4">
            {isLoading
              ? Array.from({ length: 3 }, (_, i) => (
                  <li key={i} className="h-44 animate-pulse rounded-md bg-surface-2" />
                ))
              : data!.map((item) => (
                  <li key={item.id} data-reveal className="rounded-md border bg-surface p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <UserAvatar name={item.user.displayName} />
                      <p className="min-w-0 flex-1 text-sm">
                        <span className="font-semibold">{item.user.displayName}</span>{' '}
                        <span className="text-ink-muted">{vi.feed.kinds[item.kind]}</span>{' '}
                        <Link
                          to={`/tac-pham/${item.work.slug}`}
                          className="font-semibold hover:text-lantern"
                        >
                          {item.work.title}
                        </Link>
                        {item.kind === 'PROGRESS' && (
                          <span className="font-semibold"> {item.unitLabel}</span>
                        )}
                        <span className="block text-xs text-ink-muted">
                          {timeAgo(item.createdAt)}
                        </span>
                      </p>
                    </div>
                    {item.kind !== 'PROGRESS' && (
                      <div className="mt-4 grid grid-cols-[56px_1fr] gap-4">
                        <Link to={`/tac-pham/${item.work.slug}`} tabIndex={-1}>
                          <Poster work={{ ...item.work, coverUrl: null }} showTitle={false} />
                        </Link>
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.rating && <RatingStars value={item.rating} />}
                            {item.unitLabel ? (
                              <MilestoneBadge tone={item.isHidden ? 'locked' : 'safe'}>
                                {item.unitLabel}
                              </MilestoneBadge>
                            ) : (
                              <MilestoneBadge tone="safe">{vi.spoiler.general}</MilestoneBadge>
                            )}
                          </div>
                          <SpoilerBlur
                            hidden={item.isHidden}
                            milestoneLabel={item.unitLabel}
                            lines={2}
                            onReveal={() => navigate(`/tac-pham/${item.work.slug}`)}
                          >
                            <p className="leading-relaxed">{item.excerpt}</p>
                          </SpoilerBlur>
                        </div>
                      </div>
                    )}
                    <div className="mt-3 flex gap-1 text-sm text-ink-muted">
                      <Button variant="ghost" size="sm">
                        <Heart aria-hidden /> {item.likes}
                        <span className="sr-only"> {vi.feed.like}</span>
                      </Button>
                      <Button variant="ghost" size="sm">
                        <MessageCircle aria-hidden /> {item.comments}
                        <span className="sr-only"> {vi.feed.comment}</span>
                      </Button>
                    </div>
                  </li>
                ))}
          </ol>
        )}
      </div>
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-md border bg-surface p-5">
          <h2 className="font-sans text-base font-semibold tracking-normal">
            {vi.feed.suggestions}
          </h2>
          <ul className="mt-4 space-y-4">
            {followSuggestions.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <UserAvatar name={p.displayName} />
                <span className="flex-1 text-sm font-medium">{p.displayName}</span>
                <Button size="sm" variant="outline">
                  {vi.feed.follow}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </Page>
  );
}
