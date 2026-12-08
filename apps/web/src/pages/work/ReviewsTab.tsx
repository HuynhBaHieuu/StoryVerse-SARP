import { zodResolver } from '@hookform/resolvers/zod';
import { createReviewSchema, type CreateReviewInput, type WorkDetail } from '@storyverse/shared';
import { MessageSquareText, PenLine } from 'lucide-react';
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
      className="mb-6 space-y-5 rounded-md border bg-surface p-5 sm:p-6"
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
    <div className="grid gap-10 pt-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        {writing && user && <Composer work={work} onDone={() => setWriting(false)} />}
        {hiddenCount > 0 && (
          <p className="mb-4 text-sm text-ink-muted">{vi.reviews.hiddenCount(hiddenCount)}</p>
        )}
        {reviews.isError ? (
          <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />
        ) : reviews.isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex gap-4 rounded-md border p-5">
                <div className="size-10 animate-pulse rounded-full bg-surface-2" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-40 animate-pulse rounded bg-surface-2" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-surface-2" />
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-surface-2" />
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
      <aside className="order-first lg:order-none">
        <div className="rounded-md border bg-surface p-5 lg:sticky lg:top-24">
          <h2 className="section-title text-xl">{vi.reviews.title}</h2>
          <p className="mt-2 text-sm text-ink-muted">{vi.reviews.milestoneHint}</p>
          {user ? (
            <Button className="mt-4 w-full" onClick={() => setWriting(true)} disabled={writing}>
              <PenLine aria-hidden /> {vi.reviews.write}
            </Button>
          ) : (
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to="/dang-nhap" state={{ from: location.pathname }}>
                {vi.reviews.loginToWrite}
              </Link>
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
