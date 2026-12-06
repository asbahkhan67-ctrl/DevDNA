import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * 21st.dev Slot #12 — Scroll-Beam Timeline (manuarora700 · ID #857)
 * Adapted for DevDNA's Developer Evolution Timeline (Proposal Objective #9)
 * using `motion/react`, dynamic ResizeObserver rail tracking, optional active
 * milestone callback (to sync the sticky 3D DNA helix), and dark-lab styling.
 */

export interface EvolutionTimelineEntry {
  /** Sticky label on the left rail (e.g. "2024", "2025", "2026"). */
  title: string;
  /** Optional short subtitle beneath the year (e.g. dominant language or milestone). */
  subtitle?: string;
  /** Optional hex color for the year's node glow (e.g. GitHub Linguist language color). */
  accentColor?: string;
  /** Rich milestone content rendered beside the rail. */
  content: ReactNode;
}

export interface EvolutionTimelineSlotProps {
  data: EvolutionTimelineEntry[];
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  /** Hide the built-in header if the host page renders its own section header. */
  hideHeader?: boolean;
  /** Optional callback fired as scroll advances across entries (0..data.length-1). */
  onActiveIndexChange?: (index: number) => void;
  className?: string;
}

export function EvolutionTimelineSlot({
  data,
  eyebrow = 'GENOME MUTATION LOG',
  heading = 'Developer Evolution Timeline',
  subheading = 'Follow year-by-year language shifts, flagship projects, and skill velocity across your GitHub history.',
  hideHeader = false,
  onActiveIndexChange,
  className,
}: EvolutionTimelineSlotProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion() ?? false;

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;

    const measure = () => setHeight(el.getBoundingClientRect().height);
    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [data.length]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 15%', 'end 55%'],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.08], [0, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (data.length === 0) return;
    const idx = Math.min(
      data.length - 1,
      Math.max(0, Math.floor(latest * data.length)),
    );
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      onActiveIndexChange?.(idx);
    }
  });

  return (
    <section
      ref={containerRef}
      data-21st-slot="EvolutionTimelineSlot"
      data-21st-id="857"
      className={cn('w-full font-sans', className)}
    >
      {!hideHeader && (
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-12 md:px-8">
          {eyebrow && (
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/90">
              {eyebrow}
            </p>
          )}
          <h2 className="mt-2 max-w-3xl font-display text-2xl font-bold tracking-tight text-slate-100 md:text-4xl">
            {heading}
          </h2>
          {subheading && (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 md:text-base">
              {subheading}
            </p>
          )}
        </div>
      )}

      <div ref={railRef} className="relative mx-auto max-w-6xl pb-16">
        {data.map((item, index) => {
          const isCurrent = index === activeIndex;
          const accent = item.accentColor ?? '#22D3EE';

          return (
            <div
              key={`${item.title}-${index}`}
              className="flex justify-start pt-10 md:gap-10 md:pt-28 first:md:pt-12"
            >
              {/* Sticky year column */}
              <div className="sticky top-28 z-20 flex max-w-xs flex-col items-start self-start md:w-64 md:shrink-0 md:flex-row md:items-center lg:w-72">
                <div className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#090B16] shadow-[0_0_20px_rgba(3,5,15,0.85)]">
                  <div
                    className="h-3.5 w-3.5 rounded-full border transition-all duration-300"
                    style={{
                      backgroundColor: isCurrent ? accent : 'rgba(148, 163, 184, 0.25)',
                      borderColor: isCurrent ? accent : 'rgba(255, 255, 255, 0.18)',
                      boxShadow: isCurrent ? `0 0 14px ${accent}` : 'none',
                    }}
                  />
                </div>

                <div className="hidden pl-20 md:block">
                  <h3
                    className={cn(
                      'font-display text-3xl font-bold tracking-tight transition-colors duration-300 lg:text-4xl',
                      isCurrent ? 'text-slate-100' : 'text-slate-500',
                    )}
                  >
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="mt-1 text-xs font-medium text-slate-400">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Milestone body */}
              <div className="relative w-full pl-20 pr-4 md:pl-2">
                <div className="mb-4 md:hidden">
                  <h3 className="font-display text-2xl font-bold text-slate-100">
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="mt-0.5 text-xs font-medium text-slate-400">
                      {item.subtitle}
                    </p>
                  )}
                </div>
                {item.content}
              </div>
            </div>
          );
        })}

        {/* Vertical rail + glowing scroll beam */}
        <div
          style={{ height: `${height}px` }}
          className="pointer-events-none absolute left-8 top-0 w-[2px] overflow-hidden bg-gradient-to-b from-transparent via-white/12 to-transparent [mask-image:linear-gradient(to_bottom,transparent_0%,black_8%,black_92%,transparent_100%)]"
        >
          {reduceMotion ? (
            <div className="absolute inset-x-0 top-0 h-full w-[2px] rounded-full bg-gradient-to-b from-cyan-400/70 via-violet-500/70 to-fuchsia-500/30" />
          ) : (
            <motion.div
              style={{
                height: heightTransform,
                opacity: opacityTransform,
              }}
              className="absolute inset-x-0 top-0 w-[2px] rounded-full bg-gradient-to-t from-cyan-400 via-violet-500 to-transparent shadow-[0_0_14px_rgba(34,211,238,0.85)]"
            />
          )}
        </div>
      </div>
    </section>
  );
}

export { EvolutionTimelineSlot as Timeline };
export default EvolutionTimelineSlot;
