import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Award,
  Building2,
  Compass,
  CreditCard,
  Expand,
  Flame,
  GitBranch,
  GitPullRequest,
  HelpCircle,
  Loader2,
  MapPin,
  Palette,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { GeneKey, RarityTier } from '@devdna/shared';
import { DnaStageCanvas } from '@/three/DnaStageCanvas';
import { useDnaStageStore } from '@/store/dnaStageStore';
import {
  devdnaClient,
  validateGithubUsername,
} from '@/services/devdnaClient';
import {
  EvolutionTimelineSlot,
  HeatmapCalendarSlot,
  RadarChartSlot,
  TiltGlowCardSlot,
  type EvolutionTimelineEntry,
  type RadarGeneDatum,
} from '@/components/slots/21st';
import {
  getSharpLanguageSpec,
  LanguageIcon,
} from '@/components/icons/LanguageIcon';
import { RadialCommitClock } from '@/components/dashboard/RadialCommitClock';
import {
  GENE_META_MAP,
  GeneExplanationDrawer,
} from '@/components/dashboard/GeneExplanationDrawer';
import { LanguageGenomeMap } from '@/components/dashboard/LanguageGenomeMap';
import { TopProjectsSection } from '@/components/dashboard/TopProjectsSection';
import { Badge } from '@/components/ui/badge';
import { BorderBeam } from '@/components/ui/border-beam';
import { NumberTicker } from '@/components/ui/number-ticker';
import { cn } from '@/lib/utils';

const GENE_ORDER: GeneKey[] = [
  'pci',
  'lvs',
  'collab',
  'consistency',
  'diversity',
  'impact',
];

const RARITY_LABEL: Record<RarityTier, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

const QUICK_SWITCH_PROFILES = ['asbahkhan67-ctrl', 'torvalds', 'gaearon', 'shadcn'];

const TIER_READABLE: Record<string, string> = {
  product: 'Production App',
  project: 'Full Project',
  practice: 'Starter Repo',
};

