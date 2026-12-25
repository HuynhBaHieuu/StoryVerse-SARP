import type { NotificationItem } from '@storyverse/shared';
import { Bell, BellOff, BookOpen, Check, Heart, MessageCircle, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import * as t from '@/i18n/app';
import { timeAgo } from '@/lib/format';
import { useLocalSet } from '@/lib/local';
import { useNotifications } from '@/lib/queries';
import { cn } from '@/lib/utils';

const ICONS = { NEW_UNIT: BookOpen, REPLY: MessageCircle, LIKE: Heart, SYSTEM: Sparkles };
const TONES = {
  NEW_UNIT: 'bg-mode/20 text-mode',
  REPLY: 'bg-jade/15 text-jade',
  LIKE: 'bg-cinnabar/15 text-cinnabar',
  SYSTEM: 'bg-lantern/15 text-lantern',
};

/**
 * Notifications with their read state. The API has no "mark as read" yet, so reads are kept in
 * this browser (shared by the bell popover and the notifications page).
 */
export function useNotificationList(enabled = true) {
  const query = useNotifications(enabled);
  const read = useLocalSet('sv-notif-read');
  const items = (query.data ?? []).map((n) => ({ ...n, read: n.read || read.has(n.id) }));
  const unread = items.filter((n) => !n.read);
  return {
    ...query,
    items,
    unread,
    markRead: (id: string) => !read.has(id) && read.toggle(id),
    markAll: () => unread.forEach((n) => read.toggle(n.id)),
  };
}

export function NotificationRow({
  item,
  onRead,
  onNavigate,
}: {
  item: NotificationItem;
  onRead: () => void;
  onNavigate?: () => void;
}) {
  const Icon = ICONS[item.kind];
  return (
    <li className="group/n relative">
      <Link
        to={item.href}
        onClick={() => {
          onRead();
          onNavigate?.();
        }}
        className="flex gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.06]"
      >
        <span
          className={cn('grid size-9 shrink-0 place-items-center rounded-full', TONES[item.kind])}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 pr-6">
          <span
            className={cn(
              'block text-sm leading-snug',
              item.read ? 'text-ink-muted' : 'font-medium text-ink',
            )}
          >
            {item.text}
          </span>
          <span className="mt-1 block text-xs text-ink-faint">{timeAgo(item.createdAt)}</span>
        </span>
      </Link>
      {!item.read && (
        <button
          type="button"
          onClick={onRead}
          aria-label={t.notif.markOne}
          title={t.notif.markOne}
          className="absolute right-2 top-3 grid size-7 place-items-center rounded-full text-lantern"
        >
          <span
            className="size-2 rounded-full bg-lantern transition-opacity group-hover/n:opacity-0"
            aria-hidden
          />
          <Check
            className="absolute size-4 opacity-0 transition-opacity group-hover/n:opacity-100"
            aria-hidden
          />
        </button>
      )}
    </li>
  );
}

export function NotificationSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul aria-hidden className="space-y-1 p-2">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex gap-3 px-3 py-3">
          <span className="skeleton size-9 shrink-0 rounded-full" />
          <span className="flex-1 space-y-2">
            <span className="skeleton block h-3.5 w-11/12 rounded-full" />
            <span className="skeleton block h-3 w-1/3 rounded-full" />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const { items, unread, isLoading, markRead, markAll } = useNotificationList();
  const shown = tab === 'all' ? items : unread;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full text-ink"
          aria-label={
            unread.length
              ? `${t.nav.notifications}: ${t.notif.unread(unread.length)}`
              : t.nav.notifications
          }
        >
          <Bell className="size-[18px]!" />
          {unread.length > 0 && (
            <span className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-cinnabar px-1 text-[10px] font-bold leading-[18px] text-[#2a0610] ring-2 ring-[#111110] animate-[pop_.4s_var(--ease-spring)]">
              {unread.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="w-[min(calc(100vw-1.5rem),400px)] p-0">
        <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-4">
          <div>
            <h2 className="t-card">{t.notif.title}</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {unread.length ? t.notif.unread(unread.length) : t.notif.allRead}
            </p>
          </div>
          <button
            type="button"
            disabled={!unread.length}
            onClick={markAll}
            className="rounded-md px-1.5 py-1 text-xs font-medium text-lantern-soft hover:underline disabled:text-ink-faint disabled:no-underline"
          >
            {t.notif.markAll}
          </button>
        </div>
        <div role="tablist" className="flex gap-1 border-b border-line px-3">
          {(['all', 'unread'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                'relative px-2.5 pb-2.5 pt-1 text-sm font-medium transition-colors',
                tab === k ? 'text-ink' : 'text-ink-muted hover:text-ink',
              )}
            >
              {k === 'all' ? t.notif.tabAll : t.notif.tabUnread}
              {k === 'unread' && unread.length > 0 && (
                <span className="ml-1.5 text-xs text-ink-faint">{unread.length}</span>
              )}
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-lantern transition-[opacity,transform] duration-300',
                  tab === k ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0',
                )}
              />
            </button>
          ))}
        </div>
        <div
          data-lenis-prevent
          className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain"
        >
          {isLoading ? (
            <NotificationSkeleton />
          ) : shown.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="mb-3 grid size-11 place-items-center rounded-full bg-white/[0.06] text-ink-muted">
                <BellOff className="size-5" aria-hidden />
              </span>
              <p className="text-sm font-medium">
                {tab === 'unread' && items.length ? t.notif.emptyUnread : t.notif.emptyTitle}
              </p>
              {!items.length && <p className="mt-1 text-xs text-ink-muted">{t.notif.emptyBody}</p>}
            </div>
          ) : (
            <ul className="p-2">
              {shown.slice(0, 8).map((n) => (
                <NotificationRow
                  key={n.id}
                  item={n}
                  onRead={() => markRead(n.id)}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </ul>
          )}
        </div>
        <Link
          to="/thong-bao"
          onClick={() => setOpen(false)}
          className="block border-t border-line px-4 py-3 text-center text-sm font-medium text-lantern-soft transition-colors hover:bg-white/[0.05]"
        >
          {t.notif.viewAll}
        </Link>
      </PopoverContent>
    </Popover>
  );
}
