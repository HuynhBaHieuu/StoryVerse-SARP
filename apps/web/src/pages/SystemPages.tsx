import { Wrench } from 'lucide-react';
import { Link, useRouteError } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { Poster } from '@/components/domain/Poster';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col px-5 py-8 sm:px-10">
      <Logo />
      <div className="flex flex-1 items-center justify-center py-12">{children}</div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-[1fr_260px]">
      <div>
        <p className="font-display text-[clamp(5rem,16vw,10rem)] font-extrabold leading-none tracking-tighter text-lantern">
          {vi.system.notFoundCode}
        </p>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{vi.system.notFoundTitle}</h1>
        <p className="mt-3 max-w-[48ch] text-ink-muted">{vi.system.notFoundBody}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/">{vi.system.home}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/kham-pha">{vi.nav.browse}</Link>
          </Button>
        </div>
      </div>
      <Poster
        work={{ slug: 'chuong-chua-viet', title: 'Chương chưa được viết', type: 'BOOK' }}
        className="mx-auto w-48 rotate-3 md:w-full"
      />
    </div>
  );
}

export function ErrorPage() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <Frame>
      <div className="max-w-lg text-center">
        <h1 className="text-4xl font-extrabold">{vi.system.errorTitle}</h1>
        <p className="mt-3 text-ink-muted">{vi.system.errorBody}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={() => location.reload()}>{vi.system.reload}</Button>
          <Button asChild variant="outline">
            <a href="/">{vi.system.home}</a>
          </Button>
        </div>
      </div>
    </Frame>
  );
}

export function MaintenancePage() {
  return (
    <Frame>
      <div className="max-w-lg text-center">
        <span className="mx-auto mb-6 grid size-16 place-items-center rounded-full bg-lantern/15 text-lantern">
          <Wrench className="size-7" aria-hidden />
        </span>
        <h1 className="text-4xl font-extrabold">{vi.system.maintenanceTitle}</h1>
        <p className="mt-3 text-ink-muted">{vi.system.maintenanceBody}</p>
        <div className="mx-auto mt-8 h-1.5 w-56 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full w-2/3 rounded-full bg-lantern" />
        </div>
      </div>
    </Frame>
  );
}
