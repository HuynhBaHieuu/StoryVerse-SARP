import {
  BookMarked,
  Compass,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  Moon,
  Newspaper,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { useEffect, useRef, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '@/lib/motion';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { NotificationsMenu } from './NotificationsMenu';

const NAV = [
  { to: '/kham-pha', label: vi.nav.browse },
  { to: '/bang-tin', label: vi.nav.feed },
  { to: '/thu-vien', label: vi.nav.library },
  { to: '/premium', label: vi.nav.premium },
];

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={theme === 'dark' ? vi.nav.toLight : vi.nav.toDark}
    >
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  );
}

function SearchBox({ className }: { className?: string }) {
  const navigate = useNavigate();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q')?.toString().trim();
    navigate(q ? `/kham-pha?q=${encodeURIComponent(q)}` : '/kham-pha');
  };
  return (
    <form role="search" onSubmit={submit} className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <Input
        name="q"
        type="search"
        placeholder={vi.nav.searchPlaceholder}
        aria-label={vi.nav.search}
        className="h-10 rounded-md border-transparent bg-surface-2 pl-9 focus-visible:border-lantern"
      />
    </form>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" asChild className="hidden sm:inline-flex">
          <Link to="/dang-nhap">{vi.nav.login}</Link>
        </Button>
        <Button asChild size="sm" className="h-10">
          <Link to="/dang-ky">{vi.nav.register}</Link>
        </Button>
      </div>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full"
          aria-label={vi.nav.account}
          data-testid="user-menu"
        >
          <UserAvatar name={user.displayName} src={user.avatarUrl} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block font-semibold">{user.displayName}</span>
          <span className="block truncate text-xs text-ink-muted">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/ho-so')}>
          <User /> {vi.nav.profile}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/thu-vien')}>
          <Library /> {vi.nav.library}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/doc/nguoi-gac-hai-dang')}>
          <BookMarked /> {vi.nav.reader}
        </DropdownMenuItem>
        {user.role === 'ADMIN' && (
          <DropdownMenuItem onSelect={() => navigate('/admin')}>
            <LayoutDashboard /> {vi.nav.admin}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={async () => {
            await logout();
            toast(vi.auth.loggedOut);
            navigate('/');
          }}
        >
          <LogOut /> {vi.nav.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Header() {
  const { user } = useAuth();
  return (
    <header className="dark sticky top-0 z-40 border-b border-line bg-black text-ink">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Chính" className="ml-2 hidden items-center lg:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink',
                  isActive && 'text-lantern',
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <SearchBox className="mx-auto hidden w-full max-w-xl md:block" />
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Button variant="ghost" size="icon" asChild className="md:hidden">
            <Link to="/kham-pha" aria-label={vi.nav.search}>
              <Search />
            </Link>
          </Button>
          <ThemeToggle />
          {user && <NotificationsMenu />}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

const TABS = [
  { to: '/', label: vi.nav.home, icon: Home, end: true },
  { to: '/kham-pha', label: vi.nav.browse, icon: Compass },
  { to: '/bang-tin', label: vi.nav.feed, icon: Newspaper },
  { to: '/thu-vien', label: vi.nav.library, icon: Library },
  { to: '/ho-so', label: vi.nav.profileShort, icon: User },
];

function MobileTabBar() {
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="dark fixed inset-x-0 bottom-0 z-40 border-t border-line bg-black pb-[env(safe-area-inset-bottom)] text-ink lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-muted',
                  isActive && 'text-lantern',
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="dark mt-24 border-t border-line bg-black pb-20 text-ink lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm space-y-3">
          <Logo />
          <p className="text-sm text-ink-muted">{vi.footer.about}</p>
        </div>
        <div>
          <h2 className="font-sans text-sm font-semibold">{vi.footer.product}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>
              <Link className="hover:text-ink" to="/kham-pha">
                {vi.nav.browse}
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" to="/premium">
                {vi.nav.premium}
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" to="/bao-tri">
                {vi.footer.status}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="font-sans text-sm font-semibold">{vi.footer.community}</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>
              <Link className="hover:text-ink" to="/bang-tin">
                {vi.nav.feed}
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" to="/kham-pha">
                {vi.footer.guidelines}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-1 border-t border-line px-4 py-5 text-xs text-ink-muted sm:flex-row sm:justify-between sm:px-6">
        <span>{vi.footer.copyright(new Date().getFullYear())}</span>
        <span>{vi.footer.imagery}</span>
      </div>
    </footer>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);

  // Page transition: a short fade/rise on every route change.
  useGSAP(
    () => {
      window.scrollTo({ top: 0 });
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          main.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'transform' },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [pathname] },
  );

  // Data arrives after scroll triggers are created and shifts the page; keep their positions current.
  useEffect(() => {
    let timer = 0;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    observer.observe(main.current!);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-lantern focus:px-4 focus:py-2 focus:text-[var(--on-lantern)]"
      >
        {vi.nav.skip}
      </a>
      <Header />
      <main id="main" ref={main} className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MobileTabBar />
    </div>
  );
}

/** Standard page container. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12', className)}>
      {children}
    </div>
  );
}
