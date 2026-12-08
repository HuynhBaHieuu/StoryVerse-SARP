import { Star } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

interface RatingStarsProps {
  /** 0–10; shown as five stars with halves. */
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'lg';
  label?: string;
  className?: string;
}

function StarSlot({ fill, px }: { fill: number; px: number }) {
  return (
    <span className="relative inline-block" style={{ width: px, height: px }}>
      <Star
        className="absolute inset-0 text-ink-muted/40"
        style={{ width: px, height: px }}
        strokeWidth={1.5}
      />
      <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
        <Star
          className="fill-lantern text-lantern"
          style={{ width: px, height: px }}
          strokeWidth={1.5}
        />
      </span>
    </span>
  );
}

export function RatingStars({ value, onChange, size = 'sm', label, className }: RatingStarsProps) {
  const [hover, setHover] = useState<number | null>(null);
  const px = size === 'lg' ? 32 : 14;
  const shown = hover ?? value;
  const fills = [0, 1, 2, 3, 4].map((i) => Math.min(1, Math.max(0, (shown - i * 2) / 2)));

  if (!onChange) {
    return (
      <span className={cn('inline-flex gap-0.5', className)} role="img" aria-label={`${value}/10`}>
        {fills.map((f, i) => (
          <StarSlot key={i} fill={f} px={px} />
        ))}
      </span>
    );
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = Math.min(10, Math.max(1, (value || 0) + step));
    onChange(next);
    (e.currentTarget.querySelector(`[data-score="${next}"]`) as HTMLElement | null)?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      onMouseLeave={() => setHover(null)}
      className={cn('inline-flex items-center gap-1', className)}
    >
      {fills.map((f, i) => (
        <span key={i} className="relative">
          <StarSlot fill={f} px={px} />
          {[i * 2 + 1, i * 2 + 2].map((score, half) => (
            <button
              key={score}
              type="button"
              role="radio"
              data-score={score}
              aria-checked={value === score}
              aria-label={`${score} điểm`}
              tabIndex={score === (value || 1) ? 0 : -1}
              onMouseEnter={() => setHover(score)}
              onFocus={() => setHover(null)}
              onClick={() => onChange(score)}
              className={cn(
                'absolute inset-y-0 w-1/2 cursor-pointer rounded-sm',
                half ? 'right-0' : 'left-0',
              )}
            />
          ))}
        </span>
      ))}
      <span className="ml-2 min-w-[3ch] font-display text-2xl font-bold tabular-nums" aria-hidden>
        {shown || '–'}
      </span>
    </div>
  );
}
