import type { WorkType } from '@storyverse/shared';
import { vi } from '@/i18n/vi';
import { posterPalette } from '@/lib/poster';
import { cn } from '@/lib/utils';

interface PosterProps {
  work: { slug: string; title: string; type: WorkType; coverUrl?: string | null };
  className?: string;
  showTitle?: boolean;
}

/** Cover image, or a generated typographic poster when the work has none. */
export function Poster({ work, className, showTitle = true }: PosterProps) {
  const base = 'relative aspect-[2/3] overflow-hidden rounded-sm shadow-poster';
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
  const orb = 30 + (p.angle % 40);
  return (
    <div
      role="img"
      aria-label={work.title}
      className={cn(base, 'grain @container select-none', className)}
      style={{
        background: `radial-gradient(circle at ${orb}% 34%, ${p.ink}33 0 22%, transparent 22.5%),
          radial-gradient(130% 90% at 15% 0%, ${p.light} 0%, transparent 62%),
          linear-gradient(${p.angle}deg, ${p.light} -10%, ${p.deep} 68%)`,
        color: p.ink,
      }}
    >
      {showTitle && (
        <span
          className="absolute left-[8%] top-[6%] text-[max(9px,6.5cqw)] font-semibold tracking-wide"
          style={{ color: p.deep }}
        >
          {vi.workTypes[work.type]}
        </span>
      )}
      {showTitle && (
        <span className="absolute inset-x-[8%] bottom-[7%] font-display text-[13.5cqw] font-extrabold leading-[1.02] tracking-tight text-balance break-words hyphens-auto">
          {work.title}
        </span>
      )}
    </div>
  );
}
