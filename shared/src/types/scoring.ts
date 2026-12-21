import type {
  CollaborationStyle,
  DnaPalette,
  GeneScores,
  LanguageSlice,
  RarityTier,
  RepoTier,
  RhythmLabel,
} from './dna.js';
import type { RawProfile } from './genome.js';

export type GeneKey = keyof GeneScores;
export type GradeLetter = 'S' | 'A' | 'B' | 'C' | 'D';
export type TercileBucket = 'LOW' | 'MID' | 'HIGH';
export type LanguageFamily =
  | 'Web'
  | 'Systems'
  | 'AI/Data'
  | 'Mobile'
  | 'Backend'
  | 'Graphics'
  | 'Polyglot';

export interface GeneBreakdown {
  value: number;
  percentile: number;
  grade: GradeLetter;
  inputs: Record<string, number | string | boolean>;
  explanation: string[];
}

export interface ScoredRepo {
  name: string;
  fullName: string;
  description: string | null;
  primaryLanguage: string | null;
  languageColor: string;
  pci: number;
  tier: RepoTier;
  readmeQuality: number;
  stars: number;
  forks: number;
  commitCount: number;
  stack: string[];
  flags: {
    ci: boolean;
    tests: boolean;
    docker: boolean;
    license: boolean;
    releases: boolean;
  };
  createdAt: string;
  pushedAt: string;
}

export interface RhythmAnalysis {
  label: RhythmLabel;
  secondaryLabel: RhythmLabel | null;
  confidence: number;
  peakHour: number;
  burstiness: number;
  gini: number;
  longestStreak: number;
  activeWeeksRatio: number;
  totalCommitsAnalyzed: number;
  notEnoughData: boolean;
  /** 7 rows (Sun..Sat) x 24 cols (0..23 local hour) */
  matrix7x24: number[][];
  hourlyTotals: number[];
  weekdayTotals: number[];
}

export interface EvolutionYear {
  year: number;
  totalContributions: number;
  languagesIntroduced: string[];
  toolsIntroduced: string[];
  mutations: string[];
  topRepo: string | null;
  dominantLanguage: string | null;
}

export interface RarityAnalysis {
  genotype: string;
  sharePercent: number;
  oneInX: number;
  tier: RarityTier;
  populationSize: number;
  rareFactors: string[];
}

export interface ArchetypeResult {
  title: string;
  rhythmAdjective: string;
  familyNoun: string;
  strengthTitle: string;
  tagline: string;
  palette: DnaPalette;
}

export interface ImprovementQuest {
  id: string;
  gene: GeneKey;
  priority: 'high' | 'medium' | 'low';
  title: string;
  why: string;
  targetRepo?: string;
  steps: string[];
  estimatedEffort: string;
  expectedScoreGain: number;
}

export interface DnaProfile {
  scoringVersion: number;
  profile: RawProfile;
  devScore: number;
  devScorePercentile: number;
  genes: Record<GeneKey, GeneBreakdown>;
  geneScores: GeneScores;
  languages: LanguageSlice[];
  allLanguages: LanguageSlice[];
  dominantFamily: LanguageFamily;
  rhythm: RhythmAnalysis;
  learningVelocity: {
    newPerYear: Record<number, number>;
    totalUniqueTechs: number;
    recentTechs: string[];
  };
  complexity: {
    topRepos: ScoredRepo[];
    scoredRepos?: ScoredRepo[];
    allScoredReposCount: number;
    repoCountsByTier: Record<RepoTier, number>;
    avgReadmeQuality: number;
  };
  collaboration: {
    style: CollaborationStyle;
    externalPrsMerged: number;
    prReviewsGiven: number;
    uniqueCollaborators: number;
    externalReposCount: number;
  };
  rarity: RarityAnalysis;
  archetype: ArchetypeResult;
  evolution: EvolutionYear[];
  improvementPlan: ImprovementQuest[];
  sampled: boolean;
  computedAt: string;
}

export interface PopulationStatsSnapshot {
  totalProfiles: number;
  genotypeCounts: Record<string, number>;
  marginals: {
    family: Record<string, number>;
    rhythm: Record<string, number>;
    pci: Record<TercileBucket, number>;
    lvs: Record<TercileBucket, number>;
    collab: Record<TercileBucket, number>;
    diversity: Record<TercileBucket, number>;
  };
  /** Sorted decile thresholds (10..90th percentile values) per gene */
  percentileCurves: Record<GeneKey, number[]>;
}

export interface BattleCategoryRow {
  key: GeneKey | 'devScore';
  label: string;
  scoreA: number;
  scoreB: number;
  maxScore: number;
  winner: 'a' | 'b' | 'tie';
  delta: number;
}

export interface BattleParticipantSummary {
  username: string;
  displayName: string;
  avatarUrl: string;
  archetype: string;
  devScore: number;
  rarityTier: RarityTier;
  rarityShare: number;
  rhythmLabel: RhythmLabel;
  topLanguages: LanguageSlice[];
  genes: GeneScores;
}

export interface BattleResult {
  a: BattleParticipantSummary;
  b: BattleParticipantSummary;
  categories: BattleCategoryRow[];
  winsA: number;
  winsB: number;
  ties: number;
  overallWinner: 'a' | 'b' | 'tie';
  compatibilityScore: number;
  compatibilityLabel: string;
  synergyHighlights: string[];
}
