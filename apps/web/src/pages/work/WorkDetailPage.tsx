import { PROGRESS_STATUSES, type ProgressStatus, type WorkDetail } from '@storyverse/shared';
import {
  Bot,
  Check,
  ChevronDown,
  Copy,
  FileQuestion,
  Flag,
  Heart,
  ListChecks,
  MoreHorizontal,
  Play,
  Plus,
  Share2,
  Star,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Poster, WorkBackdrop } from '@/components/domain/Poster';
import { ProgressTracker } from '@/components/domain/ProgressTracker';
import { ReviewCard } from '@/components/domain/ReviewCard';
import { EmptyState, ErrorState, MockBadge } from '@/components/domain/States';
import { PosterCard, PosterCardSkeleton, Rail } from '@/components/media/Cards';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLocalSet } from '@/lib/local';
import { modeOf, useMode, type Mode } from '@/lib/mode';
import { useAdaptationMap, useCatalog, useReviews, useSetProgress, useWork } from '@/lib/queries';
import { formatOf } from '@/lib/formats';
import { cn } from '@/lib/utils';
import { AdaptationTab } from './AdaptationTab';
import { AssistantTab } from './AssistantTab';
import { DiscussionsTab } from './DiscussionsTab';
import { ReviewsTab } from './ReviewsTab';
import { WikiTab } from './WikiTab';

const TAB_KEYS = ['tong-quan', 'tap', 'danh-gia', 'thao-luan', 'chuyen-the', 'wiki'] as const;
type TabKey = (typeof TAB_KEYS)[number];
const tabLabel = (k: TabKey, mode: Mode) =>
  ({
    'tong-quan': t.work.tabs.overview,
    tap: t.work.tabs.units[mode],
    'danh-gia': t.work.tabs.reviews,
    'thao-luan': t.work.tabs.discussions,
    'chuyen-the': t.work.tabs.adaptations,
    wiki: t.work.tabs.wiki,
  })[k];

/* ---------- quick actions ---------- */

