import { motion, useInView, useReducedMotion } from 'motion/react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type HeatmapDatum = {
  /** Calendar day, YYYY-MM-DD (read as UTC). */
  date: string;
  value: number;
};

export interface HeatmapCalendarSlotProps {
  /** One entry per day; missing days count as zero, repeated days are summed. */
  data: HeatmapDatum[];
  /** Columns to show, ending on the latest date in `data`. Default 53 (a year). */
  weeks?: number;
  /** Intensity steps including the empty step. Default 5. */
  levels?: number;
  /** Any CSS color for the strongest step. Default DevDNA cyan `#22D3EE`. */
  color?: string;
  /** Tooltip value text. Default "N contributions". */
  formatValue?: (value: number) => string;
  /** Tooltip date text from a YYYY-MM-DD string. Default "Oct 3". */
  formatDate?: (date: string) => string;
  /** Names the chart for assistive tech and the screen-reader table view. */
  title?: string;
  className?: string;
}

const DAY_MS = 86_400_000;
const LEFT = 30;
const TOP = 20;
const MIN_PITCH = 9;
const MAX_PITCH = 18;
const WEEKDAYS = [
  [1, 'Mon'],
  [3, 'Wed'],
  [5, 'Fri'],
] as const;

const MONTH = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
});
const SHORT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const LONG = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

function toDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / DAY_MS);
}

const toIso = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;

const defaultFormatValue = (v: number) =>
  `${v.toLocaleString('en-US')} ${v === 1 ? 'contribution' : 'contributions'}`;
const defaultFormatDate = (iso: string) =>
  SHORT.format(new Date(`${iso}T00:00:00Z`));

function useContainerWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, width];
}

/**
 * 21st.dev LIVE Component — Heatmap Chart (my, ID: 47608)
 * Adapted to DevDNA Bioluminescent theme with self-contained responsive measurement,
 * glass tooltip, week-by-week scroll reveal, arrow-key navigation, and sr-only data table.
 */
