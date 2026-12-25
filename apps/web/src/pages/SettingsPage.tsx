import {
  BadgeCheck,
  Bell,
  Eye,
  LogOut,
  MonitorCog,
  ShieldCheck,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/domain/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import * as t from '@/i18n/app';
import { useAuth } from '@/lib/auth';
import { useLocal } from '@/lib/local';
import { MODES, useMode } from '@/lib/mode';
import { cn } from '@/lib/utils';

type Key = keyof typeof t.settings.nav;
const NAV: [Key, LucideIcon][] = [
  ['account', UserRound],
  ['display', MonitorCog],
  ['spoiler', ShieldCheck],
  ['notif', Bell],
  ['privacy', Eye],
  ['danger', LogOut],
];

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[11px] font-normal text-ink-muted">
    {children}
  </span>
);

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <p className="text-[15px] font-medium">{title}</p>
        {hint && <p className="t-meta mt-0.5">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Section({ title, tag, children }: { title: string; tag?: string; children: ReactNode }) {
  return (
    <section className="panel animate-[rise_.35s_var(--ease-out)] p-5 tablet:p-7">
      <h2 className="t-section flex flex-wrap items-center gap-3">
        {title} {tag && <Tag>{tag}</Tag>}
      </h2>
      <div className="mt-3 divide-y divide-line">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { mode, setMode } = useMode();
  const [tab, setTab] = useState<Key>('account');
  const [prefs, setPrefs] = useLocal<Record<string, boolean>>('sv-prefs', {});
  const on = (k: string, fallback = true) => prefs[k] ?? fallback;
  const flip = (k: string) => (v: boolean) => {
    setPrefs({ ...prefs, [k]: v });
    if (k === 'calm' || k === 'flat') document.documentElement.toggleAttribute(`data-${k}`, v);
  };
  if (!user) return null;
  const s = t.settings;

  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header>
        <h1 className="t-page">{s.title}</h1>
        <p className="mt-2 text-ink-muted">{s.lead}</p>
      </header>
      <div className="mt-8 grid gap-6 desktop:grid-cols-[240px_minmax(0,1fr)] desktop:gap-10">
        <nav
          aria-label={s.title}
          className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 desktop:mx-0 desktop:flex-col desktop:px-0"
        >
          {NAV.map(([k, Icon]) => (
            <button
              key={k}
              type="button"
              aria-current={tab === k ? 'page' : undefined}
              onClick={() => setTab(k)}
              className={cn(
                'flex h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors',
                tab === k
                  ? 'bg-mode-soft text-ink'
                  : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
              )}
            >
              <Icon className={cn('size-[18px]', tab === k && 'text-mode')} aria-hidden />
              {s.nav[k]}
            </button>
          ))}
        </nav>

        <div key={tab} className="min-w-0 max-w-[760px] space-y-5">
          {tab === 'account' && (
            <>
              <Section title={s.nav.account} tag={t.common.awaitingBackend}>
                <div className="flex items-center gap-4 py-4">
                  <UserAvatar
                    name={user.displayName}
                    src={user.avatarUrl}
                    className="size-14 text-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium">{s.account.avatar}</p>
                    <p className="t-meta">{s.account.avatarHint}</p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/ho-so">{s.account.openProfile}</Link>
                  </Button>
                </div>
                <form
                  className="space-y-4 py-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    toast.info(s.account.savePending);
                  }}
                >
                  <label className="block space-y-2 text-sm font-medium">
                    {s.account.name}
                    <Input defaultValue={user.displayName} maxLength={50} />
                  </label>
                  <label className="block space-y-2 text-sm font-medium">
                    <span className="flex items-center gap-2">
                      {s.account.email}
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-xs font-normal',
                          user.emailVerified ? 'text-jade' : 'text-gold',
                        )}
                      >
                        {user.emailVerified ? (
                          <BadgeCheck className="size-3.5" aria-hidden />
                        ) : (
                          <TriangleAlert className="size-3.5" aria-hidden />
                        )}
                        {user.emailVerified ? s.account.verified : s.account.unverified}
                      </span>
                    </span>
                    <Input value={user.email} readOnly disabled />
                  </label>
                  <label className="block space-y-2 text-sm font-medium">
                    {s.account.bio}
                    <Textarea rows={3} maxLength={160} defaultValue={user.bio ?? ''} />
                    <span className="t-meta block font-normal">{s.account.bioHint}</span>
                  </label>
                  <Button type="submit">{s.account.save}</Button>
                </form>
              </Section>
              <Section title={s.account.password} tag={t.common.awaitingBackend}>
                <p className="t-meta py-4">{s.account.passwordHint}</p>
              </Section>
            </>
          )}
          {tab === 'display' && (
            <Section title={s.nav.display} tag={t.common.localOnly}>
              <Row title={s.display.mode} hint={s.display.modeHint}>
                <div className="flex rounded-full border border-line-strong p-1">
                  {MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                      className={cn(
                        'h-8 rounded-full px-3.5 text-sm font-medium transition-colors',
                        mode === m ? 'bg-ink text-[#120e20]' : 'text-ink-muted hover:text-ink',
                      )}
                    >
                      {t.mode.short[m]}
                    </button>
                  ))}
                </div>
              </Row>
              <Row title={s.display.motion} hint={s.display.motionHint}>
                <Switch
                  checked={on('calm', false)}
                  onCheckedChange={flip('calm')}
                  aria-label={s.display.motion}
                />
              </Row>
              <Row title={s.display.nebula} hint={s.display.nebulaHint}>
                <Switch
                  checked={!on('flat', false)}
                  onCheckedChange={(v) => flip('flat')(!v)}
                  aria-label={s.display.nebula}
                />
              </Row>
            </Section>
          )}
          {tab === 'spoiler' && (
            <Section title={s.nav.spoiler}>
              <p className="t-meta py-4">{s.spoiler.lead}</p>
              <Row title={s.spoiler.always} hint={s.spoiler.alwaysHint}>
                <Switch checked disabled aria-label={s.spoiler.always} />
              </Row>
            </Section>
          )}
          {tab === 'notif' && (
            <Section title={s.nav.notif} tag={t.common.awaitingBackend}>
              <p className="t-meta py-4">
                {s.notif.lead} {s.pending}
              </p>
              {s.notif.items.map(([k, label]) => (
                <Row key={k} title={label}>
                  <Switch
                    checked={on(`n-${k}`)}
                    onCheckedChange={flip(`n-${k}`)}
                    aria-label={label}
                  />
                </Row>
              ))}
            </Section>
          )}
          {tab === 'privacy' && (
            <Section title={s.nav.privacy} tag={t.common.awaitingBackend}>
              <p className="t-meta py-4">{s.pending}</p>
              <Row title={s.privacy.profile} hint={s.privacy.profileHint}>
                <Switch
                  checked={on('p-profile')}
                  onCheckedChange={flip('p-profile')}
                  aria-label={s.privacy.profile}
                />
              </Row>
              <Row title={s.privacy.library} hint={s.privacy.libraryHint}>
                <Switch
                  checked={on('p-library')}
                  onCheckedChange={flip('p-library')}
                  aria-label={s.privacy.library}
                />
              </Row>
              <Row title={s.privacy.shelf} hint={s.privacy.shelfHint}>
                <Switch checked disabled aria-label={s.privacy.shelf} />
              </Row>
            </Section>
          )}
          {tab === 'danger' && (
            <Section title={s.nav.danger}>
              <Row title={s.session.logout} hint={s.session.logoutHint}>
                <Button
                  variant="outline"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  <LogOut /> {s.session.logout}
                </Button>
              </Row>
              <Row title={s.session.delete} hint={s.session.deleteHint}>
                <Button variant="outline" disabled>
                  {s.session.delete}
                </Button>
              </Row>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
