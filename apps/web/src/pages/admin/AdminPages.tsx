import type { AdminStats } from '@storyverse/shared';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { ErrorState, MockBadge } from '@/components/domain/States';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { vi } from '@/i18n/vi';
import { formatDate, formatNumber, timeAgo } from '@/lib/format';
import { useScrollReveal } from '@/lib/motion';
import { useAdminStats, useAdminUsers, useWorks } from '@/lib/queries';
import { cn } from '@/lib/utils';

function Title({ children, mock }: { children: React.ReactNode; mock?: boolean }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <h1 className="text-3xl font-semibold">{children}</h1>
      {mock && <MockBadge />}
    </div>
  );
}

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('vi', { day: 'numeric', month: 'numeric' }).format(new Date(iso));

/** Single-series line: no legend (the title names it), 2px line, crosshair tooltip on hover. */
function SignupsChart({ data }: { data: AdminStats['signups'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 220;
  const pad = { l: 32, r: 12, t: 12, b: 24 };
  const max = Math.ceil(Math.max(...data.map((d) => d.count)) / 10) * 10;
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / max) * (H - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.count)}`).join('');
  const area = `${line}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const h = hover === null ? null : data[hover]!;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={vi.admin.signups}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHover(
            Math.max(
              0,
              Math.min(
                data.length - 1,
                Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (data.length - 1)),
              ),
            ),
          );
        }}
      >
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <line
              x1={pad.l}
              x2={W - pad.r}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--line)"
              strokeDasharray={v ? '3 4' : undefined}
            />
            <text
              x={pad.l - 8}
              y={y(v) + 4}
              textAnchor="end"
              className="fill-ink-muted text-[11px]"
            >
              {v}
            </text>
          </g>
        ))}
        {[0, 14, 29].map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 6}
            textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'}
            className="fill-ink-muted text-[11px]"
          >
            {shortDate(data[i]!.date)}
          </text>
        ))}
        <path d={area} fill="var(--lantern)" opacity="0.12" />
        <path d={line} fill="none" stroke="var(--lantern)" strokeWidth="2" strokeLinejoin="round" />
        {h && (
          <>
            <line
              x1={x(hover!)}
              x2={x(hover!)}
              y1={pad.t}
              y2={y(0)}
              stroke="var(--ink-muted)"
              strokeWidth="1"
            />
            <circle
              cx={x(hover!)}
              cy={y(h.count)}
              r="5"
              fill="var(--lantern)"
              stroke="var(--surface)"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: `${(x(hover!) / W) * 100}%` }}
        >
          <span className="block text-ink-muted">{formatDate(h.date)}</span>
          <span className="font-semibold">{h.count}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>{vi.admin.signups}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{formatDate(d.date)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Magnitude by category: one hue, horizontal bars, value labels in text ink. */
function TypeBars({ data }: { data: AdminStats['reviewsByType'] }) {
  const max = Math.max(...data.map((d) => d.count));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li
          key={d.type}
          className="grid grid-cols-[96px_1fr_48px] items-center gap-3 text-sm"
          title={`${vi.workTypes[d.type]}: ${formatNumber(d.count)}`}
        >
          <span className="truncate text-ink-muted">{vi.workTypes[d.type]}</span>
          <span className="h-3 rounded-r bg-surface-2">
            <span
              data-fill
              className="block h-full rounded-r-[4px] bg-jade"
              style={{ width: `${(d.count / max) * 100}%` }}
            />
          </span>
          <span className="text-right tabular-nums">{formatNumber(d.count)}</span>
        </li>
      ))}
    </ul>
  );
}

