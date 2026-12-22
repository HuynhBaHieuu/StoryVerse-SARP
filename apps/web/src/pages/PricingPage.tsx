import type { Plan } from '@storyverse/shared';
import {
  BookOpen,
  CalendarCheck,
  ChartColumn,
  Check,
  Crown,
  GraduationCap,
  Library,
  Minus,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useRef, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { CONTAINER } from '@/components/layout/AppShell';
import { Bento, IconTile, SECTION, SectionHead, Ticker, Words } from '@/components/layout/Sections';
import { PosterWall } from '@/components/domain/Poster';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { formatVnd } from '@/lib/format';
import {
  STEP_PX,
  scrollToY,
  stepRoom,
  useAppear,
  useScrollReveal,
  useStepScroll,
} from '@/lib/motion';
import { seedArt, workArt } from '@/lib/poster';
import { usePlans } from '@/lib/queries';
import { cn } from '@/lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');

const ART = [
  { ...seedArt('ben-do-cuoi'), title: 'Bến Đò Cuối', type: 'SERIES' },
  { ...seedArt('thanh-pho-khong-ngu-anime'), title: 'Thành Phố Không Ngủ', type: 'ANIME' },
  { ...seedArt('nguoi-gac-hai-dang'), title: 'Người Gác Hải Đăng', type: 'BOOK' },
  { ...seedArt('ky-uc-lam'), title: 'Ký Ức Lam', type: 'ANIME' },
  { ...seedArt('kiem-khach-song-huong'), title: 'Kiếm Khách Sông Hương', type: 'MANGA' },
  { ...seedArt('mua-ha-o-doi-thong'), title: 'Mùa Hạ Ở Đồi Thông', type: 'MOVIE' },
] as const;

/** Draper's Studio hero: giant heading, statement on the left over a logo ticker, photo right. */
function Hero() {
  const root = useRef<HTMLElement>(null);
  useAppear(root);
  return (
    <section
      ref={root}
      className={cn(
        CONTAINER,
        'flex flex-col gap-10 pb-[60px] pt-[60px] tablet:gap-20 tablet:pb-20 tablet:pt-20 desktop:pb-[150px] desktop:pt-[150px]',
      )}
    >
      <h1 className="type-h1">
        <Words text={vi.nav.premium} mode="appear" />
      </h1>
      <div className="flex flex-col gap-10 desktop:flex-row desktop:justify-between">
        {/* Below 1200px this column dissolves so the ticker can follow the picture, as in Draper. */}
        <div className="contents desktop:flex desktop:w-[476px] desktop:flex-col desktop:justify-between">
          <div data-appear className="flex flex-col items-start gap-6">
            <p className="type-title text-ink-muted">
              {vi.pricing.lead} <span className="text-ink">{vi.pricing.strong}</span>
            </p>
            <MockBadge />
          </div>
          <div data-appear className="order-last border-t border-line pt-8 desktop:order-none">
            <Ticker label={vi.pricing.perksLabel} seconds={30}>
              {vi.pricing.perks.map((p) => (
                <span key={p} className="type-body flex items-center gap-10 text-ink-muted">
                  {p}
                  <span aria-hidden>✦</span>
                </span>
              ))}
            </Ticker>
          </div>
        </div>
        <div
          data-appear="media"
          aria-hidden
          className="relative aspect-[3/2] overflow-hidden bg-black desktop:w-[816px] desktop:shrink-0"
        >
          <PosterWall works={[...ART]} />
        </div>
      </div>
    </section>
  );
}

/** Each plan's art: a seed work's photo, the price set on it like a ticket. */
const PLAN_ART: Record<Plan['id'], string> = {
  FREE: 'hem-so-9',
  STUDENT: 'mua-ha-o-doi-thong',
  PREMIUM_MONTHLY: 'thanh-pho-khong-ngu-anime',
  PREMIUM_YEARLY: 'nguoi-gac-hai-dang',
};

