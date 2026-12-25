import * as React from 'react';

import { cn } from '@/lib/utils';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[60px] w-full rounded-(--btn-radius) border border-line-strong bg-field px-4 py-3 text-[15px] leading-relaxed transition-[border-color,box-shadow] duration-200 placeholder:text-ink-faint hover:border-lantern/40 focus-visible:border-lantern focus-visible:shadow-[0_0_0_3px_rgb(184_160_245/0.18)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = 'Textarea';

export { Textarea };
