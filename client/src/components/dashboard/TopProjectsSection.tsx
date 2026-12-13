import {
  Box,
  Check,
  FileText,
  Focus,
  GitCommitHorizontal,
  GitFork,
  Scale,
  ShieldCheck,
  Star,
  Tag,
  TestTube2,
} from 'lucide-react';
import type { RepoTier, ScoredRepo } from '@devdna/shared';
import { TiltGlowCardSlot } from '@/components/slots/21st/TiltGlowCardSlot';
import {
  getSharpLanguageSpec,
  LanguageIcon,
} from '@/components/icons/LanguageIcon';
import { cn } from '@/lib/utils';

export interface TopProjectsSectionProps {
  repos: ScoredRepo[];
  repoCountsByTier: Record<RepoTier, number>;
  avgReadmeQuality: number;
  onFocusRepo?: (repoName: string) => void;
  className?: string;
}

const TIER_STYLES: Record<RepoTier, { label: string; badge: string; glow: string }> = {
  product: {
    label: 'Product',
    badge: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    glow: '#F59E0B',
  },
  project: {
    label: 'Project',
    badge: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    glow: '#38BDF8',
  },
  practice: {
    label: 'Practice',
    badge: 'border-slate-400/30 bg-slate-500/15 text-slate-300',
    glow: '#94A3B8',
  },
};

/**
 * Top Flagship Repositories & Project Complexity Index (Proposal Objective #6).
 * Uses our banked 21st.dev TiltGlowCardSlot with PCI fairness breakdown,
 * engineering maturity flags (CI, Tests, Docker, License, Releases), and
 * click-to-focus linkage into the live Sticky 3D DNA helix.
 */
export function TopProjectsSection({
  repos,
  repoCountsByTier,
  avgReadmeQuality,
  onFocusRepo,
  className,
}: TopProjectsSectionProps) {
  return (
    <section aria-label="Top Projects and Complexity Index" className={cn('space-y-5', className)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
            PROJECT COMPLEXITY INDEX (TOP-5 FAIRNESS)
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
            Flagship Repositories
          </h2>
        </div>

        {/* Tier distribution summary pills */}
        <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[11px]">
          <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-amber-200">
            {repoCountsByTier.product} Product
          </span>
          <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-sky-200">
            {repoCountsByTier.project} Project
          </span>
          <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-slate-300">
            {repoCountsByTier.practice} Practice
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-emerald-200">
            <FileText className="h-3 w-3" aria-hidden="true" />
            Avg README {avgReadmeQuality}/100
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {repos.slice(0, 6).map((repo) => {
          const lang = repo.primaryLanguage ?? 'Code';
          const spec = getSharpLanguageSpec(lang);
          const tier = TIER_STYLES[repo.tier];

          const flags = [
            { label: 'CI', active: repo.flags.ci, icon: ShieldCheck },
            { label: 'Tests', active: repo.flags.tests, icon: TestTube2 },
            { label: 'Docker', active: repo.flags.docker, icon: Box },
            { label: 'License', active: repo.flags.license, icon: Scale },
            { label: 'Releases', active: repo.flags.releases, icon: Tag },
          ];

          return (
            <TiltGlowCardSlot
              key={repo.fullName}
              padding="sm"
              maxTilt={5}
              glowColor={spec.color}
              accentColor={tier.glow}
              icon={<LanguageIcon language={lang} size={22} />}
              title={
                <span className="block truncate font-display text-base font-bold text-white">
                  {repo.name}
                </span>
              }
              badge={
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider',
                    tier.badge,
                  )}
                >
                  {tier.label} · PCI {repo.pci}
                </span>
              }
              subtitle={
                repo.description ??
                'Repository analyzed across source file tree depth, dependencies, and engineering hygiene.'
              }
              footer={
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 font-mono-tabular text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <Star className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      {repo.stars.toLocaleString('en-US')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="h-3 w-3 text-sky-400" aria-hidden="true" />
                      {repo.forks.toLocaleString('en-US')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitCommitHorizontal className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      {repo.commitCount}
                    </span>
                  </div>

                  {onFocusRepo && (
                    <button
                      type="button"
                      onClick={() => onFocusRepo(repo.name)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono-tabular text-[10px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/20"
                    >
                      <Focus className="h-3 w-3" aria-hidden="true" />
                      Zoom Gene
                    </button>
                  )}
                </div>
              }
            >
              {/* Engineering Maturity Flags */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {flags.map(({ label, active, icon: FlagIcon }) => (
                  <span
                    key={label}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tabular text-[10px]',
                      active
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-white/[0.06] bg-white/[0.02] text-slate-500',
                    )}
                  >
                    {active ? (
                      <Check className="h-2.5 w-2.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <FlagIcon className="h-2.5 w-2.5 opacity-50" aria-hidden="true" />
                    )}
                    {label}
                  </span>
                ))}
              </div>

              {/* Tech Stack Chips */}
              {repo.stack.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {repo.stack.slice(0, 5).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md bg-white/[0.04] px-2 py-0.5 font-mono-tabular text-[10px] text-slate-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </TiltGlowCardSlot>
          );
        })}
      </div>
    </section>
  );
}

export default TopProjectsSection;
