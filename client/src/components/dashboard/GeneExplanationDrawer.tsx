import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CheckCircle2,
  FlaskConical,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import type { GeneBreakdown, GeneKey, ImprovementQuest } from '@devdna/shared';
import { cn } from '@/lib/utils';

export interface GeneMetaSpec {
  key: GeneKey;
  label: string;
  shortLabel: string;
  plainMeaning: string;
  weight: string;
  accent: string;
  formulaSummary: string;
}

export const GENE_META_MAP: Record<GeneKey, GeneMetaSpec> = {
  pci: {
    key: 'pci',
    label: 'Project Depth (PCI)',
    shortLabel: 'Project Depth',
    plainMeaning: 'How complete & production-ready your top 5 projects are',
    weight: '25% of Score',
    accent: '#3B82F6',
    formulaSummary:
      'Top-5 weighted repo score across source file depth, dependencies, README quality, CI, tests, Docker, and releases—so homework repos never drag down flagship builds.',
  },
  lvs: {
    key: 'lvs',
    label: 'Learning Speed (LVS)',
    shortLabel: 'Learning Speed',
    plainMeaning: 'How steadily you adopt new languages & frameworks',
    weight: '20% of Score',
    accent: '#38BDF8',
    formulaSummary:
      'Measures new languages, frameworks, and tools parsed from manifests (package.json, pyproject.toml, Cargo.toml, etc.) weighted by recency momentum.',
  },
  collab: {
    key: 'collab',
    label: 'Teamwork & Open Source',
    shortLabel: 'Teamwork',
    plainMeaning: 'Merged pull requests, code reviews & collaboration',
    weight: '20% of Score',
    accent: '#34D399',
    formulaSummary:
      'Scores external merged PRs, code reviews given, unique collaborators, organization memberships, and community stars/forks.',
  },
  consistency: {
    key: 'consistency',
    label: 'Coding Consistency',
    shortLabel: 'Consistency',
    plainMeaning: 'Steady weekly coding habit & longest commit streak',
    weight: '15% of Score',
    accent: '#F59E0B',
    formulaSummary:
      'Combines active-weeks ratio, longest sustained streak, and anti-burstiness Gini stability across your 52-week contribution cadence.',
  },
  diversity: {
    key: 'diversity',
    label: 'Skill Variety',
    shortLabel: 'Skill Variety',
    plainMeaning: 'Balance across multiple languages & tech ecosystems',
    weight: '10% of Score',
    accent: '#C084FC',
    formulaSummary:
      'Normalized Shannon Entropy across recency-weighted code bytes (including web languages like CSS/HTML) plus cross-ecosystem breadth.',
  },
  impact: {
    key: 'impact',
    label: 'Community Reach',
    shortLabel: 'Community Reach',
    plainMeaning: 'Stars, forks & followers earned on original projects',
    weight: '10% of Score',
    accent: '#FB7185',
    formulaSummary:
      'Logarithmic scaling of stars, forks, followers, and owned repositories attracting external contributors.',
  },
};

export interface GeneExplanationDrawerProps {
  geneKey: GeneKey | null;
  breakdown: GeneBreakdown | null;
  relatedQuests?: ImprovementQuest[];
  onClose: () => void;
}

function formatInputKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase());
}

function formatInputValue(val: number | string | boolean): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') {
    return Number.isInteger(val) ? val.toLocaleString('en-US') : val.toFixed(2);
  }
  return val;
}

/**
 * Explainable "How We Calculated This" Transparency Drawer (Proposal Objective #8).
 * Opens from any of the 6 Gene Bento Cards to show exact scientific inputs,
 * percentile rank, formula summary, and actionable quests targeting that gene.
 */
export function GeneExplanationDrawer({
  geneKey,
  breakdown,
  relatedQuests = [],
  onClose,
}: GeneExplanationDrawerProps) {
  const reduceMotion = useReducedMotion() ?? false;

  useEffect(() => {
    if (!geneKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [geneKey, onClose]);

  if (!geneKey || !breakdown) return null;

  const meta = GENE_META_MAP[geneKey];
  const entries = Object.entries(breakdown.inputs);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#02050D]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gene-drawer-title"
      onClick={onClose}
    >
      <motion.aside
        initial={reduceMotion ? false : { x: 64, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 360, damping: 32 }
        }
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-sky-300/18 bg-[#060D1E] p-6 shadow-[-24px_0_70px_rgba(0,0,0,0.85)]"
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider"
              style={{
                borderColor: `${meta.accent}55`,
                backgroundColor: `${meta.accent}18`,
                color: meta.accent,
              }}
            >
              <FlaskConical className="h-3 w-3" aria-hidden="true" />
              How We Calculated This · {meta.weight}
            </span>
            <h2
              id="gene-drawer-title"
              className="mt-2 font-display text-2xl font-bold text-white"
            >
              {meta.label}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close formula drawer"
            className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Score + Grade + Percentile Trio */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-[#0A1328] p-3 text-center">
            <span className="block font-mono-tabular text-[10px] uppercase text-slate-400">
              Score
            </span>
            <span
              className="mt-1 block font-display text-2xl font-bold"
              style={{ color: meta.accent }}
            >
              {breakdown.value}
              <span className="text-xs font-normal text-slate-400">/100</span>
            </span>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0A1328] p-3 text-center">
            <span className="block font-mono-tabular text-[10px] uppercase text-slate-400">
              Grade
            </span>
            <span className="mt-1 block font-display text-2xl font-bold text-amber-300">
              {breakdown.grade}
            </span>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0A1328] p-3 text-center">
            <span className="block font-mono-tabular text-[10px] uppercase text-slate-400">
              Percentile
            </span>
            <span className="mt-1 block font-display text-2xl font-bold text-emerald-300">
              Top {Math.max(1, 100 - breakdown.percentile)}%
            </span>
          </div>
        </div>

        {/* Scientific Methodology Summary */}
        <div className="mt-5 rounded-2xl border border-sky-300/12 bg-[#091225] p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            Scoring Methodology
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {meta.formulaSummary}
          </p>
        </div>

        {/* Engine Explanation Bullets */}
        {breakdown.explanation.length > 0 && (
          <div className="mt-5 space-y-2">
            <h3 className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Detected Signals
            </h3>
            <ul className="space-y-2">
              {breakdown.explanation.map((line, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-xs leading-relaxed text-slate-200"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Raw Measured Inputs Table */}
        {entries.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Exact Measured Inputs
            </h3>
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/10 bg-[#040915]">
              {entries.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs"
                >
                  <span className="text-slate-400">{formatInputKey(k)}</span>
                  <span className="font-mono-tabular font-semibold text-slate-100">
                    {formatInputValue(v)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actionable Quest Targeting This Gene */}
        {relatedQuests.length > 0 && (
          <div className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-500/[0.07] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Upgrade Quest
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-emerald-300">
                +{relatedQuests[0].expectedScoreGain} pts est.
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-white">
              {relatedQuests[0].title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {relatedQuests[0].why}
            </p>
          </div>
        )}

        <div className="mt-auto pt-6">
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'w-full cursor-pointer rounded-xl border border-white/12 bg-white/[0.05] py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white',
            )}
          >
            Close Breakdown
          </button>
        </div>
      </motion.aside>
    </div>
  );
}

export default GeneExplanationDrawer;
