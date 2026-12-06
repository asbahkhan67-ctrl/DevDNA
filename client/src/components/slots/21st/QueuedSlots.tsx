import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface Slot21stMeta {
  slotName: string;
  componentName: string;
  author: string;
  id: number;
  batch: string;
  status: 'live' | 'waiting-reset';
}

export const SLOTS_21ST_REGISTRY: Slot21stMeta[] = [
  {
    slotName: 'DnaCursorSlot',
    componentName: 'DNA Helix Cursor',
    author: 'felix-au',
    id: 44778,
    batch: 'Day 1 (1/2)',
    status: 'live',
  },
  {
    slotName: 'SilkShaderSlot',
    componentName: 'Silk WebGL Shader',
    author: 'julien_60b4c591',
    id: 27195,
    batch: 'Day 1 (2/2)',
    status: 'live',
  },
  {
    slotName: 'HoloCardSlot',
    componentName: 'Holographic Business Card (9 Foils)',
    author: 'aakashmehra',
    id: 44447,
    batch: 'Day 2 (1/2)',
    status: 'live',
  },
  {
    slotName: 'HelixLoaderSlot',
    componentName: 'Helix Loader (DNA / Ribbon / Minimal)',
    author: 'elements-',
    id: 19897,
    batch: 'Day 2 (2/2)',
    status: 'live',
  },
  {
    slotName: 'SequencingStepperSlot',
    componentName: 'Animated Progress Stepper',
    author: 'shadcnspace',
    id: 28558,
    batch: 'Day 3 (1/2)',
    status: 'live',
  },
  {
    slotName: 'RadarChartSlot',
    componentName: 'Radar Chart (2-Series Glow)',
    author: 'arihantcodes_1f7b8c4d',
    id: 29837,
    batch: 'Day 3 (2/2)',
    status: 'live',
  },
  {
    slotName: 'HeatmapCalendarSlot',
    componentName: 'Heatmap Chart',
    author: 'my',
    id: 47608,
    batch: 'Day 4 (1/2)',
    status: 'live',
  },
  {
    slotName: 'TiltGlowCardSlot',
    componentName: '3D Animated Tilt & Dynamic Glow Card',
    author: 'themeocean',
    id: 44838,
    batch: 'Day 4 (2/2)',
    status: 'live',
  },
  {
    slotName: 'LeaderboardSlot',
    componentName: 'Leaderboard Table',
    author: 'arihantcodes_1f7b8c4d',
    id: 30672,
    batch: 'Day 5 (1/2)',
    status: 'live',
  },
  {
    slotName: 'BattleCompareSlot',
    componentName: 'Compare Slider',
    author: 'diceui',
    id: 20284,
    batch: 'Day 5 (2/2)',
    status: 'live',
  },
  {
    slotName: 'FloatingNavbarSlot',
    componentName: 'Floating Glassmorphic Navbar',
    author: 'themeocean',
    id: 45733,
    batch: 'Day 6 (1/2)',
    status: 'live',
  },
  {
    slotName: 'EvolutionTimelineSlot',
    componentName: 'Scroll-Beam Timeline',
    author: 'manuarora700',
    id: 857,
    batch: 'Day 6 (2/2)',
    status: 'live',
  },
  {
    slotName: 'HeroSearchSlot',
    componentName: 'Glowing Input',
    author: 'minhxthanh',
    id: 5514,
    batch: 'Day 7 (1/2)',
    status: 'live',
  },
  {
    slotName: 'LeaderboardPodiumSlot',
    componentName: 'Leaderboard Podium',
    author: 'trophyso',
    id: 13057,
    batch: 'Day 7 (2/2)',
    status: 'waiting-reset',
  },
];

interface QueuedSlotPlaceholderProps {
  meta: Slot21stMeta;
  className?: string;
  children?: ReactNode;
}

/**
 * Clean typed placeholder wrapper for queued 21st.dev components waiting on the 2/day reset.
 * Replacing the inner body after daily quota resets preserves every page's exact TypeScript props.
 */
export function QueuedSlotPlaceholder({
  meta,
  className,
  children,
}: QueuedSlotPlaceholderProps) {
  return (
    <div
      data-21st-slot={meta.slotName}
      data-21st-id={meta.id}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-dashed border-violet-400/30 bg-[#0D0E1B]/80 p-5',
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-200">
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          21st.dev Slot · {meta.componentName}
        </span>
        <Badge variant="violet" className="font-mono-tabular text-[11px]">
          ID #{meta.id} · {meta.batch}
        </Badge>
      </div>
      {children ?? (
        <p className="text-xs leading-relaxed text-[#98A0BE]">
          Reserved for high-craft 21st.dev drop-in ({meta.author}) after daily 2/2 quota reset.
        </p>
      )}
    </div>
  );
}
