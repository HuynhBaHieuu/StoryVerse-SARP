import type { WorkDetail } from '@storyverse/shared';
import { Bot, SendHorizontal, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MilestoneBadge } from '@/components/domain/MilestoneBadge';
import { MockBadge } from '@/components/domain/States';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { vi } from '@/i18n/vi';
import { askAssistant } from '@/lib/queries';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  withheld?: boolean;
}

export function AssistantTab({ work }: { work: WorkDetail }) {
  const label = work.myProgress?.currentLabel ?? null;
  const [messages, setMessages] = useState<Message[]>([
    { id: 'hi', role: 'assistant', text: vi.assistant.greeting },
  ]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' });
  }, [messages, pending]);

  const send = async (text: string) => {
    if (!text.trim() || pending) return;
    setDraft('');
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'user', text }]);
    setPending(true);
    try {
      const reply = await askAssistant({
        workSlug: work.slug,
        message: text,
        progressLabel: label,
      });
      setMessages((m) => [
        ...m,
        { id: reply.id, role: 'assistant', text: reply.answer, withheld: reply.withheld },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { id: crypto.randomUUID(), role: 'assistant', text: vi.errors.generic },
      ]);
    } finally {
      setPending(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  return (
    <div>
      <div className="flex h-[min(640px,75vh)] flex-col overflow-hidden border-y border-line">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full border-[1.5px] border-line">
              <Bot className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="type-title">{vi.assistant.title}</h2>
              <p className="type-body text-ink-muted">{vi.assistant.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <MilestoneBadge tone={label ? 'current' : 'neutral'}>
              {label ? vi.assistant.basedOn(label) : vi.assistant.noProgress}
            </MilestoneBadge>
            <MockBadge />
          </div>
        </header>
        <div ref={log} className="flex-1 space-y-4 overflow-y-auto py-6" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={cn('flex', m.role === 'user' && 'justify-end')}>
              <div
                className={cn(
                  'type-body max-w-[85%] rounded-[22px] px-5 py-3',
                  m.role === 'user'
                    ? 'rounded-br-md bg-ink text-background'
                    : 'rounded-bl-md bg-surface-2',
                )}
              >
                {m.withheld && (
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-cinnabar">
                    <ShieldAlert className="size-3.5" aria-hidden /> {vi.assistant.withheld}
                  </span>
                )}
                {m.text}
              </div>
            </div>
          ))}
          {pending && (
            <p className="text-sm text-ink-muted animate-pulse">{vi.assistant.thinking}</p>
          )}
        </div>
        <div className="border-t border-line py-5">
          <div className="scrollbar-none mb-3 flex gap-2 overflow-x-auto">
            {vi.assistant.suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="type-body flex h-9 shrink-0 items-center rounded-full border-[1.5px] border-line px-3.5 transition-colors duration-500 ease-(--ease-draper) hover:border-ink"
              >
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="flex gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={vi.assistant.placeholder}
              aria-label={vi.assistant.placeholder}
              className="h-11"
            />
            <Button
              type="submit"
              size="icon"
              className="size-11 shrink-0"
              disabled={pending || !draft.trim()}
              aria-label={vi.assistant.send}
            >
              <SendHorizontal />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
