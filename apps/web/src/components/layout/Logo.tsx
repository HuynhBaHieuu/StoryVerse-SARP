import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 rounded-sm" aria-label={vi.nav.home}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="5" fill="#f5b83d" />
        <path d="M10 6h12v21l-6-4.5L10 27z" fill="#0a0a0a" />
        <circle cx="16" cy="13" r="2.6" fill="#f5b83d" />
      </svg>
      <span className="font-display text-[1.35rem] font-semibold">{vi.brand.name}</span>
    </Link>
  );
}
