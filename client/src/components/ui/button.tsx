import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-45 select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] text-[#050510] font-semibold shadow-[0_0_28px_-6px_rgba(34,211,238,0.6)] hover:brightness-110 active:scale-[0.98]',
        glass:
          'glass-panel text-[#F0F2FA] hover:border-white/25 hover:bg-white/[0.08] active:scale-[0.98]',
        outline:
          'border border-white/12 bg-transparent text-[#F0F2FA] hover:border-cyan-400/50 hover:bg-cyan-400/10',
        ghost:
          'bg-transparent text-[#98A0BE] hover:text-[#F0F2FA] hover:bg-white/[0.06]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-6 text-base',
        icon: 'h-11 w-11 p-0',
      },
    },
    defaultVariants: {
      variant: 'glass',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
