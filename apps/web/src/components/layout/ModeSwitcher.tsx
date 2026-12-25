import { BookOpen, Check, ChevronDown, Clapperboard } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import * as t from '@/i18n/app';
import { MODES, useMode, type Mode } from '@/lib/mode';
import { cn } from '@/lib/utils';

export const MODE_ICON = { movie: Clapperboard, book: BookOpen } satisfies Record<Mode, unknown>;

/** Pages that belong to one space only: switching away from them lands on the other space's home. */
const MODE_BOUND = [/^\/tac-pham\//, /^\/tu-sach/, /^\/doc/, /^\/xem\//];

/**
 * Movie / Book switcher, placed beside the avatar. Nothing reloads: the mode is context, the
 * nebula crossfades and mode-aware pages re-query.
 */
export function ModeSwitcher({ className }: { className?: string }) {
  const { mode, setMode } = useMode();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const Icon = MODE_ICON[mode];

  const pick = (next: string) => {
    if (next === mode) return;
    setMode(next as Mode);
    if (MODE_BOUND.some((r) => r.test(pathname))) navigate('/trang-chu');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid="mode-switcher"
          aria-label={`${t.mode.switchTo}. ${t.mode.current}: ${t.mode.name[mode]}`}
          className={cn(
            'group/mode inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-[#171815]/80 pl-3 backdrop-blur-md pr-2.5 text-sm font-semibold text-ink transition-[background-color,border-color,box-shadow] duration-200 hover:border-mode/60 hover:bg-[#22231f]/90 data-[state=open]:border-mode/70 data-[state=open]:bg-[#22231f]/90 max-[420px]:px-2.5',
            className,
          )}
        >
          <span
            key={mode}
            className="grid size-5 place-items-center text-mode animate-[pop_.36s_var(--ease-spring)]"
          >
            <Icon className="size-[18px]" aria-hidden />
          </span>
          <span className="max-[420px]:hidden">{t.mode.short[mode]}</span>
          <ChevronDown
            className="size-4 text-ink-muted transition-transform duration-200 group-data-[state=open]/mode:rotate-180 max-[420px]:hidden"
            aria-hidden
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-[268px] p-2">
        <DropdownMenuLabel className="px-2 pb-2 pt-1 text-xs font-medium text-ink-faint">
          {t.mode.label}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={mode} onValueChange={pick} className="relative">
          {/* The highlight slides between the two rows (each 60px tall). */}
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-[60px] rounded-[10px] border border-mode/45 bg-mode-soft transition-transform duration-300 ease-(--ease-out)"
            style={{ transform: `translateY(${MODES.indexOf(mode) * 60}px)` }}
          />
          {MODES.map((m) => {
            const I = MODE_ICON[m];
            const on = m === mode;
            return (
              <DropdownPrimitive.RadioItem
                key={m}
                value={m}
                className="relative flex h-[60px] cursor-default select-none items-center gap-3 rounded-[10px] px-2.5 outline-none transition-colors data-[highlighted]:bg-white/[0.06]"
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-lg transition-colors duration-300',
                    on ? 'bg-mode/25 text-ink' : 'bg-white/[0.06] text-ink-muted',
                  )}
                >
                  <I className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{t.mode.name[m]}</span>
                  <span className="block truncate text-xs text-ink-muted">{t.mode.hint[m]}</span>
                </span>
                <Check
                  className={cn(
                    'size-4 shrink-0 text-mode transition-[opacity,transform] duration-300',
                    on ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
                  )}
                  aria-hidden
                />
              </DropdownPrimitive.RadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
