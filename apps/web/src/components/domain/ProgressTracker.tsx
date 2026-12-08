import type { ProgressStatus, WorkDetail } from '@storyverse/shared';
import { PROGRESS_STATUSES } from '@storyverse/shared';
import { Plus } from 'lucide-react';
import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { gsap, MOTION_OK, useGSAP } from '@/lib/motion';
import { useIncrementProgress, useSetProgress } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** The ribbon: every unit is a segment; passed = jade, current = lantern, ahead = fog. */
export function ProgressTracker({ work }: { work: WorkDetail }) {
  const { user } = useAuth();
  const location = useLocation();
  const progress = work.myProgress;
  const current = progress?.currentOrderIndex ?? 0;
  const total = work.units.length;
  const completed = progress?.status === 'COMPLETED';
  const unit = vi.unitWord[work.type];
  const increment = useIncrementProgress(work.slug, work.id);
  const setProgress = useSetProgress(work.slug, work.id);
  const busy = increment.isPending || setProgress.isPending;

  const root = useRef<HTMLDivElement>(null);
  const prev = useRef(current);
  useGSAP(
    () => {
      const from = prev.current;
      prev.current = current;
      if (current <= from) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const fresh = gsap.utils.toArray<HTMLElement>('[data-seg]').slice(from, current);
        gsap.fromTo(
          fresh,
          { scaleY: 2.2, opacity: 0.4 },
          { scaleY: 1, opacity: 1, duration: 0.5, stagger: 0.03, ease: 'back.out(3)' },
        );
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [current] },
  );

  // First time the tracker scrolls into view, the ribbon draws itself from the first unit.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from('[data-seg]', {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.35,
          stagger: 0.025,
          ease: 'power2.out',
          scrollTrigger: { trigger: root.current, start: 'top 85%', once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const done = (p: { currentLabel: string | null }) =>
    toast.success(vi.progress.updated(p.currentLabel ?? vi.progress.notStarted));
  const fail = () => toast.error(vi.errors.generic);
  const jump = (orderIndex: number) =>
    setProgress.mutate({ currentOrderIndex: orderIndex }, { onSuccess: done, onError: fail });

  return (
    <section
      ref={root}
      aria-labelledby="progress-title"
      className="rounded-md border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="progress-title" className="font-sans text-sm font-medium text-ink-muted">
            {vi.progress.title}
          </h2>
          <p
            className="mt-1 font-display text-2xl font-semibold sm:text-3xl"
            aria-live="polite"
            data-testid="progress-label"
          >
            {current
              ? vi.progress.at(progress?.currentLabel ?? String(current))
              : vi.progress.notStarted}
          </p>
        </div>
        <p className="font-display text-lg tabular-nums text-ink-muted">
          {vi.progress.of(current, total)}
        </p>
      </div>

      <div className="mt-5 flex h-3 items-stretch gap-[3px]" aria-hidden>
        {work.units.map((u) => (
          <button
            key={u.id}
            data-seg
            type="button"
            tabIndex={-1}
            title={u.label}
            disabled={!user || busy}
            onClick={() => jump(u.orderIndex)}
            className={cn(
              'min-w-0 flex-1 origin-bottom rounded-[2px] transition-colors enabled:cursor-pointer enabled:hover:opacity-80',
              u.orderIndex < current && 'bg-jade',
              u.orderIndex === current && 'bg-lantern-soft shadow-[0_0_12px_var(--lantern-soft)]',
              u.orderIndex > current && 'bg-surface-2',
            )}
          />
        ))}
      </div>

      {user ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            onClick={() => increment.mutate(undefined, { onSuccess: done, onError: fail })}
            disabled={busy || current >= total}
            data-testid="progress-increment"
          >
            <Plus aria-hidden />
            {vi.progress.plusOne(unit)}
          </Button>
          <Select value={String(current)} onValueChange={(v) => jump(Number(v))} disabled={busy}>
            <SelectTrigger
              className="w-44"
              aria-label={vi.progress.pickLabel}
              data-testid="milestone-picker"
            >
              <SelectValue placeholder={vi.progress.pick} />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="0">{vi.progress.notStarted}</SelectItem>
              {work.units.map((u) => (
                <SelectItem key={u.id} value={String(u.orderIndex)}>
                  {u.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={progress?.status ?? ''}
            onValueChange={(s) =>
              setProgress.mutate(
                { status: s as ProgressStatus },
                { onSuccess: done, onError: fail },
              )
            }
            disabled={busy}
          >
            <SelectTrigger className="w-48" aria-label={vi.progress.statusLabel}>
              <SelectValue placeholder={vi.progress.statusLabel} />
            </SelectTrigger>
            <SelectContent>
              {PROGRESS_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {vi.status[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {completed && <p className="basis-full text-sm text-jade">{vi.progress.completed}</p>}
        </div>
      ) : (
        <p className="mt-5 text-sm text-ink-muted">
          {vi.progress.loginHint}{' '}
          <Link
            to="/dang-nhap"
            state={{ from: location.pathname }}
            className="font-semibold text-lantern underline-offset-4 hover:underline"
          >
            {vi.nav.login}
          </Link>
        </p>
      )}
    </section>
  );
}
