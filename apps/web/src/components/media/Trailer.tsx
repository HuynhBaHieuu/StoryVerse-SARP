import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as t from '@/i18n/app';
import { cn } from '@/lib/utils';

const ORIGIN = 'https://www.youtube-nocookie.com';

/**
 * A trailer playing as moving artwork: YouTube's embed, cropped to cover its box, without
 * controls and silent until asked. It fades in once the player has had a moment to start, so the
 * still underneath never flashes to black.
 */
export function TrailerFrame({
  id,
  title,
  muted,
  className,
}: {
  id: string;
  title: string;
  muted: boolean;
  className?: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const send = (func: string) =>
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      ORIGIN,
    );
  useEffect(() => {
    if (ready) send(muted ? 'mute' : 'unMute');
  }, [muted, ready]);

  const src = `${ORIGIN}/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist=${id}&rel=0&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1`;
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden bg-black transition-opacity duration-700 [container-type:size]',
        ready ? 'opacity-100' : 'opacity-0',
        className,
      )}
    >
      <iframe
        ref={frame}
        src={src}
        title={`${t.card.trailer}: ${title}`}
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        tabIndex={-1}
        onLoad={() => setTimeout(() => setReady(true), 2600)}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[1.22] border-0"
        style={{ width: 'max(100cqw, 177.78cqh)', height: 'max(100cqh, 56.25cqw)' }}
      />
    </div>
  );
}

export function MuteButton({
  muted,
  onToggle,
  className,
}: {
  muted: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const Icon = muted ? VolumeX : Volume2;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? t.card.unmute : t.card.mute}
      title={muted ? t.card.unmute : t.card.mute}
      className={cn(
        'grid size-9 place-items-center rounded-full border border-white/35 bg-[#0d0a18]/70 text-ink backdrop-blur-md transition-[background-color,transform] duration-200 hover:bg-[#0d0a18]/90 active:scale-90',
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}