/** Draper's team card: 4:5 picture, then name and role; here the plan, its price and features. */
function PlanCard({ plan }: { plan: Plan }) {
  const free = plan.id === 'FREE';
  return (
    <article data-reveal="up" className="group flex flex-col gap-5">
      <div className="dark relative aspect-[4/5] overflow-hidden text-ink">
        <div
          aria-hidden
          className="absolute inset-0 transition-transform duration-700 ease-(--ease-draper) group-hover:scale-[1.03]"
          style={{
            background: `linear-gradient(0deg, rgb(0 0 0 / 0.6), transparent 45%), ${workArt(seedArt(PLAN_ART[plan.id]))}`,
          }}
        />
        {plan.highlighted && (
          <span className="absolute left-5 top-5 rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-background">
            {vi.pricing.popular}
          </span>
        )}
        <p className="absolute inset-x-5 bottom-5 flex items-baseline gap-1">
          <span className="text-[40px] font-bold leading-none tracking-[-0.045em] tabular-nums tablet:text-[44px]">
            {free ? vi.pricing.free : formatVnd(plan.priceVnd)}
          </span>
          {plan.period && (
            <span className="type-body opacity-80">
              {plan.period === 'month' ? vi.pricing.perMonth : vi.pricing.perYear}
            </span>
          )}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 className="type-title">{plan.name}</h3>
        <p className="type-body text-ink-muted">{plan.tagline}</p>
      </div>
      <ul className="flex flex-1 flex-col gap-2 border-t border-line pt-5">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2.5 text-base">
            <Check className="mt-1 size-4 shrink-0 text-jade" aria-hidden />
            {f}
          </li>
        ))}
      </ul>
      <Button
        size="lg"
        className="self-start"
        variant={plan.highlighted ? 'default' : 'outline'}
        disabled={free}
        onClick={() => toast(vi.pricing.paymentNote)}
      >
        {free ? (
          vi.pricing.current
        ) : (
          <>
            <RollText>{vi.pricing.choose(plan.name)}</RollText>
            <Arrow />
          </>
        )}
      </Button>
    </article>
  );
}

function Plans() {
  const root = useRef<HTMLElement>(null);
  const { data, isLoading, isError, error, refetch } = usePlans();
  useScrollReveal(root, [data]);
  return (
    <section ref={root} aria-labelledby="plans-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION, 'flex flex-col gap-10 tablet:gap-20')}>
        <SectionHead id="plans-title" title={vi.pricing.plansTitle} lead={vi.pricing.paymentNote} />
        {isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : (
          <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 desktop:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="aspect-[4/5] animate-pulse bg-surface-2" />
                ))
              : data!.map((p) => <PlanCard key={p.id} plan={p} />)}
          </div>
        )}
      </div>
    </section>
  );
}

const FEATURE_ICONS: LucideIcon[] = [Sparkles, BookOpen, ChartColumn, Library];
/** The seed work whose photo stands behind each feature's icon. */
const FEATURE_ART = [
  'ky-uc-lam',
  'nguoi-gac-hai-dang',
  'thanh-pho-khong-ngu-ln',
  'kiem-khach-song-huong',
];

/**
 * Draper's Studio services: on desktop (motion allowed) the stage pins while each 810px of
 * scroll brings the next feature; its title rises through a mask and the picture cross-fades.
 * Elsewhere the features simply stack.
 */
