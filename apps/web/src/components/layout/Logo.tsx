import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-md" aria-label={vi.nav.home}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="7" fill="var(--surface-2)" />
        <path d="M10 6h12v21l-6-4.5L10 27z" fill="var(--lantern)" />
        <path d="M10 6h12v8H10z" fill="var(--jade)" opacity=".9" />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-tight">{vi.brand.name}</span>
    </Link>
  );
}
