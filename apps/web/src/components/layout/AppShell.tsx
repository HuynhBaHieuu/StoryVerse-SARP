import {
  BookMarked,
  LayoutDashboard,
  Library,
  LogOut,
  Moon,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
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
import { Arrow, RollLink, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  gsap,
  MOTION_OK,
  ScrollTrigger,
  scrollToTop,
  useGSAP,
  useSmoothScroll,
} from '@/lib/motion';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { NotificationsMenu } from './NotificationsMenu';

/** Page gutter of the Draper layout: 20px on phones, 40px from tablet up, 1440px wide at most. */
export const CONTAINER = 'mx-auto w-full max-w-[1440px] px-5 tablet:px-10';

const NAV = [
  { to: '/kham-pha', label: vi.nav.browse },
  { to: '/bang-tin', label: vi.nav.feed },
  { to: '/thu-vien', label: vi.nav.library },
  { to: '/premium', label: vi.nav.premium },
];

function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      className={className}
      aria-label={theme === 'dark' ? vi.nav.toLight : vi.nav.toDark}
    >
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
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
          onSelect={() => {
            logout();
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

const navLink =
  'type-body relative rounded-sm after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-(--ease-draper) aria-[current=page]:after:scale-x-100';

function Header() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="relative z-40 bg-background">
      <div
        className={cn(
          CONTAINER,
          'grid h-16 grid-cols-[1fr_auto] items-center gap-4 tablet:h-[72px] tablet:grid-cols-[1fr_auto_1fr]',
        )}
      >
        <Logo />
        <nav aria-label={vi.nav.mainLabel} className="hidden tablet:block">
          <ul className="flex items-center gap-1.5">
            {NAV.map((n, i) => (
              <li key={n.to} className="flex">
                <NavLink to={n.to} className={navLink}>
                  <RollText>{n.label}</RollText>
                </NavLink>
                {i < NAV.length - 1 && (
                  <span aria-hidden className="type-body">
                    ,
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-self-end gap-1">
          <Button variant="ghost" size="icon" asChild className="hidden tablet:inline-flex">
            <Link to="/kham-pha" aria-label={vi.nav.search}>
              <Search />
            </Link>
          </Button>
          <ThemeToggle className="hidden tablet:inline-flex" />
          {user && <NotificationsMenu />}
          {user ? (
            <span className="ml-1">
              <UserMenu />
            </span>
          ) : (
            <span className="ml-3 hidden items-center gap-5 tablet:flex">
              <RollLink to="/dang-nhap" label={vi.nav.login} />
              <RollLink to="/dang-ky" label={vi.nav.register} arrow />
            </span>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="type-body ml-3 h-11 rounded-sm tablet:hidden"
          >
            {open ? vi.common.close : vi.nav.menu}
          </button>
        </div>
      </div>
      {open && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full bg-background pb-6 animate-in fade-in slide-in-from-top-2 duration-300 tablet:hidden"
        >
          <nav aria-label={vi.nav.mainLabel} className={CONTAINER}>
            <ul className="flex flex-col gap-2.5">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink to={n.to} className={navLink}>
                    <RollText>{n.label}</RollText>
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              {!user && <RollLink to="/dang-nhap" label={vi.nav.login} />}
              {!user && <RollLink to="/dang-ky" label={vi.nav.register} arrow />}
              <span className="-ml-3 flex">
                <Button variant="ghost" size="icon" asChild>
                  <Link to="/kham-pha" aria-label={vi.nav.search}>
                    <Search />
                  </Link>
                </Button>
                <ThemeToggle />
              </span>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { user } = useAuth();
  const root = useRef<HTMLElement>(null);

  // Draper's footer entrance: heading words, then copy, buttons and link columns; the wordmark
  // letters rise from behind their mask once it is on screen, then the legal line fades in.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({
            defaults: { opacity: 0, y: 32 },
            scrollTrigger: { trigger: root.current, start: 'top 85%', once: true },
          })
          .from('[data-foot-word]', { y: 48, stagger: 0.06 })
          .from('[data-foot-copy]', {}, 0.35)
          .from('[data-foot-col]', { stagger: 0.1 }, 0.5);
        gsap
          .timeline({
            scrollTrigger: { trigger: '[data-wordmark]', start: 'top 95%', once: true },
          })
          .from('[data-wordmark] span', {
            yPercent: 130, // fully below the mask (cap height + bottom padding)
            duration: 1,
            ease: 'power3.inOut',
            stagger: 0.06,
          })
          .from('[data-foot-legal]', { opacity: 0, y: 16 }, '+=0.2');
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const columns: { label: string; links: [string, string][] }[] = [
    {
      label: vi.footer.product,
      links: [
        [vi.nav.browse, '/kham-pha'],
        [vi.nav.premium, '/premium'],
        [vi.footer.status, '/bao-tri'],
      ],
    },
    {
      label: vi.footer.community,
      links: [
        [vi.nav.feed, '/bang-tin'],
        [vi.footer.guidelines, '/quy-tac'],
      ],
    },
    {
      label: vi.nav.account,
      links: user
        ? [
            [vi.nav.profileShort, '/ho-so'],
            [vi.nav.library, '/thu-vien'],
          ]
        : [
            [vi.nav.login, '/dang-nhap'],
            [vi.nav.register, '/dang-ky'],
          ],
    },
  ];

  return (
    <footer
      ref={root}
      className={cn(
        CONTAINER,
        'pb-5 pt-[60px] tablet:pb-6 tablet:pt-20 desktop:pb-8 desktop:pt-[150px]',
      )}
    >
      <div className="flex flex-col gap-10 desktop:flex-row desktop:justify-between">
        <div className="flex max-w-[600px] flex-col gap-6">
          <h2 className="type-h2">
            {vi.footer.title.split(' ').map((w, i) => (
              <Fragment key={i}>
                <span data-foot-word className="inline-block">
                  {w}
                </span>{' '}
              </Fragment>
            ))}
          </h2>
          <p data-foot-copy className="type-body max-w-[420px] text-ink-muted">
            {vi.footer.about}
          </p>
          <div data-foot-col className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to={user ? '/thu-vien' : '/dang-ky'}>
                <RollText>{user ? vi.footer.ctaUser : vi.footer.ctaGuest}</RollText>
                <Arrow />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/premium">
                <RollText>{vi.nav.premium}</RollText>
              </Link>
            </Button>
          </div>
        </div>
        <nav
          aria-label={vi.footer.nav}
          className="grid grid-cols-2 gap-6 sm:grid-cols-3 desktop:grid-cols-[repeat(3,170.67px)]"
        >
          {columns.map((c) => (
            <div key={c.label} data-foot-col className="flex flex-col gap-4">
              <h3 className="type-body text-ink-muted">{c.label}</h3>
              <ul className="flex flex-col gap-1.5">
                {c.links.map(([label, to]) => (
                  <li key={label}>
                    <RollLink to={to} label={label} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div aria-hidden data-wordmark className="@container mt-16 tablet:mt-24">
        {/* Bottom padding keeps the descender of "y" inside the mask the letters rise out of. */}
        <p className="flex justify-between overflow-hidden pb-[0.24em] text-[19cqw] font-bold leading-[0.8] tracking-normal">
          {[...vi.brand.name].map((c, i) => (
            <span key={i} className="inline-block">
              {c}
            </span>
          ))}
        </p>
      </div>
      <div
        data-foot-legal
        className="type-body mt-4 flex flex-col gap-1 text-ink-muted sm:flex-row sm:justify-between"
      >
        <span>{vi.footer.copyright(new Date().getFullYear())}</span>
        <span>{vi.footer.imagery}</span>
      </div>
    </footer>
  );
}

/** The sign-in pages fill one screen; the giant footer would bury the form. */
const FOOTERLESS = ['/dang-nhap', '/dang-ky'];

export function AppShell() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useSmoothScroll();

  // Page transition: a short fade/rise on every route change.
  useGSAP(
    () => {
      scrollToTop();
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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-2.5 focus:text-background"
      >
        {vi.nav.skip}
      </a>
      <Header />
      <EmailVerification />
      <main id="main" ref={main} className="flex-1">
        <Outlet />
      </main>
      {!FOOTERLESS.includes(pathname) && <Footer />}
    </div>
  );
}

/**
 * Toasts for the API's redirects (?emailVerified=1|0 from the mailed link, ?error=google from a
 * failed Google sign-in), and a strip asking signed-in users to confirm their email.
 */
function EmailVerification() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const verified = params.get('emailVerified');
    const error = params.get('error');
    if (verified === null && error !== 'google') return;
    if (verified === '1') {
      toast.success(vi.auth.verifyDone);
      qc.invalidateQueries({ queryKey: ['me'] });
    } else if (verified === '0') toast.error(vi.auth.verifyFailed);
    if (error === 'google') toast.error(vi.auth.googleFailed);
    params.delete('emailVerified');
    params.delete('error');
    setParams(params, { replace: true });
  }, [params, setParams, qc]);

  if (!user || user.emailVerified) return null;
  const resend = async () => {
    setSending(true);
    try {
      await api.post('/auth/resend-verification');
      toast.success(vi.auth.verifySent(user.email));
    } catch {
      toast.error(vi.auth.verifySendFailed);
    } finally {
      setSending(false);
    }
  };
  return (
    <div role="status" className="border-b border-line">
      <p className={cn(CONTAINER, 'flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm')}>
        <span className="text-ink-muted">{vi.auth.verifyBanner(user.email)}</span>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="font-medium text-ink underline underline-offset-4 disabled:opacity-50"
        >
          {vi.auth.verifyResend}
        </button>
      </p>
    </div>
  );
}

/** Standard page container. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn(CONTAINER, 'pt-8 sm:pt-12', className)}>{children}</div>;
}
