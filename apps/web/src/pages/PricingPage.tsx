import type { Plan } from '@storyverse/shared';
import { Check, Minus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Page } from '@/components/layout/AppShell';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { formatVnd } from '@/lib/format';
import { usePlans } from '@/lib/queries';
import { cn } from '@/lib/utils';

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div
      className={cn(
        'relative flex flex-col rounded-xl border bg-surface p-6',
        plan.highlighted &&
          'border-lantern shadow-[0_0_0_1px_var(--lantern),0_30px_60px_-30px_var(--lantern)] md:-my-4 md:py-10',
      )}
    >
      {plan.highlighted && (
        <span className="absolute -top-3 left-6 rounded-full bg-lantern px-3 py-0.5 text-xs font-bold text-[var(--on-lantern)]">
          {vi.pricing.popular}
        </span>
      )}
      <h2 className="text-2xl font-bold">{plan.name}</h2>
      <p className="mt-2 min-h-12 text-sm text-ink-muted">{plan.tagline}</p>
      <p className="mt-5 font-display text-4xl font-extrabold tabular-nums">
        {plan.priceVnd ? formatVnd(plan.priceVnd) : vi.pricing.free}
        {plan.period && (
          <span className="text-base font-medium text-ink-muted">
            {plan.period === 'month' ? vi.pricing.perMonth : vi.pricing.perYear}
          </span>
        )}
      </p>
      <ul className="mt-6 flex-1 space-y-2.5 text-sm">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-jade" aria-hidden />
            {f}
          </li>
        ))}
      </ul>
      <Button
        className="mt-8 w-full"
        variant={plan.highlighted ? 'default' : 'outline'}
        disabled={plan.id === 'FREE'}
        onClick={() => toast(vi.pricing.paymentNote)}
      >
        {plan.id === 'FREE' ? vi.pricing.current : vi.pricing.choose(plan.name)}
      </Button>
    </div>
  );
}

function Cell({ value }: { value: boolean | string }) {
  if (value === true) return <Check className="mx-auto size-5 text-jade" aria-label="Có" />;
  if (value === false)
    return <Minus className="mx-auto size-5 text-ink-muted/50" aria-label="Không" />;
  return <span className="text-sm">{value}</span>;
}

export default function PricingPage() {
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const { data, isLoading, isError, error, refetch } = usePlans();
  const visible = data?.filter((p) => p.id === 'FREE' || p.id === 'STUDENT' || p.period === period);

  return (
    <Page>
      <header className="mx-auto max-w-2xl text-center">
        <div className="mb-4 flex justify-center">
          <MockBadge />
        </div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{vi.pricing.title}</h1>
        <p className="mt-4 text-ink-muted">{vi.pricing.subtitle}</p>
        <div
          role="radiogroup"
          aria-label="Chu kỳ thanh toán"
          className="mt-8 inline-flex rounded-full border bg-surface p-1"
        >
          {(['month', 'year'] as const).map((p) => (
            <button
              key={p}
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-full px-5 py-2 text-sm font-semibold transition-colors',
                period === p ? 'bg-ink text-background' : 'text-ink-muted hover:text-ink',
              )}
            >
              {p === 'month' ? vi.pricing.monthly : vi.pricing.yearly}
            </button>
          ))}
        </div>
      </header>

      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <div className="mx-auto mt-14 grid max-w-5xl items-stretch gap-6 md:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-96 animate-pulse rounded-xl bg-surface-2" />
              ))
            : visible!.map((p) => <PlanCard key={p.id} plan={p} />)}
        </div>
      )}

      <section className="mx-auto mt-20 max-w-5xl" aria-labelledby="compare-title">
        <h2 id="compare-title" className="text-2xl font-bold">
          {vi.pricing.compare}
        </h2>
        <div className="mt-5 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[560px] text-left">
            <thead className="bg-surface-2/60 text-sm">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {vi.pricing.feature}
                </th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">
                  {vi.pricing.free}
                </th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">
                  Sinh viên
                </th>
                <th scope="col" className="px-4 py-3 text-center font-semibold text-lantern">
                  Premium
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {vi.pricing.rows.map(([label, ...cells]) => (
                <tr key={label}>
                  <th scope="row" className="px-4 py-3 text-sm font-normal">
                    {label}
                  </th>
                  {cells.map((c, i) => (
                    <td key={i} className="px-4 py-3 text-center">
                      <Cell value={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-ink-muted">{vi.pricing.paymentNote}</p>
      </section>
    </Page>
  );
}