function formatFriendlyHour(hour: number): string {
  const h = ((Math.round(hour) % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

function joinNaturalList(items: string[]): string {
  if (items.length === 0) return 'multiple languages';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardPage() {
  const { username: rawParam = 'asbahkhan67-ctrl' } = useParams<{ username: string }>();
  const navigate = useNavigate();

  const [drawerGene, setDrawerGene] = useState<GeneKey | null>(null);

  const decodedHandle = useMemo(() => {
    try {
      return decodeURIComponent(rawParam).trim();
    } catch {
      return rawParam.trim();
    }
  }, [rawParam]);

  const handleCheck = useMemo(
    () => validateGithubUsername(decodedHandle),
    [decodedHandle],
  );
  const safeUsername = handleCheck.valid ? handleCheck.cleaned : 'asbahkhan67-ctrl';

  // Redirect invalid route usernames directly to the Sequencing validation loop
  useEffect(() => {
    if (!handleCheck.valid) {
      navigate(`/sequencing/${encodeURIComponent(decodedHandle || 'invalid')}`, {
        replace: true,
      });
    }
  }, [handleCheck.valid, decodedHandle, navigate]);

  const { data: bundle, isLoading } = useQuery({
    queryKey: ['devdna-profile', safeUsername.toLowerCase()],
    queryFn: () => devdnaClient.getFullProfile(safeUsername),
    enabled: handleCheck.valid,
  });

  // 3D Stage store hooks
  const selectedRung = useDnaStageStore((s) => s.selectedRung);
  const hoveredRung = useDnaStageStore((s) => s.hoveredRung);
  const filterLanguage = useDnaStageStore((s) => s.filterLanguage);
  const exploded = useDnaStageStore((s) => s.exploded);
  const colorMode = useDnaStageStore((s) => s.colorMode);
  const orientation = useDnaStageStore((s) => s.orientation);
  const renderMode = useDnaStageStore((s) => s.renderMode);
  const fps = useDnaStageStore((s) => s.fps);
  const bloomActive = useDnaStageStore((s) => s.bloomActive);

  const setGenome = useDnaStageStore((s) => s.setGenome);
  const setMode = useDnaStageStore((s) => s.setMode);
  const setOrientation = useDnaStageStore((s) => s.setOrientation);
  const setColorMode = useDnaStageStore((s) => s.setColorMode);
  const setFilterLanguage = useDnaStageStore((s) => s.setFilterLanguage);
  const setSelectedRung = useDnaStageStore((s) => s.setSelectedRung);
  const toggleExploded = useDnaStageStore((s) => s.toggleExploded);
  const setRenderMode = useDnaStageStore((s) => s.setRenderMode);

  // Sync loaded developer's real encoded DNA geometry into the Sticky 3D Stage
  useEffect(() => {
    if (!bundle) return;
    setMode('dashboard');
    setOrientation('vertical');
    setGenome(bundle.dna);
  }, [bundle, setGenome, setMode, setOrientation]);

  const activeRung = selectedRung ?? hoveredRung;
  const activeRungSpec = activeRung ? getSharpLanguageSpec(activeRung.language) : null;

  // Radar Chart 2-Series Dataset (Developer vs. University Benchmark)
  const radarData = useMemo<RadarGeneDatum[]>(() => {
    if (!bundle) return [];
    const g = bundle.profile.geneScores;
    const avg = bundle.universityAvgGenes;
    return [
      { metric: 'Complexity', primary: g.pci, secondary: avg.pci },
      { metric: 'Learning', primary: g.lvs, secondary: avg.lvs },
      { metric: 'Collab', primary: g.collab, secondary: avg.collab },
      { metric: 'Consistency', primary: g.consistency, secondary: avg.consistency },
      { metric: 'Diversity', primary: g.diversity, secondary: avg.diversity },
      { metric: 'Impact', primary: g.impact, secondary: avg.impact },
    ];
  }, [bundle]);

  // Evolution Timeline Entries (Banked EvolutionTimelineSlot #857)
  const timelineEntries = useMemo<EvolutionTimelineEntry[]>(() => {
    if (!bundle) return [];
    return [...bundle.profile.evolution]
      .sort((a, b) => b.year - a.year)
      .map((yr) => {
        const domLang = yr.dominantLanguage ?? bundle.profile.languages[0]?.name ?? 'TypeScript';
        const spec = getSharpLanguageSpec(domLang);
        return {
          title: String(yr.year),
          subtitle: `${yr.totalContributions.toLocaleString('en-US')} contributions`,
          accentColor: spec.color,
          content: (
            <div className="rounded-2xl border border-sky-300/12 bg-[#070E1E]/85 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LanguageIcon language={domLang} size={20} />
                  <span className="font-display text-base font-bold text-white">
                    {yr.topRepo ? `Flagship: ${yr.topRepo}` : `${domLang} Era`}
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono-tabular text-[11px] text-sky-300">
                  {yr.totalContributions.toLocaleString('en-US')} commits &amp; PRs
                </span>
              </div>

              {yr.languagesIntroduced.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
                    New Languages:
                  </span>
                  {yr.languagesIntroduced.map((lang) => (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#040915] px-2 py-0.5 text-xs text-slate-200"
                    >
                      <LanguageIcon language={lang} size={14} />
                      {lang}
                    </span>
                  ))}
                </div>
              )}

              {yr.mutations.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-amber-300">
                    Mutations:
                  </span>
                  {yr.mutations.slice(0, 6).map((mut) => (
                    <span
                      key={mut}
                      className="rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 font-mono-tabular text-[11px] text-amber-200"
                    >
                      {mut.startsWith('+') ? mut : `+${mut}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ),
        };
      });
  }, [bundle]);

  const handleFocusRepoOnDna = (repoName: string) => {
    if (!bundle) return;
    const match =
      bundle.dna.rungs.find(
        (r) => r.repoName.toLowerCase() === repoName.toLowerCase(),
      ) ?? bundle.dna.rungs[0];
    if (match) {
      setSelectedRung(match);
    }
  };

  if (isLoading || !bundle) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070D1A] pt-20 text-slate-200">
        <div className="flex items-center gap-3 rounded-2xl border border-sky-200/20 bg-[#0F182B] px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-sky-400" aria-hidden="true" />
          <span className="font-mono-tabular text-sm">
            Loading genome dashboard for @{safeUsername}...
          </span>
        </div>
      </main>
    );
  }

  const { profile, heatmap52w, universityName } = bundle;
  const displayName = profile.profile.name || profile.profile.login;
  const firstName = displayName.split(/\s+/)[0] || profile.profile.login;
  const topLangNames = profile.languages.slice(0, 3).map((l) => l.name);
  const bestSkillKey = GENE_ORDER.reduce(
    (best, k) => (profile.geneScores[k] > profile.geneScores[best] ? k : best),
    GENE_ORDER[0],
  );
  const bestSkillMeta = GENE_META_MAP[bestSkillKey];
  const bestSkillScore = profile.geneScores[bestSkillKey];
  const flagshipRepo = profile.complexity.topRepos[0];
  const totalOriginalRepos = profile.complexity.allScoredReposCount;

  return (
    <main className="min-h-screen bg-[#070D1A] pt-20 text-[#F1F5F9]">
      <div className="mx-auto max-w-[1520px] px-4 pb-24 sm:px-6 lg:px-8">
        {/* Quick Sample Profile Switcher Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-slate-500">
              Preview Profiles:
            </span>
            {QUICK_SWITCH_PROFILES.map((handle) => {
              const isCurrent = handle.toLowerCase() === safeUsername.toLowerCase();
              return (
                <button
                  key={handle}
                  type="button"
                  onClick={() => navigate(`/u/${encodeURIComponent(handle)}`)}
                  className={cn(
                    'cursor-pointer rounded-full border px-3 py-1 font-mono-tabular text-xs transition-colors',
                    isCurrent
                      ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-[#070E1E] text-slate-300 hover:border-sky-400/35 hover:text-white',
                  )}
                >
                  @{handle}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/u/${encodeURIComponent(safeUsername)}/card`}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/25"
            >
              <CreditCard className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Share Card
            </Link>
            <Link
              to={`/battle/${encodeURIComponent(safeUsername)}/${encodeURIComponent(
                safeUsername.toLowerCase() === 'gaearon' ? 'asbahkhan67-ctrl' : 'gaearon',
              )}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#070E1E] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/40 hover:text-white"
            >
              <Swords className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Battle DNA
            </Link>
            <Link
              to={`/sequencing/${encodeURIComponent(safeUsername)}?force=1`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#070E1E] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Re-Scan
            </Link>
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
            >
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              Campus Rank
            </Link>
          </div>
        </div>

        {/* MAIN 2-COLUMN DASHBOARD LAYOUT: Sticky 3D Smoked-Glass DNA (Left) + Analytics Lab (Right) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT STICKY COLUMN: Persistent 3D Smoked-Glass DNA Stage */}
          <aside
            aria-label="Interactive 3D Developer DNA Stage"
            className="lg:sticky lg:top-22 lg:col-span-5"
          >
            <div className="relative h-[500px] w-full overflow-hidden rounded-3xl border border-sky-300/14 bg-[#030916] shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:h-[580px] lg:h-[calc(100vh-7rem)] lg:max-h-[820px]">
              {/* Subtle studio sapphire radial glow behind glass helix */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_70%_58%_at_50%_45%,rgba(29,111,255,0.16),transparent_70%)]"
              />

              <DnaStageCanvas className="relative z-10 h-full w-full" />

              {/* Top Controls Overlay */}
              <div className="absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#040A18]/85 px-2.5 py-1 font-mono-tabular text-[11px] text-slate-300 backdrop-blur-md">
                  <Activity className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  <span>{fps} FPS</span>
                  <span className="text-white/20">|</span>
                  <span>{bloomActive ? '3D Glass' : 'Lite'}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setColorMode(colorMode === 'language' ? 'molten' : 'language')
                    }
                    title="Toggle Language Rings vs Molten Gold"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-[#040A18]/85 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md hover:border-sky-400/40"
                  >
                    {colorMode === 'language' ? (
                      <>
                        <Palette className="h-3 w-3 text-sky-300" />
                        <span>Langs</span>
                      </>
                    ) : (
                      <>
                        <Flame className="h-3 w-3 text-amber-400" />
                        <span>Gold</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOrientation(orientation === 'vertical' ? 'diagonal' : 'vertical')
                    }
                    title="Toggle Helix Orientation"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 bg-[#040A18]/85 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md hover:border-sky-400/40"
                  >
                    <Compass className="h-3 w-3 text-sky-300" />
                    <span className="hidden sm:inline">
                      {orientation === 'vertical' ? 'Vertical' : 'Sweep'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleExploded}
                    title="Toggle X-Ray Split View"
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md',
                      exploded
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                        : 'border-white/10 bg-[#040A18]/85 text-slate-200 hover:border-sky-400/40',
                    )}
                  >
                    <Expand className="h-3 w-3" />
                    <span className="hidden sm:inline">Split</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRenderMode(renderMode === '3d' ? 'svg' : '3d')}
                    className="cursor-pointer rounded-full border border-white/10 bg-[#040A18]/85 px-2.5 py-1 font-mono-tabular text-[11px] font-semibold text-sky-300 backdrop-blur-md hover:border-sky-400/40"
                  >
                    {renderMode === '3d' ? 'SVG' : '3D'}
                  </button>
                </div>
              </div>

              {/* Filter Active Pill */}
              {filterLanguage && (
                <div className="absolute left-3 top-14 z-20 inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-[#060E20]/90 px-3 py-1 text-xs text-sky-200 backdrop-blur-md">
                  <LanguageIcon language={filterLanguage} size={14} />
                  <span>Isolating {filterLanguage}</span>
                  <button
                    type="button"
                    aria-label="Clear language isolation"
                    onClick={() => setFilterLanguage(null)}
                    className="cursor-pointer text-slate-300 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Bottom Floating Macro Gene Inspector HUD */}
              {activeRung && activeRungSpec ? (
                <div
                  className="glass-panel absolute inset-x-3 bottom-3 z-20 rounded-2xl p-3.5"
                  style={{
                    borderColor: `${activeRungSpec.color}55`,
                    boxShadow: `0 16px 40px rgba(0,0,0,0.75), 0 0 24px -10px ${activeRungSpec.color}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <LanguageIcon language={activeRung.language} size={22} />
                      <div>
                        <span className="block font-mono-tabular text-xs font-semibold text-white">
                          {activeRung.language} · {activeRung.year}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-medium text-slate-200">
                          <GitBranch
                            className="h-3 w-3 shrink-0"
                            style={{ color: activeRungSpec.color }}
                          />
                          {activeRung.repoName}
                        </span>
                      </div>
                    </div>

                    {selectedRung && (
                      <button
                        type="button"
                        onClick={() => setSelectedRung(null)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/12"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                  </div>

                  {activeRung.kind === 'language-segment' ? (
                    <p className="mt-2 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-200">
                      Core <strong className="text-white">{activeRung.language}</strong> activity
                      strand from {activeRung.year} (~{activeRung.commits} contributions).
                    </p>
                  ) : (
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono-tabular text-[11px]">
                      <div className="rounded-lg bg-white/[0.05] px-2 py-1.5">
                        <span className="text-[9px] uppercase tracking-wider text-slate-400">
                          Score
                        </span>
                        <div className="font-semibold text-sky-200">{activeRung.pci}/100</div>
                      </div>
                      <div className="rounded-lg bg-white/[0.05] px-2 py-1.5">
                        <span className="text-[9px] uppercase tracking-wider text-slate-400">
                          Type
                        </span>
                        <div className="font-semibold text-amber-200">
                          {TIER_READABLE[activeRung.repoTier] ?? activeRung.repoTier}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/[0.05] px-2 py-1.5">
                        <span className="text-[9px] uppercase tracking-wider text-slate-400">
                          Commits
                        </span>
                        <div className="font-semibold text-emerald-200">
                          {activeRung.commits}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2 rounded-xl border border-sky-200/15 bg-[#0A1324]/90 px-3.5 py-2 text-[11px] text-slate-300 backdrop-blur-md">
                  <span className="truncate">
                    <span className="sm:hidden">Tap any glowing ring to inspect</span>
                    <span className="hidden sm:inline">
                      Hover or click any glowing ring to inspect a repo
                    </span>
                  </span>
                  <span className="shrink-0 font-mono-tabular text-sky-300">
                    {totalOriginalRepos} repos
                  </span>
                </div>
              )}
            </div>
          </aside>

          {/* RIGHT SCROLLABLE ANALYTICS LAB */}
          <div className="space-y-8 lg:col-span-7">
            {/* A. IDENTITY HEADER CARD + ANIMATED 0-1000 DEVSCORE */}
            <section
              aria-label="Developer Identity Summary"
              className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-7"
            >
              <BorderBeam size={110} duration={8} colorFrom="#38BDF8" colorTo="#F59E0B" />

              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-sky-400/35 bg-gradient-to-br from-sky-500/25 via-blue-600/20 to-amber-500/20 font-display text-xl font-bold text-white shadow-[0_0_28px_rgba(56,189,248,0.22)]">
                    {getInitials(displayName)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={profile.rarity.tier} className="uppercase tracking-wider">
                        <Sparkles className="h-3 w-3" />
                        {RARITY_LABEL[profile.rarity.tier]} Genotype ·{' '}
                        {profile.rarity.sharePercent.toFixed(1)}% Rare
                      </Badge>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider',
                          bundle.source === 'live-github'
                            ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                            : 'border-white/10 bg-white/[0.04] text-slate-300',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            bundle.source === 'live-github'
                              ? 'bg-emerald-400'
                              : 'bg-sky-400',
                          )}
                        />
                        {bundle.source === 'live-github' ? 'Live GitHub API' : 'Preview Lab'}
                      </span>
                      <span className="font-mono-tabular text-xs text-slate-400">
                        1 in {profile.rarity.oneInX.toLocaleString('en-US')} devs
                      </span>
                    </div>

                    <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      {displayName}
                    </h1>
                    <p className="font-mono-tabular text-xs font-medium text-sky-300">
                      @{profile.profile.login} · {profile.archetype.title}
                    </p>
                  </div>
                </div>

                {/* Animated DevScore Dial */}
                <div className="shrink-0 rounded-2xl border border-sky-300/15 bg-[#040916]/90 px-5 py-3.5 text-left sm:text-right">
                  <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    DevScore
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-1 sm:justify-end">
                    <NumberTicker
                      key={`${safeUsername}-${profile.devScore}`}
                      value={profile.devScore}
                      className="text-4xl font-bold text-gradient-dna"
                    />
                    <span className="font-mono-tabular text-xs text-slate-500">/1000</span>
                  </div>
                  <span className="block font-mono-tabular text-[11px] text-emerald-300">
                    Top {Math.max(1, 100 - profile.devScorePercentile)}% percentile
                  </span>
                </div>
              </div>

              {profile.profile.bio && (
                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  {profile.profile.bio}
                </p>
              )}

              {bundle.coachingNarrative && (
                <div className="mt-3.5 rounded-2xl border border-sky-400/20 bg-sky-500/[0.06] px-4 py-3 text-xs leading-relaxed text-sky-100">
                  <span className="mr-2 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Genome Coach:
                  </span>
                  {bundle.coachingNarrative}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-sky-200/12 pt-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  {universityName}
                </span>
                {profile.profile.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    {profile.profile.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-slate-200">
                  <Users className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  {profile.profile.followers.toLocaleString('en-US')} followers
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  {profile.rhythm.label} · {profile.collaboration.style}
                </span>
              </div>
            </section>

            {/* A2. BEGINNER-FRIENDLY "PROFILE AT A GLANCE" PLAIN-ENGLISH SUMMARY */}
            <section
              aria-label="Plain-English Profile Summary"
              className="rounded-3xl border border-sky-300/22 bg-[#0F1A2E]/95 p-5 shadow-[0_14px_38px_rgba(2,6,23,0.45)] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  Profile At a Glance (Plain English)
                </span>
                <Link
                  to="/methodology"
                  className="text-xs font-medium text-sky-300 hover:text-sky-200 hover:underline"
                >
                  How are scores calculated?
                </Link>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-100 sm:text-[15px]">
                <strong className="text-white">{firstName}</strong> primarily builds{' '}
                <strong className="text-sky-200">{profile.dominantFamily}</strong> projects using{' '}
                <strong className="text-white">{joinNaturalList(topLangNames)}</strong> across{' '}
                <strong className="text-white">
                  {totalOriginalRepos} original{' '}
                  {totalOriginalRepos === 1 ? 'repository' : 'repositories'}
                </strong>
                . They code most often as an{' '}
                <strong className="text-amber-200">{profile.rhythm.label}</strong> (peaking around{' '}
                {formatFriendlyHour(profile.rhythm.peakHour)}), work mostly as a{' '}
                <strong className="text-emerald-200">{profile.collaboration.style}</strong>, and
                stand out strongest in{' '}
                <strong className="text-white">
                  {bestSkillMeta.shortLabel} ({bestSkillScore}/100)
                </strong>
                .
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-sky-200/14 bg-[#14223B]/90 p-3.5">
                  <span className="block text-[11px] font-medium text-slate-400">Main Stack</span>
                  <span className="mt-1 block truncate font-display text-sm font-bold text-white">
                    {topLangNames.slice(0, 2).join(' + ') || 'Exploring'}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-300">
                    {profile.dominantFamily} focus
                  </span>
                </div>

                <div className="rounded-2xl border border-sky-200/14 bg-[#14223B]/90 p-3.5">
                  <span className="block text-[11px] font-medium text-slate-400">
                    Top Strength
                  </span>
                  <span className="mt-1 block truncate font-display text-sm font-bold text-emerald-300">
                    {bestSkillMeta.shortLabel}
                  </span>
                  <span className="mt-0.5 block font-mono-tabular text-[11px] text-slate-300">
                    {bestSkillScore}/100 · Grade {profile.genes[bestSkillKey].grade}
                  </span>
                </div>

                <div className="rounded-2xl border border-sky-200/14 bg-[#14223B]/90 p-3.5">
                  <span className="block text-[11px] font-medium text-slate-400">
                    Coding Schedule
                  </span>
                  <span className="mt-1 block truncate font-display text-sm font-bold text-amber-200">
                    {profile.rhythm.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-300">
                    Most active around {formatFriendlyHour(profile.rhythm.peakHour)}
                  </span>
                </div>

                <div className="rounded-2xl border border-sky-200/14 bg-[#14223B]/90 p-3.5">
                  <span className="block text-[11px] font-medium text-slate-400">
                    Standout Project
                  </span>
                  <span className="mt-1 block truncate font-display text-sm font-bold text-sky-200">
                    {flagshipRepo ? flagshipRepo.name : 'Getting started'}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-300">
                    {flagshipRepo
                      ? `${TIER_READABLE[flagshipRepo.tier] ?? flagshipRepo.tier} · ${flagshipRepo.pci}/100`
                      : '0 original projects yet'}
                  </span>
                </div>
              </div>
            </section>

            {/* B. 6 SKILL BENTO CARDS + EXPLAINABLE "VIEW SCORE BREAKDOWN" TRIGGERS */}
            <section aria-label="Six Core Skill Breakdown" className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
                    EASY-TO-READ SKILL REPORT
                  </p>
                  <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
                    6 Core Coding Skills
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Each skill is scored from 0 to 100 in plain English. Click any card to inspect
                    exactly what shaped that score.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {GENE_ORDER.map((key) => {
                  const meta = GENE_META_MAP[key];
                  const gene = profile.genes[key];
                  return (
                    <TiltGlowCardSlot
                      key={key}
                      padding="sm"
                      glowColor={meta.accent}
                      accentColor={meta.accent}
                      className="cursor-pointer"
                      onClick={() => setDrawerGene(key)}
                      title={
                        <span className="text-base font-bold text-white">
                          {meta.shortLabel}
                        </span>
                      }
                      badge={
                        <span
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border font-display text-xs font-bold"
                          style={{
                            borderColor: `${meta.accent}66`,
                            backgroundColor: `${meta.accent}20`,
                            color: meta.accent,
                          }}
                        >
                          {gene.grade}
                        </span>
                      }
                    >
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {meta.plainMeaning}
                      </p>

                      <div className="mt-3 flex items-baseline justify-between">
                        <span className="font-display text-3xl font-bold tabular-nums text-white">
                          {gene.value}
                          <span className="ml-0.5 text-sm font-medium text-slate-300">/100</span>
                        </span>
                        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono-tabular text-[11px] font-medium text-slate-200">
                          Top {Math.max(1, 100 - gene.percentile)}%
                        </span>
                      </div>

                      {/* Precision gauge bar */}
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.09]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${gene.value}%`,
                            backgroundColor: meta.accent,
                            boxShadow: `0 0 12px ${meta.accent}`,
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDrawerGene(key);
                        }}
                        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        View score breakdown
                      </button>
                    </TiltGlowCardSlot>
                  );
                })}
              </div>
            </section>

            {/* C. 2-SERIES RADAR CHART (Developer vs Average Benchmark) */}
            <section
              aria-label="Six-Skill Radar Comparison"
              className="rounded-2xl border border-sky-200/16 bg-[#0F182B]/92 p-5 shadow-[0_14px_38px_rgba(2,6,23,0.48)] backdrop-blur-xl sm:p-6"
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
                    SKILL BALANCE SHAPE
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                    @{profile.profile.login} vs. Average Developer
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Blue shows this developer and gold shows the typical benchmark—points extending
                    farther outward mean stronger skills.
                  </p>
                </div>
                <span className="font-mono-tabular text-xs text-slate-300">
                  {universityName}
                </span>
              </div>

              <RadarChartSlot
                data={radarData}
                primarySeries={{ label: `@${profile.profile.login}`, color: '#38BDF8' }}
                secondarySeries={{ label: 'Average Dev', color: '#F59E0B' }}
                height={300}
              />
            </section>

            {/* D. LANGUAGE GENOME MAP (Interactive Chromosome Bar -> Isolates 3D Couplers!) */}
            <LanguageGenomeMap
              languages={profile.languages}
              dominantFamily={profile.dominantFamily}
              diversityScore={profile.geneScores.diversity}
              activeLanguage={filterLanguage}
              onToggleLanguage={setFilterLanguage}
            />

            {/* E. COMMIT RHYTHM STUDIO: 24H RADIAL CLOCK + 52-WEEK HEATMAP */}
            <section aria-label="Commit Rhythm Analysis" className="space-y-5">
              <RadialCommitClock rhythm={profile.rhythm} />

              <div className="rounded-2xl border border-sky-200/16 bg-[#0F182B]/92 p-5 shadow-[0_14px_38px_rgba(2,6,23,0.48)] backdrop-blur-xl sm:p-6">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
                      YEARLY CODING CONSISTENCY
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                      52-Week Activity Heatmap
                    </h3>
                    <p className="mt-1 text-xs text-slate-300">
                      Each square is one day over the past year—brighter blue means more coding
                      activity on that day.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-300">
                    {profile.rhythm.totalCommitsAnalyzed.toLocaleString('en-US')} commits analyzed
                  </span>
                </div>

                <HeatmapCalendarSlot
                  data={heatmap52w}
                  weeks={52}
                  color="#38BDF8"
                  title={`${profile.profile.login} 52-week contribution heatmap`}
                />
              </div>
            </section>

            {/* F. COLLABORATION & LEARNING TELEMETRY */}
            <section
              aria-label="Teamwork and Learning Speed"
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <div className="rounded-2xl border border-emerald-400/22 bg-[#0F182B]/92 p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                    HOW THEY TEAM UP
                  </span>
                  <GitPullRequest className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  {profile.collaboration.style}
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Tracks how often they contribute to other people’s projects and review code.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2.5 font-mono-tabular text-xs">
                  <div className="rounded-xl border border-white/[0.06] bg-[#14223B]/80 p-3">
                    <span className="block text-[10px] text-slate-300">External PRs</span>
                    <span className="mt-0.5 block text-lg font-bold text-emerald-300">
                      {profile.collaboration.externalPrsMerged}
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#14223B]/80 p-3">
                    <span className="block text-[10px] text-slate-300">PR Reviews</span>
                    <span className="mt-0.5 block text-lg font-bold text-sky-300">
                      {profile.collaboration.prReviewsGiven}
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#14223B]/80 p-3">
                    <span className="block text-[10px] text-slate-300">Collaborators</span>
                    <span className="mt-0.5 block text-lg font-bold text-white">
                      {profile.collaboration.uniqueCollaborators}
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#14223B]/80 p-3">
                    <span className="block text-[10px] text-slate-300">External Repos</span>
                    <span className="mt-0.5 block text-lg font-bold text-amber-300">
                      {profile.collaboration.externalReposCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-400/22 bg-[#0F182B]/92 p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
                    TECH TOOLKIT
                  </span>
                  <Zap className="h-4 w-4 text-amber-300" aria-hidden="true" />
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  {profile.learningVelocity.totalUniqueTechs} Detected Technologies
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Real languages, libraries, and frameworks automatically found inside their code.
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {profile.learningVelocity.recentTechs.slice(0, 12).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-sky-300/25 bg-sky-500/12 px-2.5 py-1 font-mono-tabular text-[11px] text-sky-100"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* G. FLAGSHIP REPOSITORIES & PCI TIERS */}
            <TopProjectsSection
              repos={profile.complexity.topRepos}
              repoCountsByTier={profile.complexity.repoCountsByTier}
              avgReadmeQuality={profile.complexity.avgReadmeQuality}
              onFocusRepo={handleFocusRepoOnDna}
            />

            {/* H. DEVELOPER EVOLUTION TIMELINE (Banked 21st.dev EvolutionTimelineSlot #857) */}
            <div className="rounded-3xl border border-sky-300/12 bg-[#050B18]/80 px-2 py-4 sm:px-4">
              <EvolutionTimelineSlot
                data={timelineEntries}
                eyebrow="GENOME MUTATION HISTORY"
                heading="Developer Evolution Timeline"
                subheading="Scroll through yearly language adoption, framework breakthroughs, and flagship repositories."
              />
            </div>

            {/* I. PERSONALIZED IMPROVEMENT QUESTS PREVIEW */}
            {profile.improvementPlan.length > 0 && (
              <section
                aria-label="Personalized Improvement Plan"
                className="rounded-3xl border border-amber-400/25 bg-[#0F182B]/95 p-6 backdrop-blur-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                      NEXT STEPS TO LEVEL UP
                    </p>
                    <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
                      Simple Ways to Boost This Profile
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Practical, beginner-friendly ideas that have the biggest impact on this
                      GitHub profile.
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1 font-mono-tabular text-xs font-semibold text-emerald-200">
                    {profile.improvementPlan.length} Suggestions
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  {profile.improvementPlan.slice(0, 3).map((quest) => (
                    <div
                      key={quest.id}
                      className="rounded-2xl border border-sky-200/14 bg-[#14223B]/85 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-amber-400/15 px-2 py-0.5 font-mono-tabular text-[10px] font-bold uppercase text-amber-300">
                            {quest.priority}
                          </span>
                          <h3 className="font-display text-base font-bold text-white">
                            {quest.title}
                          </h3>
                        </div>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-tabular text-xs font-semibold text-emerald-300">
                          +{quest.expectedScoreGain} pts · {quest.estimatedEffort}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {quest.why}
                      </p>

                      {quest.steps.length > 0 && (
                        <ul className="mt-3 space-y-1 text-xs text-slate-400">
                          {quest.steps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="font-mono-tabular text-sky-400">
                                {i + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Explainable "How We Calculated This" Slide-Over Drawer */}
      <GeneExplanationDrawer
        geneKey={drawerGene}
        breakdown={drawerGene ? profile.genes[drawerGene] : null}
        relatedQuests={
          drawerGene
            ? profile.improvementPlan.filter((q) => q.gene === drawerGene)
            : []
        }
        onClose={() => setDrawerGene(null)}
      />
    </main>
  );
}

export default DashboardPage;
