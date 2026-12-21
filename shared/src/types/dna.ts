export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type RhythmLabel =
  | 'Night Owl'
  | 'Early Bird'
  | 'Deadline Sprinter'
  | 'Weekend Warrior'
  | 'Streak Machine'
  | '9-to-5 Engineer'
  | 'Free Spirit';

export type RepoTier = 'practice' | 'project' | 'product';

export type CollaborationStyle =
  | 'Lone Wolf'
  | 'Team Player'
  | 'Open-Source Contributor'
  | 'Maintainer';

export type StageMode =
  | 'hero'
  | 'auth'
  | 'scanner'
  | 'sequencing'
  | 'dashboard'
  | 'battle'
  | 'ambient';

export interface GeneScores {
  pci: number;
  lvs: number;
  collab: number;
  consistency: number;
  diversity: number;
  impact: number;
}

export interface LanguageSlice {
  name: string;
  percent: number;
  color: string;
  firstSeenYear: number;
  bytes?: number;
}

export interface DnaRung {
  id: string;
  index: number;
  kind?: 'repo' | 'language-segment';
  year: number;
  normalizedY: number;
  angle: number;
  language: string;
  color: string;
  thickness: number;
  radiusScale: number;
  repoName: string;
  repoTier: RepoTier;
  pci: number;
  commits: number;
  isMutation: boolean;
  mutations: string[];
}

export interface DnaSatellite {
  id: string;
  label: string;
  anchorRungIndex: number;
  orbitRadius: number;
  orbitAngle: number;
  color: string;
  type: 'org' | 'external-pr' | 'collaborator';
}

export interface YearMarker {
  year: number;
  normalizedY: number;
  commits: number;
  mutations: string[];
  topRepo: string;
}

export interface DnaPalette {
  strandA: string;
  strandB: string;
  glow: string;
  ambient: string;
}

export interface DnaRenderData {
  seed: number;
  username: string;
  displayName: string;
  archetype: string;
  tagline: string;
  devScore: number;
  rarityTier: RarityTier;
  rarityShare: number;
  genotype: string;
  rhythmLabel: RhythmLabel;
  peakHour: number;
  collaborationStyle: CollaborationStyle;
  palette: DnaPalette;
  twistRate: number;
  starfieldDensity: number;
  genes: GeneScores;
  languages: LanguageSlice[];
  rungs: DnaRung[];
  satellites: DnaSatellite[];
  years: YearMarker[];
}
