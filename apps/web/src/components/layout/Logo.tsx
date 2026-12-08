import { Link } from 'react-router-dom';
import { vi } from '@/i18n/vi';

/** Text wordmark, like the Draper reference: no mark, just the name. */
export function Logo() {
  return (
    <Link
      to="/"
      className="type-body shrink-0 justify-self-start rounded-sm"
      aria-label={vi.nav.home}
    >
      {vi.brand.name}
    </Link>
  );
}
