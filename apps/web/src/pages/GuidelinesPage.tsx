import { useRef } from 'react';
import { CONTAINER } from '@/components/layout/AppShell';
import { PageIntro } from '@/components/layout/Sections';
import { vi } from '@/i18n/vi';
import {
  gsap,
  ScrollTrigger,
  useAppear,
  useGSAP,
  useScrollReveal,
  useScrollSpy,
} from '@/lib/motion';
import { cn } from '@/lib/utils';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Draper's privacy page: intro, then a sticky contents column (each entry's hairline fills as
 * its section is read, the current one turns ink) beside the questions and answers.
 */
export default function GuidelinesPage() {
  const intro = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const g = vi.guidelines;
  useAppear(intro);
  useScrollReveal(body);
  const active = useScrollSpy(body, '[data-rule]');

  // Tied to the scroll position itself, so it runs with reduced motion too.
  useGSAP(
    () => {
      const bars = gsap.utils.toArray<HTMLElement>('[data-rule-bar]');
      gsap.utils.toArray<HTMLElement>('[data-rule]').forEach((rule, i) =>
        ScrollTrigger.create({
          trigger: rule,
          start: 'top 40%',
          end: 'bottom 40%',
          onUpdate: (self) => gsap.set(bars[i]!, { scaleX: self.progress }),
        }),
      );
    },
    { scope: body },
  );

  return (
    <div>
      <div ref={intro} className={CONTAINER}>
        <PageIntro title={g.title} lead={g.lead} strong={g.strong}>
          <p data-appear className="type-body text-ink-muted">
            {g.updated}
          </p>
        </PageIntro>
      </div>
      <div
        ref={body}
        className={cn(
          CONTAINER,
          'grid gap-6 pb-[60px] tablet:pb-20 desktop:grid-cols-[580px_minmax(0,1fr)] desktop:pb-[150px] desktop:pt-[60px]',
        )}
      >
        <nav
          aria-label={g.contents}
          className="hidden max-w-[420px] desktop:sticky desktop:top-10 desktop:block desktop:self-start"
        >
          <ol>
            {g.rules.map((r, i) => (
              <li key={r.title}>
                <a
                  href={`#quy-tac-${i + 1}`}
                  aria-current={i === active ? 'location' : undefined}
                  className="group block rounded-sm"
                >
                  <span className="relative block h-px overflow-hidden bg-line">
                    <span data-rule-bar className="absolute inset-0 origin-left scale-x-0 bg-ink" />
                  </span>
                  <span className="flex items-end gap-3.5 py-7">
                    <span className="type-body w-7 shrink-0 tabular-nums text-ink-muted">
                      {pad(i + 1)}
                    </span>
                    <span
                      className={cn(
                        'type-title transition-colors duration-500 ease-(--ease-draper) group-hover:text-ink',
                        i === active ? 'text-ink' : 'text-ink-muted',
                      )}
                    >
                      {r.title}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex flex-col gap-[60px] tablet:gap-[72px]">
          {g.rules.map((r, i) => (
            <section
              key={r.title}
              id={`quy-tac-${i + 1}`}
              data-rule
              data-reveal
              aria-labelledby={`quy-tac-${i + 1}-title`}
              className="flex scroll-mt-10 flex-col gap-6"
            >
              <h2 id={`quy-tac-${i + 1}-title`} className="type-title">
                <span className="mr-3 tabular-nums text-ink-muted desktop:hidden">
                  {pad(i + 1)}
                </span>
                {r.title}
              </h2>
              <div className="flex max-w-[640px] flex-col gap-5">
                {r.body.map((p) => (
                  <p key={p} className="type-body">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
