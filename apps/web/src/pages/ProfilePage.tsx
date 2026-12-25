import type { DiaryEntry, UserDto, UserStats } from '@storyverse/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Camera,
  Clapperboard,
  Flame,
  Heart,
  MessageSquareText,
  Settings,
  Trophy,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Poster } from '@/components/domain/Poster';
import { RatingStars } from '@/components/domain/RatingStars';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { PosterCard } from '@/components/media/Cards';
import { Button } from '@/components/ui/button';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber } from '@/lib/format';
import { useLocalSet } from '@/lib/local';
import { MODE_TYPES, useMode } from '@/lib/mode';
import { useCatalog, useUserStats } from '@/lib/queries';
import { cn } from '@/lib/utils';

const TABS = ['tong-quan', 'nhat-ky', 'thong-ke'] as const;
type Tab = (typeof TABS)[number];
const MAX_AVATAR = 5 * 1024 * 1024;

/** The avatar doubles as the upload button; the API stores the image. */
function AvatarUpload({ user }: { user: UserDto }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_AVATAR) return void toast.error(vi.profile.avatarTooBig);
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      qc.setQueryData(['me'], await api.post<UserDto>('/me/avatar', form));
      toast.success(vi.profile.avatarDone);
    } catch {
      toast.error(vi.profile.avatarFailed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <label
      title={vi.profile.avatarChange}
      className={cn(
        'group relative block w-fit shrink-0 cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-lantern',
        busy && 'pointer-events-none',
      )}
    >
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={pick}
        disabled={busy}
        aria-label={vi.profile.avatarChange}
      />
      <UserAvatar
        name={user.displayName}
        src={user.avatarUrl}
        className={cn(
          'size-24 text-3xl ring-4 ring-[#111110] transition-opacity tablet:size-32 tablet:text-4xl',
          busy ? 'animate-pulse opacity-60' : 'group-hover:opacity-80',
        )}
      />
      <span className="absolute bottom-0 right-0 grid size-9 place-items-center rounded-full bg-lantern text-[#060606] ring-4 ring-[#111110]">
        <Camera className="size-4" aria-hidden />
      </span>
    </label>
  );
}

