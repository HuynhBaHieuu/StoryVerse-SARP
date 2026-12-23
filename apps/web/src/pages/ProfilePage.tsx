import type { DiaryEntry, UserDto, UserStats } from '@storyverse/shared';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Camera, Clapperboard, Flame, MessageSquareText } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CONTAINER } from '@/components/layout/AppShell';
import { Bento, IconTile, SECTION, SectionHead, Words } from '@/components/layout/Sections';
import { Poster, PosterWall } from '@/components/domain/Poster';
import { RatingStars } from '@/components/domain/RatingStars';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { gsap, MOTION_OK, useAppear, useGSAP, useScrollReveal } from '@/lib/motion';
import { useUserStats } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** The yearly goal as a ring that draws itself to the share done when it scrolls in. */
function GoalRing({
  done,
  target,
  className,
}: {
  done: number;
  target: number;
  className?: string;
}) {
  const ring = useRef<SVGCircleElement>(null);
  const r = 52;
  const c = 2 * Math.PI * r;
  const share = Math.min(1, done / target);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.from(ring.current, {
        attr: { 'stroke-dasharray': `0 ${c}` },
        duration: 1.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: ring.current, start: 'top 88%', once: true },
      });
    });
    return () => mm.revert();
  });
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={vi.profile.goalOf(done, target)}
    >
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
      <circle
        ref={ring}
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${c * share} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text
        x="60"
        y="62"
        textAnchor="middle"
        className="fill-ink text-[30px] font-bold tracking-[-0.04em]"
      >
        {done}
      </text>
      <text x="60" y="80" textAnchor="middle" className="fill-ink-muted text-[10px] font-bold">
        / {target}
      </text>
    </svg>
  );
}

/** Draper's Studio hero: the member's name, a two-tone line about them, their recent works. */
const MAX_AVATAR = 5 * 1024 * 1024;

/** The avatar doubles as the upload button; the API stores the image on Cloudinary. */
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
        'group absolute bottom-5 left-5 cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-ink',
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
          'size-20 text-2xl ring-4 ring-black transition-opacity tablet:size-28 tablet:text-3xl',
          busy ? 'animate-pulse opacity-60' : 'group-hover:opacity-80',
        )}
      />
      <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-ink text-background ring-4 ring-black">
        <Camera className="size-4" aria-hidden />
      </span>
    </label>
  );
}

function Hero({ user, stats }: { user: UserDto; stats?: UserStats }) {
  const root = useRef<HTMLElement>(null);
  useAppear(root);
  const works = [...new Map(stats?.diary.map((e) => [e.work.slug, e.work])).values()];
  return (
    <section
      ref={root}
      className={cn(
        CONTAINER,
        'flex flex-col gap-10 py-[60px] tablet:gap-20 tablet:py-20 desktop:py-[150px]',
      )}
    >
      <h1 className="type-h1">
        <Words text={user.displayName} mode="appear" />
      </h1>
      <div className="flex flex-col gap-10 desktop:flex-row desktop:justify-between">
        <div className="contents desktop:flex desktop:w-[476px] desktop:flex-col desktop:justify-between">
          <div data-appear className="flex flex-col items-start gap-6">
            <p className="type-title text-ink-muted">
              {vi.profile.joined(formatDate(user.createdAt))}.{' '}
              <span className="text-ink">{user.bio ?? vi.profile.noBio}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" size="lg" disabled>
                {vi.profile.editBio}
              </Button>
              <MockBadge />
            </div>
          </div>
          <div
            data-appear
            className="order-last flex min-h-[89px] items-center gap-4 border-t border-line pt-8 desktop:order-none"
          >
            {stats && (
              <>
                <IconTile icon={Flame} tone={4} className="size-14" />
                <p className="type-title">{vi.profile.streak(stats.streakDays)}</p>
              </>
            )}
          </div>
        </div>
        <div
          data-appear="media"
          className="relative aspect-[3/2] overflow-hidden bg-black desktop:w-[816px] desktop:shrink-0"
        >
          {works.length > 0 && <PosterWall works={works} />}
          <AvatarUpload user={user} />
        </div>
      </div>
    </section>
  );
}

