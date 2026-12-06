import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, Dna, Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * 21st.dev Slot #13 — Glowing Input (minhxthanh · ID #5514)
 * Adapted for DevDNA's Hero GitHub username input with ambient dual plasma
 * light trails, specular top rim, focus bloom, animated arrow cue while typing,
 * inline validation errors, loading state, and quick-pick sample chips.
 */

export type HeroSearchAccent = 'cyan' | 'violet' | 'amber';

export interface HeroSearchSlotProps {
  placeholder?: string;
  /** Optional controlled value. Leave undefined for uncontrolled usage. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  /** Optional inline prefix shown before the text field (e.g. "github.com/"). */
  prefix?: string;
  /** Custom leading icon inside the glowing pill chip. Defaults to DNA icon. */
  leadingIcon?: ReactNode;
  /** Accessible label for the text field. */
  label?: string;
  /** Accessible label for the submit arrow button. */
  submitLabel?: string;
  /** Accent palette (default 'cyan' to match DevDNA Bioluminescent Genome Lab). */
  accent?: HeroSearchAccent;
  /** Disables submission and shows a spinner inside the submit button. */
  isLoading?: boolean;
  /** Inline validation or API error message rendered neatly under the pill. */
  error?: string | null;
  /** Optional clickable sample handles shown beneath the bar (e.g. ["torvalds", "gaearon"]). */
  suggestions?: string[];
  className?: string;
}

const ACCENT_THEME: Record<
  HeroSearchAccent,
  {
    trailStrong: string;
    trailSoft: string;
    shadowIdle: string;
    shadowFocus: string;
    rimVia: string;
    iconDrop: string;
    iconText: string;
    caret: string;
    buttonBg: string;
    buttonRing: string;
    buttonGlowActive: string;
    buttonGlowIdle: string;
    hotspotBg: string;
  }
> = {
  cyan: {
    trailStrong: 'rgba(34,211,238,0.65)',
    trailSoft: 'rgba(139,92,246,0.22)',
    shadowIdle: '0 0 85px -28px rgba(34,211,238,0.5)',
    shadowFocus: '0 0 130px -22px rgba(34,211,238,0.82)',
    rimVia: 'via-cyan-300/65',
    iconDrop: 'drop-shadow(0 0 10px rgba(34,211,238,0.75))',
    iconText: 'text-cyan-300',
    caret: 'caret-cyan-300',
    buttonBg: 'from-cyan-400 via-sky-400 to-violet-400',
    buttonRing: 'ring-cyan-400/20',
    buttonGlowActive: '0 0 36px rgba(34,211,238,0.48)',
    buttonGlowIdle: '0 0 12px rgba(34,211,238,0.16)',
    hotspotBg: 'bg-cyan-400/80',
  },
  violet: {
    trailStrong: 'rgba(167,139,250,0.68)',
    trailSoft: 'rgba(232,121,249,0.22)',
    shadowIdle: '0 0 85px -28px rgba(139,92,246,0.52)',
    shadowFocus: '0 0 130px -22px rgba(167,139,250,0.85)',
    rimVia: 'via-violet-300/65',
    iconDrop: 'drop-shadow(0 0 10px rgba(167,139,250,0.75))',
    iconText: 'text-violet-300',
    caret: 'caret-violet-300',
    buttonBg: 'from-violet-400 via-fuchsia-400 to-cyan-400',
    buttonRing: 'ring-violet-400/20',
    buttonGlowActive: '0 0 36px rgba(167,139,250,0.48)',
    buttonGlowIdle: '0 0 12px rgba(167,139,250,0.16)',
    hotspotBg: 'bg-violet-400/80',
  },
  amber: {
    trailStrong: 'rgba(251,146,60,0.70)',
    trailSoft: 'rgba(251,146,60,0.18)',
    shadowIdle: '0 0 90px -30px rgba(251,146,60,0.6)',
    shadowFocus: '0 0 140px -25px rgba(251,146,60,0.85)',
    rimVia: 'via-amber-300/60',
    iconDrop: 'drop-shadow(0 0 10px rgba(251,146,60,0.7))',
    iconText: 'text-amber-300',
    caret: 'caret-amber-300',
    buttonBg: 'from-amber-400 to-rose-400',
    buttonRing: 'ring-amber-400/20',
    buttonGlowActive: '0 0 40px rgba(251,146,60,0.45)',
    buttonGlowIdle: '0 0 12px rgba(251,146,60,0.15)',
    hotspotBg: 'bg-amber-400/90',
  },
};