export function HeatmapCalendarSlot({
  data,
  weeks = 53,
  levels = 5,
  color = '#22D3EE',
  formatValue = defaultFormatValue,
  formatDate = defaultFormatDate,
  title = 'GitHub contribution activity',
  className,
}: HeatmapCalendarSlotProps) {
  const reduce = useReducedMotion();
  const [measureRef, width] = useContainerWidth();
  const viewRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inView = useInView(viewRef, { once: true, amount: 0.25 });
  const [active, setActive] = useState<number | null>(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const shown = Boolean(reduce || inView);

  const steps = Math.max(2, Math.round(levels));
  const cols = Math.max(1, Math.round(weeks));

  const values = new Map<number, number>();
  let end = Number.NEGATIVE_INFINITY;
  for (const d of data) {
    const day = toDay(d.date);
    if (Number.isNaN(day)) continue;
    values.set(day, (values.get(day) ?? 0) + (Number(d.value) || 0));
    end = Math.max(end, day);
  }
  const hasData = Number.isFinite(end);
  const first = hasData ? end - weekday(end) - (cols - 1) * 7 : 0;
  const count = hasData ? end - first + 1 : 0;
  const cells = Array.from({ length: count }, (_, i) => {
    const day = first + i;
    return { day, iso: toIso(day), value: values.get(day) ?? 0 };
  });

  const max = Math.max(0, ...cells.map((c) => c.value));
  const level = (v: number) =>
    v <= 0 || max <= 0
      ? 0
      : Math.min(steps - 1, Math.max(1, Math.ceil((v / max) * (steps - 1))));
  const fill = (l: number) => {
    if (l === 0) return 'rgba(255, 255, 255, 0.06)';
    const pct =
      steps === 2 ? 100 : Math.round(28 + (72 * (l - 1)) / (steps - 2));
    return `color-mix(in oklab, ${color} ${pct}%, #0D0E1B)`;
  };

  const pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, (width - LEFT) / cols));
  const gap = Math.max(2, pitch * 0.18);
  const cell = pitch - gap;
  const svgW = LEFT + cols * pitch - gap;
  const svgH = TOP + 7 * pitch - gap;
  const cellX = (i: number) => LEFT + Math.floor(i / 7) * pitch;
  const cellY = (i: number) => TOP + (i % 7) * pitch;

  const months: { col: number; text: string }[] = [];
  for (let c = 0; c < cols; c++) {
    const m = new Date((first + c * 7) * DAY_MS).getUTCMonth();
    const prev =
      c === 0 ? -1 : new Date((first + (c - 1) * 7) * DAY_MS).getUTCMonth();
    if (m !== prev) {
      months.push({
        col: c,
        text: MONTH.format(new Date((first + c * 7) * DAY_MS)),
      });
    }
  }
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift();

  const overflows = svgW > width;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !overflows) return;
    el.scrollLeft = el.scrollWidth;
    setScrollLeft(el.scrollLeft);
  }, [overflows]);

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const col = Math.floor((e.clientX - box.left - LEFT) / pitch);
    const row = Math.floor((e.clientY - box.top - TOP) / pitch);
    const i = col * 7 + row;
    if (col < 0 || row < 0 || row > 6 || i >= count) setActive(null);
    else setActive(i);
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const deltas: Record<string, number> = {
      ArrowUp: -1,
      ArrowDown: 1,
      ArrowLeft: -7,
      ArrowRight: 7,
    };
    let next: number;
    if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count - 1;
    else if (e.key in deltas) {
      if (active === null) next = count - 1;
      else {
        const moved = active + deltas[e.key];
        next = moved < 0 || moved >= count ? active : moved;
      }
    } else return;
    e.preventDefault();
    setActive(next);

    const el = scrollRef.current;
    if (el && overflows) {
      const x = cellX(next);
      if (x < el.scrollLeft + LEFT) el.scrollLeft = x - LEFT;
      else if (x + pitch > el.scrollLeft + el.clientWidth) {
        el.scrollLeft = x + pitch - el.clientWidth;
      }
    }
  };

  const activeCell = active === null ? null : cells[active];
  const tipX =
    active === null
      ? 0
      : Math.max(72, Math.min(width - 72, cellX(active) + cell / 2 - scrollLeft));
  const tipY = active === null ? 0 : Math.max(0, cellY(active) - 10);

  return (
    <div ref={viewRef} className={cn('w-full', className)}>
      <div ref={measureRef} className="relative w-full">
        <div
          ref={scrollRef}
          onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}
          className={cn(
            'w-full',
            overflows &&
              'overflow-x-auto pb-1.5 [scrollbar-color:rgba(255,255,255,0.2)_transparent] [scrollbar-width:thin]',
          )}
        >
          {width > 0 && count > 0 && (
            <svg
              width={svgW}
              height={svgH}
              role="group"
              aria-label={`${title}. Use arrow keys to read each day: up and down by day, left and right by week.`}
              tabIndex={0}
              onKeyDown={onKeyDown}
              onPointerMove={onPointerMove}
              onPointerLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              className="block touch-pan-x touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              {months.map((m) => (
                <text
                  key={m.col}
                  x={LEFT + m.col * pitch}
                  y={TOP - 7}
                  className="fill-[#98A0BE] font-mono text-[10px]"
                >
                  {m.text}
                </text>
              ))}
              {WEEKDAYS.map(([row, text]) => (
                <text
                  key={text}
                  x={0}
                  y={TOP + row * pitch + cell / 2}
                  dy="0.32em"
                  className="fill-[#6B7394] font-mono text-[10px]"
                >
                  {text}
                </text>
              ))}

              <motion.g
                initial={reduce ? false : 'hidden'}
                animate={shown ? 'shown' : 'hidden'}
              >
                {cells.map((c, i) => (
                  <motion.rect
                    key={c.day}
                    x={cellX(i)}
                    y={cellY(i)}
                    width={cell}
                    height={cell}
                    rx={Math.min(3, cell * 0.24)}
                    fill={fill(level(c.value))}
                    custom={Math.floor(i / 7)}
                    variants={{
                      hidden: { opacity: 0, scale: reduce ? 1 : 0.45 },
                      shown: (col: number) => ({
                        opacity: 1,
                        scale: 1,
                        transition: reduce
                          ? { duration: 0 }
                          : { ease: [0.2, 0.8, 0.2, 1], duration: 0.4, delay: col * 0.01 },
                      }),
                    }}
                    style={{
                      transformBox: 'fill-box',
                      transformOrigin: 'center',
                    }}
                  />
                ))}
              </motion.g>

              {active !== null && (
                <motion.rect
                  initial={false}
                  animate={{ x: cellX(active) - 1, y: cellY(active) - 1 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 520, damping: 40 }
                  }
                  width={cell + 2}
                  height={cell + 2}
                  rx={Math.min(4, cell * 0.28)}
                  fill="none"
                  stroke="#F0F2FA"
                  strokeWidth={1.5}
                  pointerEvents="none"
                />
              )}
            </svg>
          )}
        </div>

        {/* Floating glass tooltip */}
        {activeCell && (
          <div
            role="status"
            aria-live="polite"
            className="glass-panel pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg px-2.5 py-1 font-mono-tabular text-[11px] text-[#F0F2FA] shadow-lg"
            style={{ left: tipX, top: tipY }}
          >
            <span className="font-semibold text-cyan-300">
              {formatValue(activeCell.value)}
            </span>
            <span className="mx-1.5 text-white/30">·</span>
            <span>{formatDate(activeCell.iso)}</span>
          </div>
        )}
      </div>

      {/* Intensity Legend */}
      <div className="flex items-center justify-end gap-1.5 pt-3 font-mono-tabular text-[11px] text-[#98A0BE]">
        <span className="mr-1">Less</span>
        {Array.from({ length: steps }, (_, l) => (
          <span
            key={l}
            aria-hidden
            className="size-2.5 shrink-0 rounded-[2px]"
            style={{ background: fill(l) }}
          />
        ))}
        <span className="ml-1">More</span>
      </div>

      {/* Screen-reader accessible data table */}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Activity</th>
          </tr>
        </thead>
        <tbody>
          {cells.map((c) => (
            <tr key={c.day}>
              <td>{LONG.format(new Date(c.day * DAY_MS))}</td>
              <td>{formatValue(c.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default HeatmapCalendarSlot;
