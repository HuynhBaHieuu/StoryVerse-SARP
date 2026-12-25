import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  // Radius, weight and size come from the scope: soft rectangles in the app, Draper pills on the
  // introduction (see .draper in index.css).
  'inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-(--btn-radius) text-sm font-semibold transition-[color,background-color,border-color,box-shadow,opacity,transform,filter] duration-200 ease-(--ease-out) active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-linear-to-b from-[#9b74f8] to-[#7447e6] text-white shadow-[0_6px_20px_-8px_rgb(124_77_255/0.7),inset_0_1px_0_rgb(255_255_255/0.22)] hover:brightness-110',
        destructive: 'bg-destructive text-destructive-foreground hover:opacity-90',
        outline:
          'border border-line-strong bg-[#17122a]/80 hover:border-lantern/60 hover:bg-[#221a3d]/90',
        secondary: 'bg-surface-3 text-ink hover:bg-white/[0.16]',
        ghost: 'text-ink-muted hover:bg-white/[0.08] hover:text-ink',
        link: 'rounded-sm text-lantern-soft underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 text-[13px]',
        lg: 'h-12 px-6 text-[15px]',
        icon: 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        data-btn=""
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