export function HeroSearchSlot({
  placeholder = 'Enter a GitHub username (e.g. torvalds)...',
  value: controlledValue,
  defaultValue = '',
  onChange,
  onSubmit,
  prefix,
  leadingIcon,
  label = 'GitHub username',
  submitLabel = 'Sequence DNA',
  accent = 'cyan',
  isLoading = false,
  error,
  suggestions,
  className,
}: HeroSearchSlotProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [isFocused, setIsFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimer = useRef<number | null>(null);
  const inputId = useId();
  const errorId = useId();
  const reduceMotion = useReducedMotion() ?? false;

  const currentValue = controlledValue ?? internalValue;
  const canSubmit = currentValue.trim().length > 0 && !isLoading;
  const theme = ACCENT_THEME[accent];

  const updateValue = (next: string) => {
    if (controlledValue === undefined) {
      setInternalValue(next);
    }
    onChange?.(next);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit?.(currentValue.trim());
  };

  useEffect(() => {
    return () => {
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
    };
  }, []);

  return (
    <div
      data-21st-slot="HeroSearchSlot"
      data-21st-id="5514"
      className={cn('relative mx-auto w-full max-w-2xl', className)}
    >
      <div className="relative">
        {/* Left ambient light trail */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-1/2 hidden h-16 w-48 -translate-y-1/2 blur-2xl sm:block md:-left-56 md:w-72"
          style={{
            background: `linear-gradient(90deg, ${theme.trailStrong}, ${theme.trailSoft}, rgba(0,0,0,0))`,
          }}
          animate={{ opacity: isFocused ? 0.85 : 0.42 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 80, damping: 20 }
          }
        />

        {/* Right ambient light trail */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 top-1/2 hidden h-16 w-48 -translate-y-1/2 blur-2xl sm:block md:-right-56 md:w-72"
          style={{
            background: `linear-gradient(270deg, ${theme.trailStrong}, ${theme.trailSoft}, rgba(0,0,0,0))`,
          }}
          animate={{ opacity: isFocused ? 0.85 : 0.42 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 80, damping: 20, delay: 0.05 }
          }
        />

        {/* Glowing pill bar */}
        <motion.div
          className={cn(
            'group relative flex w-full items-center rounded-full bg-gradient-to-r from-[#090B17]/95 via-[#0E1124]/95 to-[#0B0E1D]/95 px-3.5 py-2.5 ring-1 backdrop-blur-xl transition-colors sm:px-5 sm:py-3',
            error ? 'ring-rose-400/60' : 'ring-white/12',
          )}
          initial={{ boxShadow: theme.shadowIdle }}
          animate={{
            boxShadow: isFocused ? theme.shadowFocus : theme.shadowIdle,
          }}
          whileHover={reduceMotion ? undefined : { scale: 1.008 }}
          transition={{ duration: 0.25 }}
        >
          {/* Inner subtle ring + specular top hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/[0.06]"
          />
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-6 right-6 top-0.5 h-px bg-gradient-to-r from-transparent to-transparent opacity-80',
              theme.rimVia,
            )}
          />

          {/* Leading icon chip */}
          <motion.div
            aria-hidden="true"
            className="mr-3 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[0.05] ring-1 ring-white/10"
            animate={{
              scale: isFocused && !reduceMotion ? 1.05 : 1,
              filter: isFocused ? theme.iconDrop : 'none',
            }}
          >
            {leadingIcon ?? <Dna className={cn('h-5 w-5', theme.iconText)} />}
          </motion.div>

          <label htmlFor={inputId} className="sr-only">
            {label}
          </label>

          {prefix && (
            <span className="mr-1 hidden shrink-0 font-mono-tabular text-sm text-slate-400 sm:inline">
              {prefix}
            </span>
          )}

          {/* Username input */}
          <input
            id={inputId}
            type="text"
            value={currentValue}
            disabled={isLoading}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              updateValue(e.target.value);
              setIsTyping(true);
              if (typingTimer.current) window.clearTimeout(typingTimer.current);
              typingTimer.current = window.setTimeout(() => setIsTyping(false), 700);
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
            }}
            placeholder={placeholder}
            className={cn(
              'min-w-0 flex-1 bg-transparent text-base text-slate-100 placeholder-slate-400/80 outline-none sm:text-lg',
              theme.caret,
            )}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />

          {/* Circular submit action button */}
          <motion.button
            type="button"
            aria-label={submitLabel}
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={cn(
              'relative ml-2 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-gradient-to-br text-[#060814] shadow-lg ring-4 focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-55 sm:h-12 sm:w-12',
              theme.buttonBg,
              theme.buttonRing,
            )}
            whileHover={reduceMotion || !canSubmit ? undefined : { scale: 1.06 }}
            whileTap={reduceMotion || !canSubmit ? undefined : { scale: 0.96 }}
            animate={{
              boxShadow: canSubmit ? theme.buttonGlowActive : theme.buttonGlowIdle,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <motion.span
                className="grid"
                animate={
                  isTyping && !reduceMotion ? { x: [0, 5, 10] } : { x: 0 }
                }
                transition={
                  isTyping && !reduceMotion
                    ? { duration: 0.8, repeat: Infinity, ease: 'easeIn' }
                    : { duration: 0.2 }
                }
              >
                <ArrowRight className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
              </motion.span>
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/30"
            />
          </motion.button>

          {/* End hot-spots */}
          <motion.div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -left-2 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full blur-xl',
              theme.hotspotBg,
            )}
            animate={{ opacity: isFocused ? 0.9 : 0.55 }}
          />
          <motion.div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -right-2 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full blur-xl',
              theme.hotspotBg,
            )}
            animate={{ opacity: isFocused ? 0.9 : 0.55 }}
          />
        </motion.div>
      </div>

      {/* Inline validation / error banner */}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 text-center text-xs font-medium text-rose-300"
        >
          {error}
        </p>
      )}

      {/* Optional sample profile quick chips */}
      {suggestions && suggestions.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          <span>Try:</span>
          {suggestions.map((handle) => (
            <button
              key={handle}
              type="button"
              disabled={isLoading}
              onClick={() => {
                updateValue(handle);
                onSubmit?.(handle);
              }}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono-tabular text-slate-300 transition-colors hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:opacity-50"
            >
              @{handle}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export { HeroSearchSlot as GlowingInput };
export default HeroSearchSlot;
