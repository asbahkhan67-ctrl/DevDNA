import type { GeneScores } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type {
  DnaProfile,
  EvolutionYear,
  PopulationStatsSnapshot,
} from '../types/scoring.js';
import { normalizeFrameworkToken } from '../dictionaries/frameworks.js';
import { scoreCollaborationDna } from './collaborationDna.js';
import { scoreCommitRhythm } from './commitRhythm.js';
import {
  assignDeveloperArchetype,
  computeDevScore,
  scoreImpact,
} from './devScoreAndArchetype.js';
import { buildImprovementPlan } from './improvementPlan.js';
import { scoreLanguageGenome } from './languageGenome.js';
import { scoreLearningVelocity } from './learningVelocity.js';
import { clamp } from './math.js';
import { DEFAULT_POPULATION_STATS } from './populationDefault.js';
import { scoreProjectComplexity } from './projectComplexity.js';
import { scoreRarity } from './rarity.js';

export const SCORING_VERSION = 1;

/**
 * Pure deterministic scoring orchestrator: RawGenome -> DnaProfile.
 * Zero I/O, fully unit-testable, and safe to re-run whenever formulas upgrade.
 */
export function scoreRawGenome(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot = DEFAULT_POPULATION_STATS,
): DnaProfile {
  const referenceDate = new Date(raw.meta.fetchedAt || Date.now());

  const langOut = scoreLanguageGenome(raw, popStats, referenceDate);
  const rhythmOut = scoreCommitRhythm(raw, popStats);
  const lvsOut = scoreLearningVelocity(raw, popStats, referenceDate);
  const pciOut = scoreProjectComplexity(raw, popStats);
  const collabOut = scoreCollaborationDna(raw, popStats);
  const impactBreakdown = scoreImpact(raw, popStats);

  const genes = {
    pci: pciOut.pciBreakdown,
    lvs: lvsOut.lvsBreakdown,
    collab: collabOut.collabBreakdown,
    consistency: rhythmOut.consistencyBreakdown,
    diversity: langOut.diversityBreakdown,
    impact: impactBreakdown,
  };

  const geneScores: GeneScores = {
    pci: genes.pci.value,
    lvs: genes.lvs.value,
    collab: genes.collab.value,
    consistency: genes.consistency.value,
    diversity: genes.diversity.value,
    impact: genes.impact.value,
  };

  const devScore = computeDevScore(geneScores);
  // Weighted average of gene percentiles for headline percentile
  const devScorePercentile = clamp(
    Math.round(
      0.25 * genes.pci.percentile +
        0.2 * genes.lvs.percentile +
        0.2 * genes.collab.percentile +
        0.15 * genes.consistency.percentile +
        0.1 * genes.diversity.percentile +
        0.1 * genes.impact.percentile,
    ),
    1,
    99,
  );

  const archetype = assignDeveloperArchetype(
    rhythmOut.rhythm.label,
    langOut.dominantFamily,
    geneScores,
    langOut.languages[0]?.name,
  );

  const rarity = scoreRarity(
    langOut.languages,
    langOut.dominantFamily,
    rhythmOut.rhythm.label,
    geneScores,
    popStats,
  );

  // Build chronological Evolution Timeline
  const yearSet = new Set<number>();
  for (const y of raw.yearly) yearSet.add(y.year);
  for (const y of Object.keys(lvsOut.mutationsByYear)) yearSet.add(Number(y));
  for (const r of raw.repos) {
    const cy = new Date(r.createdAt || referenceDate).getUTCFullYear();
    if (!Number.isNaN(cy)) yearSet.add(cy);
  }
  if (yearSet.size === 0) {
    yearSet.add(referenceDate.getUTCFullYear());
  }

  const sortedYears = Array.from(yearSet).sort((a, b) => a - b);
  const yearlyContribMap = new Map(raw.yearly.map((y) => [y.year, y.totalContributions]));

  const evolution: EvolutionYear[] = sortedYears.map((year) => {
    const mut = lvsOut.mutationsByYear[year] ?? { languages: [], tools: [] };
    const reposThatYear = pciOut.topRepos.filter(
      (r) => new Date(r.createdAt).getUTCFullYear() === year,
    );
    const allRawReposYear = raw.repos.filter(
      (r) => !r.isFork && new Date(r.createdAt).getUTCFullYear() === year,
    );
    const fallbackRepo = allRawReposYear.sort((a, b) => b.commitCount - a.commitCount)[0];
    const topRepo = reposThatYear[0]?.name ?? fallbackRepo?.name ?? null;
    const dominantLanguage =
      reposThatYear[0]?.primaryLanguage ??
      fallbackRepo?.primaryLanguage ??
      mut.languages[0] ??
      langOut.languages[0]?.name ??
      null;

    const mutations = [
      ...mut.languages.map((l) => `+${l}`),
      ...mut.tools.map((t) => `+${t}`),
    ].slice(0, 6);

    return {
      year,
      totalContributions:
        yearlyContribMap.get(year) ??
        allRawReposYear.reduce((s, r) => s + r.commitCount, 0),
      languagesIntroduced: mut.languages,
      toolsIntroduced: mut.tools,
      mutations,
      topRepo,
      dominantLanguage,
    };
  });

  // Known technologies set for smart adjacent skill recommendations
  const knownTechs = new Set<string>(langOut.languages.map((l) => l.name));
  for (const repo of raw.repos) {
    for (const dep of repo.dependencies ?? []) {
      const { canonical, isMajor } = normalizeFrameworkToken(dep);
      if (isMajor) knownTechs.add(canonical);
    }
  }

  const improvementPlan = buildImprovementPlan({
    genes: geneScores,
    languages: langOut.languages,
    topRepos: pciOut.topRepos,
    rhythm: rhythmOut.rhythm,
    knownTechs,
  });

  return {
    scoringVersion: SCORING_VERSION,
    profile: raw.profile,
    devScore,
    devScorePercentile,
    genes,
    geneScores,
    languages: langOut.languages,
    allLanguages: langOut.allLanguages,
    dominantFamily: langOut.dominantFamily,
    rhythm: rhythmOut.rhythm,
    learningVelocity: {
      newPerYear: lvsOut.newPerYear,
      totalUniqueTechs: lvsOut.totalUniqueTechs,
      recentTechs: lvsOut.recentTechs,
    },
    complexity: {
      topRepos: pciOut.topRepos,
      scoredRepos: pciOut.scoredRepos,
      allScoredReposCount: pciOut.allScoredReposCount,
      repoCountsByTier: pciOut.repoCountsByTier,
      avgReadmeQuality: pciOut.avgReadmeQuality,
    },
    collaboration: {
      style: collabOut.style,
      externalPrsMerged: raw.collab.externalPrsMerged,
      prReviewsGiven: raw.collab.prReviewsGiven,
      uniqueCollaborators: raw.collab.uniqueCollaborators,
      externalReposCount: raw.collab.externalReposContributedTo.length,
    },
    rarity,
    archetype,
    evolution,
    improvementPlan,
    sampled: raw.meta.sampled,
    computedAt: referenceDate.toISOString(),
  };
}
