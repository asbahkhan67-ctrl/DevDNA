import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Check,
  Code2,
  Cpu,
  Dna,
  GitBranch,
  Radar,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SequencingStageStep {
  id: string;
  title: string;
  description: string;
  teaser?: string;
  icon: LucideIcon;
}

export const DEFAULT_SEQUENCING_STEPS: SequencingStageStep[] = [
  {
    id: 'profile',
    title: 'Profile',
    description: 'Connecting to GitHub GraphQL and validating public identity...',
    icon: GitBranch,
  },
  {
    id: 'languages',
    title: 'Genome',
    description: 'Extracting recency-weighted language bytes and framework manifests...',
    icon: Code2,
  },
  {
    id: 'rhythm',
    title: 'Rhythm',
    description: 'Mapping local-timezone commit timestamps into a 7×24 biometric clock...',
    icon: Radar,
  },
  {
    id: 'complexity',
    title: 'Complexity',
    description: 'Evaluating repository trees, README quality, tests, and CI signals...',
    icon: Cpu,
  },
  {
    id: 'collab',
    title: 'Collab',
    description: 'Tracing external merged PRs, reviews, and orbital partner nodes...',
    icon: Users,
  },
  {
    id: 'rarity',
    title: 'Rarity',
    description: 'Running Bayesian genotype rarity against the DevDNA population...',
    icon: Sparkles,
  },
  {
    id: 'assemble',
    title: 'Helix',
    description: 'Assembling your 3D double-helix geometry and interactive dashboard...',
    icon: Dna,
  },
];

export interface SequencingStepperSlotProps {
  steps?: SequencingStageStep[];
  activeStep: number;
  teaser?: string;
  onStepSelect?: (index: number) => void;
  className?: string;
}

/**
 * 21st.dev LIVE Component — Animated Progress Stepper (shadcnspace, ID: 28558)
 * Adapted to DevDNA Bioluminescent theme with spring-animated track, traveling cyan plasma dot,
 * pulsing active stage ring, and icon-to-checkmark morphing driven by live SSE stages.
 */
export function SequencingStepperSlot({
  steps = DEFAULT_SEQUENCING_STEPS,
  activeStep,
  teaser,
  onStepSelect,
  className,
}: SequencingStepperSlotProps) {
  const prefersReducedMotion = useReducedMotion();
  const clampedStep = Math.max(0, Math.min(steps.length - 1, activeStep));
  const progress = steps.length > 1 ? clampedStep / (steps.length - 1) : 1;
  const edgeOffsetPct = 100 / (steps.length * 2);
  const trackSpanPct = 100 - edgeOffsetPct * 2;
  const current = steps[clampedStep];

  return (
    <div className={cn('mx-auto w-full max-w-4xl', className)}>
      <div className="glass-panel flex flex-col gap-7 rounded-2xl p-5 sm:p-7">
        <div className="relative">
          {/* Base rail */}
          <div
            className="absolute top-5 h-0.5 bg-white/10"
            style={{ left: `${edgeOffsetPct}%`, right: `${edgeOffsetPct}%` }}
          />
          {/* Spring-animated gradient progress rail */}
          <motion.div
            className="absolute top-5 h-0.5 origin-left bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
            style={{ left: `${edgeOffsetPct}%`, right: `${edgeOffsetPct}%` }}
            initial={false}
            animate={{ scaleX: progress }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 120, damping: 20 }
            }
          />
          {/* Traveling luminous dot */}
          <motion.span
            aria-hidden
            className="absolute size-2.5 rounded-full bg-[#22D3EE] shadow-[0_0_12px_#22D3EE]"
            style={{ top: 21, x: '-50%', y: '-50%' }}
            initial={{ left: `${edgeOffsetPct}%` }}
            animate={{ left: `${edgeOffsetPct + progress * trackSpanPct}%` }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 160, damping: 24 }
            }
          />

          <div className="relative flex items-start justify-between gap-1">
            {steps.map((step, index) => {
              const isActive = index === clampedStep;
              const isCompleted = index < clampedStep;
              const StepIcon = step.icon;

              return (
                <div
                  key={step.id}
                  className="flex flex-1 flex-col items-center gap-2 text-center"
                >
                  <button
                    type="button"
                    disabled={!onStepSelect}
                    onClick={() => onStepSelect?.(index)}
                    aria-current={isActive ? 'step' : undefined}
                    aria-label={`${step.title} stage`}
                    className={cn(
                      'group relative z-10 flex size-10 items-center justify-center rounded-full transition-colors duration-300',
                      onStepSelect ? 'cursor-pointer' : 'cursor-default',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute inset-0 rounded-full border transition-all duration-300',
                        isCompleted
                          ? 'border-cyan-400/50 bg-[#15172A]'
                          : isActive
                            ? 'border-transparent bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] shadow-[0_0_24px_-4px_rgba(34,211,238,0.75)]'
                            : 'border-white/10 bg-[#0D0E1B]',
                      )}
                    />
                    {isActive && !prefersReducedMotion && (
                      <motion.span
                        aria-hidden
                        className="absolute inset-0 rounded-full ring-2 ring-cyan-400/55"
                        initial={{ scale: 1, opacity: 1 }}
                        animate={{ scale: [1, 1.48, 1], opacity: [0.95, 0.15, 0.95] }}
                        transition={{
                          duration: 2.0,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut',
                        }}
                      />
                    )}
                    <motion.div
                      className="relative flex items-center justify-center"
                      animate={{ scale: isActive ? 1.08 : 1 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {isCompleted ? (
                          <motion.span
                            key="check"
                            initial={{ scale: 0, rotate: -90, opacity: 0 }}
                            animate={{ scale: 1, rotate: 0, opacity: 1 }}
                            exit={{ scale: 0, rotate: 90, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                            className="flex items-center justify-center text-[#34D399]"
                          >
                            <Check className="size-4.5" strokeWidth={3} />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="icon"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                            className="flex items-center justify-center"
                          >
                            <StepIcon
                              className={cn(
                                'size-4.5',
                                isActive ? 'text-[#050510]' : 'text-[#98A0BE]',
                              )}
                            />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </button>
                  <span
                    className={cn(
                      'font-mono-tabular text-[11px] font-medium transition-colors duration-300',
                      isActive
                        ? 'text-[#22D3EE]'
                        : isCompleted
                          ? 'text-[#F0F2FA]'
                          : 'text-[#6B7394]',
                    )}
                  >
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Stage Readout + Live Teaser Fact */}
        <div className="min-h-16 text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${current.id}-${teaser ?? ''}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-1.5"
            >
              <p className="font-display text-base font-semibold text-[#F0F2FA] sm:text-lg">
                {current.description}
              </p>
              {(teaser ?? current.teaser) && (
                <p className="font-mono-tabular text-xs text-cyan-300">
                  {teaser ?? current.teaser}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default SequencingStepperSlot;
