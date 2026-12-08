import type { DiaryEntry } from '@storyverse/shared';
import { Flame } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Page } from '@/components/layout/AppShell';
import { Poster } from '@/components/domain/Poster';
import { RatingStars } from '@/components/domain/RatingStars';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber } from '@/lib/format';
import { useScrollReveal } from '@/lib/motion';
import { useUserStats } from '@/lib/queries';

function GoalRing({ done, target }: { done: number; target: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, done / target);
  return (
    <svg
      viewBox="0 0 120 120"
      className="size-36"
      role="img"
      aria-label={vi.profile.goalOf(done, target)}
    >
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="var(--lantern)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text
        x="60"
        y="58"
        textAnchor="middle"
        className="fill-ink font-display text-[26px] font-semibold"
      >
        {done}
      </text>
      <text x="60" y="78" textAnchor="middle" className="fill-ink-muted text-[11px]">
        / {target}
      </text>
    </svg>
  );
}

const monthKey = (iso: string) =>
  new Intl.DateTimeFormat('vi', { month: 'long', year: 'numeric' }).format(new Date(iso));

function Diary({ entries }: { entries: DiaryEntry[] }) {
  const groups = entries.reduce<Record<string, DiaryEntry[]>>((acc, e) => {
    (acc[monthKey(e.date)] ??= []).push(e);
    return acc;
  }, {});
  return (
    <div className="space-y-8">
      {Object.entries(groups).map(([month, items]) => (
        <section key={month}>
          <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-muted first-letter:uppercase">
            {month}
          </h3>
          <ol className="mt-3 space-y-1 border-l-2 border-line">
            {items.map((e) => (
              <li key={e.id} data-reveal className="relative flex items-center gap-4 py-2 pl-6">
                <span
                  aria-hidden
                  className="absolute -left-[7px] top-1/2 size-3 -translate-y-1/2 rounded-full bg-surface-2 ring-4 ring-background"
                />
                <span className="w-10 shrink-0 text-center">
                  <span className="block font-display text-xl font-bold leading-none">
                    {new Date(e.date).getDate()}
                  </span>
                </span>
                <Link to={`/tac-pham/${e.work.slug}`} className="w-9 shrink-0" tabIndex={-1}>
                  <Poster work={{ ...e.work, coverUrl: null }} showTitle={false} />
                </Link>
                <div className="min-w-0">
                  <p className="text-sm text-ink-muted">
                    {vi.profile.actions[e.action]}{' '}
                    {e.unitLabel && <span className="font-medium text-ink">{e.unitLabel}</span>}
                  </p>
                  <Link
                    to={`/tac-pham/${e.work.slug}`}
                    className="block truncate font-semibold hover:text-lantern"
                  >
                    {e.work.title}
                  </Link>
                </div>
                {e.rating && (
                  <RatingStars value={e.rating} className="ml-auto hidden sm:inline-flex" />
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const stats = useUserStats(!!user);
  const body = useRef<HTMLDivElement>(null);
  useScrollReveal(body, [stats.data]);
  if (!user) return null;
  const s = stats.data;

  return (
    <Page>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <UserAvatar name={user.displayName} src={user.avatarUrl} className="size-24 text-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-4xl font-semibold">{user.displayName}</h1>
          <p className="mt-1 text-ink-muted">{user.bio ?? vi.profile.noBio}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {vi.profile.joined(formatDate(user.createdAt))}
          </p>
        </div>
        <Button variant="outline" disabled>
          {vi.profile.editBio}
        </Button>
      </header>

      {stats.isError ? (
        <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
      ) : !s ? (
        <div className="mt-10 h-48 animate-pulse rounded-md bg-surface-2" />
      ) : (
        <div ref={body}>
          <div className="mt-10 flex items-center justify-between">
            <p className="inline-flex items-center gap-2 font-medium text-lantern">
              <Flame className="size-5" aria-hidden /> {vi.profile.streak(s.streakDays)}
            </p>
            <MockBadge />
          </div>
          <dl
            data-reveal
            className="mt-4 grid grid-cols-2 divide-line rounded-md border bg-surface md:grid-cols-4 md:divide-x [&>div:nth-child(-n+2)]:border-b md:[&>div:nth-child(-n+2)]:border-b-0"
          >
            {(
              [
                [vi.profile.stats.reviews, s.reviews],
                [vi.profile.stats.completed, s.completed],
                [vi.profile.stats.hours, s.hoursWatched],
                [vi.profile.stats.pages, s.pagesRead],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="p-5">
                <dt className="text-sm text-ink-muted">{label}</dt>
                <dd className="mt-1 font-display text-4xl font-semibold tabular-nums">
                  {formatNumber(value)}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 grid gap-10 lg:grid-cols-[320px_1fr]">
            <aside className="space-y-6">
              <section
                data-reveal
                className="flex items-center gap-5 rounded-md border bg-surface p-5"
              >
                <GoalRing done={s.yearlyGoal.done} target={s.yearlyGoal.target} />
                <div>
                  <h2 className="text-xl font-bold">{vi.profile.goal(s.yearlyGoal.year)}</h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {vi.profile.goalOf(s.yearlyGoal.done, s.yearlyGoal.target)}
                  </p>
                </div>
              </section>
              <section data-reveal className="rounded-md border bg-surface p-5">
                <h2 className="text-xl font-bold">{vi.profile.topGenres}</h2>
                <ul className="mt-4 space-y-3">
                  {s.topGenres.map((g) => (
                    <li key={g.name}>
                      <div className="flex justify-between text-sm">
                        <span>{g.name}</span>
                        <span className="tabular-nums text-ink-muted">{g.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-surface-2">
                        <div
                          data-fill
                          className="h-full rounded-full bg-jade"
                          style={{ width: `${(g.count / s.topGenres[0]!.count) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
            <section>
              <h2 className="text-2xl font-bold">{vi.profile.diary}</h2>
              <div className="mt-5">
                <Diary entries={s.diary} />
              </div>
            </section>
          </div>
        </div>
      )}
    </Page>
  );
}
