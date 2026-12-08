import { Bell, BookOpen, Heart, MessageCircle, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { vi } from '@/i18n/vi';
import { timeAgo } from '@/lib/format';
import { useNotifications } from '@/lib/queries';
import { cn } from '@/lib/utils';

const ICONS = { NEW_UNIT: BookOpen, REPLY: MessageCircle, LIKE: Heart, SYSTEM: Sparkles };

export function NotificationsMenu() {
  const { data } = useNotifications(true);
  const [readAll, setReadAll] = useState(false);
  const unread = readAll ? 0 : (data?.filter((n) => !n.read).length ?? 0);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? vi.notifications.unread(unread) : vi.nav.notifications}
        >
          <Bell />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-cinnabar px-1 text-[10px] font-bold leading-4 text-white">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(92vw,380px)] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-sans text-base font-semibold tracking-normal">
            {vi.notifications.title}
          </h2>
          <button
            type="button"
            className="rounded text-sm text-lantern hover:underline"
            onClick={() => setReadAll(true)}
          >
            {vi.notifications.markAll}
          </button>
        </div>
        <ul className="max-h-96 overflow-y-auto py-1">
          {data?.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-ink-muted">
              {vi.notifications.empty}
            </li>
          )}
          {data?.map((n) => {
            const Icon = ICONS[n.kind];
            const isUnread = !n.read && !readAll;
            return (
              <li key={n.id}>
                <Link to={n.href} className="flex gap-3 px-4 py-3 hover:bg-surface-2">
                  <Icon
                    className={cn(
                      'mt-0.5 size-4 shrink-0',
                      isUnread ? 'text-lantern' : 'text-ink-muted',
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm', isUnread && 'font-medium')}>{n.text}</span>
                    <span className="text-xs text-ink-muted">{timeAgo(n.createdAt)}</span>
                  </span>
                  {isUnread && (
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-lantern" aria-hidden />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
