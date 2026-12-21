import { useMemo, useState } from 'react';
import { Clock, Flame, Moon, Sun } from 'lucide-react';
import type { RhythmAnalysis } from '@devdna/shared';
import { cn } from '@/lib/utils';

export interface RadialCommitClockProps {
  rhythm: RhythmAnalysis;
  className?: string;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

/**
 * Custom 24-Hour Circadian Polar Heat Clock (Proposal Objective #4).
 * Visualizes local-timezone commit timestamps (`hourlyTotals[0..23]`) around
 * a precision dark-lab clock dial, highlighting peak coding hours in molten gold.
 */
export function RadialCommitClock({ rhythm, className }: RadialCommitClockProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const hourly = rhythm.hourlyTotals.length === 24 ? rhythm.hourlyTotals : Array(24).fill(0);
  const maxHourVal = useMemo(() => Math.max(1, ...hourly), [hourly]);
  const totalCommits = useMemo(
    () => Math.max(1, hourly.reduce((acc, v) => acc + v, 0)),
    [hourly],
  );
  const maxWeekdayVal = useMemo(
    () => Math.max(1, ...(rhythm.weekdayTotals.length === 7 ? rhythm.weekdayTotals : [1])),
    [rhythm.weekdayTotals],
  );

  const displayHour = hoveredHour ?? rhythm.peakHour;
  const displayCount = hourly[displayHour] ?? 0;
  const displayPct = Math.round((displayCount / totalCommits) * 100);
  const isNightHour = displayHour >= 22 || displayHour < 5;

  const cx = 160;
  const cy = 160;
  const innerR = 64;
  const maxBarLen = 62;

  return (
    <div
      className={cn(
        'rounded-2xl border border-sky-200/16 bg-[#0F182B]/92 p-5 shadow-[0_14px_38px_rgba(2,6,23,0.48)] backdrop-blur-xl',
        className,
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
            DAILY CODING SCHEDULE
          </p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
            {rhythm.label}
            {rhythm.secondaryLabel && (
              <span className="ml-2 text-xs font-normal text-slate-300">
                · {rhythm.secondaryLabel}
              </span>
            )}
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Longer bars show the hours of the day this developer writes the most code—hover any bar
            to inspect.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/12 px-3 py-1 font-mono-tabular text-xs font-semibold text-amber-200">
          <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          Peak {formatHour(rhythm.peakHour)}
        </div>
      </div>

      {/* Polar Clock SVG */}
      <div className="relative mx-auto mt-4 flex max-w-[310px] items-center justify-center">
        <svg
          viewBox="0 0 320 320"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`24-hour commit rhythm clock. Chronotype: ${rhythm.label}. Peak hour: ${formatHour(
            rhythm.peakHour,
          )} with ${hourly[rhythm.peakHour] ?? 0} commits.`}
        >
          {/* Subtle concentric reference rings */}
          <circle
            cx={cx}
            cy={cy}
            r={innerR}
            fill="#040916"
            stroke="rgba(148,197,255,0.16)"
            strokeWidth="1"
          />
          <circle
            cx={cx}
            cy={cy}
            r={innerR + maxBarLen * 0.5}
            fill="none"
            stroke="rgba(148,197,255,0.08)"
            strokeDasharray="2 4"
            strokeWidth="1"
          />
          <circle
            cx={cx}
            cy={cy}
            r={innerR + maxBarLen}
            fill="none"
            stroke="rgba(148,197,255,0.1)"
            strokeWidth="1"
          />

          {/* 24 Radial Hour Petals */}
          {hourly.map((count, hour) => {
            const ratio = count / maxHourVal;
            const angleDeg = hour * 15;
            const barLen = Math.max(5, ratio * maxBarLen);
            const p1 = polarToCartesian(cx, cy, innerR + 3, angleDeg);
            const p2 = polarToCartesian(cx, cy, innerR + 3 + barLen, angleDeg);
            const isPeak = hour === rhythm.peakHour;
            const isActive = hour === displayHour;

            const strokeColor =
              isPeak || ratio > 0.78
                ? '#F59E0B'
                : ratio > 0.42
                  ? '#38BDF8'
                  : ratio > 0.12
                    ? '#2563EB'
                    : 'rgba(148,163,184,0.22)';

            return (
              <g
                key={hour}
                tabIndex={0}
                role="button"
                aria-label={`${formatHour(hour)}: ${count} commits`}
                onMouseEnter={() => setHoveredHour(hour)}
                onMouseLeave={() => setHoveredHour(null)}
                onFocus={() => setHoveredHour(hour)}
                onBlur={() => setHoveredHour(null)}
                className="cursor-pointer outline-none"
              >
                {/* Wider invisible hit ray for comfortable pointer hover */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={polarToCartesian(cx, cy, innerR + maxBarLen + 8, angleDeg).x}
                  y2={polarToCartesian(cx, cy, innerR + maxBarLen + 8, angleDeg).y}
                  stroke="transparent"
                  strokeWidth="14"
                />
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={strokeColor}
                  strokeWidth={isActive ? 7.5 : 5.5}
                  strokeLinecap="round"
                  opacity={isActive ? 1 : 0.84}
                />
              </g>
            );
          })}

          {/* Cardinal 24h Dial Labels */}
          {[
            { hour: 0, text: '00h' },
            { hour: 6, text: '06h' },
            { hour: 12, text: '12h' },
            { hour: 18, text: '18h' },
          ].map(({ hour, text }) => {
            const pt = polarToCartesian(cx, cy, innerR + maxBarLen + 18, hour * 15);
            return (
              <text
                key={hour}
                x={pt.x}
                y={pt.y + 3.5}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px] font-medium"
              >
                {text}
              </text>
            );
          })}
        </svg>

        {/* Center Live Readout Hub */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1 text-[10px] font-mono-tabular uppercase tracking-wider text-slate-400">
            {isNightHour ? (
              <Moon className="h-3 w-3 text-sky-300" aria-hidden="true" />
            ) : (
              <Sun className="h-3 w-3 text-amber-300" aria-hidden="true" />
            )}
            <span>{hoveredHour !== null ? 'Selected' : 'Peak'}</span>
          </div>
          <span className="mt-0.5 font-display text-2xl font-bold tabular-nums text-white">
            {formatHour(displayHour)}
          </span>
          <span className="font-mono-tabular text-[11px] font-medium text-sky-300">
            {displayCount} commits ({displayPct}%)
          </span>
        </div>
      </div>

      {/* Weekday Cadence Strip + Key Rhythm Metrics */}
      <div className="mt-4 grid grid-cols-7 gap-1.5 border-t border-white/[0.07] pt-4">
        {WEEKDAY_NAMES.map((day, idx) => {
          const val = rhythm.weekdayTotals[idx] ?? 0;
          const pct = Math.max(12, Math.round((val / maxWeekdayVal) * 100));
          const isTopDay = val === maxWeekdayVal && val > 0;
          return (
            <div key={day} className="flex flex-col items-center gap-1">
              <div className="flex h-10 w-full items-end justify-center rounded-md bg-white/[0.03] p-1">
                <span
                  className={cn(
                    'w-full rounded-sm transition-all',
                    isTopDay
                      ? 'bg-gradient-to-t from-amber-500 to-amber-300'
                      : 'bg-gradient-to-t from-blue-600/80 to-sky-400/80',
                  )}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="font-mono-tabular text-[10px] text-slate-400">{day}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-mono-tabular">
          <Clock className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Longest Streak:{' '}
          <strong className="text-slate-100">{rhythm.longestStreak} days</strong>
        </span>
        <span className="font-mono-tabular">
          Active Weeks:{' '}
          <strong className="text-slate-100">
            {Math.round(rhythm.activeWeeksRatio * 100)}%
          </strong>
        </span>
      </div>
    </div>
  );
}

export default RadialCommitClock;
