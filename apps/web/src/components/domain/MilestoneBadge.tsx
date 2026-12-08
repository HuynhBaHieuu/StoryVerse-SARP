import { Eye, Lock, MapPin, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const TONES = {
  safe: 'bg-jade/12 text-jade ring-jade/30',
  locked: 'bg-cinnabar/12 text-cinnabar ring-cinnabar/30',
  current: 'bg-lantern/15 text-lantern ring-lantern/40',
  neutral: 'bg-surface-2 text-ink-muted ring-line',
} as const;
const ICONS = { safe: ShieldCheck, locked: Lock, current: MapPin, neutral: Eye };

export function MilestoneBadge({
  tone,
  children,
  className,
}: {
  tone: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}) {
  const Icon = ICONS[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}
