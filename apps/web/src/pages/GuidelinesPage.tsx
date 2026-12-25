import { ScrollText } from 'lucide-react';
import { useRef } from 'react';
import { vi } from '@/i18n/vi';
import { useScrollSpy } from '@/lib/motion';
import { cn } from '@/lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');

/** Community rules: a sticky contents column beside the questions and answers. */
export default function GuidelinesPage() {
  const body = useRef<HTMLDivElement>(null);
  const g = vi.guidelines;
  const active = useScrollSpy(body, '[data-rule]');
  return (
    <div className="gutter pt-8 tablet:pt-12">
      <header className="stagger max-w-2xl">
        <p className="inline-flex items-center gap-2 text-sm font-medium text-lantern-soft">
          <ScrollText className="size-4" aria-hidden /> {g.updated}
        </p>
        <h1 className="t-display mt-3">{g.title}</h1>
        <p className="mt-4 text-lg text-ink-muted text-pretty">
          {g.lead} {g.strong}
        </p>
      </header>
      <div
        ref={body}
        className="mt-10 grid gap-8 desktop:grid-cols-[300px_minmax(0,1fr)] desktop:gap-14"
      >
        <nav
          aria-label={g.contents}
          className="hidden desktop:sticky desktop:top-24 desktop:block desktop:self-start"
        >
          <p className="t-caption mb-3">{g.contents}</p>
          <ol className="space-y-0.5 border-l border-line">
            {g.rules.map((r, i) => (
              <li key={r.title}>
                <a
                  href={`#quy-tac-${i + 1}`}
                  aria-current={i === active ? 'location' : undefined}
                  className={cn(
                    '-ml-px flex gap-3 border-l-2 py-2 pl-4 text-sm transition-colors duration-200',
                    i === active
                      ? 'border-mode font-medium text-ink'
                      : 'border-transparent text-ink-muted hover:text-ink',
                  )}
                >
                  <span className="tabular-nums text-ink-faint">{pad(i + 1)}</span>
                  {r.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-[760px] space-y-4">
          {g.rules.map((r, i) => (
            <section
              key={r.title}
              id={`quy-tac-${i + 1}`}
              data-rule
              aria-labelledby={`quy-tac-${i + 1}-title`}
              className="panel scroll-mt-24 p-6 tablet:p-7"
            >
              <h2 id={`quy-tac-${i + 1}-title`} className="t-section flex gap-3">
                <span className="tabular-nums text-mode">{pad(i + 1)}</span>
                {r.title}
              </h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-muted">
                {r.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
