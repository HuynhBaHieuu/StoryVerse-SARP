import { BookMarked, Home, Library, MessageCircle, Search, Users } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Arrow, RollLink, RollText } from '@/components/ui/roll-text';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useMode } from '@/lib/mode';
import {
  gsap,
  MOTION_OK,
  ScrollTrigger,
  scrollToTop,
  useGSAP,
  useSmoothScroll,
} from '@/lib/motion';
import { cn } from '@/lib/utils';
import { Cosmos, type CosmosLook } from './Cosmos';
import { Logo } from './Logo';
import { MessagesPanel } from './MessagesPanel';
import { ModeSwitcher } from './ModeSwitcher';
import { NotificationsMenu } from './NotificationsMenu';
import { SearchOverlay } from './SearchOverlay';
import { UserMenu } from './UserMenu';

/** Gutter of the introduction page (Draper layout): 20px phones, 40px from tablet, 1440px at most. */
export const CONTAINER = 'mx-auto w-full max-w-[1440px] px-5 tablet:px-10';

/** The private shelf of imported files only belongs to the reading space. */
const navFor = (mode: string) => [
  { to: '/trang-chu', label: t.nav.home, short: t.nav.home, icon: Home },
  { to: '/thu-vien', label: t.nav.library, short: t.nav.library, icon: Library },
  ...(mode === 'book'
    ? [{ to: '/tu-sach', label: t.nav.shelf, short: t.nav.shelfShort, icon: BookMarked }]
    : []),
  { to: '/cong-dong', label: t.nav.community, short: t.nav.community, icon: Users },
];

/** Which nebula a route sits on. Detail and discovery follow the active space. */
function lookFor(pathname: string, mode: CosmosLook): CosmosLook {
  if (pathname === '/') return 'intro';
  if (/^\/(trang-chu|tac-pham)/.test(pathname)) return mode;
  if (pathname.startsWith('/tu-sach')) return 'book';
  return 'app';
}

function DesktopNav() {
  const { pathname } = useLocation();
  const { mode } = useMode();
  const NAV = navFor(mode);
  const list = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);

  // The indicator slides to the active link; it is measured, so it follows any label width.
  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
      setBar(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [pathname, mode]);

  return (
    <nav aria-label={vi.nav.mainLabel} className="hidden min-w-0 tablet:block">
      <ul ref={list} className="relative flex items-center">
        {NAV.map((n) => (
          <li key={n.to}>
            <NavLink
              to={n.to}
              className="block whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink/80 transition-colors duration-200 hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink desktop:px-3.5"
            >
              {n.label}
            </NavLink>
          </li>
        ))}
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute -bottom-[13px] left-0 h-0.5 rounded-full bg-linear-to-r from-lantern-soft to-mode transition-[transform,width,opacity] duration-[350ms] ease-(--ease-out)',
            bar ? 'opacity-100' : 'opacity-0',
          )}
          style={bar ? { width: bar.w - 24, transform: `translateX(${bar.x + 12}px)` } : undefined}
        />
      </ul>
    </nav>
  );
}