function StatusMenu({ work }: { work: WorkDetail }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const set = useSetProgress(work.slug, work.id);
  const status = work.myProgress?.status;
  const pick = (s: ProgressStatus) =>
    set.mutate(
      { status: s },
      {
        onSuccess: () => toast.success(t.work.statusSaved(vi.status[s])),
        onError: () => toast.error(t.work.statusFailed),
      },
    );
  if (!user) {
    return (
      <Button
        size="lg"
        onClick={() => navigate('/dang-nhap', { state: { from: location.pathname } })}
      >
        <Plus /> {t.work.actions.add}
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="lg"
          variant={status ? 'secondary' : 'default'}
          disabled={set.isPending}
          className="group/s"
        >
          {status ? <Check className="text-jade" /> : <Plus />}
          {status ? vi.status[status] : t.work.actions.add}
          <ChevronDown className="opacity-70 transition-transform duration-200 group-data-[state=open]/s:rotate-180" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-xs font-medium text-ink-faint">
          {t.work.statusHint}
        </DropdownMenuLabel>
        {PROGRESS_STATUSES.map((s) => (
          <DropdownMenuItem key={s} onSelect={() => pick(s)}>
            <span className={cn('grid size-4 place-items-center', s !== status && 'opacity-0')}>
              <Check className="size-4 text-jade" />
            </span>
            {vi.status[s]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ShareDialog({
  work,
  open,
  onOpenChange,
}: {
  work: WorkDetail;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const url = `${location.origin}/tac-pham/${work.slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t.work.copied);
    } catch {
      toast.error(vi.errors.generic);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.work.shareTitle}</DialogTitle>
          <DialogDescription>{t.work.shareLead}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={t.work.copy}
          />
          <Button onClick={copy} className="h-11 shrink-0">
            <Copy /> <span className="max-sm:sr-only">{t.work.copy}</span>
          </Button>
        </div>
        {typeof navigator.share === 'function' && (
          <Button
            variant="outline"
            onClick={() => navigator.share({ title: work.title, url }).catch(() => undefined)}
          >
            <Share2 /> {t.work.shareNative}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Report form. There is no reports endpoint yet, so sending says so instead of pretending. */
function ReportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [reason, setReason] = useState(0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            {t.work.reportTitle}
            <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[11px] font-normal text-ink-muted">
              {t.common.awaitingBackend}
            </span>
          </DialogTitle>
          <DialogDescription>{t.work.reportLead}</DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{t.work.reportReason}</legend>
          {t.work.reportReasons.map((r, i) => (
            <label
              key={r}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors',
                reason === i
                  ? 'border-lantern/60 bg-lantern/10'
                  : 'border-line hover:border-line-strong',
              )}
            >
              <input
                type="radio"
                name="reason"
                checked={reason === i}
                onChange={() => setReason(i)}
                className="accent-[#8b5cf6]"
              />
              {r}
            </label>
          ))}
        </fieldset>
        <label className="block space-y-2 text-sm font-medium">
          {t.work.reportDetail}
          <Textarea rows={3} />
        </label>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
          <Button onClick={() => toast.info(t.work.reportPending)}>{t.work.reportSend}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssistantDrawer({
  work,
  open,
  onOpenChange,
}: {
  work: WorkDetail;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l p-0 sm:max-w-[440px]"
      >
        <SheetDescription className="sr-only">{vi.assistant.subtitle}</SheetDescription>
        <AssistantTab
          work={work}
          heading={<SheetTitle className="t-card text-base">{vi.assistant.title}</SheetTitle>}
        />
        <p className="border-t border-line px-5 py-2.5 text-xs text-ink-faint">
          {t.work.assistantNote}
        </p>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- hero ---------- */

function Hero({
  work,
  onTab,
  onAssistant,
}: {
  work: WorkDetail;
  onTab: (k: TabKey) => void;
  onAssistant: () => void;
}) {
  const mode = modeOf(work.type);
  const fav = useLocalSet('sv-favorites');
  const [share, setShare] = useState(false);
  const [report, setReport] = useState(false);
  const isFav = fav.has(work.id);
  const toggleFav = () => {
    fav.toggle(work.id);
    toast(isFav ? t.card.unfavorited : t.card.favorited);
  };
  const round = 'rounded-full backdrop-blur-md';

  return (
    <section className="relative -mt-16 overflow-hidden pt-16">
      <div
        aria-hidden
        className="absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_62%,transparent_99%)]"
      >
        <div className="absolute inset-0 bg-[#090811]" />
        <div className="absolute inset-0 mask-hero opacity-90">
          {work.backdropUrl || !work.coverUrl ? (
            <WorkBackdrop work={work} className="animate-[kenburns_14s_ease-out_both]" />
          ) : (
            // Cover only: a wash of its colours, since the cover itself already stands beside the title.
            <img
              src={work.coverUrl}
              alt=""
              className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-3xl saturate-150"
            />
          )}
        </div>
        <div className="absolute inset-0 bg-linear-to-r from-[#090811]/90 via-[#090811]/55 to-[#090811]/10" />
      </div>
      <div className="gutter relative grid gap-8 pb-10 pt-10 tablet:grid-cols-[auto_1fr] tablet:items-end tablet:gap-10 tablet:pt-[min(18svh,170px)]">
        <div className="hidden w-[200px] shrink-0 animate-[hero-in_.7s_var(--ease-out)_both] tablet:block desktop:w-[240px]">
          <Poster
            work={work}
            className="w-full rounded-2xl shadow-[0_30px_70px_-24px_rgb(0_0_0/0.95),0_0_0_1px_rgb(214_200_255/0.16)]"
          />
        </div>
        <div className="stagger min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-lantern-soft">
            <span className="rounded-md bg-white/[0.12] px-2 py-0.5 text-xs font-semibold text-ink backdrop-blur-md">
              {formatOf(work)}
            </span>
            {work.releaseYear && <span>{work.releaseYear}</span>}
            {work.units.length > 0 && (
              <>
                <span className="text-ink-faint">·</span>
                <span>{vi.unitCount(work.units.length, work.type)}</span>
              </>
            )}
          </p>
          <h1 className="t-display mt-3 [text-shadow:0_2px_30px_rgb(9_8_17/0.6)]">{work.title}</h1>
          {work.originalTitle && (
            <p className="mt-1.5 text-ink-muted">
              {t.work.original}: {work.originalTitle}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={() => onTab('danh-gia')}
              className="flex items-center gap-3 rounded-xl text-left outline-offset-4"
            >
              <span className="grid size-12 place-items-center rounded-xl bg-gold/15 text-gold">
                <Star className="size-6 fill-current" aria-hidden />
              </span>
              <span>
                <span className="block font-display text-2xl font-bold leading-none tabular-nums">
                  {work.ratingAvg === null ? '–' : work.ratingAvg.toFixed(1)}
                  <span className="text-sm font-medium text-ink-faint">/10</span>
                </span>
                <span className="mt-1 block text-xs text-ink-muted">
                  {work.ratingAvg === null ? t.work.noScore : t.work.scoreFrom(work.reviewCount)}
                </span>
              </span>
            </button>
            {work.genres.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {work.genres.map((g) => (
                  <li key={g.id}>
                    <span className="flex h-8 items-center rounded-full border border-line-strong bg-white/[0.04] px-3 text-[13px] font-medium backdrop-blur-md">
                      {g.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <StatusMenu work={work} />
            {mode === 'movie' && (
              <Button asChild size="lg" variant="outline" className="backdrop-blur-md">
                <Link to={`/xem/${work.slug}`}>
                  <Play /> {t.work.watch}
                </Link>
              </Button>
            )}
            <Button
              size="lg"
              variant="outline"
              className="backdrop-blur-md"
              onClick={() => onTab('tap')}
            >
              <ListChecks /> <span className="max-sm:sr-only">{t.work.actions.progress}</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="backdrop-blur-md"
              onClick={onAssistant}
              data-testid="open-assistant"
            >
              <Bot /> <span className="max-desktop:sr-only">{t.work.actions.assistant}</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className={cn(round, 'size-12', isFav && 'border-cinnabar/60 text-cinnabar')}
              onClick={toggleFav}
              aria-pressed={isFav}
              aria-label={isFav ? t.card.unfavorite : t.card.favorite}
              title={t.work.favoriteNote}
            >
              <Heart
                key={String(isFav)}
                className={cn('animate-[pop_.36s_var(--ease-spring)]', isFav && 'fill-current')}
              />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className={cn(round, 'size-12')}
                  aria-label={t.work.actions.more}
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onSelect={() => onTab('danh-gia')}>
                  <Star /> {t.work.actions.rate}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setShare(true)}>
                  <Share2 /> {t.work.actions.share}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setReport(true)}>
                  <Flag /> {t.work.actions.report}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
      <ShareDialog work={work} open={share} onOpenChange={setShare} />
      <ReportDialog open={report} onOpenChange={setReport} />
    </section>
  );
}

/* ---------- tabs ---------- */

function TabBar({ tab, onTab, mode }: { tab: TabKey; onTab: (k: TabKey) => void; mode: Mode }) {
  const list = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState({ x: 0, w: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (el) setBar({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [tab, mode]);
  const move = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const next = TAB_KEYS[(TAB_KEYS.indexOf(tab) + d + TAB_KEYS.length) % TAB_KEYS.length]!;
    onTab(next);
    list.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };
  return (
    <div className="sticky top-16 z-30 border-b border-line bg-[#0c0a17]/75 backdrop-blur-xl">
      <div
        ref={list}
        role="tablist"
        aria-label={t.work.tabsLabel}
        onKeyDown={move}
        className="gutter scrollbar-none relative flex gap-1 overflow-x-auto"
      >
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            data-tab={k}
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls="work-panel"
            tabIndex={tab === k ? 0 : -1}
            onClick={() => onTab(k)}
            className={cn(
              'h-12 shrink-0 whitespace-nowrap rounded-md px-3.5 text-sm font-medium transition-colors duration-200 -outline-offset-2',
              tab === k ? 'text-ink' : 'text-ink-muted hover:text-ink',
            )}
          >
            {tabLabel(k, mode)}
          </button>
        ))}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-linear-to-r from-lantern-soft to-mode transition-[transform,width] duration-[350ms] ease-(--ease-out)"
          style={{ width: bar.w - 28, transform: `translateX(${bar.x + 14}px)` }}
        />
      </div>
    </div>
  );
}

function Overview({ work, onTab }: { work: WorkDetail; onTab: (k: TabKey) => void }) {
  const reviews = useReviews(work.id);
  const map = useAdaptationMap(work.slug);
  const top = reviews.data?.items.slice(0, 2) ?? [];
  const facts: [string, string][] = [
    [t.work.type, formatOf(work)],
    [t.work.year, work.releaseYear ? String(work.releaseYear) : '–'],
    [t.work.length, vi.unitCount(work.units.length, work.type)],
    [t.work.genres, work.genres.map((g) => g.name).join(', ') || '–'],
  ];
  return (
    <div className="grid gap-8 desktop:grid-cols-[minmax(0,1fr)_340px] desktop:gap-12">
      <div className="min-w-0 space-y-8">
        <section aria-labelledby="about-title">
          <h2 id="about-title" className="t-section">
            {t.work.about}
          </h2>
          <p className="mt-3 max-w-[72ch] text-base leading-[1.75] text-ink-muted text-pretty">
            {work.description}
          </p>
        </section>
        <ProgressTracker work={work} />
        {top.length > 0 && (
          <section aria-labelledby="hl-title" className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <h2 id="hl-title" className="t-section">
                {t.work.highlights}
              </h2>
              <button
                type="button"
                onClick={() => onTab('danh-gia')}
                className="rounded-md text-sm font-medium text-lantern-soft hover:underline"
              >
                {t.work.allReviews(reviews.data!.meta.total)}
              </button>
            </div>
            {top.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </section>
        )}
      </div>
      <aside className="space-y-5">
        <section className="panel p-5" aria-labelledby="facts-title">
          <h2 id="facts-title" className="t-caption">
            {t.work.facts}
          </h2>
          <dl className="mt-3 divide-y divide-line">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-2.5 text-sm">
                <dt className="shrink-0 text-ink-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        {map.data && (
          <section className="panel p-5">
            <p className="t-caption flex items-center gap-2">
              {t.work.tabs.adaptations} <MockBadge />
            </p>
            <p className="t-card mt-2">{t.work.adaptTeaser}</p>
            <ul className="mt-3 flex gap-2">
              {map.data.tracks.slice(0, 4).map((tr) => (
                <li key={tr.work.slug} className="w-14">
                  <Link
                    to={`/tac-pham/${tr.work.slug}`}
                    title={tr.work.title}
                    className="block rounded-lg"
                  >
                    <Poster
                      work={tr.work}
                      showTitle={false}
                      className="w-full rounded-lg transition-transform duration-200 hover:-translate-y-1"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <Button variant="outline" className="mt-4 w-full" onClick={() => onTab('chuyen-the')}>
              {t.work.adaptOpen}
            </Button>
          </section>
        )}
      </aside>
    </div>
  );
}

/** Episode / chapter list, grouped by season or volume; choosing one sets the viewer's milestone. */
function Units({ work, mode }: { work: WorkDetail; mode: Mode }) {
  const { user } = useAuth();
  const set = useSetProgress(work.slug, work.id);
  const current = work.myProgress?.currentOrderIndex ?? 0;
  const groups = new Map<string, WorkDetail['units']>();
  for (const u of work.units) {
    const key = u.season
      ? t.work.season(u.season)
      : u.volume
        ? t.work.volume(u.volume)
        : t.work.allUnits;
    groups.set(key, [...(groups.get(key) ?? []), u]);
  }
  const names = [...groups.keys()];
  const [group, setGroup] = useState(names[0] ?? '');
  useEffect(() => {
    const at = names.find((n) => groups.get(n)!.some((u) => u.orderIndex === Math.max(1, current)));
    setGroup(at ?? names[0] ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.id]);
  if (!work.units.length) return <p className="panel t-meta p-6">{t.work.unitsEmpty}</p>;
  const jump = (orderIndex: number, label: string) =>
    set.mutate(
      { currentOrderIndex: orderIndex },
      {
        onSuccess: () => toast.success(vi.progress.updated(label)),
        onError: () => toast.error(vi.errors.generic),
      },
    );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="t-section">{t.work.unitsTitle[mode]}</h2>
          <p className="t-meta mt-0.5">{user ? t.work.unitsHint : t.work.unitsLogin}</p>
        </div>
        <p className="font-display text-lg font-semibold tabular-nums text-ink-muted">
          {vi.progress.of(current, work.units.length)}
        </p>
      </div>
      {names.length > 1 && (
        <div className="scrollbar-none flex gap-2 overflow-x-auto">
          {names.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={group === n}
              onClick={() => setGroup(n)}
              className={cn(
                'h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors',
                group === n
                  ? 'border-mode/60 bg-mode-soft text-ink'
                  : 'border-line text-ink-muted hover:text-ink',
              )}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <ol key={group} className="grid gap-2 sm:grid-cols-2 desktop:grid-cols-3">
        {(groups.get(group) ?? []).map((u, i) => {
          const done =
            u.orderIndex < current ||
            (u.orderIndex === current && work.myProgress?.status === 'COMPLETED');
          const here = u.orderIndex === current && !done;
          return (
            <li
              key={u.id}
              className="animate-[rise_.35s_var(--ease-out)_both]"
              style={{ animationDelay: `${Math.min(i, 12) * 18}ms` }}
            >
              <button
                type="button"
                disabled={!user || set.isPending}
                onClick={() => jump(u.orderIndex, u.label)}
                aria-label={t.work.unitSet(u.label)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors duration-200 enabled:hover:border-mode/60 enabled:hover:bg-white/[0.05]',
                  here ? 'border-lantern/60 bg-lantern/10' : 'border-line bg-white/[0.025]',
                )}
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums',
                    done
                      ? 'bg-mode/25 text-ink'
                      : here
                        ? 'bg-lantern-soft text-[#1a1033]'
                        : 'bg-white/[0.07] text-ink-muted',
                  )}
                >
                  {done ? <Check className="size-4" aria-hidden /> : u.orderIndex}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn('block truncate text-sm font-medium', done && 'text-ink-muted')}
                  >
                    {u.label}
                  </span>
                  {(done || here) && (
                    <span
                      className={cn('block text-xs', here ? 'text-lantern-soft' : 'text-ink-faint')}
                    >
                      {here ? t.work.unitCurrent : t.work.unitDone}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function MoreWorks({ work }: { work: WorkDetail }) {
  const catalog = useCatalog('popular');
  const genres = new Set(work.genres.map((g) => g.id));
  const same = (catalog.data ?? []).filter(
    (w) => w.id !== work.id && modeOf(w.type) === modeOf(work.type),
  );
  // Shared genres first, then the same type.
  const ranked = [...same].sort(
    (a, b) =>
      b.genres.filter((g) => genres.has(g.id)).length -
        a.genres.filter((g) => genres.has(g.id)).length ||
      Number(b.type === work.type) - Number(a.type === work.type),
  );
  if (!catalog.isLoading && !ranked.length) return null;
  return (
    <Rail title={t.work.more} className="mt-16">
      {catalog.isLoading
        ? Array.from({ length: 7 }, (_, i) => <PosterCardSkeleton key={i} />)
        : ranked.slice(0, 12).map((w) => <PosterCard key={w.id} work={w} />)}
    </Rail>
  );
}

function DetailSkeleton() {
  return (
    <div aria-hidden className="gutter pt-[min(18svh,170px)]">
      <div className="flex items-end gap-10">
        <div className="skeleton hidden aspect-[2/3] w-[240px] rounded-2xl tablet:block" />
        <div className="flex-1 space-y-4">
          <div className="skeleton h-5 w-40 rounded-full" />
          <div className="skeleton h-14 w-2/3 rounded-2xl" />
          <div className="skeleton h-12 w-56 rounded-xl" />
          <div className="skeleton h-12 w-[420px] max-w-full rounded-xl" />
        </div>
      </div>
      <div className="skeleton mt-12 h-12 rounded-xl" />
      <div className="skeleton mt-8 h-64 rounded-2xl" />
    </div>
  );
}

export default function WorkDetailPage() {
  const { slug = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: work, isLoading, isError, error, refetch } = useWork(slug);
  const { mode, setMode } = useMode();
  const raw = params.get('tab');
  const tab: TabKey = (TAB_KEYS as readonly string[]).includes(raw ?? '')
    ? (raw as TabKey)
    : 'tong-quan';
  // ?tab=tro-ly is the old address of the assistant tab: it now opens the drawer.
  const [assistant, setAssistant] = useState(raw === 'tro-ly');
  const panel = useRef<HTMLDivElement>(null);

  // A work lives in one space: opening it brings its nebula and vocabulary along.
  const workMode = work ? modeOf(work.type) : null;
  useEffect(() => {
    if (workMode && workMode !== mode) setMode(workMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workMode, work?.id]);

  const onTab = (k: TabKey) => {
    setParams(k === 'tong-quan' ? {} : { tab: k }, { replace: true, preventScrollReset: true });
    // Bring the panel under the sticky bar when it was chosen from the hero.
    const top = panel.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.6)
      window.scrollTo({ top: window.scrollY + top - 132, behavior: 'smooth' });
  };

  if (isLoading) return <DetailSkeleton />;
  if (isError && error instanceof ApiError && error.status === 404) {
    return (
      <EmptyState
        className="py-28"
        icon={FileQuestion}
        title={vi.work.notFoundTitle}
        body={vi.work.notFoundBody}
        action={
          <Button asChild>
            <Link to="/trang-chu">{t.nav.home}</Link>
          </Button>
        }
      />
    );
  }
  if (isError || !work)
    return <ErrorState className="py-28" error={error} onRetry={() => refetch()} />;
  const m = modeOf(work.type);

  return (
    <div>
      <Hero work={work} onTab={onTab} onAssistant={() => setAssistant(true)} />
      <TabBar tab={tab} onTab={onTab} mode={m} />
      <div
        ref={panel}
        id="work-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        key={tab}
        className="gutter min-h-[40vh] pt-8 animate-[rise_.35s_var(--ease-out)] tablet:pt-10"
      >
        {tab === 'tong-quan' && <Overview work={work} onTab={onTab} />}
        {tab === 'tap' && (
          <div className="space-y-8">
            <ProgressTracker work={work} />
            <Units work={work} mode={m} />
          </div>
        )}
        {tab === 'danh-gia' && (
          <div className="mx-auto max-w-[860px]">
            <ReviewsTab work={work} />
          </div>
        )}
        {tab === 'thao-luan' && (
          <div className="mx-auto max-w-[860px]">
            <DiscussionsTab slug={work.slug} />
          </div>
        )}
        {tab === 'chuyen-the' && <AdaptationTab slug={work.slug} />}
        {tab === 'wiki' && <WikiTab work={work} />}
      </div>
      <MoreWorks work={work} />
      <AssistantDrawer work={work} open={assistant} onOpenChange={setAssistant} />
    </div>
  );
}
