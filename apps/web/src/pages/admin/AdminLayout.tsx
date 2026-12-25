import {
  ArrowLeft,
  ChevronRight,
  Flag,
  Gauge,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Cosmos } from '@/components/layout/Cosmos';
import { Logo } from '@/components/layout/Logo';
import { EmptyState } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { useLocal } from '@/lib/local';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/admin', label: vi.admin.nav.dashboard, icon: Gauge, end: true },
  { to: '/admin/nguoi-dung', label: vi.admin.nav.users, icon: Users },
  { to: '/admin/bao-cao', label: vi.admin.nav.reports, icon: Flag },
  { to: '/admin/tac-pham', label: vi.admin.nav.works, icon: Library },
];

/** The admin area: usability first, so the nebula is dimmed and the surfaces are plain. */
export default function AdminLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [slim, setSlim] = useLocal('sv-admin-slim', false);
  if (user?.role !== 'ADMIN') {
    return (
      <>
        <Cosmos look="app" dim />
        <EmptyState
          className="min-h-dvh justify-center"
          icon={ShieldAlert}
          title={vi.admin.forbiddenTitle}
          body={vi.admin.forbiddenBody}
          action={
            <Button asChild>
              <Link to="/trang-chu">{vi.system.home}</Link>
            </Button>
          }
        />
      </>
    );
  }
  const here = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to))) ?? NAV[0]!;
  return (
    <div
      className={cn(
        'min-h-dvh desktop:grid desktop:transition-[grid-template-columns] desktop:duration-300',
        slim ? 'desktop:grid-cols-[76px_1fr]' : 'desktop:grid-cols-[256px_1fr]',
      )}
    >
      <Cosmos look="app" dim />
      <aside className="z-20 border-b border-line bg-[#0c0c0b]/92 backdrop-blur-xl desktop:sticky desktop:top-0 desktop:flex desktop:h-dvh desktop:flex-col desktop:border-b-0 desktop:border-r">
        <div
          className={cn(
            'flex h-16 items-center px-5',
            slim ? 'desktop:justify-center desktop:px-0' : 'justify-between',
          )}
        >
          <span className={cn(slim && 'desktop:hidden')}>
            <Logo />
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="hidden desktop:inline-flex"
            aria-label={slim ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!slim}
            onClick={() => setSlim(!slim)}
          >
            {slim ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        <nav
          aria-label={vi.admin.title}
          className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-3 desktop:flex-1 desktop:flex-col desktop:pb-0"
        >
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={slim ? label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-ink-muted transition-colors hover:bg-white/[0.05] hover:text-ink',
                  isActive && 'bg-lantern/15 text-ink',
                  slim && 'desktop:justify-center desktop:px-0',
                )
              }
            >
              <Icon className="size-[18px] shrink-0" aria-hidden />
              <span className={cn(slim && 'desktop:sr-only')}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div
          className={cn(
            'hidden items-center gap-3 border-t border-line p-4 desktop:flex',
            slim && 'justify-center',
          )}
        >
          <UserAvatar name={user.displayName} src={user.avatarUrl} />
          {!slim && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.displayName}</p>
              <p className="text-xs text-ink-muted">{vi.admin.roles[user.role]}</p>
            </div>
          )}
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-line bg-[#0a0a09]/80 px-4 backdrop-blur-xl sm:px-8">
          <nav aria-label="Đường dẫn" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-sm">
              <li>
                <Link to="/admin" className="rounded text-ink-muted hover:text-ink">
                  {vi.admin.title}
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-4 text-ink-faint" />
              </li>
              <li aria-current="page" className="truncate font-medium">
                {here.label}
              </li>
            </ol>
          </nav>
          <Button asChild variant="outline" size="sm">
            <Link to="/trang-chu">
              <ArrowLeft /> <span className="max-sm:sr-only">Về StoryVerse</span>
            </Link>
          </Button>
        </header>
        <main
          key={pathname}
          className="mx-auto max-w-[1280px] animate-[rise_.3s_var(--ease-out)] px-4 py-8 sm:px-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
