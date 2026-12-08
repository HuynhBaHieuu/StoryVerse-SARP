import { ArrowLeft, Flag, Gauge, Library, ShieldAlert, Users } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { EmptyState } from '@/components/domain/States';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/admin', label: vi.admin.nav.dashboard, icon: Gauge, end: true },
  { to: '/admin/nguoi-dung', label: vi.admin.nav.users, icon: Users },
  { to: '/admin/bao-cao', label: vi.admin.nav.reports, icon: Flag },
  { to: '/admin/tac-pham', label: vi.admin.nav.works, icon: Library },
];

export default function AdminLayout() {
  const { user } = useAuth();
  if (user?.role !== 'ADMIN') {
    return (
      <EmptyState
        className="min-h-dvh justify-center"
        icon={ShieldAlert}
        title={vi.admin.forbiddenTitle}
        body={vi.admin.forbiddenBody}
        action={
          <Button asChild>
            <Link to="/">{vi.system.home}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-5">
          <Logo />
        </div>
        <nav
          aria-label={vi.admin.title}
          className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0"
        >
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-2 hover:text-ink',
                  isActive && 'bg-surface-2 text-ink',
                )
              }
            >
              <Icon className="size-4" aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 border-t p-4 lg:flex">
          <UserAvatar name={user.displayName} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.displayName}</p>
            <p className="text-xs text-ink-muted">{vi.admin.roles[user.role]}</p>
          </div>
          <Button variant="ghost" size="icon" asChild>
            <Link to="/" aria-label={vi.system.home}>
              <ArrowLeft />
            </Link>
          </Button>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  );
}