function Features() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const items = vi.pricing.features;
  const step = useStepScroll(stage, items.length);
  useScrollReveal(root);

  const go = (i: number) => {
    const top = stage.current!.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + i * STEP_PX + 1);
  };

  return (
    <section ref={root} aria-labelledby="features-title" className="border-t border-line">
      <div className={cn(CONTAINER, 'pt-[60px] tablet:pt-20 desktop:pt-[150px]')}>
        <SectionHead
          id="features-title"
          title={vi.pricing.featuresTitle}
          lead={vi.pricing.featuresLead}
        />
      </div>
      <div
        ref={stage}
        className="motion-safe:desktop:h-[calc(100svh+var(--room))]"
        style={{ '--room': `${stepRoom(items.length)}px` } as CSSProperties}
      >
        <div
          className={cn(
            CONTAINER,
            'pb-[60px] pt-10 tablet:pb-20 tablet:pt-20 desktop:pb-[150px] motion-safe:desktop:sticky motion-safe:desktop:top-0 motion-safe:desktop:flex motion-safe:desktop:h-svh motion-safe:desktop:items-center motion-safe:desktop:py-0',
          )}
        >
          <div className="flex w-full items-start gap-6">
            <ol className="hidden w-[334px] shrink-0 flex-col gap-3.5 pt-2 motion-safe:desktop:flex">
              {items.map((f, i) => (
                <li key={f.title}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === step || undefined}
                    className={cn(
                      'type-body flex gap-3 rounded-sm transition-colors duration-500 ease-(--ease-draper)',
                      i === step ? 'text-ink' : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    <span className="tabular-nums text-ink-muted">{pad(i + 1)}</span>
                    {f.title}
                  </button>
                </li>
              ))}
            </ol>
            <div className="relative flex min-w-0 flex-1 flex-col gap-12 tablet:gap-16">
              {items.map((f, i) => {
                // -1: already shown, 0: on stage, 1: still to come (always 0 when stacked).
                const at = step < 0 ? 0 : Math.sign(i - step);
                const Icon = FEATURE_ICONS[i]!;
                const tone = [0, 3, 2, 6][i]!;
                return (
                  <article
                    key={f.title}
                    data-reveal
                    className={cn(
                      'flex flex-col gap-4 tablet:gap-6',
                      i > 0 &&
                        'motion-safe:desktop:absolute motion-safe:desktop:inset-x-0 motion-safe:desktop:top-0',
                      at !== 0 && 'pointer-events-none',
                    )}
                  >
                    <div className="-my-[0.1em] overflow-hidden py-[0.1em]">
                      <h3
                        className={cn(
                          'type-display transition-transform duration-[800ms] ease-(--ease-draper)',
                          at > 0 && 'translate-y-[130%]',
                          at < 0 && '-translate-y-[130%]',
                        )}
                      >
                        {f.title}
                      </h3>
                    </div>
                    <div className="flex flex-col gap-4 tablet:gap-6 desktop:flex-row desktop:items-end">
                      <div
                        aria-hidden
                        className={cn(
                          'grid aspect-[3/2] place-items-center transition-opacity duration-700 ease-(--ease-draper) desktop:aspect-[4/3] desktop:w-[57%] desktop:shrink-0',
                          at !== 0 && 'opacity-0',
                        )}
                        style={{ background: workArt(seedArt(FEATURE_ART[i]!), true) }}
                      >
                        <IconTile icon={Icon} tone={tone} className="size-28 tablet:size-40" />
                      </div>
                      <div
                        className={cn(
                          'flex flex-col gap-4 transition-[opacity,transform] duration-700 ease-(--ease-draper)',
                          at !== 0 && 'translate-y-4 opacity-0',
                        )}
                      >
                        <p className="type-body max-w-[440px] text-ink-muted">{f.body}</p>
                        <ul className="flex flex-wrap gap-2">
                          {f.chips.map((c) => (
                            <li
                              key={c}
                              className="flex h-9 items-center rounded-full border border-line px-3.5 text-base font-bold"
                            >
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Draper's metrics bento with the numbers people ask about before upgrading. */
function Numbers() {
  const root = useRef<HTMLElement>(null);
  useScrollReveal(root);
  const [big, ...rest] = vi.pricing.numbers;
  const icons = [CalendarCheck, GraduationCap, BookOpen];
  return (
    <section ref={root} aria-labelledby="numbers-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION, 'flex flex-col gap-10 tablet:gap-20')}>
        <SectionHead
          id="numbers-title"
          title={vi.pricing.numbersTitle}
          lead={vi.pricing.numbersLead}
        />
        <Bento
          visual={<IconTile icon={Crown} tone={0} className="size-40 tablet:size-[280px]" />}
          lead={big!}
          tiles={rest.map((m, i) => ({ ...m, icon: icons[i]!, tone: [3, 2, 6][i]! }))}
        />
      </div>
    </section>
  );
}

function Cell({ value }: { value: boolean | string }) {
  if (value === true) return <Check className="mx-auto size-5 text-jade" aria-label="Có" />;
  if (value === false)
    return <Minus className="mx-auto size-5 text-ink-muted/50" aria-label="Không" />;
  return <span>{value}</span>;
}

function Compare() {
  const root = useRef<HTMLElement>(null);
  useScrollReveal(root);
  return (
    <section ref={root} aria-labelledby="compare-title" className="border-t border-line">
      <div className={cn(CONTAINER, SECTION, 'flex flex-col gap-10 tablet:gap-20')}>
        <SectionHead id="compare-title" title={vi.pricing.compare} />
        <div data-reveal className="-mx-5 overflow-x-auto px-5 tablet:mx-0 tablet:px-0">
          <table className="type-body w-full min-w-[640px] text-left">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-5 pr-4 font-bold">
                  {vi.pricing.feature}
                </th>
                <th scope="col" className="w-[18%] px-4 py-5 text-center font-bold">
                  {vi.pricing.free}
                </th>
                <th scope="col" className="w-[18%] px-4 py-5 text-center font-bold">
                  Sinh viên
                </th>
                <th scope="col" className="w-[18%] px-4 py-5 text-center font-bold text-ink">
                  Premium
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {vi.pricing.rows.map(([label, ...cells]) => (
                <tr key={label}>
                  <th scope="row" className="py-5 pr-4 font-bold">
                    {label}
                  </th>
                  {cells.map((c, i) => (
                    <td key={i} className="px-4 py-5 text-center">
                      <Cell value={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default function PricingPage() {
  return (
    <div>
      <Hero />
      <Plans />
      <Features />
      <Numbers />
      <Compare />
    </div>
  );
}
