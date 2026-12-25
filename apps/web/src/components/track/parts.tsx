import {
  PROGRESS_STATUSES,
  createReviewSchema,
  type LibraryItem,
  type ProgressStatus,
} from '@storyverse/shared';
import {
  Check,
  ChevronDown,
  ExternalLink,
  Heart,
  HeartOff,
  ListChecks,
  Loader2,
  Minus,
  MoreVertical,
  NotebookPen,
  PenLine,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Poster } from '@/components/domain/Poster';
import { RatingStars } from '@/components/domain/RatingStars';
import { ScoreChip, workHref } from '@/components/media/Cards';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { track as tk, library as lb } from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import type { Mode } from '@/lib/mode';
import { statusAfter, useCreateReview, useMyReview, type TrackChange } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** What a row needs from the page: the edits it can ask for and what is already known. */
export interface Tracker {
  mode: Mode;
  busy: (workId: string) => boolean;
  apply: (item: LibraryItem, change: Omit<TrackChange, 'workId'>) => Promise<boolean>;
  isFav: (workId: string) => boolean;
  toggleFav: (workId: string) => void;
  note: (workId: string) => string;
  edit: (item: LibraryItem, focusNote?: boolean) => void;
  review: (item: LibraryItem) => void;
}

/** The word the work itself counts in, read from its current milestone when it has one. */
export const unitOf = ({ work, progress }: LibraryItem) =>
  /^(tập|quyển|chương|hồi|phần)\s/i.exec(progress.currentLabel ?? '')?.[1].toLowerCase() ??
  vi.unitWord[work.type];

export const ratioOf = ({ progress: p }: LibraryItem) =>
  p.status === 'COMPLETED' ? 1 : p.totalUnits ? p.currentOrderIndex / p.totalUnits : 0;

const whereText = (item: LibraryItem, mode: Mode) => {
  const p = item.progress;
  if (!p.totalUnits) return tk.noUnits[mode];
  if (p.currentOrderIndex === 0) return tk.notStarted;
  return p.currentLabel ?? `${unitOf(item)} ${p.currentOrderIndex}`;
};

/** True once the element has come near the viewport; rows wait for it before asking for more. */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setSeen(true),
      { rootMargin: '200px' },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

