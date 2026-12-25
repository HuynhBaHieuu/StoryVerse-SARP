import { useRef, type ReactNode } from 'react';
import { Link, useRouteError } from 'react-router-dom';
import { Cosmos } from '@/components/layout/Cosmos';
import { Logo } from '@/components/layout/Logo';
import { Orbit, type OrbitCard, type OrbitShapes } from '@/components/ui/orbit';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { gsap, MOTION_OK, useGSAP } from '@/lib/motion';
import { workCards } from '@/lib/poster';
import { useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** Draper's 404 ring settings (docs/research/…/404-316556f0/PAGE_TOPOLOGY.md). */
const RING: OrbitShapes = {
  desktop: { tiltX: -14, tiltZ: -10, bandHeight: 0.24, centerY: 0.44, ringSize: 0.34, inset: 200 },
  tablet: { centerY: 0.42, ringSize: 0.4, inset: 80 },
  phone: { bandHeight: 0.28, centerY: 0.4, ringSize: 0.46, inset: 20 },
};

/**
 * Full-height dark stage shared by the system pages: the giant word (with the ring when there
 * are cards) and a bottom row, the message on the left and the way out on the right.
 */
function Stage({
  word,
  cards = [],
  title,
  body,
  question,
  action,
  inShell = false,
}: {
  word: string;
  cards?: OrbitCard[];
  title: string;
  body: string;
  question: string;
  action: ReactNode;
  /** Inside AppShell the stage slides under the header, like the home hero. */
  inShell?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from('[data-stage-line]', { y: 32, opacity: 0, stagger: 0.35, delay: 0.36 });
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return (
    <section
      ref={root}
      className={cn(
        'draper relative flex h-svh min-h-[560px] flex-col justify-end overflow-clip px-5 pb-[30px] text-ink tablet:px-10',
        inShell && '-mt-16',
      )}
    >
      {!inShell && (
        <>
          <Cosmos look="intro" dim />
          <div className="absolute inset-x-5 top-0 z-[2] flex h-16 items-center tablet:inset-x-10">
            <Logo />
          </div>
        </>
      )}
      <Orbit word={word} cards={cards} shapes={RING} />
      <div className="relative z-[1] flex flex-col gap-5 desktop:flex-row desktop:items-end desktop:justify-between">
        <div data-stage-line className="max-w-[520px]">
          <h1 className="type-title">{title}</h1>
          <p className="type-title text-ink-muted">{body}</p>
        </div>
        <div data-stage-line className="type-title desktop:text-right">
          <p>{question}</p>
          {action}
        </div>
      </div>
    </section>
  );
}

const actionClass = 'type-title inline-flex items-center gap-2.5 rounded-sm';

export function NotFoundPage() {
  const works = useWorks({ sort: 'popular', pageSize: 12 });
  if (works.isLoading) return <div className="-mt-16 h-svh" />;
  return (
    <Stage
      inShell
      word={vi.system.notFoundCode}
      cards={workCards(works.data?.items ?? [])}
      title={vi.system.notFoundTitle}
      body={vi.system.notFoundBody}
      question={vi.system.lost}
      action={
        <Link to="/" className={actionClass}>
          <RollText>{vi.system.home}</RollText>
          <Arrow className="size-5!" />
        </Link>
      }
    />
  );
}

export function ErrorPage() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <Stage
      word={vi.system.errorWord}
      title={vi.system.errorTitle}
      body={vi.system.errorBody}
      question={vi.system.errorQuestion}
      action={
        <button type="button" onClick={() => location.reload()} className={actionClass}>
          <RollText>{vi.system.reload}</RollText>
          <Arrow className="size-5!" />
        </button>
      }
    />
  );
}

export function MaintenancePage() {
  return (
    <Stage
      word={vi.system.maintenanceWord}
      title={vi.system.maintenanceTitle}
      body={vi.system.maintenanceBody}
      question={vi.system.maintenanceQuestion}
      action={
        <a href="/" className={actionClass}>
          <RollText>{vi.system.retry}</RollText>
          <Arrow className="size-5!" />
        </a>
      }
    />
  );
}
