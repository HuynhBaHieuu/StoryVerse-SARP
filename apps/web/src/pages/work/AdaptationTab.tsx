import type { AdaptationMap } from '@storyverse/shared';
import { Map as MapIcon } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Poster } from '@/components/domain/Poster';
import { EmptyState, ErrorState, MockBadge } from '@/components/domain/States';
import { vi } from '@/i18n/vi';
import { gsap, MOTION_OK, useGSAP } from '@/lib/motion';
import { useAdaptationMap } from '@/lib/queries';
import { cn } from '@/lib/utils';

const TRACK_COLORS: Record<string, string> = {
  LIGHT_NOVEL: 'bg-[#c9b3ff] text-[#1a1033]',
  MANGA: 'bg-[#e39be6] text-[#2a0f2e]',
  ANIME: 'bg-[#8fb0ff] text-[#0c1533]',
  MOVIE: 'bg-[#f1c26b] text-[#2b1c04]',
};

function MapView({ map }: { map: AdaptationMap }) {
  const root = useRef<HTMLDivElement>(null);
  const n = map.source.totalUnits;
  const pos = (from: number, to: number) => ({
    left: `${((from - 1) / n) * 100}%`,
    width: `${((to - from + 1) / n) * 100}%`,
  });
  const volumes = map.source.unitLabels.reduce<{ label: string; from: number; to: number }[]>(
    (acc, label, i) => {
      const vol = label.split(' – ')[0]!;
      const last = acc.at(-1);
      if (last?.label === vol) last.to = i + 1;
      else acc.push({ label: vol, from: i + 1, to: i + 1 });
      return acc;
    },
    [],
  );
  const cont = map.continueFrom;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from('[data-seg]', {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.7,
          stagger: 0.06,
          ease: 'expo.out',
        });
        gsap.from('[data-continue]', { opacity: 0, y: -8, delay: 0.6 });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const Row = ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => (
    <div className="grid grid-cols-[var(--label)_1fr] items-center gap-4">
      <div className="min-w-0">{label}</div>
      <div className="relative h-11">{children}</div>
    </div>
  );

  return (
    <div ref={root} className="space-y-8">
      <div className="scrollbar-none overflow-x-auto pb-2">
        <div className="panel relative min-w-[720px] space-y-3 p-5 [--label:150px] sm:[--label:200px]">
          {cont && (
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-3 top-3 z-10 w-0.5 rounded-full bg-lantern-soft shadow-[0_0_14px_rgb(214_200_255/0.8)]"
              style={{
                left: `calc(36px + var(--label) + (100% - 56px - var(--label)) * ${cont.sourceOrderIndex / n})`,
              }}
            />
          )}
          <Row label={<p className="text-[15px]">{vi.adaptation.source}</p>}>
            <div className="absolute inset-0 flex gap-[2px]">
              {volumes.map((v) => (
                <div
                  key={v.label}
                  data-seg
                  className="flex items-center justify-center rounded-md bg-white/[0.09] text-xs font-semibold"
                  style={{ flex: v.to - v.from + 1 }}
                >
                  {v.label}
                </div>
              ))}
            </div>
          </Row>
          {map.tracks.map((t) => (
            <Row
              key={t.work.slug}
              label={
                <Link to={`/tac-pham/${t.work.slug}`} className="group flex items-center gap-2.5">
                  <Poster work={t.work} showTitle={false} className="w-8 shrink-0 rounded" />
                  <span className="min-w-0">
                    <span className="text-[15px] block truncate group-hover:underline">
                      {vi.workTypes[t.work.type]}
                    </span>
                    <span className="block text-xs text-ink-muted">{t.year}</span>
                  </span>
                </Link>
              }
            >
              {t.segments.map((s) => (
                <div
                  key={s.unitFrom}
                  data-seg
                  title={`${s.unitFrom} – ${s.unitTo} ↔ ${map.source.unitLabels[s.sourceFrom - 1]} – ${map.source.unitLabels[s.sourceTo - 1]}`}
                  className={cn(
                    'absolute inset-y-1 flex items-center overflow-hidden rounded-md px-2 text-xs font-semibold ring-2 ring-[#151127]',
                    TRACK_COLORS[t.work.type] ?? 'bg-surface-2',
                  )}
                  style={pos(s.sourceFrom, s.sourceTo)}
                >
                  <span className="truncate">{vi.adaptation.covers(s.unitFrom, s.unitTo)}</span>
                </div>
              ))}
            </Row>
          ))}
        </div>
      </div>

      {cont && (
        <section data-continue className="panel p-5 sm:p-6" aria-labelledby="continue-title">
          <h3 id="continue-title" className="t-section">
            {vi.adaptation.continue}
          </h3>
          <p className="text-[15px] mt-2 max-w-[640px] text-ink-muted">
            {vi.adaptation.continueBody(cont.afterLabel)}
          </p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {cont.suggestions.map((s) => (
              <li key={s.work.slug}>
                <Link
                  to={`/tac-pham/${s.work.slug}`}
                  className="group flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-mode/60 hover:bg-white/[0.05]"
                >
                  <Poster work={s.work} showTitle={false} className="w-10 shrink-0 rounded-md" />
                  <span>
                    <span className="block text-sm text-ink-muted">
                      {vi.workTypes[s.work.type]}
                    </span>
                    <span className="t-card block group-hover:text-lantern-soft">
                      {s.startLabel}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function AdaptationTab({ slug }: { slug: string }) {
  const { data, isLoading, isError, error, refetch } = useAdaptationMap(slug);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="t-section">{vi.adaptation.title}</h2>
          <p className="text-[15px] mt-2 max-w-[420px] text-ink-muted">{vi.adaptation.subtitle}</p>
        </div>
        <MockBadge />
      </div>
      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="skeleton h-72 rounded-2xl" />
      ) : data ? (
        <MapView map={data} />
      ) : (
        <EmptyState
          icon={MapIcon}
          title={vi.adaptation.emptyTitle}
          body={vi.adaptation.emptyBody}
        />
      )}
    </div>
  );
}
