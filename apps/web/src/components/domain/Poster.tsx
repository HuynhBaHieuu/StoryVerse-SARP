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
