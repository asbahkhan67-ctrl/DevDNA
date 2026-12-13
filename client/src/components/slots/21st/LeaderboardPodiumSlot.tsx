import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Crown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { LanguageIcon } from '@/components/icons/LanguageIcon';
import { cn } from '@/lib/utils';

/**
 * 21st.dev Slot #14 — Leaderboard Podium (trophyso · ID #13057)
 * Adapted for DevDNA's Obsidian Precision Lab theme with molten gold,
 * ice-silver, and copper-bronze glass pedestals, crisp local initials fallback
 * (zero external avatar requests), optional LanguageIcon badges, and click support.
 */

export interface LeaderboardPodiumEntry {
  userId: string;
  userName: string | null;
  handle?: string;
  university?: string;
  primaryLanguage?: string;
  rank: number;
  value: number;
  avatarUrl?: string | null;
}

export const podiumVariants = cva('flex items-end justify-center', {
  variants: {
    size: {
      sm: 'gap-2.5 sm:gap-3',
      default: 'gap-3 sm:gap-5',
      lg: 'gap-4 sm:gap-7',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

const PODIUM_CONFIG = {
  1: {
    icon: Crown,
    text: 'text-amber-300',
    ring: 'ring-amber-400/60',
    crownBg: 'border-amber-400/50 bg-[#141008]',
    avatarBg: 'from-amber-400/30 via-amber-500/20 to-[#090E1C]',
    pedestal:
      'border-amber-400/40 bg-gradient-to-b from-amber-400/30 via-amber-500/12 to-[#070E1E]/95 shadow-[0_0_34px_-10px_rgba(245,158,11,0.5)]',
    topSpecular: 'via-amber-300/80',
    height: 'h-36',
    heightSm: 'h-24',
    heightLg: 'h-44',
    delay: 0.06,
  },
  2: {
    icon: Crown,
    text: 'text-sky-200',
    ring: 'ring-sky-300/45',
    crownBg: 'border-sky-300/45 bg-[#0A1224]',
    avatarBg: 'from-sky-300/25 via-slate-400/15 to-[#090E1C]',
    pedestal:
      'border-sky-300/30 bg-gradient-to-b from-sky-300/20 via-slate-400/10 to-[#070E1E]/95 shadow-[0_0_26px_-12px_rgba(56,189,248,0.4)]',
    topSpecular: 'via-sky-200/70',
    height: 'h-28',
    heightSm: 'h-20',
    heightLg: 'h-34',
    delay: 0.14,
  },
  3: {
    icon: Crown,
    text: 'text-orange-300',
    ring: 'ring-orange-400/45',
    crownBg: 'border-orange-400/45 bg-[#160E09]',
    avatarBg: 'from-orange-400/25 via-orange-600/15 to-[#090E1C]',
    pedestal:
      'border-orange-400/30 bg-gradient-to-b from-orange-400/22 via-orange-500/10 to-[#070E1E]/95 shadow-[0_0_24px_-12px_rgba(249,115,22,0.4)]',
    topSpecular: 'via-orange-300/70',
    height: 'h-22',
    heightSm: 'h-16',
    heightLg: 'h-28',
    delay: 0.2,
  },
} as const;

export const SAMPLE_PODIUM_RANKINGS: LeaderboardPodiumEntry[] = [
  {
    userId: 'umw-1',
    userName: 'Asbah Khan',
    handle: '@asbahkhan',
    university: 'University of Mianwali',
    primaryLanguage: 'TypeScript',
    rank: 1,
    value: 884,
  },
  {
    userId: 'umw-2',
    userName: 'Ayesha Tariq',
    handle: '@ayeshatariq',
    university: 'University of Mianwali',
    primaryLanguage: 'Python',
    rank: 2,
    value: 842,
  },
  {
    userId: 'umw-3',
    userName: 'Hamza Raza',
    handle: '@hamzaraza',
    university: 'University of Mianwali',
    primaryLanguage: 'Rust',
    rank: 3,
    value: 796,
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface LeaderboardPodiumSlotProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof podiumVariants> {
  /** Top 3 rankings (reordered automatically into 2nd · 1st · 3rd podium formation). */
  rankings?: LeaderboardPodiumEntry[];
  /** Label shown beside or after the score (e.g. "pts"). */
  valueSuffix?: string;
  /** Show value below name. */
  showValue?: boolean;
  /** Show avatar / monogram circle. */
  showAvatar?: boolean;
  /** Crown badge style variant. */
  medalStyle?: 'classic' | 'modern' | 'minimal';
  /** Optional click callback when a podium card is clicked. */
  onSelectRanking?: (ranking: LeaderboardPodiumEntry) => void;
}

export const LeaderboardPodiumSlot = React.forwardRef<
  HTMLDivElement,
  LeaderboardPodiumSlotProps
>(
  (
    {
      className,
      size,
      rankings = SAMPLE_PODIUM_RANKINGS,
      valueSuffix = ' pts',
      showValue = true,
      showAvatar = true,
      medalStyle = 'modern',
      onSelectRanking,
      ...props
    },
    ref,
  ) => {
    const reduceMotion = useReducedMotion() ?? false;

    const top3 = rankings.slice(0, 3);
    const podiumOrder = [
      top3.find((r) => r.rank === 2),
      top3.find((r) => r.rank === 1),
      top3.find((r) => r.rank === 3),
    ].filter(Boolean) as LeaderboardPodiumEntry[];

    if (podiumOrder.length === 0) {
      return null;
    }

    const avatarSize = {
      sm: 'h-11 w-11 text-xs',
      default: 'h-15 w-15 text-base',
      lg: 'h-20 w-20 text-xl',
    }[size ?? 'default'];

    const iconSize = {
      sm: 'h-4 w-4',
      default: 'h-5 w-5',
      lg: 'h-6 w-6',
    }[size ?? 'default'];

    const textSize = {
      sm: 'text-xs',
      default: 'text-sm',
      lg: 'text-base',
    }[size ?? 'default'];

    const widthClass = {
      sm: 'w-22 sm:w-26',
      default: 'w-26 sm:w-32',
      lg: 'w-30 sm:w-36',
    }[size ?? 'default'];

    return (
      <div
        ref={ref}
        data-21st-slot="LeaderboardPodiumSlot"
        data-21st-id="13057"
        className={cn(podiumVariants({ size }), className)}
        role="list"
        aria-label="Top 3 ranked developers"
        {...props}
      >
        {podiumOrder.map((ranking) => {
          const config = PODIUM_CONFIG[ranking.rank as 1 | 2 | 3];
          if (!config) return null;

          const displayName =
            ranking.userName || `Dev ${ranking.userId.slice(0, 6)}`;
          const podiumHeight = {
            sm: config.heightSm,
            default: config.height,
            lg: config.heightLg,
          }[size ?? 'default'];

          const itemLabel = `Rank ${ranking.rank}: ${displayName}${
            showValue ? `, ${ranking.value.toLocaleString()}${valueSuffix}` : ''
          }`;

          const interactive = Boolean(onSelectRanking);

          return (
            <motion.div
              key={ranking.userId}
              role="listitem"
              aria-label={itemLabel}
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.45, delay: config.delay, ease: [0.2, 0.8, 0.2, 1] }
              }
              onClick={interactive ? () => onSelectRanking?.(ranking) : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRanking?.(ranking);
                      }
                    }
                  : undefined
              }
              tabIndex={interactive ? 0 : undefined}
              className={cn(
                'group flex flex-col items-center rounded-2xl px-1 pt-2 outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70',
                interactive && 'cursor-pointer',
              )}
            >
              {/* Avatar or crisp local monogram + crown */}
              <div className="relative mb-2.5" aria-hidden="true">
                {showAvatar ? (
                  ranking.avatarUrl ? (
                    <img
                      src={ranking.avatarUrl}
                      alt=""
                      loading="lazy"
                      className={cn(
                        'rounded-full object-cover ring-2 transition-transform duration-200 group-hover:scale-105',
                        avatarSize,
                        config.ring,
                      )}
                    />
                  ) : (
                    <div
                      className={cn(
                        'flex items-center justify-center rounded-full bg-gradient-to-br font-display font-bold text-slate-100 ring-2 transition-transform duration-200 group-hover:scale-105',
                        avatarSize,
                        config.avatarBg,
                        config.ring,
                      )}
                    >
                      {getInitials(displayName)}
                    </div>
                  )
                ) : (
                  <div
                    className={cn(
                      'flex items-center justify-center rounded-full border bg-[#090F20]',
                      avatarSize,
                      config.crownBg,
                    )}
                  >
                    <config.icon className={cn(iconSize, config.text)} />
                  </div>
                )}

                {/* Crown badge */}
                {medalStyle !== 'minimal' && (
                  <div
                    className={cn(
                      'absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border shadow-md',
                      config.crownBg,
                      size === 'sm'
                        ? 'h-5 w-5'
                        : size === 'lg'
                          ? 'h-8 w-8'
                          : 'h-6 w-6',
                    )}
                  >
                    <config.icon
                      className={cn(
                        config.text,
                        size === 'sm'
                          ? 'h-3 w-3'
                          : size === 'lg'
                            ? 'h-4.5 w-4.5'
                            : 'h-3.5 w-3.5',
                      )}
                    />
                  </div>
                )}
              </div>

              {/* Developer Name */}
              <span
                className={cn(
                  'max-w-24 truncate text-center font-display font-semibold text-slate-100 sm:max-w-32',
                  textSize,
                )}
                title={displayName}
              >
                {displayName}
              </span>

              {/* Handle or Language Badge */}
              {ranking.handle && (
                <span className="max-w-24 truncate font-mono-tabular text-[11px] text-slate-400">
                  {ranking.handle}
                </span>
              )}

              {/* DevScore Value */}
              {showValue && (
                <span
                  className={cn(
                    'mt-0.5 font-mono-tabular font-semibold',
                    config.text,
                    size === 'sm' ? 'text-xs' : 'text-sm',
                  )}
                >
                  {ranking.value.toLocaleString()}
                  <span className="text-[11px] font-normal text-slate-400">
                    {valueSuffix}
                  </span>
                </span>
              )}

              {/* Sculpted Obsidian Glass Podium Pedestal */}
              <div
                aria-hidden="true"
                className={cn(
                  'relative mt-2.5 flex flex-col items-center justify-between overflow-hidden border border-b-0 backdrop-blur-xl transition-transform duration-200 group-hover:-translate-y-0.5',
                  widthClass,
                  podiumHeight,
                  config.pedestal,
                  medalStyle === 'modern' ? 'rounded-t-2xl' : 'rounded-t-lg',
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent to-transparent',
                    config.topSpecular,
                  )}
                />

                <div
                  className={cn(
                    'mt-3 font-display text-xl font-bold',
                    config.text,
                  )}
                >
                  #{ranking.rank}
                </div>

                {ranking.primaryLanguage && (
                  <div className="mb-3 flex items-center gap-1 rounded-full border border-white/10 bg-[#040915]/75 px-2 py-0.5">
                    <LanguageIcon language={ranking.primaryLanguage} size={13} />
                    <span className="hidden text-[10px] font-medium text-slate-200 sm:inline">
                      {ranking.primaryLanguage}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    );
  },
);

LeaderboardPodiumSlot.displayName = 'LeaderboardPodiumSlot';

export { LeaderboardPodiumSlot as LeaderboardPodium };
export type {
  LeaderboardPodiumSlotProps as LeaderboardPodiumProps,
  LeaderboardPodiumEntry as LeaderboardRanking,
};
export default LeaderboardPodiumSlot;
