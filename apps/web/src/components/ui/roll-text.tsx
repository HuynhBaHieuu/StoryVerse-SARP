import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/**
 * Text whose letters roll up, one after another, while the enclosing link or button is hovered
 * or focused (the `.roll` rules in index.css). Screen readers get the plain text once.
 */
export function RollText({ children }: { children: string }) {
  // NFC keeps each Vietnamese letter with its diacritics as one code point, so one span per letter.
  const letters = [...children.normalize('NFC')];
  return (
    <>
      <span className="sr-only">{children}</span>
      <span className="roll" aria-hidden>
        {letters.map((c, i) => (
          <span key={i} data-c={c} style={{ '--i': i } as CSSProperties} />
        ))}
      </span>
    </>
  );
}

/** The bold north-east arrow used beside calls to action. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn('size-[18px]! shrink-0', className)}
    >
      <path d="M0 0H10V10M0 10L10 0" transform="translate(7 7)" />
    </svg>
  );
}

/** Text link with the letter roll, optionally followed by the arrow. */
export function RollLink({
  to,
  label,
  arrow,
  className,
}: {
  to: string;
  label: string;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn('type-body inline-flex items-center gap-2.5 rounded-sm', className)}
    >
      <RollText>{label}</RollText>
      {arrow && <Arrow />}
    </Link>
  );
}
