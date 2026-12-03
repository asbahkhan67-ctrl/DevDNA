import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-white/12 bg-white/[0.05] text-[#F0F2FA]',
        violet: 'border-violet-400/35 bg-violet-500/15 text-violet-200',
        cyan: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
        plasma: 'border-pink-400/35 bg-pink-500/15 text-pink-200',
        common: 'border-zinc-400/30 bg-zinc-500/15 text-zinc-200',
        uncommon: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
        rare: 'border-blue-400/40 bg-blue-500/15 text-blue-200',
        epic: 'border-purple-400/45 bg-purple-500/20 text-purple-200',
        legendary: 'border-amber-400/50 bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-yellow-400/25 text-amber-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
