import type { LucideIcon } from 'lucide-react';
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { PALETTES } from '@/lib/poster';
import { cn } from '@/lib/utils';

/** Vertical rhythm of a Draper section: 150px on desktop, 80px on tablet, 60px on phones. */
export const SECTION = 'py-[60px] tablet:py-20 desktop:py-[150px]';

/** Draper's filter pill (44px, 1.5px hairline); `aria-pressed` fills it with ink. */
export const PILL =
  'type-body inline-flex h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] border-line px-5 transition-colors duration-500 ease-(--ease-draper) hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-background';

/**
 * A line icon on a gradient tile in one of the poster palettes: StoryVerse's stand-in for
 * Draper's 3D icon renders. Size it with `className` (the icon takes half the tile).
 */
export function IconTile({
  icon: Icon,
  tone,
  className,
}: {
  icon: LucideIcon;
  tone: number;
  className?: string;
}) {
  const { base, shape, ink } = PALETTES[tone % PALETTES.length]!;
  return (
    <span
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-[28%] [&>svg]:size-1/2', className)}
      style={{
        background: `linear-gradient(150deg, ${shape}, ${base})`,
        boxShadow: `0 12px 28px -14px ${shape}`,
        color: ink,
      }}
    >
      <Icon strokeWidth={1.5} />
    </span>
  );
}

/**
 * Text split into words that animate one by one: `appear` for the page-load entrance
 * (useAppear), `reveal` for the scroll entrance (useScrollReveal).
 */
export function Words({ text, mode }: { text: string; mode: 'appear' | 'reveal' }) {
  const attr = mode === 'appear' ? { 'data-appear-word': '' } : { 'data-reveal': 'word' };
  return text.split(' ').map((w, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span {...attr} className="inline-block">
        {w}
      </span>
    </Fragment>
  ));
}

/**
 * Draper page intro: giant heading, then a two-tone statement (muted lead, ink ending).
 * The page runs `useAppear` on an ancestor so this can share one entrance with what follows.
 */
export function PageIntro({
  title,
  lead,
  strong,
  children,
  className,
}: {
  title: string;
  lead?: string;
  strong?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'flex flex-col gap-6 pb-10 pt-[60px] tablet:gap-8 tablet:pb-20 tablet:pt-20 desktop:pt-[150px]',
        className,
      )}
    >
      <h1 className="type-h1">
        <Words text={title} mode="appear" />
      </h1>
      {(lead || strong) && (
        <p data-appear className="type-title max-w-[780px] text-ink-muted">
          {lead} {strong && <span className="text-ink">{strong}</span>}
        </p>
      )}
      {children}
    </header>
  );
}

/**
 * Draper section intro: an h2 whose words rise as it scrolls in, an optional action level with
 * it on the right, and a muted description (460px at most) 24px below.
 */
export function SectionHead({
  id,
  title,
  lead,
  action,
  className,
}: {
  id?: string;
  title: string;
  lead?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-6', className)}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 id={id} className="type-h2 max-w-[860px]">
          <Words text={title} mode="reveal" />
        </h2>
        {action && (
          <div data-reveal className="flex shrink-0 items-center gap-3">
            {action}
          </div>
        )}
      </div>
      {lead && (
        <p data-reveal className="type-body max-w-[460px] text-ink-muted">
          {lead}
        </p>
      )}
    </div>
  );
}

/** Draper's logo marquee: items slide left forever (paused on hover, still under reduced motion). */
export function Ticker({
  children,
  label,
  seconds = 40,
  className,
}: {
  children: ReactNode;
  label: string;
  seconds?: number;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      className={cn(
        'overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]',
        className,
      )}
    >
      <div className="marquee" style={{ '--marquee-duration': `${seconds}s` } as CSSProperties}>
        <div className="flex shrink-0 items-center gap-10 pr-10">{children}</div>
        {/* The copy only fills the loop: hidden from assistive tech and out of the tab order. */}
        <div
          aria-hidden
          ref={(el) => el?.setAttribute('inert', '')}
          className="flex shrink-0 items-center gap-10 pr-10"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Draper's journal filter bar: pills on the left, a count on the right; it sticks to the top of
 * the viewport (opaque, above the cards) while the list below scrolls.
 */
export function FilterBar<T extends string>({
  label,
  options,
  value,
  onChange,
  count,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  count?: string;
}) {
  return (
    <div className="sticky top-0 z-[5] -mx-5 flex items-center justify-between gap-6 bg-background px-5 py-3.5 tablet:-mx-10 tablet:px-10">
      <div
        role="group"
        aria-label={label}
        className="scrollbar-none flex min-w-0 gap-1.5 overflow-x-auto"
      >
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === value}
            onClick={() => onChange(v)}
            className={PILL}
          >
            {text}
          </button>
        ))}
      </div>
      {count && <p className="type-body hidden shrink-0 text-ink-muted tablet:block">{count}</p>}
    </div>
  );
}

export interface Stat {
  value: number;
  suffix?: string;
  label: string;
}

/** Draper metric: a big number that counts up as it scrolls in, its label muted below. */
export function Metric({ value, suffix = '', label }: Stat) {
  return (
    <div className="flex flex-col gap-2">
      <p className="type-metric">
        <span data-count={value}>{new Intl.NumberFormat('vi-VN').format(value)}</span>
        {suffix}
      </p>
      <p className="type-body text-ink-muted">{label}</p>
    </div>
  );
}

/**
 * Draper's metrics bento: a tall tile (a big visual, its metric at the foot) beside three wide
 * tiles (metric bottom-left, small icon top-right). Reveals come from `useScrollReveal`.
 */
export function Bento({
  visual,
  lead,
  tiles,
}: {
  visual: ReactNode;
  lead: Stat;
  tiles: (Stat & { icon: LucideIcon; tone: number })[];
}) {
  return (
    <div className="grid gap-5 desktop:grid-cols-2">
      <div
        data-reveal="media"
        className="relative flex min-h-[420px] flex-col justify-end overflow-hidden border border-line p-8 tablet:min-h-[560px] desktop:row-span-3 desktop:min-h-0"
      >
        <div className="absolute inset-x-8 bottom-40 top-8 grid place-items-center">
          <span data-reveal="pop">{visual}</span>
        </div>
        <Metric {...lead} />
      </div>
      {tiles.map(({ icon, tone, ...stat }) => (
        <div
          key={stat.label}
          data-reveal="media"
          className="flex min-h-[200px] items-end justify-between gap-6 overflow-hidden border border-line p-8 tablet:min-h-[240px]"
        >
          <Metric {...stat} />
          <span data-reveal="pop" className="self-start">
            <IconTile icon={icon} tone={tone} className="size-20 tablet:size-28" />
          </span>
        </div>
      ))}
    </div>
  );
}