function ProgressLine({
  item,
  mode,
  compact,
}: {
  item: LibraryItem;
  mode: Mode;
  compact?: boolean;
}) {
  const p = item.progress;
  const known = p.totalUnits > 0;
  return (
    <div className="min-w-0">
      <p className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className={cn('truncate', known ? 'text-ink' : 'text-ink-faint')}>
          {whereText(item, mode)}
        </span>
        {known && (
          <span className="shrink-0 tabular-nums text-ink-muted">
            {tk.at(p.currentOrderIndex, p.totalUnits)}
          </span>
        )}
      </p>
      {known && (
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={p.totalUnits}
          aria-valuenow={p.currentOrderIndex}
          aria-label={vi.progress.title}
          className={cn(
            'overflow-hidden rounded-full bg-white/12',
            compact ? 'mt-1.5 h-1' : 'mt-2 h-1',
          )}
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300 ease-(--ease-out) motion-reduce:transition-none',
              p.status === 'COMPLETED' ? 'bg-jade' : 'bg-ink',
            )}
            style={{ width: `${Math.round(ratioOf(item) * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}

function StatusPicker({ item, ctl }: { item: LibraryItem; ctl: Tracker }) {
  const status = item.progress.status;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${tk.statusOf}: ${lb.status[ctl.mode][status]}`}
        className={cn(
          'inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold transition-colors duration-150 hover:border-ink/50 focus-visible:outline-2 focus-visible:outline-offset-2',
          status === 'COMPLETED'
            ? 'border-jade/40 text-jade'
            : status === 'IN_PROGRESS'
              ? 'border-line-strong text-ink'
              : 'border-line text-ink-muted',
        )}
      >
        {lb.status[ctl.mode][status]}
        <ChevronDown className="size-3 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <StatusItems item={item} ctl={ctl} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StatusItems({ item, ctl }: { item: LibraryItem; ctl: Tracker }) {
  return (
    <DropdownMenuRadioGroup
      value={item.progress.status}
      onValueChange={(v) => void ctl.apply(item, { status: v as ProgressStatus })}
    >
      {PROGRESS_STATUSES.map((s) => (
        <DropdownMenuRadioItem key={s} value={s}>
          {lb.status[ctl.mode][s]}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

function StepButton({
  item,
  ctl,
  className,
}: {
  item: LibraryItem;
  ctl: Tracker;
  className?: string;
}) {
  const p = item.progress;
  const unit = unitOf(item);
  const busy = ctl.busy(item.work.id);
  const off = !p.totalUnits || p.currentOrderIndex >= p.totalUnits;
  return (
    <button
      type="button"
      disabled={off || busy}
      title={!p.totalUnits ? tk.noUnitsHint : tk.plus(unit)}
      aria-label={`${item.work.title}: ${tk.plus(unit)}`}
      onClick={() => void ctl.apply(item, { step: true })}
      className={cn(
        'inline-flex h-9 min-w-12 shrink-0 items-center justify-center gap-0.5 rounded-full border border-line-strong px-3 text-[13px] font-semibold tabular-nums transition-[background-color,border-color,opacity,transform] duration-150 hover:border-ink hover:bg-ink hover:text-[#111110] active:scale-95 disabled:pointer-events-none disabled:opacity-35',
        className,
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : '+1'}
    </button>
  );
}

function MyScore({ item, ctl, seen }: { item: LibraryItem; ctl: Tracker; seen: boolean }) {
  const mine = useMyReview(item.work.id, seen);
  if (mine.data)
    return (
      <button
        type="button"
        onClick={() => ctl.review(item)}
        title={tk.myRating}
        aria-label={`${tk.myRating}: ${vi.common.rating(mine.data.rating)}`}
        className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-[13px] font-semibold tabular-nums text-ink transition-colors hover:bg-white/8"
      >
        <Star className="size-3.5 fill-gold text-gold" aria-hidden />
        {mine.data.rating}
        <span className="font-normal text-ink-faint">/10</span>
      </button>
    );
  return (
    <button
      type="button"
      onClick={() => ctl.review(item)}
      className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[13px] text-ink-faint transition-colors hover:bg-white/8 hover:text-ink"
    >
      <Star className="size-3.5" aria-hidden />
      {tk.rate}
    </button>
  );
}

function RowMenu({
  item,
  ctl,
  hasReview,
}: {
  item: LibraryItem;
  ctl: Tracker;
  hasReview?: boolean;
}) {
  const fav = ctl.isFav(item.work.id);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tk.menu.label(item.work.title)}
        className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/8 hover:text-ink focus-visible:outline-2"
      >
        <MoreVertical className="size-[18px]" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuItem asChild>
          <Link to={workHref(item.work)}>
            <ExternalLink />
            {tk.menu.detail}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ctl.edit(item)}>
          <ListChecks />
          {tk.menu.progress}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Check />
            {tk.menu.status}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="min-w-44">
            <StatusItems item={item} ctl={ctl} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={() => ctl.review(item)}>
          <PenLine />
          {hasReview ? tk.menu.myReview : tk.menu.review}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ctl.toggleFav(item.work.id)}>
          {fav ? <HeartOff /> : <Heart />}
          {fav ? tk.menu.unfav : tk.menu.fav}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ctl.edit(item, true)}>
          <NotebookPen />
          {tk.menu.note}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Trash2 />
          {tk.menu.untrack}
          <span className="ml-auto pl-3 text-[11px] text-ink-faint">{tk.menu.untrackHint}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const favMark = (
  <Heart className="size-3.5 shrink-0 fill-cinnabar text-cinnabar" aria-label={lb.favorites} />
);

/** One tracked work as a line: cover, where the member is, their score, and the quick step. */
export function TrackRow({ item, ctl }: { item: LibraryItem; ctl: Tracker }) {
  const { work, progress } = item;
  const [ref, seen] = useSeen<HTMLLIElement>();
  const mine = useMyReview(work.id, seen);
  const note = ctl.note(work.id);
  return (
    <li
      ref={ref}
      className="flex items-center gap-3.5 border-b border-line py-3 last:border-b-0 tablet:gap-5"
    >
      <Link
        to={workHref(work)}
        tabIndex={-1}
        aria-hidden
        className="w-12 shrink-0 self-start overflow-hidden rounded-md tablet:w-14 tablet:self-center"
      >
        <Poster work={work} showTitle={false} className="w-full" />
      </Link>
      <div className="grid min-w-0 flex-1 gap-x-6 gap-y-2 tablet:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] tablet:items-center">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-[15px] font-semibold leading-snug">
            <Link
              to={workHref(work)}
              className="truncate rounded-sm underline-offset-4 hover:underline"
            >
              {work.title}
            </Link>
            {ctl.isFav(work.id) && favMark}
          </h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <StatusPicker item={item} ctl={ctl} />
            <span>{vi.workTypes[work.type]}</span>
            <span className="text-ink-faint max-sm:hidden">
              {lb.updated(timeAgo(progress.updatedAt))}
            </span>
            {note && (
              <button
                type="button"
                onClick={() => ctl.edit(item, true)}
                title={note}
                aria-label={tk.menu.note}
                className="rounded-sm text-ink-faint hover:text-ink"
              >
                <NotebookPen className="size-3.5" aria-hidden />
              </button>
            )}
          </p>
        </div>
        <ProgressLine item={item} mode={ctl.mode} />
      </div>
      <div className="flex shrink-0 items-center gap-1 self-start tablet:self-center">
        <span className="w-28 max-desktop:hidden">
          <MyScore item={item} ctl={ctl} seen={seen} />
        </span>
        <StepButton item={item} ctl={ctl} />
        <RowMenu item={item} ctl={ctl} hasReview={!!mine.data} />
      </div>
    </li>
  );
}

/** The same work as a cover, for members who browse by artwork. */
export function TrackCard({ item, ctl }: { item: LibraryItem; ctl: Tracker }) {
  const { work, progress } = item;
  const [ref, seen] = useSeen<HTMLLIElement>();
  const mine = useMyReview(work.id, seen);
  return (
    <li ref={ref} className="min-w-0">
      <Link
        to={workHref(work)}
        className="group/c block overflow-hidden rounded-lg outline-offset-4"
      >
        <Poster
          work={work}
          className="w-full transition-transform duration-300 ease-(--ease-out) group-hover/c:scale-[1.03] motion-reduce:transition-none"
        />
      </Link>
      <h3 className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold leading-snug">
        <Link to={workHref(work)} className="truncate underline-offset-4 hover:underline">
          {work.title}
        </Link>
        {ctl.isFav(work.id) && favMark}
      </h3>
      <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-muted">
        <StatusPicker item={item} ctl={ctl} />
        {mine.data && (
          <span
            className="inline-flex items-center gap-0.5 font-semibold tabular-nums text-ink"
            title={tk.myRating}
          >
            <Star className="size-3 fill-gold text-gold" aria-hidden />
            {mine.data.rating}
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end gap-1.5">
        <div className="min-w-0 flex-1">
          <ProgressLine item={item} mode={ctl.mode} compact />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <StepButton item={item} ctl={ctl} className="h-8" />
        <RowMenu item={item} ctl={ctl} hasReview={!!mine.data} />
      </div>
      <span className="sr-only">{lb.updated(timeAgo(progress.updatedAt))}</span>
    </li>
  );
}

/** A dialog on wide screens, a sheet from the bottom on phones. */
function Panel({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 640px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  if (wide)
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md gap-0 p-5">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          {children}
        </DialogContent>
      </Dialog>
    );
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[88dvh] overflow-y-auto rounded-t-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">{description}</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}

function WorkHead({ item, title }: { item: LibraryItem; title: string }) {
  return (
    <div className="flex items-center gap-3 pr-8">
      <div className="w-11 shrink-0 overflow-hidden rounded-md">
        <Poster work={item.work} showTitle={false} className="w-full" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">{title}</p>
        <p className="truncate text-base font-semibold">{item.work.title}</p>
      </div>
    </div>
  );
}

const fieldLabel = 'mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-faint';

/** Status, position and a private note for one work, without leaving the list. */
export function ProgressEditor({
  item,
  ctl,
  focusNote,
  onClose,
  onNote,
}: {
  item: LibraryItem | null;
  ctl: Tracker;
  focusNote?: boolean;
  onClose: () => void;
  onNote: (workId: string, text: string) => void;
}) {
  return (
    <Panel
      open={!!item}
      onOpenChange={(o) => !o && onClose()}
      title={tk.editor.title}
      description={item?.work.title ?? ''}
    >
      {item && (
        <EditorBody
          key={item.work.id}
          item={item}
          ctl={ctl}
          focusNote={focusNote}
          onClose={onClose}
          onNote={onNote}
        />
      )}
    </Panel>
  );
}

function EditorBody({
  item,
  ctl,
  focusNote,
  onClose,
  onNote,
}: {
  item: LibraryItem;
  ctl: Tracker;
  focusNote?: boolean;
  onClose: () => void;
  onNote: (workId: string, text: string) => void;
}) {
  const p = item.progress;
  const total = p.totalUnits;
  const unit = unitOf(item);
  const [at, setAt] = useState(p.currentOrderIndex);
  const [picked, setPicked] = useState<ProgressStatus | null>(null);
  const [note, setNote] = useState(ctl.note(item.work.id));
  const [saving, setSaving] = useState(false);
  const mine = useMyReview(item.work.id, true);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focusNote) noteRef.current?.focus();
  }, [focusNote]);

  const status = picked ?? statusAfter(p, at);
  const move = (n: number) => setAt(Math.max(0, Math.min(total, Math.round(n) || 0)));
  const pick = (s: ProgressStatus) => {
    setPicked(s);
    if (s === 'COMPLETED' && total) setAt(total);
  };

  const save = async () => {
    const change: { currentOrderIndex?: number; status?: ProgressStatus } = {};
    if (at !== p.currentOrderIndex) change.currentOrderIndex = at;
    if (status !== p.status) change.status = status;
    setSaving(true);
    const ok = Object.keys(change).length ? await ctl.apply(item, change) : true;
    setSaving(false);
    if (!ok) return;
    if (note.trim() !== ctl.note(item.work.id)) onNote(item.work.id, note.trim());
    onClose();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="space-y-5"
    >
      <WorkHead item={item} title={tk.editor.title} />

      <fieldset>
        <legend className={fieldLabel}>{tk.editor.status}</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {PROGRESS_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => pick(s)}
              className={cn(
                'h-9 rounded-lg border text-[13px] font-semibold transition-colors duration-150',
                status === s
                  ? 'border-transparent bg-ink text-[#111110]'
                  : 'border-line-strong text-ink-muted hover:border-ink/50 hover:text-ink',
              )}
            >
              {lb.status[ctl.mode][s]}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="track-at" className={fieldLabel}>
          {tk.editor.position[ctl.mode]}
        </label>
        {total ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => move(at - 1)}
              disabled={at <= 0}
              aria-label={tk.editor.less}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line-strong transition-colors hover:border-ink disabled:opacity-35"
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <input
              id="track-at"
              type="number"
              inputMode="numeric"
              min={0}
              max={total}
              value={at}
              onChange={(e) => move(Number(e.target.value))}
              onFocus={(e) => e.target.select()}
              className="h-10 w-20 rounded-lg border border-line-strong bg-transparent text-center text-base font-semibold tabular-nums outline-none focus-visible:border-ink [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => move(at + 1)}
              disabled={at >= total}
              aria-label={tk.editor.more}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line-strong transition-colors hover:border-ink disabled:opacity-35"
            >
              <Plus className="size-4" aria-hidden />
            </button>
            <span className="text-sm text-ink-muted">{tk.editor.of(total, unit)}</span>
          </div>
        ) : (
          <p className="text-sm text-ink-muted">{tk.noUnitsHint}</p>
        )}
        {total > 0 && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            {tk.editor.spoiler}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-line py-3 text-[13px]">
        <span className="flex items-center gap-2">
          <span className="text-ink-muted">{tk.myRating}</span>
          {mine.data ? (
            <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
              <Star className="size-3.5 fill-gold text-gold" aria-hidden />
              {mine.data.rating}/10
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                ctl.review(item);
              }}
              className="font-semibold underline-offset-4 hover:underline"
            >
              {tk.rate}
            </button>
          )}
        </span>
        {item.work.ratingAvg !== null && (
          <span className="flex items-center gap-2">
            <span className="text-ink-muted">{tk.community}</span>
            <ScoreChip value={item.work.ratingAvg} />
          </span>
        )}
      </div>

      <div>
        <label htmlFor="track-note" className={fieldLabel}>
          {tk.editor.note}
        </label>
        <Textarea
          id="track-note"
          ref={noteRef}
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={tk.editor.notePlaceholder}
        />
        <p className="mt-1.5 text-xs text-ink-faint">{tk.editor.noteHint}</p>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {vi.common.cancel}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" aria-hidden />}
          {tk.editor.save}
        </Button>
      </div>
    </form>
  );
}

/** The member's score and review of one work: shown if written, otherwise a short form. */
export function ReviewPanel({
  item,
  mode,
  onClose,
}: {
  item: LibraryItem | null;
  mode: Mode;
  onClose: () => void;
}) {
  return (
    <Panel
      open={!!item}
      onOpenChange={(o) => !o && onClose()}
      title={tk.review.title}
      description={item?.work.title ?? ''}
    >
      {item && <ReviewBody key={item.work.id} item={item} mode={mode} onClose={onClose} />}
    </Panel>
  );
}

function ReviewBody({ item, onClose }: { item: LibraryItem; mode: Mode; onClose: () => void }) {
  const { work, progress: p } = item;
  const mine = useMyReview(work.id, true);
  const create = useCreateReview(work.id);
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const here = p.status === 'COMPLETED' ? p.totalUnits : p.currentOrderIndex;

  if (mine.isLoading)
    return (
      <div className="space-y-5">
        <WorkHead item={item} title={tk.review.title} />
        <div className="skeleton h-28 rounded-lg" />
      </div>
    );

  if (mine.data) {
    const r = mine.data;
    return (
      <div className="space-y-4">
        <WorkHead item={item} title={tk.review.mine} />
        <div className="flex items-center gap-3">
          <RatingStars value={r.rating} />
          <span className="text-sm font-semibold tabular-nums">{vi.common.rating(r.rating)}</span>
          <span className="text-xs text-ink-faint">{timeAgo(r.createdAt)}</span>
        </div>
        <p className="max-h-60 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-ink">
          {r.content}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-ink-faint">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
          {r.milestoneOrderIndex > 0 && r.milestoneLabel
            ? tk.review.hiddenFor(r.milestoneLabel)
            : tk.review.openAll}
        </p>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-ink-faint">{tk.review.noEdit}</p>
          <Button asChild variant="outline" size="sm">
            <Link to={`${workHref(work)}?tab=danh-gia`} onClick={onClose}>
              {tk.review.open}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const submit = () => {
    const input = { rating, content, milestoneOrderIndex: open ? 0 : here };
    const parsed = createReviewSchema.safeParse(input);
    if (!parsed.success) {
      const key = parsed.error.issues[0]?.message;
      setError(vi.errors[key] ?? key);
      return;
    }
    setError(undefined);
    create.mutate(parsed.data, {
      onSuccess: () => {
        toast.success(vi.reviews.submitted);
        onClose();
      },
      onError: () => toast.error(vi.errors.generic),
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-5"
    >
      <WorkHead item={item} title={tk.review.title} />
      <div>
        <span className={fieldLabel}>{tk.myRating}</span>
        <div className="flex items-center gap-3">
          <RatingStars size="lg" value={rating} onChange={setRating} label={tk.myRating} />
          {rating > 0 && (
            <span className="text-sm font-semibold tabular-nums">{vi.common.rating(rating)}</span>
          )}
        </div>
        {work.ratingAvg !== null && (
          <p className="mt-2 flex items-center gap-2 text-xs text-ink-muted">
            {tk.community}
            <ScoreChip value={work.ratingAvg} />
          </p>
        )}
      </div>
      <div>
        <label htmlFor="track-review" className={fieldLabel}>
          {vi.reviews.contentLabel}
        </label>
        <Textarea
          id="track-review"
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={vi.reviews.contentPlaceholder}
        />
        <p className="mt-1.5 text-xs text-ink-faint">{tk.review.lead}</p>
      </div>
      <fieldset>
        <legend className={fieldLabel}>{tk.review.scope}</legend>
        <div className="space-y-1.5 text-sm">
          {[false, true].map((everyone) => (
            <label key={String(everyone)} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="radio"
                name="track-scope"
                checked={open === everyone}
                onChange={() => setOpen(everyone)}
                className="size-4 accent-[#f2f2ef]"
              />
              {everyone
                ? tk.review.none
                : here > 0 && p.currentLabel && p.status !== 'COMPLETED'
                  ? tk.review.upTo(p.currentLabel)
                  : tk.review.upToStart}
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-cinnabar">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {vi.common.cancel}
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending && <Loader2 className="animate-spin" aria-hidden />}
          {tk.review.send}
        </Button>
      </div>
    </form>
  );
}
