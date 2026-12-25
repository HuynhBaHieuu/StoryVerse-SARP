import { zodResolver } from '@hookform/resolvers/zod';
import { createReviewSchema, type CreateReviewInput, type WorkDetail } from '@storyverse/shared';
import { Lock, MessageSquareText, PenLine } from 'lucide-react';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { RatingStars } from '@/components/domain/RatingStars';
import { ReviewCard } from '@/components/domain/ReviewCard';
import { EmptyState, ErrorState } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { useScrollReveal } from '@/lib/motion';
import { useCreateReview, useReviews } from '@/lib/queries';

const err = (key?: string) => (key ? (vi.errors[key] ?? key) : undefined);

function Composer({ work, onDone }: { work: WorkDetail; onDone: () => void }) {
  const create = useCreateReview(work.id);
  const progress = work.myProgress;
  const defaultMilestone =
    progress?.status === 'COMPLETED' ? work.units.length : (progress?.currentOrderIndex ?? 0);
  const form = useForm<CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: { rating: 0, content: '', milestoneOrderIndex: defaultMilestone },
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: () => {
        toast.success(vi.reviews.submitted);
        form.reset();
        onDone();
      },
      onError: () => toast.error(vi.errors.generic),
    }),
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      className="panel mb-6 space-y-6 p-5 animate-[rise_.3s_var(--ease-out)] sm:p-6"
      aria-label={vi.reviews.write}
    >
      <div>
        <Label className="mb-2 block">{vi.reviews.ratingLabel}</Label>
        <Controller
          control={form.control}
          name="rating"
          render={({ field }) => (
            <RatingStars
              size="lg"
              value={field.value}
              onChange={field.onChange}
              label={vi.reviews.ratingLabel}
            />
          )}
        />
        {errors.rating && (
          <p className="mt-1 text-sm text-cinnabar">{err(errors.rating.message)}</p>
        )}
      </div>
      <div>
        <Label htmlFor="review-content" className="mb-2 block">
          {vi.reviews.contentLabel}
        </Label>
        <Textarea
          id="review-content"
          rows={5}
          placeholder={vi.reviews.contentPlaceholder}
          aria-invalid={!!errors.content}
          {...form.register('content')}
        />
        {errors.content && (
          <p className="mt-1 text-sm text-cinnabar">{err(errors.content.message)}</p>
        )}
      </div>
      <div>
        <Label className="mb-2 block">{vi.reviews.milestoneLabel}</Label>
        <Controller
          control={form.control}
          name="milestoneOrderIndex"
          render={({ field }) => (
            <Select
              value={String(field.value ?? 0)}
              onValueChange={(v) => field.onChange(Number(v))}
            >
              <SelectTrigger className="w-full sm:w-80" aria-label={vi.reviews.milestoneLabel}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="0">{vi.reviews.milestoneNone}</SelectItem>
                {work.units.map((u) => (
                  <SelectItem key={u.id} value={String(u.orderIndex)}>
                    {u.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <p className="mt-1.5 text-sm text-ink-muted">{vi.reviews.milestoneHint}</p>
      </div>
      <div className="flex gap-3">
        <Button type="submit" disabled={create.isPending}>
          {vi.reviews.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          {vi.common.cancel}
        </Button>
      </div>
    </form>
  );
}

export function ReviewsTab({ work }: { work: WorkDetail }) {
  const { user } = useAuth();
  const location = useLocation();
  const [writing, setWriting] = useState(false);
  const reviews = useReviews(work.id);
  const list = useRef<HTMLDivElement>(null);
  useScrollReveal(list, [reviews.data]);
  const hiddenCount = reviews.data?.items.filter((r) => r.isHidden).length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="order-last min-w-0">
        {writing && user && <Composer work={work} onDone={() => setWriting(false)} />}
        {hiddenCount > 0 && (
          <p className="veil mb-5 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm">
            <Lock className="size-4 shrink-0 text-cinnabar" aria-hidden />
            {vi.reviews.hiddenCount(hiddenCount)}
          </p>
        )}
        {reviews.isError ? (
          <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />
        ) : reviews.isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="panel flex gap-4 p-6">
                <div className="skeleton size-10 rounded-full" />
                <div className="flex-1 space-y-2.5">
                  <div className="skeleton h-4 w-40" />
                  <div className="skeleton h-3.5 w-full" />
                  <div className="skeleton h-3.5 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : reviews.data!.items.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title={vi.reviews.emptyTitle}
            body={vi.reviews.emptyBody}
          />
        ) : (
          <div ref={list} className="space-y-4">
            {reviews.data!.items.map((r) => (
              <div key={r.id} data-reveal>
                <ReviewCard review={r} />
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Draper section heading: title and muted note side by side, the action after. */}
      <aside className="flex flex-col gap-5 tablet:flex-row tablet:items-end tablet:justify-between">
        <div className="flex flex-col gap-3 tablet:flex-row tablet:items-baseline tablet:gap-6">
          <h2 className="t-section shrink-0">{vi.reviews.title}</h2>
          <p className="text-[15px] max-w-[420px] text-ink-muted">{vi.reviews.milestoneHint}</p>
        </div>
        {user ? (
          <Button
            size="lg"
            onClick={() => setWriting(true)}
            disabled={writing}
            className="shrink-0 self-start tablet:self-auto"
          >
            <PenLine aria-hidden /> {vi.reviews.write}
          </Button>
        ) : (
          <Button
            asChild
            size="lg"
            variant="outline"
            className="shrink-0 self-start tablet:self-auto"
          >
            <Link to="/dang-nhap" state={{ from: location.pathname }}>
              {vi.reviews.loginToWrite}
            </Link>
          </Button>
        )}
      </aside>
    </div>
  );
}
