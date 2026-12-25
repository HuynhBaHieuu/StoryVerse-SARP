import type { FeedItem } from '@storyverse/shared';
import {
  BookOpenCheck,
  Heart,
  Lock,
  MessageCircle,
  PenLine,
  ScrollText,
  Star,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Poster } from '@/components/domain/Poster';
import { EmptyState, ErrorState, MockBadge } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { CompactRow, workHref } from '@/components/media/Cards';
import { Button } from '@/components/ui/button';
import * as t from '@/i18n/app';
import { timeAgo } from '@/lib/format';
import { MODE_TYPES, useMode } from '@/lib/mode';
import { useCatalog, useFeed } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { followSuggestions } from '@/mocks/data';

type Filter = keyof typeof t.community.filters;

function Activity({ item }: { item: FeedItem }) {
  const react = () => toast.info(t.community.reactPending);
  return (
    <article className="panel p-5 transition-colors hover:border-line-strong sm:p-6">
      <header className="flex items-center gap-3">
        <UserAvatar name={item.user.displayName} src={item.user.avatarUrl} className="size-10" />
        <p className="min-w-0 flex-1 text-sm leading-snug">
          <span className="font-semibold">{item.user.displayName}</span>{' '}
          <span className="text-ink-muted">{t.community.verbs[item.kind]}</span>{' '}
          {item.kind === 'PROGRESS' && item.unitLabel && (
            <span className="font-medium text-lantern-soft">{item.unitLabel}</span>
          )}
          <span className="block text-xs text-ink-faint">{timeAgo(item.createdAt)}</span>
        </p>
        {item.rating !== null && (
          <span className="inline-flex items-center gap-1 font-display text-lg font-bold tabular-nums text-gold">
            <Star className="size-4 fill-current" aria-hidden />
            {item.rating}
          </span>
        )}
      </header>
      <Link
        to={workHref(item.work)}
        className="group/w mt-4 flex gap-4 rounded-xl border border-line bg-white/[0.025] p-3 transition-colors hover:border-mode/50"
      >
        <Poster work={item.work} showTitle={false} className="w-14 shrink-0 rounded-lg" />
        <span className="min-w-0 self-center">
          <span className="t-card block truncate group-hover/w:text-lantern-soft">
            {item.work.title}
          </span>
          {item.kind === 'REVIEW' && item.unitLabel && (
            <span className="mt-0.5 block text-xs text-ink-muted">{item.unitLabel}</span>
          )}
        </span>
      </Link>
      {item.isHidden ? (
        // The text of a review past the viewer's progress is never rendered here.
        <p className="veil mt-4 flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm text-ink-muted">
          <Lock className="mt-0.5 size-4 shrink-0 text-cinnabar" aria-hidden />
          {t.community.hidden(item.unitLabel ?? '?')}
        </p>
      ) : (
        item.excerpt && (
          <p className="mt-4 text-[15px] leading-relaxed text-pretty">{item.excerpt}</p>
        )
      )}
      <footer className="mt-4 flex items-center gap-1 text-ink-muted">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={react}
          aria-label={`${t.community.like}: ${item.likes}`}
        >
          <Heart /> {item.likes}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={react}
          aria-label={`${t.community.comment}: ${item.comments}`}
        >
          <MessageCircle /> {item.comments}
        </Button>
      </footer>
    </article>
  );
}

export default function CommunityPage() {
  const { mode } = useMode();
  const feed = useFeed();
  const catalog = useCatalog('popular');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [all, setAll] = useState(false);
  const items = (feed.data ?? []).filter(
    (f) =>
      (filter === 'ALL' || f.kind === filter) && (all || MODE_TYPES[mode].includes(f.work.type)),
  );
  const trending = (catalog.data ?? [])
    .filter((w) => MODE_TYPES[mode].includes(w.type))
    .slice(0, 5);
  const chip = (on: boolean) =>
    cn(
      'h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors duration-200',
      on
        ? 'border-transparent bg-ink text-[#111110]'
        : 'border-line-strong bg-[#171815]/85 text-ink-muted hover:border-lantern/50 hover:text-ink',
    );

  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header className="max-w-2xl">
        <h1 className="t-page flex flex-wrap items-center gap-3">
          {t.community.title} <MockBadge />
        </h1>
        <p className="mt-2 text-ink-muted">{t.community.lead}</p>
      </header>

      <div className="mt-8 grid gap-8 desktop:grid-cols-[minmax(0,1fr)_340px] desktop:gap-12">
        <div className="min-w-0">
          <div className="scrollbar-none -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {(Object.keys(t.community.filters) as Filter[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={chip(filter === k)}
              >
                {t.community.filters[k]}
              </button>
            ))}
            <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />
            <button
              type="button"
              aria-pressed={all}
              onClick={() => setAll((v) => !v)}
              className={cn(chip(false), all && 'border-mode/60 bg-mode-soft text-ink')}
            >
              {t.community.scope.all}
            </button>
          </div>
          <div className="mt-5 space-y-4">
            {feed.isError ? (
              <ErrorState error={feed.error} onRetry={() => feed.refetch()} />
            ) : feed.isLoading ? (
              [0, 1, 2].map((i) => <div key={i} className="skeleton h-52 rounded-2xl" />)
            ) : items.length ? (
              items.map((f, i) => (
                <div
                  key={f.id}
                  className="animate-[rise_.4s_var(--ease-out)_both]"
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                >
                  <Activity item={f} />
                </div>
              ))
            ) : (
              <div className="panel">
                <EmptyState
                  icon={UsersRound}
                  title={t.community.emptyTitle}
                  body={t.community.emptyBody}
                />
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-5 desktop:sticky desktop:top-24 desktop:self-start">
          <section className="panel p-5">
            <span className="mb-3 grid size-10 place-items-center rounded-xl bg-mode-soft text-mode">
              <PenLine className="size-5" aria-hidden />
            </span>
            <h2 className="t-card text-base">{t.community.write}</h2>
            <p className="t-meta mt-1">{t.community.writeBody}</p>
            <Button asChild className="mt-4 w-full">
              <Link to="/thu-vien">
                <BookOpenCheck /> {t.nav.library}
              </Link>
            </Button>
          </section>
          <section className="panel p-3" aria-labelledby="trend-title">
            <h2 id="trend-title" className="t-caption px-2 pb-1 pt-2">
              {t.community.trending}
            </h2>
            {catalog.isLoading
              ? [0, 1, 2].map((i) => <div key={i} className="skeleton m-2 h-16 rounded-xl" />)
              : trending.map((w, i) => <CompactRow key={w.id} work={w} rank={i + 1} />)}
          </section>
          <section className="panel p-5" aria-labelledby="people-title">
            <h2 id="people-title" className="t-caption flex items-center gap-2">
              {t.community.people} <MockBadge />
            </h2>
            <p className="t-meta mt-1">{t.community.peopleLead}</p>
            <ul className="mt-3 space-y-3">
              {followSuggestions.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <UserAvatar name={p.displayName} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {p.displayName}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toast.info(t.community.followPending)}
                  >
                    {t.community.follow}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
          <section className="panel flex items-start gap-3 p-5">
            <ScrollText className="mt-0.5 size-5 shrink-0 text-lantern" aria-hidden />
            <div>
              <h2 className="t-card">{t.community.rules}</h2>
              <p className="t-meta mt-1">{t.community.rulesBody}</p>
              <Link
                to="/quy-tac"
                className="mt-2 inline-block rounded text-sm font-medium text-lantern-soft hover:underline"
              >
                {t.community.rulesCta}
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
