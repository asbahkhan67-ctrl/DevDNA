import type { LanguageSlice } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type {
  GeneBreakdown,
  LanguageFamily,
  PopulationStatsSnapshot,
} from '../types/scoring.js';
import {
  getLanguageColor,
  getLanguageFamily,
  NOISE_LANGUAGES,
} from '../dictionaries/languages.js';
import { clamp, estimatePercentile, round1, scoreToGrade } from './math.js';

export interface LanguageGenomeOutput {
  languages: LanguageSlice[];
  allLanguages: LanguageSlice[];
  dominantFamily: LanguageFamily;
  diversityBreakdown: GeneBreakdown;
}

/**
 * Computes recency-weighted Language Genome + Shannon Entropy Diversity score.
 * Non-fork repos are weighted with a 2-year half-life so current skills shine brightest.
 */
export function scoreLanguageGenome(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot,
  referenceDate = new Date(raw.meta.fetchedAt || Date.now()),
): LanguageGenomeOutput {
  const nonForkRepos = raw.repos.filter((r) => !r.isFork);
  const sourceRepos = nonForkRepos.length > 0 ? nonForkRepos : raw.repos;

  const weightedAll = new Map<string, number>();
  const rawBytesAll = new Map<string, number>();
  const firstSeen = new Map<string, number>();

  for (const repo of sourceRepos) {
    const pushedMs = Date.parse(repo.pushedAt || repo.createdAt);
    const createdYear = new Date(repo.createdAt || referenceDate).getUTCFullYear();
    const ageYears = Number.isNaN(pushedMs)
      ? 0
      : Math.max(0, (referenceDate.getTime() - pushedMs) / (1000 * 60 * 60 * 24 * 365.25));
    // Half-life of 2 years
    const recencyWeight = Math.pow(0.5, ageYears / 2);

    const entries = Object.entries(repo.languages ?? {});
    if (entries.length === 0 && repo.primaryLanguage) {
      // Conservative logarithmic estimate when exact Linguist byte breakdown isn't available,
      // preventing asset/binary-heavy small repos (JARs, screenshots, PDFs) from inflating a language.
      const conservativeBytes = Math.round(
        Math.min(18_000, 1200 + Math.log1p(Math.max(0, repo.diskUsageKb)) * 2200),
      );
      entries.push([repo.primaryLanguage, conservativeBytes]);
    }

    for (const [lang, rawBytes] of entries) {
      if (rawBytes <= 0) continue;
      // Cap single-repo outlier dumps (e.g., generated/vendored files) while preserving true multi-repo dominance
      const effectiveBytes = Math.min(rawBytes, 400_000);
      weightedAll.set(lang, (weightedAll.get(lang) ?? 0) + effectiveBytes * recencyWeight);
      rawBytesAll.set(lang, (rawBytesAll.get(lang) ?? 0) + rawBytes);
      const prevYear = firstSeen.get(lang);
      if (prevYear === undefined || createdYear < prevYear) {
        firstSeen.set(lang, createdYear);
      }
    }
  }

  const buildSlices = (entries: [string, number][]): LanguageSlice[] => {
    const total = entries.reduce((sum, [, v]) => sum + v, 0);
    if (total <= 0) return [];
    return entries
      .sort((a, b) => b[1] - a[1])
      .map(([name, wBytes]) => ({
        name,
        percent: round1((wBytes / total) * 100),
        color: getLanguageColor(name),
        firstSeenYear: firstSeen.get(name) ?? referenceDate.getUTCFullYear(),
        bytes: Math.round(rawBytesAll.get(name) ?? 0),
      }))
      .filter((s) => s.percent >= 0.5);
  };

  const allEntries = Array.from(weightedAll.entries());
  const coreEntries = allEntries.filter(([lang]) => !NOISE_LANGUAGES.has(lang));

  const allLanguages = buildSlices(allEntries);
  const languages = coreEntries.length > 0 ? buildSlices(coreEntries) : allLanguages;

  // Shannon Entropy across significant languages (>= 1% share)
  const significant = languages.filter((l) => l.percent >= 1);
  const N = significant.length;
  let entropyNorm = 0;
  if (N >= 2) {
    const totalPct = significant.reduce((acc, l) => acc + l.percent, 0);
    const H = significant.reduce((acc, l) => {
      const p = l.percent / totalPct;
      return p > 0 ? acc - p * Math.log(p) : acc;
    }, 0);
    entropyNorm = H / Math.log(N);
  }

  // Distinct language families bonus (rewards true cross-paradigm versatility)
  const families = new Set(significant.map((l) => getLanguageFamily(l.name)));
  const countFactor = clamp(N / 5.5, 0, 1);
  const familyFactor = clamp(families.size / 3.5, 0, 1);

  const diversityValue =
    N === 0
      ? 0
      : N === 1
        ? 18
        : Math.round(clamp((entropyNorm * 0.52 + countFactor * 0.3 + familyFactor * 0.18) * 100, 0, 100));

  // Dominant family
  let dominantFamily: LanguageFamily = 'Polyglot';
  if (significant.length > 0) {
    const familyShares = new Map<LanguageFamily, number>();
    for (const slice of significant) {
      const fam = getLanguageFamily(slice.name);
      familyShares.set(fam, (familyShares.get(fam) ?? 0) + slice.percent);
    }
    const sortedFamilies = Array.from(familyShares.entries()).sort((a, b) => b[1] - a[1]);
    if (sortedFamilies.length > 0) {
      dominantFamily =
        sortedFamilies[0][1] < 38 && sortedFamilies.length >= 3
          ? 'Polyglot'
          : sortedFamilies[0][0];
    }
  }

  const percentile = estimatePercentile(diversityValue, popStats.percentileCurves.diversity);
  const topLang = languages[0];

  return {
    languages,
    allLanguages,
    dominantFamily,
    diversityBreakdown: {
      value: diversityValue,
      percentile,
      grade: scoreToGrade(diversityValue),
      inputs: {
        coreLanguagesCount: N,
        distinctFamilies: families.size,
        shannonEntropy: round1(entropyNorm),
        dominantLanguage: topLang ? `${topLang.name} (${topLang.percent}%)` : 'None',
      },
      explanation:
        N === 0
          ? ['No public language bytes detected yet. Push code to a public repository to sequence your Language Genome.']
          : [
              `Analyzed ${sourceRepos.length} repositories weighted with a 2-year recency half-life.`,
              `Detected ${N} significant core language${N === 1 ? '' : 's'} spanning ${families.size} ecosystem famil${families.size === 1 ? 'y' : 'ies'} (Shannon balance: ${Math.round(entropyNorm * 100)}%).`,
              topLang
                ? `Primary language is ${topLang.name} (${topLang.percent}%), placing your dominant family in ${dominantFamily}.`
                : 'Balanced multi-language profile.',
            ],
    },
  };
}
