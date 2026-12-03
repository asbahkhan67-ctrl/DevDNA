import { useId, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export type RadarFillVariant = 'filled' | 'lines';
export type RadarGridType = 'polygon' | 'circle';

export interface RadarGeneDatum {
  metric: string;
  primary: number;
  secondary?: number;
}

export interface RadarSeriesConfig {
  label: string;
  color: string;
}

export interface RadarChartSlotProps {
  data: RadarGeneDatum[];
  primarySeries?: RadarSeriesConfig;
  secondarySeries?: RadarSeriesConfig | null;
  variant?: RadarFillVariant;
  gridType?: RadarGridType;
  glowing?: boolean;
  isLoading?: boolean;
  showLegend?: boolean;
  height?: number;
  className?: string;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

function DevDnaRadarTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-panel rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
      <p className="mb-1.5 font-display font-semibold text-[#F0F2FA]">{label}</p>
      <div className="space-y-1 font-mono-tabular">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#98A0BE]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[#F0F2FA]">{entry.value}/100</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 21st.dev LIVE Component — Radar Chart (arihantcodes_1f7b8c4d, ID: 29837)
 * Adapted with self-contained DevDNA Bioluminescent glow filter, interactive series isolation,
 * accessible tooltip, and 1- or 2-series support (Dashboard vs. University Avg & DNA Battle).
 */
export function RadarChartSlot({
  data,
  primarySeries = { label: 'Your DNA', color: '#8B5CF6' },
  secondarySeries = null,
  variant = 'filled',
  gridType = 'polygon',
  glowing = true,
  isLoading = false,
  showLegend = true,
  height = 320,
  className,
}: RadarChartSlotProps) {
  const uid = useId().replace(/:/g, '');
  const glowId = `radar-glow-${uid}`;
  const prefersReducedMotion = useReducedMotion();
  const [activeKey, setActiveKey] = useState<'primary' | 'secondary' | null>(null);

  const filled = variant === 'filled';
  const markOpacity = (key: 'primary' | 'secondary') =>
    activeKey === null || activeKey === key ? 1 : 0.28;

  return (
    <div className={cn('flex w-full flex-col gap-3', className)}>
      {showLegend && (
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
          <button
            type="button"
            onMouseEnter={() => setActiveKey('primary')}
            onMouseLeave={() => setActiveKey(null)}
            className="inline-flex items-center gap-2 text-[#F0F2FA] transition-opacity cursor-pointer"
            style={{ opacity: markOpacity('primary') }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: primarySeries.color,
                boxShadow: `0 0 10px ${primarySeries.color}`,
              }}
            />
            <span className="font-medium">{primarySeries.label}</span>
          </button>

          {secondarySeries && (
            <button
              type="button"
              onMouseEnter={() => setActiveKey('secondary')}
              onMouseLeave={() => setActiveKey(null)}
              className="inline-flex items-center gap-2 text-[#F0F2FA] transition-opacity cursor-pointer"
              style={{ opacity: markOpacity('secondary') }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: secondarySeries.color,
                  boxShadow: `0 0 10px ${secondarySeries.color}`,
                }}
              />
              <span className="font-medium">{secondarySeries.label}</span>
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02]"
          style={{ height }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <span
              key={i}
              className="w-2 animate-pulse rounded-full bg-violet-500/35"
              style={{ height: 28 + (i % 3) * 18 }}
            />
          ))}
        </div>
      ) : (
        <div className="w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <RechartsRadarChart
              data={data}
              cx="50%"
              cy="50%"
              outerRadius="72%"
              onMouseLeave={() => setActiveKey(null)}
            >
              <defs>
                {glowing && (
                  <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                )}
              </defs>
              <PolarGrid gridType={gridType} stroke="rgba(255,255,255,0.14)" />
              <PolarAngleAxis
                dataKey="metric"
                tick={{
                  fill: '#98A0BE',
                  fontSize: 11,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Tooltip content={<DevDnaRadarTooltip />} />
              <Radar
                dataKey="primary"
                name={primarySeries.label}
                stroke={primarySeries.color}
                fill={primarySeries.color}
                fillOpacity={filled ? 0.24 : 0}
                strokeWidth={2.2}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={700}
                animationEasing="ease-out"
                filter={glowing ? `url(#${glowId})` : undefined}
                style={{
                  opacity: markOpacity('primary'),
                  transition: 'opacity 180ms ease-out',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setActiveKey('primary')}
              />
              {secondarySeries && (
                <Radar
                  dataKey="secondary"
                  name={secondarySeries.label}
                  stroke={secondarySeries.color}
                  fill={secondarySeries.color}
                  fillOpacity={filled ? 0.18 : 0}
                  strokeWidth={2}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={750}
                  animationEasing="ease-out"
                  filter={glowing ? `url(#${glowId})` : undefined}
                  style={{
                    opacity: markOpacity('secondary'),
                    transition: 'opacity 180ms ease-out',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={() => setActiveKey('secondary')}
                />
              )}
            </RechartsRadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default RadarChartSlot;
