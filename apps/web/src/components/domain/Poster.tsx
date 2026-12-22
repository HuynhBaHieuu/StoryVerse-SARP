import type { WorkType } from '@storyverse/shared';
import { vi } from '@/i18n/vi';
import { posterArt, posterPalette } from '@/lib/poster';
import { cn } from '@/lib/utils';

interface PosterProps {
  work: { slug: string; title: string; type: WorkType; coverUrl?: string | null };
  className?: string;
  showTitle?: boolean;
}

/** Cover image, or a generated one-sheet when the work has none. */
export function Poster({ work, className, showTitle = true }: PosterProps) {
  const base = 'relative aspect-[2/3] overflow-hidden';
  if (work.coverUrl) {
    return (
      <img
        src={work.coverUrl}
        alt=""
        loading="lazy"
        className={cn(base, 'object-cover', className)}
      />
    );
  }
  const p = posterPalette(work.slug);
  return (
    <div
      role="img"
      aria-label={work.title}
      className={cn(base, 'grain @container select-none', className)}
      style={{ background: posterArt(p), color: p.ink }}
    >
      {showTitle && (
        <>
          <span className="absolute left-[8%] top-[6%] text-[max(9px,6.5cqw)] font-bold opacity-80">
            {vi.workTypes[work.type]}
          </span>
          <span className="absolute inset-x-[8%] bottom-[7%] text-[15cqw] font-bold leading-[1.12] tracking-[-0.04em] text-balance break-words hyphens-auto">
            {work.title}
          </span>
        </>
      )}
    </div>
  );
}

/**
 * A tilted wall of posters filling its parent (which must be `relative overflow-hidden`):
 * hero art for pages that have no photo. Works repeat to fill the twelve slots.
 */
export function PosterWall({ works }: { works: PosterProps['work'][] }) {
  return (
    <>
      <div className="absolute -left-[8%] -top-[30%] grid w-[118%] rotate-[-8deg] grid-cols-4 gap-4">
        {Array.from({ length: 12 }, (_, i) => (
          <Poster
            key={i}
            work={works[i % works.length]!}
            className={i % 2 ? 'translate-y-14' : ''}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
    </>
  );
}

/**
 * Wide art filling its parent (`relative overflow-hidden`): the work's backdrop, or its poster
 * standing on a blurred copy of itself, never larger than its own pixels (a portrait poster
 * stretched to a wide frame is mush),
 * or the generated key art.
 */
export function WorkBackdrop({
  work,
  className,
}: {
  work: PosterProps['work'] & { backdropUrl?: string | null };
  className?: string;
}) {
  const box = cn('absolute inset-0', className);
  if (work.backdropUrl)
    return (
      <img
        src={work.backdropUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className={cn(box, 'size-full object-cover')}
      />
    );
  if (work.coverUrl)
    return (
      <div aria-hidden className={cn(box, 'flex items-center justify-center bg-black')}>
        <img
          src={work.coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-2xl"
        />
        <img
          src={work.coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="relative max-h-full"
        />
      </div>
    );
  return (
    <div
      aria-hidden
      className={cn(box, 'grain')}
      style={{ background: posterArt(posterPalette(work.slug), true) }}
    />
  );
}