function ReportsTable({ reports }: { reports: AdminStats['reports'] }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[640px]">
        <TableHeader>
          <TableRow>
            <TableHead>{vi.admin.table.reason}</TableHead>
            <TableHead>{vi.admin.table.target}</TableHead>
            <TableHead>{vi.admin.table.reporter}</TableHead>
            <TableHead>{vi.admin.table.status}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">
                {r.reason}
                <span className="block text-xs font-normal text-ink-muted">
                  {timeAgo(r.createdAt)}
                </span>
              </TableCell>
              <TableCell>{r.target}</TableCell>
              <TableCell>{r.reporter}</TableCell>
              <TableCell>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    r.status === 'OPEN' ? 'bg-cinnabar/12 text-cinnabar' : 'bg-jade/12 text-jade',
                  )}
                >
                  {vi.admin.reportStatus[r.status]}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const Panel = ({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <section className={cn('rounded-md border bg-surface p-5', className)}>
    <h2 className="mb-4 font-sans text-base font-semibold tracking-normal">{title}</h2>
    {children}
  </section>
);

export function AdminDashboard() {
  const { data, isLoading, isError, error, refetch } = useAdminStats();
  const root = useRef<HTMLDivElement>(null);
  useScrollReveal(root, [data]);
  return (
    <div ref={root}>
      <Title mock>{vi.admin.nav.dashboard}</Title>
      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md bg-surface-2" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.cards.map((c) => {
              const good = c.key === 'reports' ? c.delta < 0 : c.delta > 0;
              const Icon = c.delta > 0 ? TrendingUp : TrendingDown;
              return (
                <div key={c.key} data-reveal className="rounded-md border bg-surface p-5">
                  <dt className="text-sm text-ink-muted">{vi.admin.cards[c.key]}</dt>
                  <dd className="mt-2 font-display text-3xl font-semibold tabular-nums">
                    {formatNumber(c.value)}
                    {c.key === 'hiddenRate' && '%'}
                  </dd>
                  <dd
                    className={cn(
                      'mt-1 inline-flex items-center gap-1 text-xs font-medium',
                      good ? 'text-jade' : 'text-cinnabar',
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden />
                    {c.delta > 0 ? '+' : ''}
                    {c.delta}%{' '}
                    <span className="font-normal text-ink-muted">{vi.admin.vsLastMonth}</span>
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title={vi.admin.signups}>
              <SignupsChart data={data.signups} />
            </Panel>
            <Panel title={vi.admin.reviewsByType}>
              <TypeBars data={data.reviewsByType} />
            </Panel>
          </div>
          <Panel title={vi.admin.recentReports}>
            <ReportsTable reports={data.reports} />
          </Panel>
        </div>
      )}
    </div>
  );
}

export function AdminUsers() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const users = useAdminUsers(q, page);
  return (
    <div>
      <Title>{vi.admin.nav.users}</Title>
      <Input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
        placeholder={vi.admin.searchUsers}
        aria-label={vi.admin.searchUsers}
        className="mb-4 h-10 max-w-sm"
      />
      {users.isError ? (
        <ErrorState error={users.error} onRetry={() => users.refetch()} />
      ) : (
        <div className="overflow-x-auto rounded-md border bg-surface">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead>{vi.admin.table.name}</TableHead>
                <TableHead>{vi.admin.table.email}</TableHead>
                <TableHead>{vi.admin.table.role}</TableHead>
                <TableHead className="text-right">{vi.admin.table.reviews}</TableHead>
                <TableHead>{vi.admin.table.joined}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.isLoading
                ? Array.from({ length: 4 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}>
                        <div className="h-5 animate-pulse rounded bg-surface-2" />
                      </TableCell>
                    </TableRow>
                  ))
                : users.data!.items.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.displayName}</TableCell>
                      <TableCell className="text-ink-muted">{u.email}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-xs font-medium',
                            u.role === 'ADMIN'
                              ? 'bg-lantern/15 text-lantern'
                              : u.role === 'MODERATOR'
                                ? 'bg-jade/12 text-jade'
                                : 'bg-surface-2 text-ink-muted',
                          )}
                        >
                          {vi.admin.roles[u.role]}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{u.reviewCount}</TableCell>
                      <TableCell className="text-ink-muted">{formatDate(u.createdAt)}</TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}
      {users.data && users.data.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {vi.common.previous}
          </Button>
          <span className="text-sm">{vi.common.page(page, users.data.meta.totalPages)}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= users.data.meta.totalPages}
            onClick={() => setPage(page + 1)}
          >
            {vi.common.next}
          </Button>
        </div>
      )}
    </div>
  );
}

export function AdminReports() {
  const { data, isError, error, refetch } = useAdminStats();
  return (
    <div>
      <Title mock>{vi.admin.nav.reports}</Title>
      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data ? (
        <div className="rounded-md border bg-surface p-2">
          <ReportsTable reports={data.reports} />
        </div>
      ) : (
        <div className="h-64 animate-pulse rounded-md bg-surface-2" />
      )}
    </div>
  );
}

export function AdminWorks() {
  const works = useWorks({ sort: 'title', pageSize: 50 });
  return (
    <div>
      <Title>{vi.admin.nav.works}</Title>
      <p className="mb-4 text-sm text-ink-muted">{vi.admin.crudLater}</p>
      {works.isError ? (
        <ErrorState error={works.error} onRetry={() => works.refetch()} />
      ) : (
        <div className="overflow-x-auto rounded-md border bg-surface">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead>{vi.admin.table.title}</TableHead>
                <TableHead>{vi.admin.table.type}</TableHead>
                <TableHead>{vi.admin.table.year}</TableHead>
                <TableHead className="text-right">{vi.admin.table.units}</TableHead>
                <TableHead className="text-right">{vi.admin.table.rating}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {works.data?.items.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-medium">{w.title}</TableCell>
                  <TableCell>{vi.workTypes[w.type]}</TableCell>
                  <TableCell className="tabular-nums">{w.releaseYear}</TableCell>
                  <TableCell className="text-right tabular-nums">{w.unitCount}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {w.ratingAvg?.toFixed(1) ?? '–'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
