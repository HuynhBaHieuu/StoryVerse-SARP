import type { FeedItem, WorkSummary, WorkType } from '@storyverse/shared';
import { BookOpenText, FileUp, Lock, LogIn, Sparkles, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import {
  CompactRow,
  PosterCard,
  PosterCardSkeleton,
  Rail,
  SectionHeader,
  WideCard,
  workHref,
} from '@/components/media/Cards';
import { Poster } from '@/components/domain/Poster';
import { Hero, HeroSkeleton } from '@/components/media/Hero';
import { LandscapeCard, PreviewProvider } from '@/components/media/Preview';
import { Button } from '@/components/ui/button';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { MODE_TYPES, useMode, type Mode } from '@/lib/mode';
import { useCatalog, useFeed, useLibrary, useNewUnits } from '@/lib/queries';
import { trailerOf } from '@/lib/trailers';

const skeletons = (n = 7) => Array.from({ length: n }, (_, i) => <PosterCardSkeleton key={i} />);

function ContinueRail({ mode }: { mode: Mode }) {
  const { user } = useAuth();
  const library = useLibrary('IN_PROGRESS', !!user);
  if (!user) {
    return (
      <section className="gutter">
        <div className="panel flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mode-soft text-mode">
            <LogIn className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="t-card text-base">{t.home.guestTitle[mode]}</h2>
            <p className="t-meta mt-0.5">{t.home.guestBody}</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/dang-nhap">{t.nav.login}</Link>
            </Button>
            <Button asChild>
              <Link to="/dang-ky">{t.nav.register}</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }
  const items = (library.data ?? []).filter((i) => MODE_TYPES[mode].includes(i.work.type));
  if (library.isLoading) return null;
  if (!items.length) {
    return (
      <section className="gutter space-y-4">
        <SectionHeader title={t.home.continue[mode]} />
        <p className="panel t-meta p-5">{t.home.continueEmpty[mode]}</p>
      </section>
    );
  }
  if (mode === 'book') {
    return (
      <section className="gutter space-y-4">
        <SectionHeader title={t.home.continue.book} to="/thu-vien" />
        <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))]">
          {items.slice(0, 3).map(({ work, progress }) => {
            const ratio = progress.totalUnits
              ? Math.min(1, progress.currentOrderIndex / progress.totalUnits)
              : 0;
            return (
              <li key={work.id}>
                <Link
                  to={`/tac-pham/${work.slug}`}
                  className="group/card panel card-lift flex items-center gap-5 p-4 sm:p-5"
                >
                  <Poster
                    work={work}
                    className="w-[92px] shrink-0 rounded-md shadow-[0_18px_30px_-14px_rgb(0_0_0/0.9)] sm:w-[108px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-lantern-soft">
                      {progress.currentLabel
                        ? vi.progress.at(progress.currentLabel)
                        : vi.progress.notStarted}
                    </p>
                    <h3 className="t-section mt-1 line-clamp-2">{work.title}</h3>
                    <p className="t-meta mt-1">
                      {t.card.progress(progress.currentOrderIndex, progress.totalUnits)}{' '}
                      {vi.unitWord[work.type]} · {timeAgo(progress.updatedAt)}
                    </p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="h-1.5 max-w-[420px] flex-1 overflow-hidden rounded-full bg-white/12">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-lantern-soft to-mode"
                          style={{ width: `${Math.round(ratio * 100)}%` }}
                        />
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#111110] transition-transform group-hover/card:scale-[1.04]">
                        {t.card.continue.book}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }
  return (
    <Rail title={t.home.continue[mode]} to="/thu-vien">
      {items.map(({ work, progress }) => (
        <WideCard
          key={work.id}
          work={work}
          kicker={
            progress.currentLabel ? vi.progress.at(progress.currentLabel) : vi.progress.notStarted
          }
          caption={`${t.card.progress(progress.currentOrderIndex, progress.totalUnits)} ${vi.unitWord[work.type]} · ${timeAgo(progress.updatedAt)}`}
          progress={progress.totalUnits ? progress.currentOrderIndex / progress.totalUnits : 0}
          action={t.card.continue[mode]}
        />
      ))}
    </Rail>
  );
}

function TopRated({
  works,
  mode,
  loading,
}: {
  works: WorkSummary[];
  mode: Mode;
  loading: boolean;
}) {
  const rated = works.filter((w) => w.ratingAvg !== null).slice(0, 9);
  if (!loading && !rated.length) return null;
  return (
    <section className="gutter space-y-4" aria-label={t.home.topRated[mode]}>
      <SectionHeader title={t.home.topRated[mode]} hint={t.home.topRatedHint} />
      <div className="panel grid gap-x-4 p-2 sm:grid-cols-2 desktop:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="skeleton m-2 h-[72px] rounded-xl" />
            ))
          : rated.map((w, i) => <CompactRow key={w.id} work={w} rank={i + 1} />)}
      </div>
    </section>
  );
}

function ReviewTile({ item }: { item: FeedItem }) {
  return (
    <article className="panel flex flex-col gap-3 p-5 transition-colors hover:border-line-strong">
      <header className="flex items-center gap-3">
        <UserAvatar name={item.user.displayName} src={item.user.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{item.user.displayName}</p>
          <p className="truncate text-xs text-ink-muted">{timeAgo(item.createdAt)}</p>
        </div>
        {item.rating !== null && (
          <span className="inline-flex items-center gap-1 font-display text-lg font-bold tabular-nums text-gold">
            <Star className="size-4 fill-current" aria-hidden />
            {item.rating}
          </span>
        )}
      </header>
      {item.isHidden ? (
        // Hidden reviews never ship their text: only the fact that they are hidden.
        <p className="veil flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm text-ink-muted">
          <Lock className="mt-0.5 size-4 shrink-0 text-cinnabar" aria-hidden />
          {t.home.reviewHidden}
        </p>
      ) : (
        <p className="line-clamp-4 text-[15px] leading-relaxed text-pretty">{item.excerpt}</p>
      )}
      <Link
        to={`${workHref(item.work)}?tab=danh-gia`}
        className="mt-auto flex items-center gap-2 rounded-md pt-1 text-sm font-medium text-lantern-soft hover:underline"
      >
        <span className="truncate">{item.work.title}</span>
        {item.unitLabel && (
          <span className="shrink-0 text-xs text-ink-faint">{item.unitLabel}</span>
        )}
      </Link>
    </article>
  );
}

function Reviews({ mode }: { mode: Mode }) {
  const feed = useFeed();
  const items = (feed.data ?? [])
    .filter((f) => f.kind === 'REVIEW' && MODE_TYPES[mode].includes(f.work.type))
    .slice(0, 3);
  if (!feed.isLoading && !items.length) return null;
  return (
    <section className="gutter space-y-4" aria-label={t.home.reviews[mode]}>
      <SectionHeader title={t.home.reviews[mode]} hint={t.home.reviewsHint} to="/cong-dong" mock />
      <div className="grid gap-4 tablet:grid-cols-3">
        {feed.isLoading
          ? [0, 1, 2].map((i) => <div key={i} className="skeleton h-44 rounded-2xl" />)
          : items.map((f) => <ReviewTile key={f.id} item={f} />)}
      </div>
    </section>
  );
}

function NewUnits({ mode }: { mode: Mode }) {
  const units = useNewUnits();
  const items = (units.data ?? []).filter((u) => MODE_TYPES[mode].includes(u.work.type));
  if (!units.isLoading && !items.length) return null;
  return (
    <Rail title={t.home.newUnits} hint={t.home.newUnitsHint[mode]} mock>
      {units.isLoading
        ? [0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton aspect-video w-[320px] shrink-0 rounded-xl" />
          ))
        : items.map((u) => (
            <WideCard
              key={u.id}
              work={u.work}
              kicker={u.unitLabel}
              caption={`${u.note} · ${timeAgo(u.releasedAt)}`}
            />
          ))}
    </Rail>
  );
}

function Recommendations() {
  return (
    <section className="gutter">
      <div className="panel relative overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden
          className="absolute -right-16 -top-24 size-72 rounded-full bg-mode/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 tablet:flex-row tablet:items-center">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mode-soft text-mode">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="t-caption">
              {t.home.recs} · {t.common.comingSoon}
            </p>
            <h2 className="t-section mt-1">{t.home.recsTitle}</h2>
            <p className="t-meta mt-1 max-w-[62ch]">{t.home.recsBody}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function ShelfEntry() {
  return (
    <section className="gutter">
      <div className="panel relative grid gap-6 overflow-hidden p-6 sm:p-8 tablet:grid-cols-[1fr_auto] tablet:items-center">
        <div
          aria-hidden
          className="absolute -left-10 -top-24 size-72 rounded-full bg-[#f2f2ef]/15 blur-3xl"
        />
        <div className="relative">
          <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-mode-soft text-mode">
            <BookOpenText className="size-6" aria-hidden />
          </span>
          <h2 className="t-section">{t.home.shelfTitle}</h2>
          <p className="t-meta mt-1 max-w-[58ch]">{t.home.shelfBody}</p>
        </div>
        <div className="relative flex flex-wrap gap-2.5">
          <Button asChild variant="outline">
            <Link to="/tu-sach">{t.home.shelfOpen}</Link>
          </Button>
          <Button asChild>
            <Link to="/tu-sach?nhap=1">
              <FileUp /> {t.home.shelfImport}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

const TYPE_RAILS: Record<Mode, [WorkType[], string][]> = {
  movie: [
    [['MOVIE'], t.home.movies],
    [['SERIES'], t.home.series],
    [['ANIME'], t.home.anime],
  ],
  // Prose is one shelf: light novels and books together fill a row, apart they leave it half empty.
  book: [
    [['MANGA'], t.home.manga],
    [['BOOK', 'LIGHT_NOVEL'], t.home.prose],
  ],
};

const isPublished = (w: WorkSummary) => !!w.coverUrl && !w.coverUrl.startsWith('/covers/');

/** The application home ("Trang chủ"): one page, two characters, driven by the active space. */
export default function AppHomePage() {
  const { mode } = useMode();
  const popular = useCatalog('popular');
  const rating = useCatalog('rating');
  const inMode = (list: WorkSummary[] | undefined) =>
    (list ?? []).filter((w) => MODE_TYPES[mode].includes(w.type));
  const works = inMode(popular.data);
  // Featured: works with a still, those that also have a trailer first.
  const heroWorks = works
    // A full still only: an anime's banner strip is too shallow to fill the panel.
    .filter((w) => w.backdropUrl && !w.backdropUrl.endsWith('-banner.jpg'))
    .sort((a, b) => Number(!!trailerOf(b)) - Number(!!trailerOf(a)))
    .slice(0, 5);
  // Featured stories: published covers first, then the rest, enough to fill the fan.
  const bookFeature = [...works]
    .sort((a, b) => Number(isPublished(b)) - Number(isPublished(a)))
    .slice(0, 8);
  // Films are landscape cards that open a trailer preview; stories stay as covers.
  const card = (w: WorkSummary, rank?: number) =>
    mode === 'movie' ? (
      <LandscapeCard key={w.id} work={w} rank={rank} />
    ) : (
      <PosterCard key={w.id} work={w} rank={rank} />
    );

  // One rail per medium. Films that have a trailer come first, so the preview has something to play.
  const typeRail = ([types, title]: [WorkType[], string]) => {
    const list = works
      .filter((w) => types.includes(w.type))
      .sort((a, b) => Number(!!trailerOf(b)) - Number(!!trailerOf(a)));
    if (!popular.isLoading && !list.length) return null;
    return (
      <Rail key={title} title={title}>
        {popular.isLoading ? skeletons() : list.slice(0, 14).map((w) => card(w))}
      </Rail>
    );
  };

  return (
    <PreviewProvider>
      <div className="flex flex-col gap-10 [--gutter-max:2560px] tablet:gap-14">
        <h1 className="sr-only">
          {t.nav.home}: {t.mode.name[mode]}
        </h1>
        {popular.isLoading ? (
          <HeroSkeleton />
        ) : (
          <Hero
            works={mode === 'book' ? bookFeature : heroWorks.length ? heroWorks : works.slice(0, 5)}
            mode={mode}
          />
        )}
        <ContinueRail mode={mode} />
        {mode === 'movie' && typeRail(TYPE_RAILS.movie[0]!)}
        <Rail
          title={t.home.trending[mode]}
          hint={t.home.trendingHint}
          empty={!popular.isLoading && !works.length}
        >
          {popular.isLoading ? skeletons() : works.slice(0, 10).map((w, i) => card(w, i + 1))}
        </Rail>
        <TopRated works={inMode(rating.data)} mode={mode} loading={rating.isLoading} />
        {mode === 'book' && <ShelfEntry />}
        {TYPE_RAILS[mode].slice(mode === 'movie' ? 1 : 0, 2).map(typeRail)}
        <NewUnits mode={mode} />
        {TYPE_RAILS[mode].slice(2).map(typeRail)}
        <Reviews mode={mode} />
        <Recommendations />
        {popular.isError && <ErrorState error={popular.error} onRetry={() => popular.refetch()} />}
      </div>
    </PreviewProvider>
  );
}
