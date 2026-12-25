import { BellOff, Info } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState, MockBadge } from '@/components/domain/States';
import {
  NotificationRow,
  NotificationSkeleton,
  useNotificationList,
} from '@/components/layout/NotificationsMenu';
import { Button } from '@/components/ui/button';
import * as t from '@/i18n/app';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const n = useNotificationList();
  const shown = tab === 'all' ? n.items : n.unread;
  return (
    <div className="gutter max-w-[820px]! pt-8 tablet:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="t-page flex flex-wrap items-center gap-3">
            {t.notif.title} <MockBadge />
          </h1>
          <p className="mt-2 text-ink-muted">{t.notif.pageLead}</p>
        </div>
        <Button variant="outline" disabled={!n.unread.length} onClick={n.markAll}>
          {t.notif.markAll}
        </Button>
      </header>
      <div role="tablist" className="mt-7 flex gap-2">
        {(['all', 'unread'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              'h-10 rounded-full border px-4 text-sm font-semibold transition-colors',
              tab === k
                ? 'border-transparent bg-ink text-[#120e20]'
                : 'border-line-strong bg-[#17122a]/85 text-ink-muted hover:text-ink',
            )}
          >
            {k === 'all' ? t.notif.tabAll : `${t.notif.tabUnread} · ${n.unread.length}`}
          </button>
        ))}
      </div>
      <div className="panel mt-5 p-2">
        {n.isError ? (
          <ErrorState error={n.error} onRetry={() => n.refetch()} />
        ) : n.isLoading ? (
          <NotificationSkeleton rows={6} />
        ) : shown.length ? (
          <ul>
            {shown.map((item) => (
              <NotificationRow key={item.id} item={item} onRead={() => n.markRead(item.id)} />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={BellOff}
            title={tab === 'unread' && n.items.length ? t.notif.emptyUnread : t.notif.emptyTitle}
            body={t.notif.emptyBody}
          />
        )}
      </div>
      <p className="t-meta mt-4 flex items-center gap-2">
        <Info className="size-3.5 text-lantern" aria-hidden /> {t.notif.localNote}
      </p>
    </div>
  );
}
