import {
  ArrowLeft,
  Captions,
  Gauge,
  ListVideo,
  Maximize,
  MonitorPlay,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { WorkBackdrop } from '@/components/domain/Poster';
import { ErrorState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { useSetProgress, useWork } from '@/lib/queries';
import { cn } from '@/lib/utils';

const p = t.player;

/**
 * The player's shell. No video source is connected, so nothing is fetched or played: the
 * controls are laid out and say so, and the only live action is marking progress.
 */
export default function PlayerPage() {
  const { slug = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const { data: work, isLoading, isError, error, refetch } = useWork(slug);
  const set = useSetProgress(slug, work?.id ?? '');
  const [list, setList] = useState(false);

  if (isLoading)
    return (
      <div className="grid h-svh place-items-center bg-black text-ink-muted">
        {t.common.loading}
      </div>
    );
  if (isError || !work)
    return (
      <div className="grid min-h-svh place-items-center bg-[#060606]">
        <ErrorState error={error} onRetry={() => refetch()} />
      </div>
    );

  const units = work.units;
  const wanted = Number(params.get('tap')) || Math.max(1, work.myProgress?.currentOrderIndex ?? 1);
  const at = Math.max(
    0,
    units.findIndex((u) => u.orderIndex === wanted),
  );
  const unit = units[at];
  const pick = (i: number) => {
    const u = units[i];
    if (u) setParams({ tap: String(u.orderIndex) }, { replace: true });
  };
  const off = () => toast.info(p.unavailable);
  const mark = () =>
    unit &&
    set.mutate(
      { currentOrderIndex: unit.orderIndex },
      {
        onSuccess: () => toast.success(p.marked(unit.label)),
        onError: () => toast.error(vi.errors.generic),
      },
    );
  const ctl = 'size-11 rounded-full text-ink hover:bg-white/10';

  return (
    <div className="flex min-h-svh flex-col bg-black text-ink">
      <header className="flex h-14 items-center gap-3 px-3 sm:px-5">
        <Button asChild variant="ghost" size="icon" className="size-10 rounded-full">
          <Link to={`/tac-pham/${work.slug}`} aria-label={p.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{work.title}</p>
          <p className="truncate text-xs text-ink-muted">{unit?.label ?? p.film}</p>
        </div>
        {units.length > 1 && (
          <Button variant="ghost" onClick={() => setList(true)}>
            <ListVideo /> <span className="max-sm:sr-only">{p.episodes}</span>
          </Button>
        )}
      </header>

      <div className="relative mx-auto aspect-[4/3] w-full sm:aspect-video max-w-[min(100%,calc((100svh-13rem)*16/9))] overflow-hidden bg-[#07060c] sm:rounded-xl">
        <WorkBackdrop work={work} className="opacity-35 blur-[2px]" />
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-black/30" />
        <div className="absolute inset-0 grid place-items-center p-6 pb-20 text-center">
          <div className="max-w-md">
            <span className="mx-auto grid size-16 place-items-center rounded-full border border-white/20 bg-white/10 backdrop-blur-md">
              <MonitorPlay className="size-7" aria-hidden />
            </span>
            <h1 className="t-section mt-4">{p.noSource}</h1>
            <p className="mt-2 text-sm text-ink-muted text-pretty">{p.noSourceBody}</p>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 px-3 pb-2 sm:px-5 sm:pb-3">
          <div className="h-1 rounded-full bg-white/20" role="presentation">
            <div className="h-full w-0 rounded-full bg-mode" />
          </div>
          <div className="mt-1.5 flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className={ctl}
              aria-label={p.play}
              aria-disabled
              onClick={off}
            >
              <Play className="fill-current" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(ctl, 'max-sm:hidden')}
              aria-label={p.rewind}
              aria-disabled
              onClick={off}
            >
              <RotateCcw />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(ctl, 'max-sm:hidden')}
              aria-label={p.forward}
              aria-disabled
              onClick={off}
            >
              <RotateCw />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={ctl}
              aria-label={p.volume}
              aria-disabled
              onClick={off}
            >
              <Volume2 />
            </Button>
            <span className="ml-2 text-xs tabular-nums text-ink-muted max-sm:hidden">
              --:-- / --:--
            </span>
            <span className="flex-1" />
            <Button
              variant="ghost"
              size="icon"
              className={cn(ctl, 'max-sm:hidden')}
              aria-label={p.subtitles}
              aria-disabled
              onClick={off}
            >
              <Captions />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(ctl, 'max-sm:hidden')}
              aria-label={p.speed}
              aria-disabled
              onClick={off}
            >
              <Gauge />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={ctl}
              aria-label={p.quality}
              aria-disabled
              onClick={off}
            >
              <Settings />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={ctl}
              aria-label={p.fullscreen}
              aria-disabled
              onClick={off}
            >
              <Maximize />
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5">
        <div className="flex gap-2">
          <Button variant="outline" disabled={at <= 0} onClick={() => pick(at - 1)}>
            <SkipBack /> <span className="max-sm:sr-only">{p.prevEp}</span>
          </Button>
          <Button variant="outline" disabled={at >= units.length - 1} onClick={() => pick(at + 1)}>
            <span className="max-sm:sr-only">{p.nextEp}</span> <SkipForward />
          </Button>
        </div>
        {user && unit && (
          <Button onClick={mark} disabled={set.isPending}>
            {p.mark(unit.label)}
          </Button>
        )}
      </div>

      <Sheet open={list} onOpenChange={setList}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-sm">
          <SheetHeader className="border-b border-line px-5 py-4">
            <SheetTitle>{p.episodes}</SheetTitle>
          </SheetHeader>
          <ol className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3" data-lenis-prevent>
            {units.map((u, i) => (
              <li key={u.id}>
                <button
                  type="button"
                  aria-current={i === at ? 'true' : undefined}
                  onClick={() => {
                    pick(i);
                    setList(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-colors hover:bg-white/[0.06]',
                    i === at && 'bg-mode-soft',
                  )}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/[0.08] text-xs tabular-nums">
                    {u.orderIndex}
                  </span>
                  <span className="truncate">{u.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </SheetContent>
      </Sheet>
    </div>
  );
}