function MobileNav() {
  const { mode } = useMode();
  const NAV = navFor(mode);
  return (
    <nav
      aria-label={vi.nav.mainLabel}
      className="glass fixed inset-x-0 bottom-0 z-40 rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] tablet:hidden"
    >
      <ul className={cn('grid', NAV.length === 4 ? 'grid-cols-4' : 'grid-cols-3')}>
        {NAV.map(({ to, short, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className="group/tab flex h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-muted transition-colors aria-[current=page]:text-ink"
            >
              <span className="relative grid h-7 w-12 place-items-center rounded-full transition-colors duration-300 group-aria-[current=page]/tab:bg-mode-soft">
                <Icon className="size-[18px] group-aria-[current=page]/tab:text-mode" aria-hidden />
              </span>
              <span className="max-w-full truncate px-1">{short}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Header({ onSearch, onMessages }: { onSearch: () => void; onMessages: () => void }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className="sticky top-0 z-40 border-b border-transparent transition-[background-color,border-color,backdrop-filter] duration-300 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-28 before:bg-linear-to-b before:from-[#060606]/85 before:via-[#060606]/45 before:to-transparent before:transition-opacity before:duration-300 data-[scrolled=true]:before:opacity-0 data-[scrolled=true]:border-line data-[scrolled=true]:bg-[#0a0a09]/72 data-[scrolled=true]:backdrop-blur-xl data-[scrolled=true]:backdrop-saturate-150"
    >
      {/* The home page runs wider than the rest; its header lines up with it. */}
      <div
        className={cn(
          'gutter flex h-16 items-center gap-2 desktop:gap-6',
          pathname === '/trang-chu' && '[--gutter-max:2560px]',
        )}
      >
        <Logo className="mr-1 desktop:mr-2" />
        <DesktopNav />
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full text-ink"
            onClick={onSearch}
            aria-label={t.nav.search}
            aria-keyshortcuts="Control+K"
            data-testid="open-search"
          >
            <Search className="size-[18px]!" />
          </Button>
          {user && (
            <Button
              variant="ghost"
              size="icon"
              className="hidden rounded-full text-ink tablet:inline-flex"
              onClick={onMessages}
              aria-label={t.nav.messages}
              data-testid="open-messages"
            >
              <MessageCircle className="size-[18px]!" />
            </Button>
          )}
          {user && <NotificationsMenu />}
          <ModeSwitcher className="ml-1.5" />
          {user ? (
            <span className="ml-1.5 flex">
              <UserMenu onMessages={onMessages} />
            </span>
          ) : (
            <span className="ml-1.5 flex items-center gap-1.5">
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link to="/dang-nhap">{t.nav.login}</Link>
              </Button>
              <Button asChild className="max-sm:px-3">
                <Link to="/dang-ky">{t.nav.register}</Link>
              </Button>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

/** Compact footer of the application pages. */
function AppFooter() {
  const { user } = useAuth();
  const groups: { label: string; links: [string, string][] }[] = [
    {
      label: t.nav.footer.explore,
      links: [
        [t.nav.home, '/trang-chu'],
        [t.nav.community, '/cong-dong'],
      ],
    },
    {
      label: t.nav.footer.account,
      links: user
        ? [
            [t.nav.library, '/thu-vien'],
            [t.nav.profile, '/ho-so'],
            [t.nav.settings, '/cai-dat'],
          ]
        : [
            [t.nav.login, '/dang-nhap'],
            [t.nav.register, '/dang-ky'],
          ],
    },
    {
      label: t.nav.footer.more,
      links: [
        [t.nav.footer.introPage, '/'],
        [t.nav.premium, '/premium'],
        [t.nav.footer.guidelines, '/quy-tac'],
      ],
    },
  ];
  return (
    <footer className="mt-20 border-t border-line bg-[#07060d]/55 backdrop-blur-sm tablet:mt-28">
      <div className="gutter grid gap-10 py-10 tablet:grid-cols-[1.4fr_2fr] tablet:py-12">
        <div className="max-w-sm space-y-3">
          <Logo />
          <p className="text-sm text-ink-muted">{t.nav.footer.about}</p>
        </div>
        <nav aria-label={vi.footer.nav} className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {groups.map((g) => (
            <div key={g.label}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-faint">
                {g.label}
              </h2>
              <ul className="mt-3 space-y-2">
                {g.links.map(([label, to]) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="rounded text-sm text-ink-muted transition-colors hover:text-ink"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="gutter flex flex-col gap-1 border-t border-line py-5 text-xs text-ink-faint sm:flex-row sm:justify-between max-tablet:pb-[calc(1.25rem+58px+env(safe-area-inset-bottom))]">
        <span>{t.nav.footer.rights(new Date().getFullYear())}</span>
        <span>{vi.footer.imagery}</span>
      </div>
    </footer>
  );
}

/** The introduction page's large editorial footer (the teammate's Draper design). */
function IntroFooter() {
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
        [t.nav.home, '/trang-chu'],
        [vi.nav.premium, '/premium'],
        [vi.footer.status, '/bao-tri'],
      ],
    },
    {
      label: vi.footer.community,
      links: [
        [t.nav.community, '/cong-dong'],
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

export function AppShell() {
  const { pathname } = useLocation();
  const { mode } = useMode();
  const main = useRef<HTMLElement>(null);
  const [searching, setSearching] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const intro = pathname === '/';
  useSmoothScroll();

  // Ctrl/⌘+K and "/" open the search from anywhere outside a text field.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest(
        'input, textarea, select, [contenteditable]',
      );
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setSearching(true);
      }
    };
    // Pages ask for the catalogue search with this event (the tracking list's "add" button).
    const open = () => setSearching(true);
    window.addEventListener('keydown', on);
    window.addEventListener('sv:search', open);
    return () => {
      window.removeEventListener('keydown', on);
      window.removeEventListener('sv:search', open);
    };
  }, []);

  // Page transition: the old page is already gone, the new one fades and rises in.
  useGSAP(
    () => {
      scrollToTop();
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          main.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', clearProps: 'transform,opacity' },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [pathname] },
  );

  // Switching space: content dips out and back while the nebula crossfades underneath.
  const firstMode = useRef(true);
  useGSAP(
    () => {
      if (firstMode.current) {
        firstMode.current = false;
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          main.current,
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.36, ease: 'power2.out', clearProps: 'transform,opacity' },
        );
      });
      return () => mm.revert();
    },
    { dependencies: [mode] },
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
      <Cosmos look={lookFor(pathname, mode)} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-2.5 focus:text-background"
      >
        {vi.nav.skip}
      </a>
      <Header onSearch={() => setSearching(true)} onMessages={() => setMessaging(true)} />
      <EmailVerification />
      <main id="main" ref={main} className="flex-1">
        <Outlet />
      </main>
      {intro ? (
        <div className="draper max-tablet:pb-[58px]">
          <IntroFooter />
        </div>
      ) : (
        <AppFooter />
      )}
      <MobileNav />
      <SearchOverlay open={searching} onOpenChange={setSearching} />
      <MessagesPanel open={messaging} onOpenChange={setMessaging} />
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
    <div
      role="status"
      className="relative z-30 border-b border-line bg-lantern/[0.07] backdrop-blur-md"
    >
      <p className={'gutter flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm'}>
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

/** Standard page container for application pages. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('gutter pt-6 tablet:pt-10', className)}>{children}</div>;
}
