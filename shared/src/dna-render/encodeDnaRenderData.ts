import type { DnaRenderData, DnaRung, DnaSatellite, RepoTier, YearMarker } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type { DnaProfile, ScoredRepo } from '../types/scoring.js';
import { getLanguageColor } from '../dictionaries/languages.js';
import { clamp, hashStringSeed } from '../scoring/math.js';

const MIN_VISUAL_RUNGS = 18;
const MAX_VISUAL_RUNGS = 24;

interface RungRepoCandidate {
  name: string;
  language: string;
  pci: number;
  tier: RepoTier;
  commits: number;
  year: number;
  timestamp: number;
}

/**
 * Pure DNA Geometry Encoder: DnaProfile + RawGenome -> DnaRenderData.
 * Shared identically by the 3D WebGL Three.js engine, 2D SVG Twin, Card Studio PNGs, and README Badges.
 *
 * Accuracy guarantee:
 * - Every real repository appears AT MOST ONCE on the DNA strand (zero repeated repo names).
 * - When a developer has fewer than 18 original repositories, remaining structural slots are clearly
 *   labeled as honest `language-segment` skill genes proportional to their real language stack.
 */
export function encodeDnaRenderData(
  profile: DnaProfile,
  raw?: RawGenome,
): DnaRenderData {
  const seed = hashStringSeed(`${profile.profile.githubId}:${profile.profile.login}`);
  // Twist rate driven by Learning Velocity (1.65 turns for steady specialist -> 3.05 for rapid learner)
  const twistRate = Number((1.65 + (profile.geneScores.lvs / 100) * 1.4).toFixed(2));
  const starfieldDensity = Number(
    clamp(0.25 + (profile.geneScores.impact / 100) * 0.75, 0.25, 1).toFixed(2),
  );

  const evolution = profile.evolution;
  const languages = profile.languages;
  const fallbackYear =
    evolution[evolution.length - 1]?.year ?? new Date().getUTCFullYear();
  const fallbackLang = languages[0]?.name ?? 'TypeScript';

  // 1. Gather all unique original repositories (preferring scoredRepos -> topRepos -> raw.repos)
  const uniqueMap = new Map<string, RungRepoCandidate>();
  const scoredPool: ScoredRepo[] =
    profile.complexity.scoredRepos && profile.complexity.scoredRepos.length > 0
      ? profile.complexity.scoredRepos
      : profile.complexity.topRepos;

  for (const repo of scoredPool) {
    const key = repo.name.trim().toLowerCase();
    if (!key || uniqueMap.has(key)) continue;
    const ts = Date.parse(repo.createdAt || repo.pushedAt) || Date.now();
    const yr = new Date(ts).getUTCFullYear();
    uniqueMap.set(key, {
      name: repo.name,
      language: repo.primaryLanguage || fallbackLang,
      pci: repo.pci,
      tier: repo.tier,
      commits: Math.max(1, repo.commitCount),
      year: Number.isFinite(yr) ? yr : fallbackYear,
      timestamp: ts,
    });
  }

  if (raw?.repos) {
    for (const repo of raw.repos) {
      if (repo.isFork) continue;
      const key = repo.name.trim().toLowerCase();
      if (!key || uniqueMap.has(key)) continue;
      const ts = Date.parse(repo.createdAt || repo.pushedAt) || Date.now();
      const yr = new Date(ts).getUTCFullYear();
      const estimatedPci = clamp(Math.round(profile.geneScores.pci * 0.72), 18, 85);
      uniqueMap.set(key, {
        name: repo.name,
        language: repo.primaryLanguage || fallbackLang,
        pci: estimatedPci,
        tier: estimatedPci >= 65 ? 'product' : estimatedPci >= 30 ? 'project' : 'practice',
        commits: Math.max(1, repo.commitCount),
        year: Number.isFinite(yr) ? yr : fallbackYear,
        timestamp: ts,
      });
    }
  }

  // Keep highest-signal repos if > MAX_VISUAL_RUNGS, then order chronologically (oldest -> newest)
  let distinctRepos = Array.from(uniqueMap.values());
  if (distinctRepos.length > MAX_VISUAL_RUNGS) {
    distinctRepos = distinctRepos
      .sort((a, b) => b.pci - a.pci || b.commits - a.commits)
      .slice(0, MAX_VISUAL_RUNGS);
  }
  distinctRepos.sort((a, b) => a.timestamp - b.timestamp || a.name.localeCompare(b.name));

  // 2. Build exactly 18..24 visually balanced slots with ZERO duplicate repository names
  const totalRungs = clamp(distinctRepos.length, MIN_VISUAL_RUNGS, MAX_VISUAL_RUNGS);
  const repoSlots = new Map<number, RungRepoCandidate>();

  if (distinctRepos.length >= totalRungs) {
    for (let i = 0; i < totalRungs; i++) {
      repoSlots.set(i, distinctRepos[i]);
    }
  } else if (distinctRepos.length > 0) {
    // Evenly distribute real repositories across the 18 visual slots with no collisions
    const usedSlots = new Set<number>();
    for (let r = 0; r < distinctRepos.length; r++) {
      let slot = Math.min(
        totalRungs - 1,
        Math.floor(((r + 0.5) / distinctRepos.length) * totalRungs),
      );
      while (usedSlots.has(slot) && slot < totalRungs - 1) slot++;
      while (usedSlots.has(slot) && slot > 0) slot--;
      usedSlots.add(slot);
      repoSlots.set(slot, distinctRepos[r]);
    }
  }

  // Build proportional language queue for honest structural skill segments (when repos < 18)
  const segmentSlots = totalRungs - repoSlots.size;
  const segmentLanguages: string[] = [];
  if (segmentSlots > 0) {
    if (languages.length > 0) {
      for (const lang of languages) {
        const count = Math.max(1, Math.round((lang.percent / 100) * segmentSlots));
        for (let k = 0; k < count && segmentLanguages.length < segmentSlots; k++) {
          segmentLanguages.push(lang.name);
        }
      }
      while (segmentLanguages.length < segmentSlots) {
        segmentLanguages.push(languages[segmentLanguages.length % languages.length].name);
      }
    } else {
      for (let k = 0; k < segmentSlots; k++) {
        segmentLanguages.push(fallbackLang);
      }
    }
  }

  const seenMutationYears = new Set<number>();
  let segCursor = 0;
  const rungs: DnaRung[] = [];

  for (let i = 0; i < totalRungs; i++) {
    const normalizedY = totalRungs === 1 ? 0.5 : i / (totalRungs - 1);
    const evoIdx =
      evolution.length > 0
        ? Math.min(evolution.length - 1, Math.floor(normalizedY * evolution.length))
        : -1;
    const evo = evoIdx >= 0 ? evolution[evoIdx] : undefined;
    const repo = repoSlots.get(i);

    const year = repo?.year ?? evo?.year ?? fallbackYear;
    const langName = repo?.language ?? segmentLanguages[segCursor++] ?? fallbackLang;
    const pci = repo?.pci ?? clamp(Math.round(profile.geneScores.pci || 42), 20, 95);
    const thickness = Number((0.52 + (pci / 100) * 0.78).toFixed(2));
    const radiusScale = Number((0.86 + (pci / 100) * 0.28).toFixed(2));
    const angle =
      normalizedY * Math.PI * 2 * twistRate + (seed % 360) * (Math.PI / 180);

    const hasYearMutations = Boolean(evo && evo.mutations.length > 0);
    const isMutation = hasYearMutations && !seenMutationYears.has(year);
    if (isMutation) seenMutationYears.add(year);

    if (repo) {
      rungs.push({
        id: `${profile.profile.login}-rung-${i}`,
        index: i,
        kind: 'repo',
        year,
        normalizedY,
        angle,
        language: langName,
        color: getLanguageColor(langName),
        thickness,
        radiusScale,
        repoName: repo.name,
        repoTier: repo.tier,
        pci,
        commits: repo.commits,
        isMutation,
        mutations: isMutation && evo ? evo.mutations.slice(0, 3) : [],
      });
    } else {
      const langSlice = languages.find((l) => l.name === langName);
      rungs.push({
        id: `${profile.profile.login}-rung-${i}`,
        index: i,
        kind: 'language-segment',
        year,
        normalizedY,
        angle,
        language: langName,
        color: getLanguageColor(langName),
        thickness: Number((0.56 + (langSlice ? langSlice.percent / 180 : 0.12)).toFixed(2)),
        radiusScale: 0.96,
        repoName: langSlice
          ? `${langName} Skill Strand (${Math.round(langSlice.percent)}%)`
          : `${year} Coding Activity`,
        repoTier: 'project',
        pci,
        commits: Math.max(1, Math.round((evo?.totalContributions ?? 12) / Math.max(2, totalRungs / 3))),
        isMutation,
        mutations: isMutation && evo ? evo.mutations.slice(0, 3) : [],
      });
    }
  }

  // Collaboration orbital satellites from real orgs + external PR repos
  const satLabels: { label: string; type: 'org' | 'external-pr' | 'collaborator' }[] = [];
  for (const org of profile.profile.orgs.slice(0, 3)) {
    satLabels.push({ label: org, type: 'org' });
  }
  for (const ext of (raw?.collab.externalReposContributedTo ?? []).slice(0, 3)) {
    satLabels.push({ label: ext, type: 'external-pr' });
  }
  const satCount = Math.min(6, satLabels.length);
  const satPalette = [
    profile.archetype.palette.strandB,
    profile.archetype.palette.strandA,
    '#34D399',
    '#F472B6',
    '#FACC15',
    '#60A5FA',
  ];

  const satellites: DnaSatellite[] = satLabels.slice(0, satCount).map((s, idx) => ({
    id: `${profile.profile.login}-sat-${idx}`,
    label: s.label,
    anchorRungIndex: Math.min(
      totalRungs - 3,
      Math.max(2, Math.round(((idx + 1) / (satCount + 1)) * (totalRungs - 1))),
    ),
    orbitRadius: Number((2.25 + (idx % 2) * 0.5).toFixed(2)),
    orbitAngle: (idx / Math.max(1, satCount)) * Math.PI * 2 + (seed % 6),
    color: satPalette[idx % satPalette.length],
    type: s.type,
  }));

  const years: YearMarker[] = evolution.map((e, idx) => ({
    year: e.year,
    normalizedY: evolution.length === 1 ? 0.5 : idx / (evolution.length - 1),
    commits: e.totalContributions,
    mutations: e.mutations,
    topRepo: e.topRepo ?? 'contributions',
  }));

  return {
    seed,
    username: profile.profile.login,
    displayName: profile.profile.name || profile.profile.login,
    archetype: profile.archetype.title,
    tagline: profile.archetype.tagline,
    devScore: profile.devScore,
    rarityTier: profile.rarity.tier,
    rarityShare: profile.rarity.sharePercent,
    genotype: profile.rarity.genotype,
    rhythmLabel: profile.rhythm.label,
    peakHour: profile.rhythm.peakHour,
    collaborationStyle: profile.collaboration.style,
    palette: profile.archetype.palette,
    twistRate,
    starfieldDensity,
    genes: profile.geneScores,
    languages: profile.languages.slice(0, 6),
    rungs,
    satellites,
    years,
  };
}
