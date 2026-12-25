import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';
import * as t from '@/i18n/app';
import { cn } from '@/lib/utils';

/** The StoryVerse mark: a small orbit beside the wordmark. Leads to the introduction page. */
export function Logo({ className, to = '/' }: { className?: string; to?: string }) {
  return (
    <Link
      to={to}
      aria-label={t.nav.intro}
      className={cn(
        'group/logo inline-flex shrink-0 items-center gap-2 rounded-md font-display text-[17px] font-bold tracking-[-0.03em] text-ink [&_svg]:drop-shadow-[0_1px_6px_rgb(9_8_17/0.9)]',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <defs>
          <linearGradient id="sv-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        <ellipse
          cx="12"
          cy="12"
          rx="10.2"
          ry="4.4"
          transform="rotate(-28 12 12)"
          fill="none"
          stroke="url(#sv-logo)"
          strokeWidth="1.6"
          className="origin-center transition-transform duration-700 ease-(--ease-out) group-hover/logo:rotate-[24deg]"
        />
        <circle cx="12" cy="12" r="4.1" fill="url(#sv-logo)" />
      </svg>
      {vi.brand.name}
    </Link>
  );
}
