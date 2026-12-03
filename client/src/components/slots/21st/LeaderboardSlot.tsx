import * as React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * 21st.dev Slot #9 — Leaderboard Table (arihantcodes_1f7b8c4d · ID #30672)
 * Adapted for DevDNA's Bioluminescent Genome Lab dark theme with self-contained
 * accessible sortable DataTable, top-3 medal badges, day streaks, weekly rank
 * delta chevrons, and optional university / rarity metadata.
 */

export type SortDirection = 'asc' | 'desc';

export interface DataTableSortState {
  columnId: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  id: string;
  header: React.ReactNode;
  sortable?: boolean;
  numeric?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: number | string;
  hideBelow?: 'sm' | 'md' | 'lg';
  value: (row: T) => string | number;
  cell: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowId: (row: T) => string;
  rowLabel: (row: T) => string;
  caption?: string;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  variant?: 'panel' | 'striped';
  defaultSort?: DataTableSortState;
  highlightRowId?: string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  className?: string;
}

const HIDE_BELOW_CLASS: Record<NonNullable<DataTableColumn<unknown>['hideBelow']>, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
};

const ALIGN_CLASS: Record<NonNullable<DataTableColumn<unknown>['align']>, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function DataTable<T>({
  data,
  columns,
  rowId,
  rowLabel,
  caption,
  title,
  subtitle,
  headerRight,
  variant = 'panel',
  defaultSort,
  highlightRowId,
  onRowClick,
  emptyMessage = 'No ranked genomes yet.',
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = React.useState<DataTableSortState | null>(defaultSort ?? null);

  const handleSort = React.useCallback((col: DataTableColumn<T>) => {
    if (!col.sortable) return;
    setSort((prev) => {
      if (prev && prev.columnId === col.id) {
        return {
          columnId: col.id,
          direction: prev.direction === 'asc' ? 'desc' : 'asc',
        };
      }
      return {
        columnId: col.id,
        direction: col.numeric && col.id !== 'rank' ? 'desc' : 'asc',
      };
    });
  }, []);

  const sortedData = React.useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.id === sort.columnId);
    if (!col) return data;

    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      const av = col.value(a);
      const bv = col.value(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * factor;
      }
      return String(av).localeCompare(String(bv)) * factor;
    });
  }, [data, columns, sort]);

  return (
    <div
      data-21st-slot="LeaderboardSlot"
      data-21st-id="30672"
      className={cn(
        'overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D18]/85 shadow-[0_18px_50px_rgba(3,5,14,0.6)] backdrop-blur-xl',
        className,
      )}
    >
      {(title || subtitle || headerRight) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h3 className="font-display text-base font-semibold tracking-tight text-slate-100">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.025] text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {columns.map((col) => {
                const isSorted = sort?.columnId === col.id;
                const align = col.align ?? (col.numeric ? 'right' : 'left');
                return (
                  <th
                    key={col.id}
                    scope="col"
                    style={col.width !== undefined ? { width: col.width } : undefined}
                    aria-sort={
                      col.sortable
                        ? isSorted
                          ? sort.direction === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                        : undefined
                    }
                    className={cn(
                      'px-4 py-3 font-medium whitespace-nowrap select-none',
                      ALIGN_CLASS[align],
                      col.hideBelow && HIDE_BELOW_CLASS[col.hideBelow],
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60',
                          align === 'right' && 'flex-row-reverse',
                          isSorted && 'text-cyan-300',
                        )}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sort.direction === 'asc' ? (
                            <ArrowUp className="size-3.5 text-cyan-300" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="size-3.5 text-cyan-300" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-45" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.06]">
            {sortedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-10 text-center text-sm text-slate-400"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedData.map((row, index) => {
                const id = rowId(row);
                const isHighlighted = highlightRowId !== undefined && id === highlightRowId;
                const interactive = Boolean(onRowClick);

                return (
                  <tr
                    key={id}
                    aria-label={rowLabel(row)}
                    onClick={interactive ? () => onRowClick?.(row) : undefined}
                    onKeyDown={
                      interactive
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onRowClick?.(row);
                            }
                          }
                        : undefined
                    }
                    tabIndex={interactive ? 0 : undefined}
                    className={cn(
                      'transition-colors',
                      variant === 'striped' && index % 2 === 1 && 'bg-white/[0.02]',
                      interactive &&
                        'cursor-pointer hover:bg-cyan-400/[0.06] focus-visible:bg-cyan-400/[0.08] focus-visible:outline-none',
                      !interactive && 'hover:bg-white/[0.03]',
                      isHighlighted &&
                        'bg-cyan-400/[0.09] shadow-[inset_3px_0_0_0_#22D3EE]',
                    )}
                  >
                    {columns.map((col) => {
                      const align = col.align ?? (col.numeric ? 'right' : 'left');
                      return (
                        <td
                          key={col.id}
                          className={cn(
                            'px-4 py-3.5 align-middle text-slate-200',
                            ALIGN_CLASS[align],
                            col.numeric && 'tabular-nums',
                            col.hideBelow && HIDE_BELOW_CLASS[col.hideBelow],
                          )}
                        >
                          {col.cell(row)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function IconStar(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path
        transform="translate(2, 2.5)"
        d="M15.919,11.82 C15.66,12.071 15.541,12.434 15.6,12.79 L16.489,17.71 C16.564,18.127 16.388,18.549 16.039,18.79 C15.697,19.04 15.242,19.07 14.869,18.87 L10.44,16.56 C10.286,16.478 10.115,16.434 9.94,16.429 L9.669,16.429 C9.575,16.443 9.483,16.473 9.399,16.519 L4.969,18.84 C4.75,18.95 4.502,18.989 4.259,18.95 C3.667,18.838 3.272,18.274 3.369,17.679 L4.259,12.759 C4.318,12.4 4.199,12.035 3.94,11.78 L0.329,8.28 C0.027,7.987 -0.078,7.547 0.06,7.15 C0.194,6.754 0.536,6.465 0.949,6.4 L5.919,5.679 C6.297,5.64 6.629,5.41 6.799,5.07 L8.989,0.58 C9.041,0.48 9.108,0.388 9.189,0.31 L9.279,0.24 C9.326,0.188 9.38,0.145 9.44,0.11 L9.549,0.07 L9.719,0 L10.14,0 C10.516,0.039 10.847,0.264 11.02,0.6 L13.239,5.07 C13.399,5.397 13.71,5.624 14.069,5.679 L19.039,6.4 C19.459,6.46 19.81,6.75 19.949,7.15 C20.08,7.551 19.967,7.991 19.659,8.28 L15.919,11.82 Z"
      />
    </svg>
  );
}

function DeltaChevron({
  up,
  ...props
}: { up: boolean } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path
        transform={up ? 'rotate(180 12 12) translate(6, 7)' : 'translate(6, 7)'}
        d="M4.869,9.631 C4.811,9.574 4.563,9.361 4.359,9.162 C3.076,7.997 0.976,4.958 0.335,3.367 C0.232,3.125 0.014,2.514 0,2.188 C0,1.875 0.072,1.577 0.218,1.293 C0.422,0.938 0.743,0.654 1.122,0.498 C1.385,0.397 2.172,0.242 2.186,0.242 C3.047,0.086 4.446,0 5.992,0 C7.465,0 8.807,0.086 9.681,0.213 C9.695,0.228 10.673,0.384 11.008,0.554 C11.62,0.867 12,1.478 12,2.132 L12,2.188 C11.985,2.614 11.605,3.509 11.591,3.509 C10.949,5.014 8.952,7.983 7.625,9.177 C7.625,9.177 7.284,9.513 7.071,9.659 C6.765,9.887 6.386,10 6.007,10 C5.584,10 5.19,9.872 4.869,9.631"
      />
    </svg>
  );
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  name: string;
  handle: string;
  avatar?: string;
  score: number;
  streak: number;
  moved: number;
  university?: string;
  archetype?: string;
  rarity?: string;
  primaryLanguage?: string;
}

const MEDAL: Record<number, string> = {
  1: 'bg-amber-400/15 text-amber-300 ring-amber-300/35 shadow-[0_0_14px_rgba(251,191,36,0.22)]',
  2: 'bg-slate-200/15 text-slate-200 ring-slate-200/30',
  3: 'bg-orange-400/15 text-orange-300 ring-orange-300/30',
};

const RARITY_PILL: Record<string, string> = {
  Legendary: 'border-amber-400/35 bg-amber-400/10 text-amber-200',
  Mythic: 'border-fuchsia-400/35 bg-fuchsia-400/10 text-fuchsia-200',
  Epic: 'border-violet-400/35 bg-violet-400/10 text-violet-200',
  Rare: 'border-cyan-400/35 bg-cyan-400/10 text-cyan-200',
  Uncommon: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200',
  Common: 'border-white/15 bg-white/5 text-slate-300',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const SAMPLE_LEADERBOARD_ENTRIES: LeaderboardEntry[] = [
  {
    id: 'umw-1',
    rank: 1,
    name: 'Asbah Khan',
    handle: '@asbahkhan',
    score: 884,
    streak: 24,
    moved: 2,
    university: 'University of Mianwali',
    archetype: 'Midnight Systems Architect',
    rarity: 'Epic',
    primaryLanguage: 'TypeScript',
  },
  {
    id: 'umw-2',
    rank: 2,
    name: 'Ayesha Tariq',
    handle: '@ayeshatariq',
    score: 842,
    streak: 19,
    moved: 0,
    university: 'University of Mianwali',
    archetype: 'Polyglot ML Builder',
    rarity: 'Epic',
    primaryLanguage: 'Python',
  },
  {
    id: 'umw-3',
    rank: 3,
    name: 'Hamza Raza',
    handle: '@hamzaraza',
    score: 796,
    streak: 14,
    moved: 3,
    university: 'University of Mianwali',
    archetype: 'OSS Engine Specialist',
    rarity: 'Rare',
    primaryLanguage: 'Rust',
  },
  {
    id: 'umw-4',
    rank: 4,
    name: 'Zainab Malik',
    handle: '@zainabdev',
    score: 748,
    streak: 11,
    moved: -1,
    university: 'NUST Islamabad',
    archetype: 'Product Full-Stack Craftsperson',
    rarity: 'Rare',
    primaryLanguage: 'TypeScript',
  },
  {
    id: 'umw-5',
    rank: 5,
    name: 'Bilal Ahmed',
    handle: '@bilalbuilds',
    score: 712,
    streak: 8,
    moved: 1,
    university: 'FAST-NUCES',
    archetype: 'Cloud Pipeline Sprinter',
    rarity: 'Uncommon',
    primaryLanguage: 'Go',
  },
];

export interface LeaderboardSlotProps {
  entries?: LeaderboardEntry[];
  title?: string;
  subtitle?: string;
  caption?: string;
  headerRight?: React.ReactNode;
  variant?: 'Comfortable' | 'Striped';
  /** Show optional Rarity / Archetype badge column on wider screens. */
  showGenomeMeta?: boolean;
  /** Highlight a specific entry id (e.g. signed-in developer). */
  highlightId?: string;
  onSelectEntry?: (entry: LeaderboardEntry) => void;
  emptyMessage?: string;
  className?: string;
}

export function LeaderboardSlot({
  entries = SAMPLE_LEADERBOARD_ENTRIES,
  title = 'Genome Leaderboard',
  subtitle = 'Ranked by verified DevScore, commit streak, and weekly rank momentum.',
  caption = 'Developer leaderboard with top-three rank medals, DevScores, commit streaks, and weekly rank movement.',
  headerRight,
  variant = 'Comfortable',
  showGenomeMeta = true,
  highlightId,
  onSelectEntry,
  emptyMessage,
  className,
}: LeaderboardSlotProps) {
  const columns = React.useMemo<DataTableColumn<LeaderboardEntry>[]>(() => {
    const base: DataTableColumn<LeaderboardEntry>[] = [
      {
        id: 'rank',
        header: '#',
        sortable: true,
        numeric: true,
        align: 'center',
        width: 60,
        value: (row) => row.rank,
        cell: (row) =>
          row.rank <= 3 ? (
            <span
              className={cn(
                'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset',
                MEDAL[row.rank],
              )}
            >
              {row.rank}
            </span>
          ) : (
            <span className="font-mono-tabular text-slate-400">{row.rank}</span>
          ),
      },
      {
        id: 'name',
        header: 'Developer',
        sortable: true,
        value: (row) => row.name,
        cell: (row) => (
          <span className="flex items-center gap-3">
            {row.avatar ? (
              <img
                src={row.avatar}
                alt=""
                loading="lazy"
                width={32}
                height={32}
                className="size-8 shrink-0 rounded-full object-cover ring-1 ring-white/15"
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/25 via-violet-500/25 to-fuchsia-500/25 text-xs font-semibold text-cyan-100 ring-1 ring-white/15"
              >
                {getInitials(row.name)}
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-100">
                {row.name}
              </span>
              <span className="block truncate text-xs text-slate-400">
                {row.handle}
                {row.university ? ` · ${row.university}` : ''}
              </span>
            </span>
          </span>
        ),
      },
    ];

    if (showGenomeMeta) {
      base.push({
        id: 'rarity',
        header: 'Genome Tier',
        sortable: true,
        hideBelow: 'lg',
        value: (row) => row.rarity ?? row.archetype ?? '',
        cell: (row) => (
          <span className="flex items-center gap-2">
            {row.rarity && (
              <span
                className={cn(
                  'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
                  RARITY_PILL[row.rarity] ?? RARITY_PILL.Common,
                )}
              >
                {row.rarity}
              </span>
            )}
            {row.primaryLanguage && (
              <span className="text-xs text-slate-400">{row.primaryLanguage}</span>
            )}
          </span>
        ),
      });
    }

    base.push(
      {
        id: 'score',
        header: 'DevScore',
        sortable: true,
        numeric: true,
        value: (row) => row.score,
        cell: (row) => (
          <span className="font-mono-tabular font-semibold text-slate-100">
            {row.score.toLocaleString('en-US')}
          </span>
        ),
      },
      {
        id: 'streak',
        header: 'Streak',
        sortable: true,
        numeric: true,
        hideBelow: 'sm',
        value: (row) => row.streak,
        cell: (row) => (
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-slate-200">
            <IconStar className="size-3.5 text-amber-400" />
            {row.streak}d
          </span>
        ),
      },
      {
        id: 'moved',
        header: 'This week',
        sortable: true,
        numeric: true,
        hideBelow: 'md',
        value: (row) => row.moved,
        cell: (row) =>
          row.moved === 0 ? (
            <span className="text-slate-500">—</span>
          ) : (
            <span
              className={cn(
                'inline-flex items-center gap-1 font-mono-tabular font-medium',
                row.moved > 0 ? 'text-emerald-300' : 'text-rose-300',
              )}
            >
              <DeltaChevron up={row.moved > 0} className="size-3" />
              {Math.abs(row.moved)}
            </span>
          ),
      },
    );

    return base;
  }, [showGenomeMeta]);

  return (
    <DataTable
      data={entries}
      columns={columns}
      rowId={(row) => row.id}
      rowLabel={(row) => `${row.name} (${row.handle}), rank ${row.rank}, score ${row.score}`}
      caption={caption}
      title={title}
      subtitle={subtitle}
      headerRight={headerRight}
      variant={variant === 'Striped' ? 'striped' : 'panel'}
      defaultSort={{ columnId: 'rank', direction: 'asc' }}
      highlightRowId={highlightId}
      onRowClick={onSelectEntry}
      emptyMessage={emptyMessage}
      className={className}
    />
  );
}

export { LeaderboardSlot as LeaderboardTable };
export default LeaderboardSlot;
