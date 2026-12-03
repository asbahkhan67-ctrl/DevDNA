import { useId } from 'react';
import type { DnaRenderData, DnaRung } from '@devdna/shared';
import { cn } from '@/lib/utils';

export interface DnaSvgTwinProps {
  genome: DnaRenderData;
  filterLanguage?: string | null;
  selectedRungId?: string | null;
  onSelectRung?: (rung: DnaRung) => void;
  onHoverRung?: (rung: DnaRung | null) => void;
  className?: string;
  compact?: boolean;
}

/**
 * Deterministic 2D SVG Twin of the 3D DNA Helix.
 * Consumes the exact same DnaRenderData payload so:
 * 1) Non-WebGL / low-end devices get full clickable interactivity,
 * 2) Phase 6 Card Studio exports crisp 2x PNGs without WebGL capture glitches,
 * 3) GitHub README SVG badges stay visually identical to the 3D helix.
 */
export function DnaSvgTwin({
  genome,
  filterLanguage = null,
  selectedRungId = null,
  onSelectRung,
  onHoverRung,
  className,
  compact = false,
}: DnaSvgTwinProps) {
  const uid = useId().replace(/:/g, '');
  const width = 320;
  const height = 680;
  const cx = width / 2;
  const amplitude = compact ? 64 : 84;
  const topPad = 42;
  const bottomPad = 42;
  const usableHeight = height - topPad - bottomPad;

  const phase = (genome.seed % 360) * (Math.PI / 180);

  const strandPoints = (offset: number) => {
    const pts: string[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = height - bottomPad - t * usableHeight;
      const angle = t * Math.PI * 2 * genome.twistRate + phase + offset;
      const x = cx + Math.sin(angle) * amplitude;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`2D DNA strand visualization for ${genome.displayName}`}
      className={cn('select-none overflow-visible', className)}
    >
      <defs>
        <linearGradient id={`strandA-${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={genome.palette.strandA} />
          <stop offset="100%" stopColor={genome.palette.strandB} />
        </linearGradient>
        <linearGradient id={`strandB-${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={genome.palette.strandB} />
          <stop offset="100%" stopColor={genome.palette.strandA} />
        </linearGradient>
        <filter id={`glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Base-pair rungs rendered first behind foreground strand */}
      {genome.rungs.map((rung) => {
        const y = height - bottomPad - rung.normalizedY * usableHeight;
        const angle = rung.normalizedY * Math.PI * 2 * genome.twistRate + phase;
        const x1 = cx + Math.sin(angle) * amplitude * rung.radiusScale * 0.92;
        const x2 = cx + Math.sin(angle + Math.PI) * amplitude * rung.radiusScale * 0.92;
        const depth = Math.cos(angle);
        const isSelected = selectedRungId === rung.id;
        const isDimmed =
          (filterLanguage !== null && rung.language !== filterLanguage) ||
          (selectedRungId !== null && !isSelected);

        return (
          <g
            key={rung.id}
            tabIndex={onSelectRung ? 0 : undefined}
            role={onSelectRung ? 'button' : undefined}
            aria-label={`${rung.year} ${rung.language} repository ${rung.repoName}, PCI ${rung.pci}`}
            className={cn(onSelectRung && 'cursor-pointer transition-opacity duration-200')}
            style={{ opacity: isDimmed ? 0.16 : 0.65 + (depth + 1) * 0.18 }}
            onClick={() => onSelectRung?.(rung)}
            onMouseEnter={() => onHoverRung?.(rung)}
            onMouseLeave={() => onHoverRung?.(null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectRung?.(rung);
              }
            }}
          >
            <line
              x1={x1}
              y1={y}
              x2={x2}
              y2={y}
              stroke={rung.color}
              strokeWidth={isSelected ? rung.thickness * 7.5 : rung.thickness * 4.8}
              strokeLinecap="round"
              filter={isSelected || rung.isMutation ? `url(#glow-${uid})` : undefined}
            />
            <circle cx={x1} cy={y} r={isSelected ? 5.5 : 3.8} fill={genome.palette.strandA} />
            <circle cx={x2} cy={y} r={isSelected ? 5.5 : 3.8} fill={genome.palette.strandB} />
            {rung.isMutation && (
              <circle
                cx={cx}
                cy={y}
                r={isSelected ? 8 : 5}
                fill="none"
                stroke="#F472B6"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
            )}
          </g>
        );
      })}

      {/* Twin Sugar-Phosphate Backbones */}
      <path
        d={strandPoints(0)}
        fill="none"
        stroke={`url(#strandA-${uid})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        filter={`url(#glow-${uid})`}
      />
      <path
        d={strandPoints(Math.PI)}
        fill="none"
        stroke={`url(#strandB-${uid})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        filter={`url(#glow-${uid})`}
      />
    </svg>
  );
}
