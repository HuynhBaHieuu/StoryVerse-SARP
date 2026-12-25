import * as Dialog from '@radix-ui/react-dialog';
import type { WorkSummary } from '@storyverse/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CornerDownLeft, Search, SearchX, Star, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Poster } from '@/components/domain/Poster';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { api } from '@/lib/api';
import { MODE_TYPES, useMode } from '@/lib/mode';
import type { Paginated } from '@storyverse/shared';
import { cn } from '@/lib/utils';

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-line-strong bg-white/[0.06] px-1 font-sans text-[11px] text-ink-muted">
    {children}
  </kbd>
);

/**
 * Quick search over the catalogue. Results from the active space come first; "Tất cả" searches
 * both. The full results page (Khám phá) opens only when asked for.
 */
export function SearchOverlay({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { mode } = useMode();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const [active, setActive] = useState(0);
  const q = useDebounced(text.trim(), 220);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open) {
      setText('');
      setAll(false);
    }
  }, [open]);

  const query = useQuery({
    queryKey: ['search', q],
    queryFn: () =>
      api.get<Paginated<WorkSummary>>(
        '/works',
        q ? { q, pageSize: 30 } : { sort: 'popular', pageSize: 30 },
      ),
    enabled: open,
    staleTime: 30_000,
  });
  const pending = query.isLoading || (text.trim() !== q && !!text.trim());

  const { shown, others } = useMemo(() => {
    const items = query.data?.items ?? [];
    const inMode = items.filter((w) => MODE_TYPES[mode].includes(w.type));
    const rest = items.filter((w) => !MODE_TYPES[mode].includes(w.type));
    // Active space first; the other space only when searching everything.
    return {
      shown: (all ? [...inMode, ...rest] : inMode).slice(0, q ? 8 : 5),
      others: rest.length,
    };
  }, [query.data, mode, all, q]);

  useEffect(() => setActive(0), [q, all, shown.length]);
  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };
  const total = query.data?.meta.total ?? 0;
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = shown.length;
      if (n) setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const w = shown[active];
      if (w) go(`/tac-pham/${w.slug}`);
      else if (q) go(`/kham-pha?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#05040b]/70 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          className="glass fixed left-1/2 top-[max(12px,9vh)] z-50 flex max-h-[min(80vh,680px)] w-[min(calc(100vw-1.5rem),680px)] -translate-x-1/2 flex-col overflow-hidden rounded-2xl outline-none duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-4 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2"
        >
          <Dialog.Title className="sr-only">{t.nav.search}</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-5 shrink-0 text-ink-muted" aria-hidden />
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={all ? t.search.placeholderAll : t.search.placeholder[mode]}
              aria-label={t.nav.search}
              role="combobox"
              aria-expanded
              aria-controls="search-results"
              aria-activedescendant={shown[active] ? `search-${shown[active].id}` : undefined}
              data-testid="search-input"
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-faint"
            />
            {text && (
              <button
                type="button"
                onClick={() => setText('')}
                aria-label={vi.common.close}
                className="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-white/[0.08] hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
            <Dialog.Close className="hidden rounded-md sm:block" aria-label={vi.common.close}>
              <Key>Esc</Key>
            </Dialog.Close>
          </div>
          <div className="flex items-center gap-1.5 px-4 pt-3">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={all === v}
                onClick={() => setAll(v)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  all === v
                    ? 'border-mode/50 bg-mode-soft text-ink'
                    : 'border-line text-ink-muted hover:border-line-strong hover:text-ink',
                )}
              >
                {v ? t.search.scopeAll : t.search.scopeMode[mode]}
              </button>
            ))}
          </div>
          <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            <p className="px-3 pb-1 pt-2 text-xs font-medium text-ink-faint">
              {q ? t.search.results : t.search.suggested}
            </p>
            {pending ? (
              <ul aria-hidden>
                {Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className="flex items-center gap-3 px-3 py-2">
                    <span className="skeleton h-[60px] w-10 shrink-0 rounded-md" />
                    <span className="flex-1 space-y-2">
                      <span className="skeleton block h-3.5 w-1/2 rounded-full" />
                      <span className="skeleton block h-3 w-1/4 rounded-full" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : shown.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="mb-3 grid size-11 place-items-center rounded-full bg-white/[0.06] text-ink-muted">
                  <SearchX className="size-5" aria-hidden />
                </span>
                <p className="text-sm font-medium">
                  {q ? t.search.emptyTitle : t.search.hintTitle}
                </p>
                <p className="mt-1 max-w-[40ch] text-xs text-ink-muted">
                  {q ? t.search.emptyBody(q) : t.search.hintBody}
                </p>
                {q && !all && others > 0 && (
                  <button
                    type="button"
                    onClick={() => setAll(true)}
                    className="mt-4 rounded-full border border-line-strong px-3.5 py-1.5 text-xs font-semibold hover:border-lantern/60"
                  >
                    {t.search.tryAll}
                  </button>
                )}
              </div>
            ) : (
              <ul id="search-results" role="listbox" ref={list}>
                {shown.map((w, i) => (
                  <li key={w.id} role="option" id={`search-${w.id}`} aria-selected={i === active}>
                    <button
                      type="button"
                      data-active={i === active}
                      onMouseMove={() => setActive(i)}
                      onClick={() => go(`/tac-pham/${w.slug}`)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors data-[active=true]:bg-white/[0.08]"
                    >
                      <Poster work={w} showTitle={false} className="w-10 shrink-0 rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{w.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
                          <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-medium text-ink">
                            {vi.workTypes[w.type]}
                          </span>
                          {w.releaseYear && <span>{w.releaseYear}</span>}
                          {w.ratingAvg !== null && (
                            <span className="inline-flex items-center gap-1 text-gold">
                              <Star className="size-3 fill-current" aria-hidden />
                              {w.ratingAvg.toFixed(1)}
                            </span>
                          )}
                        </span>
                      </span>
                      <CornerDownLeft
                        className={cn(
                          'size-4 shrink-0 text-ink-faint',
                          i === active ? 'opacity-100' : 'opacity-0',
                        )}
                        aria-hidden
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-xs text-ink-muted">
            <span className="hidden items-center gap-3 sm:flex">
              <span className="flex items-center gap-1">
                <Key>↑</Key>
                <Key>↓</Key> {t.search.keys.move}
              </span>
              <span className="flex items-center gap-1">
                <Key>↵</Key> {t.search.keys.open}
              </span>
            </span>
            {q && total > 0 ? (
              <button
                type="button"
                onClick={() => go(`/kham-pha?q=${encodeURIComponent(q)}`)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-md font-semibold text-lantern-soft hover:underline"
              >
                {t.search.seeAll(total)} <ArrowRight className="size-3.5" aria-hidden />
              </button>
            ) : (
              <span className="ml-auto" />
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
