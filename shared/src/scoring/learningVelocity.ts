import type { RawGenome } from '../types/genome.js';
import type {
  GeneBreakdown,
  PopulationStatsSnapshot,
} from '../types/scoring.js';
import { NOISE_LANGUAGES } from '../dictionaries/languages.js';
import { normalizeFrameworkToken } from '../dictionaries/frameworks.js';
import { clamp, estimatePercentile, logScore, round1, scoreToGrade } from './math.js';

export interface LearningVelocityOutput {
  lvsBreakdown: GeneBreakdown;
  newPerYear: Record<number, number>;
  mutationsByYear: Record<number, { languages: string[]; tools: string[] }>;
  totalUniqueTechs: number;
  recentTechs: string[];
}

/**
 * Learning Velocity Score (LVS): measures how quickly a developer adopts new languages,
 * curated major frameworks (from manifest files), and ecosystem topics each year.
 */
export function scoreLearningVelocity(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot,
  referenceDate = new Date(raw.meta.fetchedAt || Date.now()),
): LearningVelocityOutput {
  const currentYear = referenceDate.getUTCFullYear();
  const nonForkRepos = raw.repos.filter((r) => !r.isFork);
  const repos = nonForkRepos.length > 0 ? nonForkRepos : raw.repos;

  // Track earliest year seen for every tech token
  const tokenFirstSeen = new Map<
    string,
    { year: number; weight: number; kind: 'language' | 'framework' | 'dep' | 'topic'; label: string }
  >();

  const recordToken = (
    key: string,
    label: string,
    year: number,
    weight: number,
    kind: 'language' | 'framework' | 'dep' | 'topic',
  ) => {
    const existing = tokenFirstSeen.get(key);
    if (!existing || year < existing.year || (year === existing.year && weight > existing.weight)) {
      tokenFirstSeen.set(key, { year, weight, kind, label });
    }
  };

  const sortedRepos = [...repos].sort(
    (a, b) => Date.parse(a.createdAt || '') - Date.parse(b.createdAt || ''),
  );

  for (const repo of sortedRepos) {
    const yr = new Date(repo.createdAt || referenceDate).getUTCFullYear();
    if (Number.isNaN(yr) || yr < 2008 || yr > currentYear + 1) continue;

    // 1. Languages (weight 3)
    const repoLangs = Object.keys(repo.languages ?? {});
    if (repoLangs.length === 0 && repo.primaryLanguage) {
      repoLangs.push(repo.primaryLanguage);
    }
    for (const lang of repoLangs) {
      if (NOISE_LANGUAGES.has(lang)) continue;
      recordToken(`lang:${lang.toLowerCase()}`, lang, yr, 3.0, 'language');
    }

    // 2. Dependencies (major framework = weight 2.0, minor package = weight 0.35 capped)
    let minorDepsInRepo = 0;
    for (const rawDep of repo.dependencies ?? []) {
      const { canonical, isMajor } = normalizeFrameworkToken(rawDep);
      if (isMajor) {
        recordToken(`fw:${canonical.toLowerCase()}`, canonical, yr, 2.0, 'framework');
      } else if (minorDepsInRepo < 4 && canonical.length >= 2) {
        minorDepsInRepo++;
        recordToken(`dep:${canonical}`, canonical, yr, 0.35, 'dep');
      }
    }

    // 3. Repo topics (major recognized = 1.5, general topic = 0.5 capped)
    let generalTopicsInRepo = 0;
    for (const topic of repo.topics ?? []) {
      const { canonical, isMajor } = normalizeFrameworkToken(topic);
      if (isMajor) {
        recordToken(`fw:${canonical.toLowerCase()}`, canonical, yr, 1.5, 'framework');
      } else if (generalTopicsInRepo < 3 && topic.length >= 2) {
        generalTopicsInRepo++;
        recordToken(`topic:${topic.toLowerCase()}`, topic, yr, 0.5, 'topic');
      }
    }
  }

  const newPerYear: Record<number, number> = {};
  const mutationsByYear: Record<number, { languages: string[]; tools: string[] }> = {};

  for (const token of tokenFirstSeen.values()) {
    newPerYear[token.year] = round1((newPerYear[token.year] ?? 0) + token.weight);
    if (!mutationsByYear[token.year]) {
      mutationsByYear[token.year] = { languages: [], tools: [] };
    }
    if (token.kind === 'language') {
      mutationsByYear[token.year].languages.push(token.label);
    } else if (token.kind === 'framework') {
      mutationsByYear[token.year].tools.push(token.label);
    }
  }

  // Last 3 active years recency-weighted average (0.5 / 0.3 / 0.2)
  const activeYears = Object.keys(newPerYear)
    .map(Number)
    .sort((a, b) => b - a);
  const weights = [0.5, 0.3, 0.2];
  let weightedVelocity = 0;
  let usedWeightSum = 0;

  for (let i = 0; i < Math.min(3, activeYears.length); i++) {
    weightedVelocity += newPerYear[activeYears[i]] * weights[i];
    usedWeightSum += weights[i];
  }
  if (usedWeightSum > 0 && activeYears.length < 3) {
    // Fair for 1st/2nd year students while slightly rewarding multi-year momentum
    weightedVelocity = (weightedVelocity / usedWeightSum) * (0.78 + activeYears.length * 0.08);
  }

  // Convert weighted velocity to 0-100 via log curve (referenceMax = 24 weighted points/yr)
  const lvsValue = Math.round(clamp(logScore(weightedVelocity, 24), 0, 100));
  const percentile = estimatePercentile(lvsValue, popStats.percentileCurves.lvs);

  const recentYear = activeYears[0];
  const recentTechs = recentYear
    ? [
        ...(mutationsByYear[recentYear]?.languages ?? []),
        ...(mutationsByYear[recentYear]?.tools ?? []),
      ].slice(0, 6)
    : [];

  return {
    lvsBreakdown: {
      value: lvsValue,
      percentile,
      grade: scoreToGrade(lvsValue),
      inputs: {
        totalUniqueTechs: tokenFirstSeen.size,
        activeLearningYears: activeYears.length,
        weightedRecentVelocity: round1(weightedVelocity),
        latestYear: recentYear ?? currentYear,
      },
      explanation:
        tokenFirstSeen.size === 0
          ? ['No language or dependency evolution detected yet.']
          : [
              `Tracked ${tokenFirstSeen.size} unique languages, frameworks, and tools across ${activeYears.length} active year${activeYears.length === 1 ? '' : 's'}.`,
              `Weighted recent adoption pace is ${round1(weightedVelocity)} skill-points/year (languages 3×, major frameworks 2×, topics 0.5×).`,
              recentTechs.length > 0
                ? `Latest mutations (${recentYear}): +${recentTechs.join(', +')}.`
                : 'Steady mastery within existing core stack.',
            ],
    },
    newPerYear,
    mutationsByYear,
    totalUniqueTechs: tokenFirstSeen.size,
    recentTechs,
  };
}
