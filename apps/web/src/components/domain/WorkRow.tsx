import type { WorkSummary } from '@storyverse/shared';
import { useId } from 'react';
import { Link } from 'react-router-dom';
import { Arrow } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { posterArt, posterPalette } from '@/lib/poster';

const ease = 'duration-500 ease-(--ease-draper)';

/**
 * A work as a Draper project row: facts stick to the left while the wide key art scrolls by;
 * hovering lifts in the "Xem review" pill and grows the colour dot. Phones stack art first.
 */
export function WorkRow({ work }: { work: WorkSummary }) {
  const titleId = useId();
  const p = posterPalette(work.slug);
  return (
    <Link
      to={`/tac-pham/${work.slug}`}
      aria-labelledby={titleId}
      data-reveal="up"
      className="group flex flex-col gap-5 border-t border-line pb-12 pt-6 tablet:flex-row tablet:gap-6 tablet:pb-20"
    >
      <div className="tablet:flex-1 tablet:pr-6">
        <div className="flex flex-col gap-10 tablet:sticky tablet:top-24">
          <div className="flex flex-col gap-4">
            <h2 id={titleId} className="type-title flex items-center gap-3">
              <span
                aria-hidden
                className={`size-3.5 shrink-0 rounded-full transition-transform ${ease} group-hover:scale-150 group-focus-visible:scale-150`}
                style={{ background: p.shape }}
              />
              {work.title}
            </h2>
            <p className="type-body max-w-[340px] text-ink-muted">
              {vi.browse.rowBlurb(vi.unitCount(work.unitCount, work.type), work.reviewCount)}
            </p>
            {work.genres.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {work.genres.map((g) => (
                  <li
                    key={g.id}
                    className="type-body flex h-9 items-center rounded-full border-[1.5px] border-line px-3.5"
                  >
                    {g.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <p className="type-body text-ink-muted">
              {[vi.workTypes[work.type], work.releaseYear].filter(Boolean).join(', ')}
            </p>
            <p className="type-title">
              {work.ratingAvg === null
                ? vi.common.noRating
                : vi.browse.score(work.ratingAvg.toFixed(1))}
            </p>
          </div>
        </div>
      </div>
      <div className="relative order-first flex aspect-[3/2] items-end justify-end overflow-hidden p-5 tablet:order-none tablet:flex-[2]">
        {work.coverUrl ? (
          <img
            src={work.coverUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="grain absolute inset-0"
            style={{ background: posterArt(p, true) }}
          />
        )}
        <span
          className={`type-body relative flex h-13 translate-y-2.5 items-center gap-2.5 rounded-full bg-ink px-[26px] text-background opacity-0 transition ${ease} group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100`}
        >
          {vi.browse.readReviews}
          <Arrow />
        </span>
      </div>
    </Link>
  );
}

export function WorkRowSkeleton() {
  return (
    <div className="flex flex-col gap-5 border-t border-line pb-12 pt-6 tablet:flex-row tablet:gap-6 tablet:pb-20">
      <div className="space-y-4 tablet:flex-1 tablet:pr-6">
        <div className="h-8 w-2/3 animate-pulse rounded-full bg-surface-2" />
        <div className="h-5 w-4/5 animate-pulse rounded-full bg-surface-2" />
        <div className="h-9 w-1/2 animate-pulse rounded-full bg-surface-2" />
      </div>
      <div className="order-first aspect-[3/2] animate-pulse bg-surface-2 tablet:order-none tablet:flex-[2]" />
    </div>
  );
}
