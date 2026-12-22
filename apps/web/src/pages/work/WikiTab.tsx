import type { WorkDetail } from '@storyverse/shared';
import { BookMarked, Lock } from 'lucide-react';
import { useState } from 'react';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { EmptyState, ErrorState, MockBadge } from '@/components/domain/States';
import { vi } from '@/i18n/vi';
import { useWiki } from '@/lib/queries';
import { cn } from '@/lib/utils';

export function WikiTab({ work }: { work: WorkDetail }) {
  const { data, isLoading, isError, error, refetch } = useWiki(work.slug);
  const [activeId, setActiveId] = useState<string | null>(null);
  const progress = work.myProgress;
  const reached = progress?.status === 'COMPLETED' ? Infinity : (progress?.currentOrderIndex ?? 0);
  const active = data?.find((e) => e.id === activeId) ?? data?.[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="type-title">{vi.wiki.title}</h2>
          <p className="type-body mt-2 max-w-[420px] text-ink-muted">{vi.wiki.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <MilestoneBadge tone="current">
            {progress?.currentLabel
              ? vi.progress.at(progress.currentLabel)
              : vi.progress.notStarted}
          </MilestoneBadge>
          <MockBadge />
        </div>
      </div>
      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="h-72 animate-pulse bg-surface-2" />
      ) : !data?.length || !active ? (
        <EmptyState icon={BookMarked} title={vi.wiki.emptyTitle} body={vi.wiki.emptyBody} />
      ) : (
        <div className="grid gap-6 md:grid-cols-[240px_1fr]">
          <nav
            aria-label={vi.wiki.title}
            className="scrollbar-none flex gap-2 overflow-x-auto md:flex-col md:overflow-visible"
          >
            {data.map((e) => {
              const locked = e.facts.filter((f) => f.revealAt > reached).length;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setActiveId(e.id)}
                  aria-current={active.id === e.id}
                  className={cn(
                    'shrink-0 rounded-full border-[1.5px] px-5 py-2.5 text-left transition-colors duration-500 ease-(--ease-draper) hover:border-ink md:rounded-none md:border-0 md:border-t md:border-line md:px-0 md:py-4',
                    active.id === e.id
                      ? 'border-ink md:text-ink'
                      : 'border-line md:text-ink-muted md:hover:text-ink',
                  )}
                >
                  <span className="type-body block">{e.name}</span>
                  <span className="block text-sm text-ink-muted">
                    {vi.wiki.kinds[e.kind]}
                    {locked > 0 && `, ${vi.wiki.lockedCount(locked)}`}
                  </span>
                </button>
              );
            })}
          </nav>
          <article className="border-t border-line pt-6">
            <p className="type-body text-ink-muted">{vi.wiki.kinds[active.kind]}</p>
            <h3 className="type-title mt-2">{active.name}</h3>
            <p className="type-body mt-4 max-w-[640px]">{active.summary}</p>
            <ol className="mt-6 space-y-3 border-l-2 border-line pl-5">
              {active.facts.map((f) => {
                const locked = f.revealAt > reached;
                return (
                  <li key={f.text} className="relative">
                    <span
                      aria-hidden
                      className={cn(
                        'absolute -left-[27px] top-1.5 size-3 rounded-full ring-4 ring-surface',
                        locked ? 'bg-cinnabar' : 'bg-jade',
                      )}
                    />
                    <span className="mb-1 block text-xs font-medium text-ink-muted">
                      {f.revealLabel}
                    </span>
                    {locked ? (
                      <p className="veil flex items-center gap-2 px-3 py-2 text-sm">
                        <Lock className="size-4 shrink-0 text-cinnabar" aria-hidden />
                        {vi.wiki.locked(f.revealLabel)}
                      </p>
                    ) : (
                      <p>{f.text}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </article>
        </div>
      )}
    </div>
  );
}
