import type { WorkType } from '@storyverse/shared';
import { vi } from '@/i18n/vi';
import { formatOf } from '@/lib/formats';
import { posterArt, posterPalette } from '@/lib/poster';
import { cn } from '@/lib/utils';

interface PosterProps {
  work: { slug: string; title: string; type: WorkType; coverUrl?: string | null };
  className?: string;
  showTitle?: boolean;
  /** Stories only: full colour, without the resting violet tint (the featured cover). */
  vivid?: boolean;
}

/** Cover image, or a generated one-sheet when the work has none. */
export function Poster({ work, className, showTitle = true, vivid }: PosterProps) {
  const base = 'relative aspect-[2/3] overflow-hidden';
  if (work.coverUrl && isPlainPhoto(work))
    return <BookCover work={work} className={className} vivid={vivid} />;
  if (work.coverUrl && BOOKISH.includes(work.type))
    // A published cover, set in the same frame as the designed ones so a shelf reads as one set.
    return (
      <div className={cn(base, '@container bg-[#1d1735]', className)}>
        <img
          src={work.coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          aria-hidden
          className="absolute inset-0 size-full scale-110 object-cover blur-lg"
        />
        {/* The whole cover, never cropped: any sliver left over is filled by its own blur. */}
        <img
          src={work.coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-contain"
        />
        {/* What kind of story it is, in the same corner of every cover. */}
        <span className="absolute left-[5%] top-[3.5%] rounded-[0.35em] bg-[#0d0a18]/88 px-[0.55em] py-[0.2em] text-[clamp(9px,6cqw,15px)] font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_0_1px_rgb(255_255_255/0.22)]">
          {formatOf(work)}
        </span>
        <CoverFinish vivid={vivid} flat />
      </div>
    );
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

const BOOKISH: WorkType[] = ['MANGA', 'LIGHT_NOVEL', 'BOOK'];
/** The sample stories ship a bare photo as their cover; real covers carry their own lettering. */
const isPlainPhoto = (work: PosterProps['work']) =>
  BOOKISH.includes(work.type) && !!work.coverUrl?.startsWith('/covers/');

/**
 * What every story cover shares, whatever its artwork: a spine shadow, a sheen, a thin lavender
 * edge, and at rest a faint violet veil that ties loud jackets to the page. The veil lifts on
 * hover (inside a `group/card`) and for the featured cover.
 */
function CoverFinish({ vivid, flat }: { vivid?: boolean; flat?: boolean }) {
  return (
    <>
      {/* Paper effects are for the designed covers only: published artwork stays clean. */}
      {!flat && (
        <>
          <span className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-linear-to-r from-black/55 via-black/10 to-transparent" />
          <span className="pointer-events-none absolute inset-y-0 left-[3.5%] w-px bg-white/20" />
          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/0.14),transparent_28%,transparent_72%,rgb(0_0_0/0.22))]" />
        </>
      )}
      <span
        className={cn(
          'pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(91_62_184/0.12),rgb(24_16_52/0.3))] transition-opacity duration-300 group-hover/card:opacity-0',
          vivid && 'opacity-0',
        )}
      />
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(214_200_255/0.22)]" />
    </>
  );
}

/**
 * A designed cover for a story whose only art is a photo: the photo becomes the illustration and
 * the title is set over it, in a layout that follows the medium (a framed plate for a book, a
 * full-bleed jacket for a light novel, a loud banner for manga). A spine shadow and a sheen make
 * it sit like a printed object rather than a thumbnail.
 */
function BookCover({ work, className, vivid }: Pick<PosterProps, 'work' | 'className' | 'vivid'>) {
  const p = posterPalette(work.slug);
  const label = vi.workTypes[work.type];
  const finish = <CoverFinish vivid={vivid} />;
  const root = cn('relative aspect-[2/3] overflow-hidden @container select-none', className);
  const img = (cls: string) => (
    <img src={work.coverUrl!} alt="" loading="lazy" decoding="async" className={cls} />
  );

  if (work.type === 'BOOK')
    return (
      <div role="img" aria-label={work.title} className={root} style={{ background: p.ink }}>
        <div className="absolute inset-x-[9%] top-[8%] h-[52%] overflow-hidden">
          {img('size-full object-cover saturate-[0.85]')}
          <span className="absolute inset-0" style={{ background: p.base, opacity: 0.18 }} />
        </div>
        <span
          className="absolute inset-x-[9%] top-[64%] h-px"
          style={{ background: p.base, opacity: 0.5 }}
        />
        <span
          className="absolute inset-x-[9%] top-[67%] font-serif text-[12.5cqw] font-semibold leading-[1.08] tracking-[-0.02em] text-balance"
          style={{ color: p.base }}
        >
          {work.title}
        </span>
        <span
          className="absolute bottom-[5.5%] left-[9%] text-[5cqw] font-semibold uppercase tracking-[0.18em]"
          style={{ color: p.shape }}
        >
          {label}
        </span>
        {finish}
      </div>
    );

  if (work.type === 'MANGA')
    return (
      <div role="img" aria-label={work.title} className={root} style={{ background: p.base }}>
        {img('absolute inset-0 size-full object-cover contrast-[1.15] saturate-[1.25]')}
        <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-black/35" />
        <span
          className="absolute left-0 top-[6%] px-[7%] py-[1.6%] text-[6cqw] font-extrabold uppercase tracking-[0.14em] text-white"
          style={{ background: p.shape }}
        >
          {label}
        </span>
        <span className="absolute inset-x-[8%] bottom-[7%] font-display text-[15.5cqw] font-black uppercase leading-[0.98] tracking-[-0.03em] text-white text-balance [text-shadow:0.5cqw_0.5cqw_0_rgb(0_0_0/0.85)]">
          {work.title}
        </span>
        <span
          className="absolute inset-x-[8%] bottom-[4%] h-[0.9cqw]"
          style={{ background: p.shape }}
        />
        {finish}
      </div>
    );

  return (
    <div role="img" aria-label={work.title} className={root} style={{ background: p.base }}>
      {img('absolute inset-0 size-full object-cover')}
      <span
        className="absolute inset-0 mix-blend-multiply"
        style={{ background: `linear-gradient(180deg, transparent 20%, ${p.base})` }}
      />
      <span className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/30" />
      <span className="absolute right-[7%] top-[5%] rounded-full border border-white/60 px-[4%] py-[1%] text-[4.8cqw] font-semibold uppercase tracking-[0.14em] text-white">
        {label}
      </span>
      <span className="absolute inset-x-[9%] bottom-[8%] font-display text-[13cqw] font-bold leading-[1.06] tracking-[-0.03em] text-white text-balance">
        {work.title}
      </span>
      <span
        className="absolute bottom-[4.5%] left-[9%] h-[0.8cqw] w-[22%]"
        style={{ background: p.ink }}
      />
      {finish}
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