function Numbers({ stats: s }: { stats: UserStats }) {
  const root = useRef<HTMLElement>(null);
  useScrollReveal(root);
  return (
    <section ref={root} aria-labelledby="numbers-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION, 'flex flex-col gap-10 tablet:gap-20')}>
        <SectionHead
          id="numbers-title"
          title={vi.profile.numbersTitle}
          lead={vi.profile.numbersLead}
        />
        <Bento
          visual={
            <GoalRing
              done={s.yearlyGoal.done}
              target={s.yearlyGoal.target}
              className="size-40 tablet:size-[280px]"
            />
          }
          lead={{ value: s.completed, label: vi.profile.stats.completed }}
          tiles={[
            { icon: MessageSquareText, tone: 3, value: s.reviews, label: vi.profile.stats.reviews },
            { icon: Clapperboard, tone: 0, value: s.hoursWatched, label: vi.profile.stats.hours },
            { icon: BookOpen, tone: 2, value: s.pagesRead, label: vi.profile.stats.pages },
          ]}
        />
      </div>
    </section>
  );
}

const monthKey = (iso: string) =>
  new Intl.DateTimeFormat('vi', { month: 'long', year: 'numeric' }).format(new Date(iso));

/** Diary grouped by month: hairline rows with the day, a small poster, what happened and the work. */
function Diary({ entries }: { entries: DiaryEntry[] }) {
  const groups = entries.reduce<Record<string, DiaryEntry[]>>((acc, e) => {
    (acc[monthKey(e.date)] ??= []).push(e);
    return acc;
  }, {});
  return (
    <div className="flex flex-col gap-12">
      {Object.entries(groups).map(([month, items]) => (
        <section key={month} aria-label={month}>
          <h3 className="type-body pb-4 text-ink-muted first-letter:uppercase">{month}</h3>
          <ol className="border-b border-line">
            {items.map((e) => (
              <li
                key={e.id}
                data-reveal
                className="grid grid-cols-[40px_40px_minmax(0,1fr)] items-center gap-4 border-t border-line py-4 tablet:grid-cols-[56px_48px_minmax(0,1fr)_auto] tablet:gap-6"
              >
                <span className="type-title tabular-nums">
                  {String(new Date(e.date).getDate()).padStart(2, '0')}
                </span>
                <Link to={`/tac-pham/${e.work.slug}`} tabIndex={-1} aria-hidden>
                  <Poster work={e.work} showTitle={false} />
                </Link>
                <div className="min-w-0">
                  <p className="type-body text-ink-muted">
                    {vi.profile.actions[e.action]}{' '}
                    {e.unitLabel && <span className="text-ink">{e.unitLabel}</span>}
                  </p>
                  <Link
                    to={`/tac-pham/${e.work.slug}`}
                    className="type-title block truncate transition-colors duration-200 hover:text-ink-muted"
                  >
                    {e.work.title}
                  </Link>
                </div>
                {e.rating ? (
                  <RatingStars value={e.rating} className="hidden tablet:inline-flex" />
                ) : (
                  <span className="hidden tablet:block" />
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Top genres in a sticky column (bars fill as they scroll in) beside the diary. */
function Journal({ stats: s }: { stats: UserStats }) {
  const root = useRef<HTMLElement>(null);
  useScrollReveal(root);
  const most = s.topGenres[0]?.count ?? 1;
  return (
    <section ref={root} aria-labelledby="diary-title" className="border-t border-line">
      <div
        className={cn(
          CONTAINER,
          SECTION,
          'grid gap-x-16 gap-y-[60px] desktop:grid-cols-[432px_minmax(0,1fr)]',
        )}
      >
        <aside className="flex flex-col gap-8 desktop:sticky desktop:top-10 desktop:self-start">
          <h2 className="type-h2">
            <Words text={vi.profile.topGenres} mode="reveal" />
          </h2>
          <ul className="border-b border-line">
            {s.topGenres.map((g) => (
              <li
                key={g.name}
                data-reveal
                className="flex flex-col gap-4 border-t border-line py-5"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="type-title">{g.name}</span>
                  <span className="type-body tabular-nums text-ink-muted">{g.count}</span>
                </div>
                <div className="relative h-[1.5px] bg-line">
                  <div
                    data-fill
                    className="absolute inset-y-0 left-0 bg-ink"
                    style={{ width: `${(g.count / most) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </aside>
        <div className="flex flex-col gap-10">
          <h2 id="diary-title" className="type-h2">
            <Words text={vi.profile.diary} mode="reveal" />
          </h2>
          <Diary entries={s.diary} />
        </div>
      </div>
    </section>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const stats = useUserStats(!!user);
  if (!user) return null;
  const s = stats.data;

  return (
    <div>
      <Hero user={user} stats={s} />
      {stats.isError ? (
        <div className={cn(CONTAINER, 'pb-[60px]')}>
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        </div>
      ) : !s ? (
        <div className={CONTAINER}>
          <div className="h-[560px] animate-pulse bg-surface-2" />
        </div>
      ) : (
        <>
          <Numbers stats={s} />
          <Journal stats={s} />
        </>
      )}
    </div>
  );
}
