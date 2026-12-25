import type { Plan } from '@storyverse/shared';
import {
  BookOpen,
  ChartColumn,
  Check,
  Crown,
  Info,
  Library,
  Minus,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { formatVnd } from '@/lib/format';
import { usePlans } from '@/lib/queries';
import { cn } from '@/lib/utils';

const ICONS: LucideIcon[] = [Sparkles, BookOpen, ChartColumn, Library];

function PlanCard({ plan, onChoose, index }: { plan: Plan; onChoose: () => void; index: number }) {
  const free = plan.id === 'FREE';
  return (
    <article
      className={cn(
        'panel relative flex animate-[rise_.45s_var(--ease-out)_both] flex-col p-6 transition-[transform,border-color] duration-300 hover:-translate-y-1',
        plan.highlighted && 'border-lantern/60 shadow-[0_24px_60px_-30px_rgb(242_242_239/0.8)]',
      )}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      {plan.highlighted && (
        <span className="absolute -top-3 left-6 inline-flex items-center gap-1.5 rounded-full bg-lantern px-3 py-1 text-xs font-semibold text-[#060606]">
          <Crown className="size-3.5" aria-hidden /> {t.premium.popular}
        </span>
      )}
      <h3 className="t-section">{plan.name}</h3>
      <p className="t-meta mt-1 min-h-10">{plan.tagline}</p>
      <p className="mt-5 flex items-baseline gap-1">
        <span className="font-display text-4xl font-bold tabular-nums">
          {free ? t.premium.free : formatVnd(plan.priceVnd)}
        </span>
        {plan.period && (
          <span className="text-sm text-ink-muted">
            {plan.period === 'month' ? t.premium.perMonth : t.premium.perYear}
          </span>
        )}
      </p>
      <ul className="mt-5 flex-1 space-y-2.5 border-t border-line pt-5 text-sm">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-jade" aria-hidden />
            {f}
          </li>
        ))}
      </ul>
      <Button
        className="mt-6 w-full"
        variant={plan.highlighted ? 'default' : 'outline'}
        disabled={free}
        onClick={onChoose}
      >
        {free ? t.premium.current : t.premium.choose}
      </Button>
    </article>
  );
}

const Cell = ({ v }: { v: boolean | string }) =>
  typeof v === 'string' ? (
    <span className="text-sm">{v}</span>
  ) : v ? (
    <Check className="mx-auto size-[18px] text-jade" aria-label="Có" />
  ) : (
    <Minus className="mx-auto size-[18px] text-ink-faint" aria-label="Không" />
  );

export default function PricingPage() {
  const plans = usePlans();
  const [chosen, setChosen] = useState<Plan | null>(null);
  return (
    <div className="gutter pt-10 tablet:pt-16">
      <header className="stagger mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-[#171815]/85 px-3.5 py-1.5 text-xs font-semibold text-lantern-soft">
          <Crown className="size-3.5" aria-hidden /> Premium
        </p>
        <h1 className="t-display mt-4">{t.premium.title}</h1>
        <p className="mt-4 text-lg text-ink-muted text-pretty">{t.premium.lead}</p>
      </header>

      <p className="panel mx-auto mt-8 flex max-w-3xl items-start gap-3 px-5 py-3.5 text-sm text-ink-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-lantern" aria-hidden />
        <span>
          {t.premium.payNote} {t.premium.priceNote} <MockBadge />
        </span>
      </p>

      <section className="mt-10" aria-label={vi.pricing.plansTitle}>
        {plans.isError ? (
          <ErrorState error={plans.error} onRetry={() => plans.refetch()} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 desktop:grid-cols-4">
            {plans.isLoading
              ? [0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[420px] rounded-2xl" />)
              : plans.data!.map((p, i) => (
                  <PlanCard key={p.id} plan={p} index={i} onChoose={() => setChosen(p)} />
                ))}
          </div>
        )}
      </section>

      <section className="mt-16" aria-labelledby="perks-title">
        <h2 id="perks-title" className="t-page text-center">
          {t.premium.perksTitle}
        </h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 desktop:grid-cols-4">
          {vi.pricing.features.map((f, i) => {
            const Icon = ICONS[i % ICONS.length]!;
            return (
              <li key={f.title} className="panel p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-mode-soft text-mode">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="t-card mt-4 text-base">{f.title}</h3>
                <p className="t-meta mt-1.5">{f.body}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {f.chips.map((c) => (
                    <li
                      key={c}
                      className="rounded-full bg-white/[0.07] px-2.5 py-1 text-xs text-ink-muted"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="compare-title">
        <h2 id="compare-title" className="t-page text-center">
          {t.premium.compare}
        </h2>
        <div className="panel mt-8 overflow-x-auto" data-lenis-prevent>
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-line text-sm text-ink-muted">
                <th scope="col" className="px-5 py-4 font-medium">
                  {t.premium.feature}
                </th>
                {['Miễn phí', 'Premium', 'Sinh viên'].map((h) => (
                  <th key={h} scope="col" className="px-5 py-4 text-center font-semibold text-ink">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vi.pricing.rows.map(([name, ...cells]) => (
                <tr key={name} className="border-b border-line last:border-0 hover:bg-white/[0.03]">
                  <th scope="row" className="px-5 py-3.5 text-sm font-medium">
                    {name}
                  </th>
                  {cells.map((c, i) => (
                    <td key={i} className="px-5 py-3.5 text-center">
                      <Cell v={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-3xl" aria-labelledby="faq-title">
        <h2 id="faq-title" className="t-page text-center">
          {t.premium.faqTitle}
        </h2>
        <div className="mt-6 space-y-3">
          {t.premium.faq.map(([q, a]) => (
            <details key={q} className="panel group px-5 py-4">
              <summary className="t-card flex cursor-pointer list-none items-center justify-between gap-4 text-base">
                {q}
                <span
                  aria-hidden
                  className="text-xl text-ink-muted transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="t-meta mt-2.5">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <Dialog open={!!chosen} onOpenChange={(o) => !o && setChosen(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.premium.checkoutTitle}</DialogTitle>
            <DialogDescription>{chosen && t.premium.checkoutBody(chosen.name)}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setChosen(null)}>{t.premium.checkoutOk}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
