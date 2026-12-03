import type { GeneScores, LanguageSlice, RarityTier, RhythmLabel } from '../types/dna.js';
import type {
  LanguageFamily,
  PopulationStatsSnapshot,
  RarityAnalysis,
} from '../types/scoring.js';
import { clamp, round1, scoreToBucket } from './math.js';

const BAYESIAN_ALPHA = 300;

const RHYTHM_CODE: Record<RhythmLabel, string> = {
  'Night Owl': 'NIGHT_OWL',
  'Early Bird': 'EARLY_BIRD',
  'Deadline Sprinter': 'SPRINTER',
  'Weekend Warrior': 'WEEKEND',
  'Streak Machine': 'STREAK',
  '9-to-5 Engineer': 'NINE_FIVE',
  'Free Spirit': 'FREE_SPIRIT',
};

function shortLangCode(lang: string | undefined): string {
  if (!lang) return 'GEN';
  const map: Record<string, string> = {
    TypeScript: 'TS',
    JavaScript: 'JS',
    Python: 'PY',
    Rust: 'RS',
    Go: 'GO',
    'C++': 'CPP',
    C: 'C',
    'C#': 'CS',
    Java: 'JV',
    Kotlin: 'KT',
    Swift: 'SW',
    Dart: 'DT',
    Ruby: 'RB',
    PHP: 'PHP',
    CUDA: 'CU',
    GLSL: 'GL',
    Zig: 'ZG',
  };
  return map[lang] ?? lang.slice(0, 2).toUpperCase();
}

export function classifyRarityTier(sharePercent: number): RarityTier {
  if (sharePercent < 0.2) return 'legendary';
  if (sharePercent < 1.0) return 'epic';
  if (sharePercent < 5.0) return 'rare';
  if (sharePercent < 15.0) return 'uncommon';
  return 'common';
}

/**
 * Computes discrete developer Genotype + Bayesian-smoothed Rarity Rating.
 * Smooths empirical frequency against independent marginal prior (alpha = 300)
 * so cold-start rarity never exaggerates everyone into "0.01% unique".
 */
export function scoreRarity(
  languages: LanguageSlice[],
  dominantFamily: LanguageFamily,
  rhythmLabel: RhythmLabel,
  genes: GeneScores,
  popStats: PopulationStatsSnapshot,
): RarityAnalysis {
  const top1 = shortLangCode(languages[0]?.name);
  const top2 = languages[1] ? `-${shortLangCode(languages[1].name)}` : '';
  const pciB = scoreToBucket(genes.pci);
  const lvsB = scoreToBucket(genes.lvs);
  const collabB = scoreToBucket(genes.collab);
  const divB = scoreToBucket(genes.diversity);

  const genotype = `${top1}${top2} | ${RHYTHM_CODE[rhythmLabel]} | PCI:${pciB} | LVS:${lvsB} | COLLAB:${collabB} | DIV:${divB}`;

  const pFamily = popStats.marginals.family[dominantFamily] ?? 0.08;
  const pRhythm = popStats.marginals.rhythm[rhythmLabel] ?? 0.12;
  const pPci = popStats.marginals.pci[pciB] ?? 0.33;
  const pLvs = popStats.marginals.lvs[lvsB] ?? 0.33;
  const pCollab = popStats.marginals.collab[collabB] ?? 0.33;
  const pDiv = popStats.marginals.diversity[divB] ?? 0.33;

  // Independent marginal product scaled lightly for real-world gene correlation
  const independentPrior = clamp(
    Math.pow(pFamily * pRhythm * pPci * pLvs * pCollab * pDiv, 0.72),
    0.0005,
    0.45,
  );

  const empiricalCount = popStats.genotypeCounts[genotype] ?? 0;
  const N = Math.max(0, popStats.totalProfiles);
  const smoothedProb = (empiricalCount + BAYESIAN_ALPHA * independentPrior) / (N + BAYESIAN_ALPHA);

  const sharePercent = clamp(round1(smoothedProb * 100 * 10) / 10, 0.05, 45);
  const oneInX = Math.max(2, Math.round(100 / sharePercent));
  const tier = classifyRarityTier(sharePercent);

  const rareFactors: string[] = [];
  if (pFamily <= 0.1) rareFactors.push(`${dominantFamily} specialization (${Math.round(pFamily * 100)}% of devs)`);
  if (pRhythm <= 0.1) rareFactors.push(`${rhythmLabel} commit rhythm (${Math.round(pRhythm * 100)}% of devs)`);
  if (pciB === 'HIGH') rareFactors.push('Top-tier Project Complexity (PCI: HIGH)');
  if (collabB === 'HIGH') rareFactors.push('Strong Open-Source Collaboration (COLLAB: HIGH)');
  if (lvsB === 'HIGH') rareFactors.push('Rapid Learning Velocity (LVS: HIGH)');
  if (divB === 'HIGH') rareFactors.push('Broad Multi-Language Diversity (DIV: HIGH)');
  if (rareFactors.length === 0) {
    rareFactors.push(`Distinctive ${dominantFamily} + ${rhythmLabel} combination`);
  }

  return {
    genotype,
    sharePercent,
    oneInX,
    tier,
    populationSize: N + BAYESIAN_ALPHA,
    rareFactors: rareFactors.slice(0, 4),
  };
}