function GoalRing({ done, target }: { done: number; target: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const share = Math.min(1, done / target);
  return (
    <svg
      viewBox="0 0 120 120"
      className="size-36"
      role="img"
      aria-label={t.profile.goalOf(done, target)}
    >
      <defs>
        <linearGradient id="goal-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--lantern-soft)" />
          <stop offset="1" stopColor="var(--mode)" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.09)" strokeWidth="8" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="url(#goal-g)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${c * share} ${c}`}
        transform="rotate(-90 60 60)"
        className="animate-[ring-draw_1.4s_var(--ease-out)_both]"
        style={{ ['--ring' as string]: c }}
      />
      <text
        x="60"
        y="62"
        textAnchor="middle"
        className="fill-ink font-display text-[30px] font-bold"
      >
        {done}
      </text>
      <text x="60" y="80" textAnchor="middle" className="fill-ink-muted text-[11px] font-medium">
        / {target}
      </text>
    </svg>
  );
}

function DiaryRow({ e }: { e: DiaryEntry }) {
  return (
    <li className="flex items-center gap-4 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]">
      <span className="w-9 shrink-0 text-center font-display text-lg font-semibold tabular-nums text-ink-muted">
        {String(new Date(e.date).getDate()).padStart(2, '0')}
      </span>
      <Link to={`/tac-pham/${e.work.slug}`} tabIndex={-1} aria-hidden className="w-11 shrink-0">
        <Poster work={e.work} showTitle={false} className="w-full rounded-md" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          to={`/tac-pham/${e.work.slug}`}
          className="t-card block truncate rounded hover:text-lantern-soft"
        >
          {e.work.title}
        </Link>
        <p className="truncate text-[13px] text-ink-muted">
          {vi.profile.actions[e.action]}{' '}
          {e.unitLabel && <span className="text-lantern-soft">{e.unitLabel}</span>}
        </p>
      </div>
      {e.rating ? <RatingStars value={e.rating} className="hidden sm:inline-flex" /> : null}
    </li>
  );
}

const monthKey = (iso: string) =>
  new Intl.DateTimeFormat('vi', { month: 'long', year: 'numeric' }).format(new Date(iso));

function Diary({ entries }: { entries: DiaryEntry[] }) {
  if (!entries.length) return <p className="panel t-meta p-6">{t.profile.diaryEmpty}</p>;
  const groups = entries.reduce<Record<string, DiaryEntry[]>>((acc, e) => {
    (acc[monthKey(e.date)] ??= []).push(e);
    return acc;
  }, {});
  return (
    <div className="space-y-5">
      {Object.entries(groups).map(([month, items]) => (
        <section key={month} aria-label={month} className="panel p-3">
          <h3 className="t-caption px-2 pb-1 pt-2">{month}</h3>
          <ol>
            {items.map((e) => (
              <DiaryRow key={e.id} e={e} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Stats({ s }: { s: UserStats }) {
  const most = s.topGenres[0]?.count ?? 1;
  const tiles = [
    { icon: Trophy, value: s.completed, label: t.profile.numbers.completed },
    { icon: MessageSquareText, value: s.reviews, label: t.profile.numbers.reviews },
    { icon: Clapperboard, value: s.hoursWatched, label: t.profile.numbers.hours },
    { icon: BookOpen, value: s.pagesRead, label: t.profile.numbers.pages },
  ];
  return (
    <div className="space-y-5">
      <ul className="grid grid-cols-2 gap-3 desktop:grid-cols-4">
        {tiles.map(({ icon: Icon, value, label }, i) => (
          <li
            key={label}
            className="panel animate-[rise_.45s_var(--ease-out)_both] p-5"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <Icon className="size-5 text-mode" aria-hidden />
            <p className="mt-3 font-display text-3xl font-bold tabular-nums">
              {formatNumber(value)}
            </p>
            <p className="t-meta mt-0.5">{label}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-5 desktop:grid-cols-[340px_minmax(0,1fr)]">
        <section className="panel flex flex-col items-center gap-3 p-6 text-center">
          <h2 className="t-caption">{t.profile.goal(s.yearlyGoal.year)}</h2>
          <GoalRing done={s.yearlyGoal.done} target={s.yearlyGoal.target} />
          <p className="inline-flex items-center gap-2 text-sm font-medium">
            <Flame className="size-4 text-gold" aria-hidden /> {t.profile.streak(s.streakDays)}
          </p>
        </section>
        <section className="panel p-6">
          <h2 className="t-caption">{t.profile.genres}</h2>
          <ul className="mt-4 space-y-4">
            {s.topGenres.map((g, i) => (
              <li key={g.name}>
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="font-medium">{g.name}</span>
                  <span className="tabular-nums text-ink-muted">{g.count}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full origin-left rounded-full bg-linear-to-r from-lantern-soft to-mode animate-[bar-fill_1s_var(--ease-out)_both]"
                    style={{ width: `${(g.count / most) * 100}%`, animationDelay: `${i * 80}ms` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Favorites() {
  const { mode } = useMode();
  const fav = useLocalSet('sv-favorites');
  const catalog = useCatalog('popular');
  const works = (catalog.data ?? []).filter(
    (w) => fav.has(w.id) && MODE_TYPES[mode].includes(w.type),
  );
  return (
    <section aria-labelledby="fav-title">
      <h2 id="fav-title" className="t-section flex items-center gap-2">
        <Heart className="size-5 text-cinnabar" aria-hidden /> {t.profile.favorites}
      </h2>
      {works.length ? (
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 desktop:grid-cols-5">
          {works.slice(0, 5).map((w) => (
            <li key={w.id}>
              <PosterCard work={w} sizes="grid" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="panel t-meta mt-4 p-5">{t.profile.favEmpty}</p>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const { mode } = useMode();
  const [params, setParams] = useSearchParams();
  const stats = useUserStats(!!user);
  const follows = useQuery({
    queryKey: ['follow-counts', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [a, b] = await Promise.all([
        api.get<{ meta: { total: number } }>(`/users/${user!.id}/followers?pageSize=1`),
        api.get<{ meta: { total: number } }>(`/users/${user!.id}/following?pageSize=1`),
      ]);
      return { followers: a.meta.total, following: b.meta.total };
    },
  });
  if (!user) return null;
  const raw = params.get('tab');
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? '') ? (raw as Tab) : 'tong-quan';
  const s = stats.data;
  const label = (k: Tab) =>
    k === 'tong-quan'
      ? t.profile.tabs.overview
      : k === 'nhat-ky'
        ? t.profile.tabs.diary[mode]
        : t.profile.tabs.stats;

  return (
    <div className="gutter pt-6 tablet:pt-10">
      <header className="panel relative overflow-hidden">
        <div
          aria-hidden
          className="h-28 bg-linear-to-r from-lantern/40 via-mode/30 to-transparent tablet:h-36"
        />
        <div className="flex flex-col gap-5 px-5 pb-6 tablet:flex-row tablet:items-end tablet:gap-7 tablet:px-8">
          <div className="-mt-12 tablet:-mt-16">
            <AvatarUpload user={user} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="t-page truncate">{user.displayName}</h1>
            <p className="mt-1 text-sm text-ink-muted">
              {t.profile.joined(formatDate(user.createdAt))} · {user.bio ?? t.profile.noBio}
            </p>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {(
                [
                  [t.profile.followers, follows.data?.followers],
                  [t.profile.following, follows.data?.following],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-1.5">
                  <dd className="font-display text-lg font-bold tabular-nums">{v ?? '–'}</dd>
                  <dt className="text-ink-muted">{k}</dt>
                </div>
              ))}
            </dl>
          </div>
          <Button asChild variant="outline">
            <Link to="/cai-dat">
              <Settings /> {t.profile.settings}
            </Link>
          </Button>
        </div>
      </header>

      <div
        role="tablist"
        aria-label={t.profile.tabsLabel}
        className="scrollbar-none mt-6 flex gap-2 overflow-x-auto"
      >
        {TABS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setParams(k === 'tong-quan' ? {} : { tab: k }, { replace: true })}
            className={cn(
              'h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors',
              tab === k
                ? 'border-transparent bg-ink text-[#111110]'
                : 'border-line-strong bg-[#171815]/85 text-ink-muted hover:text-ink',
            )}
          >
            {label(k)}
          </button>
        ))}
      </div>

      <div key={tab} className="mt-6 animate-[rise_.35s_var(--ease-out)]">
        {stats.isError ? (
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        ) : !s ? (
          <div className="skeleton h-80 rounded-2xl" />
        ) : tab === 'thong-ke' ? (
          <Stats s={s} />
        ) : tab === 'nhat-ky' ? (
          <div className="mx-auto max-w-[820px]">
            <Diary entries={s.diary} />
          </div>
        ) : (
          <div className="grid gap-8 desktop:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-8">
              <Favorites />
              <section aria-labelledby="recent-title">
                <div className="flex items-end justify-between gap-4">
                  <h2 id="recent-title" className="t-section">
                    {t.profile.recent}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setParams({ tab: 'nhat-ky' }, { replace: true })}
                    className="rounded text-sm font-medium text-lantern-soft hover:underline"
                  >
                    {t.profile.allDiary}
                  </button>
                </div>
                <ol className="panel mt-4 p-2">
                  {s.diary.slice(0, 5).map((e) => (
                    <DiaryRow key={e.id} e={e} />
                  ))}
                </ol>
              </section>
            </div>
            <aside className="space-y-5">
              <section className="panel flex flex-col items-center gap-3 p-6 text-center">
                <h2 className="t-caption">{t.profile.goal(s.yearlyGoal.year)}</h2>
                <GoalRing done={s.yearlyGoal.done} target={s.yearlyGoal.target} />
                <p className="inline-flex items-center gap-2 text-sm font-medium">
                  <Flame className="size-4 text-gold" aria-hidden />{' '}
                  {t.profile.streak(s.streakDays)}
                </p>
              </section>
            </aside>
          </div>
        )}
        <p className="t-meta mt-6 flex flex-wrap items-center gap-2">
          <MockBadge /> {t.profile.statsNote}
        </p>
      </div>
    </div>
  );
}
