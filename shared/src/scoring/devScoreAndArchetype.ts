import type { DnaPalette, GeneScores, RhythmLabel } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type {
  ArchetypeResult,
  GeneBreakdown,
  GeneKey,
  LanguageFamily,
  PopulationStatsSnapshot,
} from '../types/scoring.js';
import { clamp, estimatePercentile, logScore, scoreToGrade } from './math.js';

export function scoreImpact(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot,
): GeneBreakdown {
  const nonForks = raw.repos.filter((r) => !r.isFork);
  const stars = nonForks.reduce((s, r) => s + r.stars, 0);
  const forks = nonForks.reduce((s, r) => s + r.forks, 0);
  const followers = raw.profile.followers;

  const impactSignal = stars * 1.5 + forks * 2.5 + followers * 1.2;
  const value = Math.round(clamp(logScore(impactSignal, 1200), 0, 100));
  const percentile = estimatePercentile(value, popStats.percentileCurves.impact);

  return {
    value,
    percentile,
    grade: scoreToGrade(value),
    inputs: {
      totalStars: stars,
      totalForks: forks,
      followers,
      weightedSignal: Math.round(impactSignal),
    },
    explanation: [
      `Measured public reach across ${stars} stars, ${forks} forks on original repositories, and ${followers} followers.`,
      'Logarithmic scaling prevents viral outliers from breaking the 0–100 curve while rewarding organic traction.',
    ],
  };
}

/**
 * Weighted headline Developer Score (0 - 1000).
 * DevScore = 10 * (0.25*PCI + 0.20*LVS + 0.20*Collab + 0.15*Consistency + 0.10*Diversity + 0.10*Impact)
 */
export function computeDevScore(genes: GeneScores): number {
  const composite =
    0.25 * genes.pci +
    0.2 * genes.lvs +
    0.2 * genes.collab +
    0.15 * genes.consistency +
    0.1 * genes.diversity +
    0.1 * genes.impact;
  return Math.round(clamp(composite * 10, 0, 1000));
}

const RHYTHM_ADJECTIVES: Record<RhythmLabel, string> = {
  'Night Owl': 'Nocturnal',
  'Early Bird': 'Solar',
  'Deadline Sprinter': 'Kinetic',
  'Weekend Warrior': 'Weekend',
  'Streak Machine': 'Relentless',
  '9-to-5 Engineer': 'Precision',
  'Free Spirit': 'Adaptive',
};

const FAMILY_NOUNS: Record<LanguageFamily, string> = {
  Web: 'Full-Stack',
  Systems: 'Systems',
  'AI/Data': 'Data',
  Mobile: 'Mobile',
  Backend: 'Cloud',
  Graphics: 'Spatial',
  Polyglot: 'Polyglot',
};

const STRENGTH_TITLES: Record<GeneKey, string> = {
  pci: 'Architect',
  lvs: 'Alchemist',
  collab: 'Diplomat',
  consistency: 'Vanguard',
  diversity: 'Explorer',
  impact: 'Luminary',
};

const FAMILY_PALETTES: Record<LanguageFamily, DnaPalette> = {
  Web: { strandA: '#8B5CF6', strandB: '#22D3EE', glow: '#A78BFA', ambient: '#1A103D' },
  'AI/Data': { strandA: '#22D3EE', strandB: '#34D399', glow: '#2DD4BF', ambient: '#0A252C' },
  Systems: { strandA: '#FB923C', strandB: '#FACC15', glow: '#FDBA74', ambient: '#2B1609' },
  Mobile: { strandA: '#60A5FA', strandB: '#A78BFA', glow: '#93C5FD', ambient: '#0E1C36' },
  Backend: { strandA: '#34D399', strandB: '#38BDF8', glow: '#6EE7B7', ambient: '#092422' },
  Graphics: { strandA: '#F472B6', strandB: '#8B5CF6', glow: '#F9A8D4', ambient: '#260E2B' },
  Polyglot: { strandA: '#F472B6', strandB: '#22D3EE', glow: '#C084FC', ambient: '#1E1133' },
};

export function assignDeveloperArchetype(
  rhythmLabel: RhythmLabel,
  dominantFamily: LanguageFamily,
  genes: GeneScores,
  topLanguageName?: string,
): ArchetypeResult {
  const orderedGenes = (Object.entries(genes) as [GeneKey, number][]).sort(
    (a, b) => b[1] - a[1],
  );
  const strongestGene = orderedGenes[0]?.[0] ?? 'pci';

  const rhythmAdjective = RHYTHM_ADJECTIVES[rhythmLabel];
  const familyNoun = FAMILY_NOUNS[dominantFamily];
  const strengthTitle = STRENGTH_TITLES[strongestGene];
  const title = `${rhythmAdjective} ${familyNoun} ${strengthTitle}`;

  const langHint = topLanguageName ? ` anchored in ${topLanguageName}` : '';
  const taglineByStrength: Record<GeneKey, string> = {
    pci: `Engineers deep, production-grade software${langHint} with high architectural maturity.`,
    lvs: `Rapidly mutates technical stacks${langHint}, absorbing new frameworks every cycle.`,
    collab: `Elevates engineering communities${langHint} through active pull requests and reviews.`,
    consistency: `Ships with disciplined, metronomic momentum${langHint} week after week.`,
    diversity: `Bridges multiple programming paradigms${langHint} with rare cross-stack fluency.`,
    impact: `Creates magnetic public projects${langHint} that inspire stars, forks, and followers.`,
  };

  return {
    title,
    rhythmAdjective,
    familyNoun,
    strengthTitle,
    tagline: taglineByStrength[strongestGene],
    palette: FAMILY_PALETTES[dominantFamily],
  };
}
