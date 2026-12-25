import type { Paginated, ReviewAuthor } from '@storyverse/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BellOff,
  Check,
  Info,
  MessageCircle,
  MessagesSquare,
  Plus,
  Search,
  SendHorizontal,
  Settings2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import * as t from '@/i18n/app';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLocal } from '@/lib/local';
import { cn } from '@/lib/utils';

/**
 * A conversation drafted on this device. There is no messaging API yet, so nothing here is sent
 * or received: drafts only let the interface be seen with the viewer's own contacts.
 */
interface Draft {
  id: string;
  kind: 'direct' | 'group';
  name: string;
  members: ReviewAuthor[];
  muted: boolean;
}

function useFollowing(enabled: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['following', user?.id],
    queryFn: () =>
      api.get<Paginated<ReviewAuthor>>(`/users/${user!.id}/following`, { pageSize: 50 }),
    enabled: enabled && !!user,
  });
}

function GroupIcon({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full bg-mode/20 text-mode',
        className,
      )}
    >
      <Users className="size-5" aria-hidden />
    </span>
  );
}

function NewConversation({
  kind,
  onClose,
  onCreate,
}: {
  kind: Draft['kind'] | null;
  onClose: () => void;
  onCreate: (d: Draft) => void;
}) {
  const following = useFollowing(kind !== null);
  const [name, setName] = useState('');
  const [find, setFind] = useState('');
  const [picked, setPicked] = useState<ReviewAuthor[]>([]);
  useEffect(() => {
    if (kind) {
      setName('');
      setFind('');
      setPicked([]);
    }
  }, [kind]);

  const group = kind === 'group';
  const people = (following.data?.items ?? []).filter((p) =>
    p.displayName.toLowerCase().includes(find.trim().toLowerCase()),
  );
  const toggle = (p: ReviewAuthor) =>
    setPicked((cur) =>
      cur.some((x) => x.id === p.id) ? cur.filter((x) => x.id !== p.id) : group ? [...cur, p] : [p],
    );
  const ready = group ? name.trim().length >= 2 && picked.length >= 1 : picked.length === 1;

  return (
    <Dialog open={kind !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md gap-5">
        <DialogHeader>
          <DialogTitle>{group ? t.chat.groupTitle : t.chat.directTitle}</DialogTitle>
          <DialogDescription>{group ? t.chat.groupLead : t.chat.directLead}</DialogDescription>
        </DialogHeader>
        {group && (
          <label className="block space-y-2 text-sm font-medium">
            {t.chat.groupName}
            <Input
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.chat.groupNamePlaceholder}
            />
          </label>
        )}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm font-medium">
            <span>{t.chat.pickMembers}</span>
            {group && picked.length > 0 && (
              <span className="text-xs text-ink-muted">{t.chat.selected(picked.length)}</span>
            )}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
            <Input
              value={find}
              onChange={(e) => setFind(e.target.value)}
              placeholder={t.chat.searchPeople}
              className="pl-10"
            />
          </div>
          <div
            data-lenis-prevent
            className="max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-line"
          >
            {following.isLoading ? (
              <div className="space-y-3 p-3" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="skeleton size-9 rounded-full" />
                    <span className="skeleton h-3.5 w-1/3 rounded-full" />
                  </div>
                ))}
              </div>
            ) : people.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-ink-muted">{t.chat.noFollowing}</p>
            ) : (
              <ul role="listbox" aria-multiselectable={group}>
                {people.map((p) => {
                  const on = picked.some((x) => x.id === p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={on}
                        onClick={() => toggle(p)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
                      >
                        <UserAvatar name={p.displayName} src={p.avatarUrl} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {p.displayName}
                        </span>
                        <span
                          className={cn(
                            'grid size-5 place-items-center rounded-full border transition-colors',
                            on
                              ? 'border-transparent bg-violet text-[#060606]'
                              : 'border-line-strong',
                          )}
                        >
                          {on && <Check className="size-3.5" aria-hidden />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            disabled={!ready}
            onClick={() => {
              onCreate({
                id: crypto.randomUUID(),
                kind: kind!,
                name: group ? name.trim() : picked[0]!.displayName,
                members: picked,
                muted: false,
              });
              toast(t.chat.created);
              onClose();
            }}
          >
            {group ? t.chat.create : t.chat.start}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Thread({
  draft,
  onBack,
  onChange,
  onRemove,
}: {
  draft: Draft;
  onBack: () => void;
  onChange: (d: Draft) => void;
  onRemove: () => void;
}) {
  const [text, setText] = useState('');
  const [settings, setSettings] = useState(false);
  return (
    <div className="flex min-h-0 flex-1 flex-col animate-[rise_.3s_var(--ease-out)]">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 rounded-full"
          onClick={onBack}
          aria-label={t.chat.back}
        >
          <ArrowLeft />
        </Button>
        {draft.kind === 'group' ? (
          <GroupIcon className="size-9" />
        ) : (
          <UserAvatar name={draft.name} src={draft.members[0]?.avatarUrl} />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{draft.name}</p>
          <p className="truncate text-xs text-ink-muted">
            {draft.kind === 'group' ? t.chat.members(draft.members.length + 1) : t.chat.direct}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label={t.chat.settings}
          aria-expanded={settings}
          onClick={() => setSettings((s) => !s)}
        >
          <Settings2 />
        </Button>
      </div>
      {settings && (
        <div className="space-y-4 border-b border-line bg-white/[0.03] px-4 py-4 animate-[rise_.25s_var(--ease-out)]">
          {draft.kind === 'group' && (
            <label className="block space-y-2 text-xs font-medium text-ink-muted">
              {t.chat.rename}
              <Input
                value={draft.name}
                maxLength={40}
                onChange={(e) => onChange({ ...draft, name: e.target.value })}
              />
            </label>
          )}
          <label className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <BellOff className="size-4 text-ink-muted" aria-hidden /> {t.chat.mute}
            </span>
            <Switch
              checked={draft.muted}
              onCheckedChange={(muted) => onChange({ ...draft, muted })}
            />
          </label>
          {draft.kind === 'group' && (
            <ul className="flex flex-wrap gap-2">
              {draft.members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pl-1 pr-3 text-xs"
                >
                  <UserAvatar name={m.displayName} src={m.avatarUrl} className="size-6" />
                  {m.displayName}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="flex items-center gap-2 rounded-md text-sm font-medium text-cinnabar hover:underline"
          >
            <Trash2 className="size-4" aria-hidden /> {t.chat.remove}
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-white/[0.06] text-ink-muted">
          <MessagesSquare className="size-5" aria-hidden />
        </span>
        <p className="text-sm text-ink-muted">{t.chat.threadEmpty}</p>
      </div>
      <form
        className="flex items-end gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) toast.info(t.chat.notSent);
        }}
      >
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={t.chat.composer}
          aria-label={t.chat.composer}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line-strong bg-field px-4 py-2.5 text-sm outline-none placeholder:text-ink-faint focus:border-lantern"
        />
        <Button
          type="submit"
          size="icon"
          className="size-11 rounded-full"
          disabled={!text.trim()}
          aria-label={t.chat.send}
        >
          <SendHorizontal />
        </Button>
      </form>
    </div>
  );
}

export function MessagesPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { user } = useAuth();
  const [drafts, setDrafts] = useLocal<Draft[]>(`sv-chat-drafts-${user?.id ?? 'guest'}`, []);
  const [tab, setTab] = useState<'all' | 'direct' | 'group'>('all');
  const [find, setFind] = useState('');
  const [creating, setCreating] = useState<Draft['kind'] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const current = drafts.find((d) => d.id === openId);
  const shown = drafts.filter(
    (d) =>
      (tab === 'all' || d.kind === tab) && d.name.toLowerCase().includes(find.trim().toLowerCase()),
  );

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 border-l p-0 sm:max-w-[420px]"
          data-lenis-prevent
        >
          {!user ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
              <SheetTitle>{t.chat.loginTitle}</SheetTitle>
              <SheetDescription>{t.chat.lead}</SheetDescription>
              <Button asChild onClick={() => onOpenChange(false)}>
                <Link to="/dang-nhap">{t.nav.login}</Link>
              </Button>
            </div>
          ) : current ? (
            <>
              <SheetTitle className="sr-only">{current.name}</SheetTitle>
              <SheetDescription className="sr-only">{t.chat.lead}</SheetDescription>
              <Thread
                draft={current}
                onBack={() => setOpenId(null)}
                onChange={(d) => setDrafts((all) => all.map((x) => (x.id === d.id ? d : x)))}
                onRemove={() => {
                  setDrafts((all) => all.filter((x) => x.id !== current.id));
                  setOpenId(null);
                  toast(t.chat.removed);
                }}
              />
            </>
          ) : (
            <>
              <div className="space-y-4 px-5 pb-3 pt-5">
                <div className="pr-8">
                  <SheetTitle className="t-section">{t.chat.title}</SheetTitle>
                  <SheetDescription className="mt-1">{t.chat.lead}</SheetDescription>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
                  <Input
                    value={find}
                    onChange={(e) => setFind(e.target.value)}
                    placeholder={t.chat.search}
                    aria-label={t.chat.search}
                    className="h-10 pl-10"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(['all', 'direct', 'group'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={tab === k}
                      onClick={() => setTab(k)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        tab === k
                          ? 'border-lantern/50 bg-lantern/15 text-ink'
                          : 'border-line text-ink-muted hover:text-ink',
                      )}
                    >
                      {t.chat.tabs[k]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2">
                {shown.length === 0 ? (
                  <div className="flex flex-col items-center px-6 py-12 text-center">
                    <span className="mb-4 grid size-14 place-items-center rounded-full bg-white/[0.06] text-ink-muted">
                      <MessageCircle className="size-6" aria-hidden />
                    </span>
                    <p className="font-semibold">{t.chat.emptyTitle}</p>
                    <p className="mt-1.5 max-w-[34ch] text-sm text-ink-muted">{t.chat.emptyBody}</p>
                  </div>
                ) : (
                  <ul className="stagger">
                    {shown.map((d) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => setOpenId(d.id)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-white/[0.06]"
                        >
                          {d.kind === 'group' ? (
                            <GroupIcon />
                          ) : (
                            <UserAvatar
                              name={d.name}
                              src={d.members[0]?.avatarUrl}
                              className="size-11"
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold">{d.name}</span>
                              {d.muted && (
                                <BellOff className="size-3.5 shrink-0 text-ink-faint" aria-hidden />
                              )}
                            </span>
                            <span className="block truncate text-xs text-ink-muted">
                              {d.kind === 'group'
                                ? t.chat.members(d.members.length + 1)
                                : t.chat.direct}
                              {' · '}
                              {t.chat.draftBadge}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-3 border-t border-line p-4">
                <p className="flex gap-2 text-xs leading-relaxed text-ink-muted">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-lantern" aria-hidden />
                  {t.chat.pending}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => setCreating('direct')}>
                    <UserPlus /> {t.chat.newDirect}
                  </Button>
                  <Button onClick={() => setCreating('group')}>
                    <Plus /> {t.chat.newGroup}
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <NewConversation
        kind={creating}
        onClose={() => setCreating(null)}
        onCreate={(d) => {
          setDrafts((all) => [d, ...all]);
          setOpenId(d.id);
        }}
      />
    </>
  );
}
