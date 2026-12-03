import { useMemo } from 'react';
import { cn } from '@/lib/utils';

export interface HelixLoaderSlotProps {
  dots?: number;
  speed?: number;
  variant?: 'dna' | 'ribbon' | 'minimal';
  strandAColor?: string;
  strandBColor?: string;
  label?: string;
  className?: string;
}

/**
 * 21st.dev LIVE Component — Helix Loader (elements-, ID: 19897)
 * Adapted with DevDNA violet/cyan bioluminescent strand theming and accessible output status.
 */
export function HelixLoaderSlot({
  dots = 12,
  speed = 2,
  variant = 'dna',
  strandAColor = '#8B5CF6',
  strandBColor = '#22D3EE',
  label = 'Sequencing developer genome...',
  className,
}: HelixLoaderSlotProps) {
  const maxDisplacement = 14;
  const dotSpacing = 7;
  const containerHeight = dots * dotSpacing;

  const dotPairs = useMemo(
    () =>
      Array.from({ length: dots }, (_, i) => ({
        index: i,
        delayA: (i / dots) * speed,
        delayB: (i / dots) * speed + speed / 2,
      })),
    [dots, speed],
  );

  return (
    <>
      <style>{`
        @keyframes devdna-helix-strand {
          0% { transform: translateX(0px) scale(0.6); opacity: 0.35; }
          25% { transform: translateX(${maxDisplacement}px) scale(1); opacity: 1; }
          50% { transform: translateX(0px) scale(0.6); opacity: 0.35; }
          75% { transform: translateX(-${maxDisplacement}px) scale(1); opacity: 1; }
          100% { transform: translateX(0px) scale(0.6); opacity: 0.35; }
        }
        @keyframes devdna-helix-rung {
          0%, 50%, 100% { opacity: 0.14; }
          25%, 75% { opacity: 0.42; }
        }
        @keyframes devdna-helix-ribbon {
          0% { transform: translateX(0px) scale(0.6); opacity: 0.25; }
          25% { transform: translateX(${maxDisplacement}px) scale(1); opacity: 1; }
          50% { transform: translateX(0px) scale(0.6); opacity: 0.45; }
          75% { transform: translateX(-${maxDisplacement}px) scale(1); opacity: 0.85; }
          100% { transform: translateX(0px) scale(0.6); opacity: 0.25; }
        }
      `}</style>
      <output
        data-slot="loader-helix"
        aria-live="polite"
        aria-label={label}
        className={cn('relative inline-flex flex-col items-center', className)}
        style={{ width: 84, height: containerHeight, gap: dotSpacing }}
      >
        <span className="sr-only">{label}</span>

        {variant === 'ribbon' ? (
          <div className="relative flex h-full w-full flex-col items-center justify-around">
            {dotPairs.map((pair) => (
              <div
                key={pair.index}
                className="absolute left-1/2 rounded-full will-change-transform"
                style={{
                  width: 6,
                  height: 6,
                  top: pair.index * dotSpacing,
                  backgroundColor: pair.index % 2 === 0 ? strandAColor : strandBColor,
                  boxShadow: `0 0 10px ${pair.index % 2 === 0 ? strandAColor : strandBColor}`,
                  animation: `devdna-helix-ribbon ${speed}s ease-in-out infinite`,
                  animationDelay: `${pair.delayA}s`,
                  opacity: 0.35 + (pair.index / dots) * 0.65,
                }}
              />
            ))}
          </div>
        ) : (
          <div className="relative flex h-full w-full flex-col justify-around">
            {dotPairs.map((pair) => (
              <div
                key={pair.index}
                className="relative flex w-full items-center justify-center"
                style={{ height: dotSpacing }}
              >
                <div
                  className="absolute rounded-full will-change-transform"
                  style={{
                    width: 6,
                    height: 6,
                    left: 'calc(50% - 3px)',
                    backgroundColor: strandAColor,
                    boxShadow: `0 0 10px ${strandAColor}`,
                    animation: `devdna-helix-strand ${speed}s ease-in-out infinite`,
                    animationDelay: `${pair.delayA}s`,
                  }}
                />
                <div
                  className="absolute rounded-full will-change-transform"
                  style={{
                    width: 6,
                    height: 6,
                    left: 'calc(50% - 3px)',
                    backgroundColor: strandBColor,
                    boxShadow: `0 0 10px ${strandBColor}`,
                    animation: `devdna-helix-strand ${speed}s ease-in-out infinite`,
                    animationDelay: `${pair.delayB}s`,
                  }}
                />
                {variant === 'dna' && (
                  <span
                    className="absolute h-px will-change-transform"
                    style={{
                      width: maxDisplacement * 2,
                      background: `linear-gradient(90deg, ${strandAColor}, ${strandBColor})`,
                      animation: `devdna-helix-rung ${speed}s ease-in-out infinite`,
                      animationDelay: `${pair.delayA}s`,
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </output>
    </>
  );
}

export default HelixLoaderSlot;
