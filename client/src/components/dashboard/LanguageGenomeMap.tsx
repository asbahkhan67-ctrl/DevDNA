import { Layers, Sparkles } from 'lucide-react';
import type { LanguageFamily, LanguageSlice } from '@devdna/shared';
import {
  getSharpLanguageSpec,
  LanguageIcon,
} from '@/components/icons/LanguageIcon';
import { cn } from '@/lib/utils';

export interface LanguageGenomeMapProps {
  languages: LanguageSlice[];
  dominantFamily: LanguageFamily;
  diversityScore: number;
  activeLanguage: string | null;
  onToggleLanguage: (language: string | null) => void;
  className?: string;
}

/**
 * Interactive Language Genome Map (Proposal Objective #3).
 * Clicking any chromosome segment or language pill isolates those exact glowing
 * coupler rings on the live Sticky 3D Smoked-Glass DNA helix.
 */
function formatCodeSize(bytes: number | undefined): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

export function LanguageGenomeMap({
  languages,
  dominantFamily,
  diversityScore,
  activeLanguage,
  onToggleLanguage,
  className,
}: LanguageGenomeMapProps) {
  return (
    <section
      aria-label="Programming Languages Breakdown"
      className={cn(
        'rounded-2xl border border-sky-200/16 bg-[#0F182B]/92 p-5 shadow-[0_14px_38px_rgba(2,6,23,0.48)] backdrop-blur-xl sm:p-6',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
            PROGRAMMING LANGUAGES
          </p>
          <h3 className="mt-0.5 font-display text-xl font-bold text-white">
            What Languages They Code In Most
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Weighted toward recent projects so current skills stand out. Click any language below to
            highlight it on the 3D DNA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 font-mono-tabular text-[11px] font-medium text-sky-200">
            <Layers className="h-3 w-3" aria-hidden="true" />
            {dominantFamily} Family
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold text-amber-200">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Diversity {diversityScore}/100
          </span>
          {activeLanguage && (
            <button
              type="button"
              onClick={() => onToggleLanguage(null)}
              className="cursor-pointer rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/12"
            >
              Show all
            </button>
          )}
        </div>
      </div>

      {/* Interactive Segmented Chromosome Bar */}
      <div
        role="group"
        aria-label="Language distribution bar — click any language to isolate on 3D DNA"
        className="mt-5 flex h-4 w-full gap-1 overflow-hidden rounded-full bg-[#030712] p-0.5 ring-1 ring-white/10"
      >
        {languages.map((lang) => {
          const spec = getSharpLanguageSpec(lang.name);
          const isSelected = activeLanguage === lang.name;
          const isDimmed = activeLanguage !== null && !isSelected;
          return (
            <button
              key={lang.name}
              type="button"
              title={`${lang.name}: ${lang.percent.toFixed(1)}% (Click to isolate on 3D DNA)`}
              onClick={() => onToggleLanguage(lang.name)}
              style={{
                width: `${Math.max(4, lang.percent)}%`,
                backgroundColor: spec.color,
                opacity: isDimmed ? 0.25 : 1,
                boxShadow: isSelected ? `0 0 18px ${spec.color}` : undefined,
              }}
              className="h-full cursor-pointer rounded-full transition-all duration-200 hover:brightness-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            />
          );
        })}
      </div>

      {/* Crisp SVG Language Icon Breakdown Grid */}
      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {languages.map((lang) => {
          const spec = getSharpLanguageSpec(lang.name);
          const isSelected = activeLanguage === lang.name;
          const isDimmed = activeLanguage !== null && !isSelected;

          return (
            <button
              key={lang.name}
              type="button"
              onClick={() => onToggleLanguage(lang.name)}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                isSelected
                  ? 'border-sky-400/60 bg-sky-500/12 shadow-[0_0_24px_-10px_rgba(56,189,248,0.65)]'
                  : 'border-white/[0.08] bg-[#040915]/80 hover:border-sky-400/30 hover:bg-[#081226]',
                isDimmed && 'opacity-50',
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <LanguageIcon language={lang.name} size={22} />
                <div className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-100">
                    {lang.name}
                  </span>
                  <span className="block font-mono-tabular text-[11px] text-slate-300">
                    {formatCodeSize(lang.bytes)
                      ? `${formatCodeSize(lang.bytes)} · Since ${lang.firstSeenYear}`
                      : `Since ${lang.firstSeenYear}`}
                  </span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span
                  className="block font-mono-tabular text-sm font-bold"
                  style={{ color: spec.color }}
                >
                  {lang.percent.toFixed(1)}%
                </span>
                <span className="block font-mono-tabular text-[10px] text-slate-500">
                  {isSelected ? 'Isolated' : 'Isolate'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default LanguageGenomeMap;
