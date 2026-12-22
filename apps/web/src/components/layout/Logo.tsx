import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';

/** Text wordmark, like the Draper reference: no mark, just the name. */
export function Logo() {
  return (
    <Link
      to="/"
      className="type-body shrink-0 justify-self-start rounded-sm transition-colors duration-200 ease-[cubic-bezier(0.44,0,0.56,1)] hover:text-ink-muted"
      aria-label={vi.nav.home}
    >
      {vi.brand.name}
    </Link>
  );
}
