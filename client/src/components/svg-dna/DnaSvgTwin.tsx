import { useId, useMemo } from 'react';
import type { DnaRenderData, DnaRung } from '@devdna/shared';
import { getSharpLanguageSpec } from '@/components/icons/LanguageIcon';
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

interface StrandArc {
  key: string;
  d: string;
  dHighlight: string;
  isFront: boolean;
}

/**
 * Smoked-Glass Optical 3D-Shaded 2D DNA Helix Twin.
 * Visually matched to DevDNA's Three.js Smoked-Glass 3D Engine:
 * - Silky continuous SVG paths split cleanly into rear (z < 0) and front (z >= 0) arcs for true 3D weave
 * - Obsidian smoked-glass rails with continuous electric-sapphire & ice-white specular rim highlights
 * - Split tapered glass half-rods meeting at glowing language-colored coupler rings
 * - Pure deterministic SVG (zero WebGL taint, crisp 2x retina PNG export)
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
  const amplitude = compact ? 74 : 92;
  const topPad = 36;
  const bottomPad = 36;
  const usableHeight = height - topPad - bottomPad;

  // Airy, sculptural wavelength matching the 3D Smoked-Glass DNA
  const visualTwist = 1.38 + Math.max(-0.18, Math.min(0.24, (genome.twistRate - 2.1) * 0.16));
  const phase = ((genome.seed % 360) * Math.PI) / 180;

  // Sample 13–16 cleanly spaced rungs so every glowing coupler ring has generous breathing room
  const displayRungs = useMemo(() => {
    const src = genome.rungs;
    const targetCount = compact ? 13 : 16;
    if (src.length === 0) return [];
    if (src.length <= targetCount) {
      return src.map((r, i) => ({
        ...r,
        normalizedY: src.length === 1 ? 0.5 : 0.05 + (i / (src.length - 1)) * 0.9,
      }));
    }
    const picked: DnaRung[] = [];
    for (let i = 0; i < targetCount; i++) {
      const idx = Math.round((i / (targetCount - 1)) * (src.length - 1));
      picked.push({
        ...src[idx],
        normalizedY: 0.05 + (i / (targetCount - 1)) * 0.9,
      });
    }
    return picked;
  }, [genome.rungs, compact]);

  // Partition each backbone into continuous front (z >= 0) and rear (z < 0) SVG <path> arcs
  const { backArcs, frontArcs } = useMemo(() => {
    const steps = 180;
    const back: StrandArc[] = [];
    const front: StrandArc[] = [];

    const buildContinuousArcs = (offset: number, tag: 'a' | 'b') => {
      let currentFront: boolean | null = null;
      let pts: { x: number; y: number }[] = [];
      let arcIdx = 0;

      const flush = () => {
        if (pts.length < 2 || currentFront === null) return;
        const d = pts
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
          .join(' ');
        const dHighlight = pts
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${(p.x - 2.3).toFixed(2)} ${p.y.toFixed(2)}`)
          .join(' ');
        const arc: StrandArc = {
          key: `${tag}-arc-${arcIdx++}`,
          d,
          dHighlight,
          isFront: currentFront,
        };
        if (currentFront) front.push(arc);
        else back.push(arc);
      };

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * Math.PI * 2 * visualTwist + phase + offset;
        const x = cx + Math.sin(angle) * amplitude;
        const y = height - bottomPad - t * usableHeight;
        const isFront = Math.cos(angle) >= 0;

        if (currentFront === null) {
          currentFront = isFront;
          pts = [{ x, y }];
        } else if (isFront !== currentFront) {
          // Include crossover point in both outgoing and incoming arcs for seamless joins
          pts.push({ x, y });
          flush();
          currentFront = isFront;
          pts = [{ x, y }];
        } else {
          pts.push({ x, y });
        }
      }
      flush();
    };

    buildContinuousArcs(0, 'a');
    buildContinuousArcs(Math.PI, 'b');

    return { backArcs: back, frontArcs: front };
  }, [amplitude, bottomPad, cx, height, phase, usableHeight, visualTwist]);

  const frontTubeW = compact ? 11.5 : 13;
  const backTubeW = compact ? 9.2 : 10.5;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Smoked-glass DNA visualization for ${genome.displayName}`}
      className={cn('select-none overflow-visible', className)}
    >
      <defs>
        {/* Optical coupler glow */}
        <filter id={`couplerGlow-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Continuous sapphire glass sheen gradient for foreground tubes */}
        <linearGradient id={`glassRim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.88" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.72" />
        </linearGradient>

        {/* Smooth top & bottom depth-of-field fade mask */}
        <linearGradient id={`fadeGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="white" stopOpacity="0.14" />
          <stop offset="10%" stopColor="white" stopOpacity="1" />
          <stop offset="90%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0.14" />
        </linearGradient>
        <mask id={`fadeMask-${uid}`}>
          <rect x="0" y="0" width={width} height={height} fill={`url(#fadeGrad-${uid})`} />
        </mask>

        {/* Ambient sapphire backdrop aura behind the smoked-glass strand */}
        <radialGradient id={`chamberAura-${uid}`} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
          <stop offset="65%" stopColor="#0EA5E9" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#030712" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width={width} height={height} fill={`url(#chamberAura-${uid})`} />

      <g mask={`url(#fadeMask-${uid})`}>
        {/* LAYER 1: Recessed Rear Smoked-Glass Backbone Arcs (z < 0) */}
        <g aria-hidden="true" opacity={0.62}>
          {backArcs.map((arc) => (
            <g key={arc.key}>
              <path
                d={arc.d}
                fill="none"
                stroke="#040A17"
                strokeWidth={backTubeW + 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={arc.d}
                fill="none"
                stroke="#162947"
                strokeWidth={backTubeW}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={arc.dHighlight}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity={0.35}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>

        {/* LAYER 2: Split Smoked-Glass Half-Rods + Glowing Language Coupler Rings */}
        {displayRungs.map((rung) => {
          const y = height - bottomPad - rung.normalizedY * usableHeight;
          const angle = rung.normalizedY * Math.PI * 2 * visualTwist + phase;
          const xA = cx + Math.sin(angle) * amplitude;
          const xB = cx + Math.sin(angle + Math.PI) * amplitude;
          const leftX = Math.min(xA, xB);
          const rightX = Math.max(xA, xB);
          const span = rightX - leftX;

          const spec = getSharpLanguageSpec(rung.language);
          const couplerColor = spec.color;
          const depth = Math.abs(Math.sin(angle));
          const isSelected = selectedRungId === rung.id;
          const isDimmed =
            (filterLanguage !== null && rung.language !== filterLanguage) ||
            (selectedRungId !== null && !isSelected);

          const gapHalf = Math.min(span * 0.16, compact ? 10 : 12);
          const inset = Math.min(span * 0.08, 6);
          const showSplitRods = span > gapHalf * 2 + inset * 2 + 8;
          const rodW = (compact ? 4.4 : 5.2) * (0.85 + rung.thickness * 0.18);
          const ringR = (isSelected ? 8.2 : compact ? 6.2 : 7.0) * (0.82 + depth * 0.22);

          return (
            <g
              key={rung.id}
              tabIndex={onSelectRung ? 0 : undefined}
              role={onSelectRung ? 'button' : undefined}
              aria-label={`${rung.year} ${rung.language} ${rung.repoName}`}
              className={cn(onSelectRung && 'cursor-pointer transition-opacity duration-200')}
              style={{ opacity: isDimmed ? 0.16 : 0.74 + depth * 0.26 }}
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
              {showSplitRods && (
                <>
                  {/* Left smoked-glass half-rod */}
                  <line
                    x1={leftX + inset}
                    y1={y}
                    x2={cx - gapHalf}
                    y2={y}
                    stroke="#0A1426"
                    strokeWidth={rodW + 1.8}
                    strokeLinecap="round"
                  />
                  <line
                    x1={leftX + inset}
                    y1={y}
                    x2={cx - gapHalf}
                    y2={y}
                    stroke="#243C63"
                    strokeWidth={rodW * 0.72}
                    strokeLinecap="round"
                  />
                  <line
                    x1={leftX + inset + 2}
                    y1={y - 1.1}
                    x2={cx - gapHalf - 2}
                    y2={y - 1.1}
                    stroke="#93C5FD"
                    strokeOpacity={0.45}
                    strokeWidth={1.1}
                    strokeLinecap="round"
                  />

                  {/* Right smoked-glass half-rod */}
                  <line
                    x1={cx + gapHalf}
                    y1={y}
                    x2={rightX - inset}
                    y2={y}
                    stroke="#0A1426"
                    strokeWidth={rodW + 1.8}
                    strokeLinecap="round"
                  />
                  <line
                    x1={cx + gapHalf}
                    y1={y}
                    x2={rightX - inset}
                    y2={y}
                    stroke="#243C63"
                    strokeWidth={rodW * 0.72}
                    strokeLinecap="round"
                  />
                  <line
                    x1={cx + gapHalf + 2}
                    y1={y - 1.1}
                    x2={rightX - inset - 2}
                    y2={y - 1.1}
                    stroke="#93C5FD"
                    strokeOpacity={0.45}
                    strokeWidth={1.1}
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* Precision Center Energy Coupler (Dual glowing rings + hot white core) */}
              <g filter={`url(#couplerGlow-${uid})`}>
                <circle cx={cx} cy={y} r={ringR * 1.7} fill={couplerColor} fillOpacity={0.2} />
                <circle cx={cx} cy={y} r={ringR + 1.4} fill="#060D1D" />
                <circle
                  cx={cx}
                  cy={y}
                  r={ringR}
                  fill="none"
                  stroke={couplerColor}
                  strokeWidth={isSelected ? 2.8 : 2.3}
                />
                <circle cx={cx} cy={y} r={ringR * 0.36} fill="#F8FAFC" fillOpacity={0.94} />
              </g>

              {rung.isMutation && (
                <circle
                  cx={cx}
                  cy={y}
                  r={ringR + 5.2}
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity={0.75}
                  strokeWidth={1.25}
                  strokeDasharray="3.5 2.5"
                />
              )}
            </g>
          );
        })}

        {/* LAYER 3: Silky Continuous Foreground Smoked-Glass Backbone Arcs (z >= 0) */}
        <g aria-hidden="true">
          {frontArcs.map((arc) => (
            <g key={arc.key}>
              <path
                d={arc.d}
                fill="none"
                stroke="#030816"
                strokeWidth={frontTubeW + 3.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={arc.d}
                fill="none"
                stroke="#14294A"
                strokeWidth={frontTubeW}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={arc.dHighlight}
                fill="none"
                stroke={`url(#glassRim-${uid})`}
                strokeWidth={2.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={arc.dHighlight}
                fill="none"
                stroke="#E0F2FE"
                strokeOpacity={0.72}
                strokeWidth={1.15}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
