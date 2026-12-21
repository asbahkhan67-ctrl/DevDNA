import mongoose, { Schema } from 'mongoose';
import type {
  DnaProfile,
  DnaRenderData,
  PopulationStatsSnapshot,
  RarityTier,
  RawGenome,
} from '@devdna/shared';

export interface HeatmapPoint {
  date: string;
  value: number;
}

export interface DeveloperDocument {
  usernameLower: string;
  username: string;
  displayName: string;
  universitySlug: string;
  universityName: string;
  devScore: number;
  rarityTier: RarityTier;
  primaryLanguage: string;
  streak: number;
  archetype: string;
  rhythmLabel: string;
  devScorePercentile: number;
  source: 'live-github' | 'seed';
  hidden?: boolean;
  rawGenome: RawGenome;
  profile: DnaProfile;
  dna: DnaRenderData;
  heatmap52w: HeatmapPoint[];
  analyzedAt: Date;
  expiresAt: Date;
}

const DeveloperSchema = new Schema<DeveloperDocument>(
  {
    usernameLower: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true },
    displayName: { type: String, required: true },
    universitySlug: { type: String, default: 'independent-developer', index: true },
    universityName: { type: String, default: 'Independent / Self-Taught Developer' },
    devScore: { type: Number, required: true, index: true },
    rarityTier: { type: String, required: true },
    primaryLanguage: { type: String, default: 'TypeScript' },
    streak: { type: Number, default: 0 },
    archetype: { type: String, default: '' },
    rhythmLabel: { type: String, default: 'Free Spirit' },
    devScorePercentile: { type: Number, default: 50 },
    source: { type: String, enum: ['live-github', 'seed'], default: 'live-github' },
    hidden: { type: Boolean, default: false, index: true },
    rawGenome: { type: Schema.Types.Mixed, required: true },
    profile: { type: Schema.Types.Mixed, required: true },
    dna: { type: Schema.Types.Mixed, required: true },
    heatmap52w: { type: Schema.Types.Mixed, default: [] },
    analyzedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

export interface SnapshotDocument {
  usernameLower: string;
  capturedAt: Date;
  devScore: number;
  rarityTier: RarityTier;
  primaryLanguage: string;
  geneScores: Record<string, number>;
}

const SnapshotSchema = new Schema<SnapshotDocument>(
  {
    usernameLower: { type: String, required: true, index: true },
    capturedAt: { type: Date, default: Date.now, index: true },
    devScore: { type: Number, required: true },
    rarityTier: { type: String, required: true },
    primaryLanguage: { type: String, required: true },
    geneScores: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

export interface UserAccountDocument {
  fullName: string;
  emailLower: string;
  passwordHash: string;
  githubUsername: string;
  universitySlug: string;
  universityName: string;
  githubVerified: boolean;
  role: 'user' | 'admin';
  createdAt: Date;
}

const UserAccountSchema = new Schema<UserAccountDocument>(
  {
    fullName: { type: String, required: true },
    emailLower: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    githubUsername: { type: String, required: true, index: true },
    universitySlug: { type: String, required: true, index: true },
    universityName: { type: String, required: true },
    githubVerified: { type: Boolean, default: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export interface UniversityDocument {
  slug: string;
  name: string;
  domain: string;
  country: string;
  city: string;
  featured: boolean;
}

const UniversitySchema = new Schema<UniversityDocument>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    domain: { type: String, required: true },
    country: { type: String, required: true },
    city: { type: String, required: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export interface BattleRecordDocument {
  challengerA: string;
  challengerB: string;
  scoreA: number;
  scoreB: number;
  winner: 'a' | 'b' | 'tie';
  compatibilityScore: number;
  createdAt: Date;
}

const BattleRecordSchema = new Schema<BattleRecordDocument>(
  {
    challengerA: { type: String, required: true, index: true },
    challengerB: { type: String, required: true, index: true },
    scoreA: { type: Number, required: true },
    scoreB: { type: Number, required: true },
    winner: { type: String, enum: ['a', 'b', 'tie'], required: true },
    compatibilityScore: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export interface PopulationStatsDocument {
  key: string;
  snapshot: PopulationStatsSnapshot;
}

const PopulationStatsSchema = new Schema<PopulationStatsDocument>(
  {
    key: { type: String, required: true, unique: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

export const DeveloperModel =
  mongoose.models.Developer || mongoose.model<DeveloperDocument>('Developer', DeveloperSchema);

export const SnapshotModel =
  mongoose.models.Snapshot || mongoose.model<SnapshotDocument>('Snapshot', SnapshotSchema);

export const UserAccountModel =
  mongoose.models.UserAccount ||
  mongoose.model<UserAccountDocument>('UserAccount', UserAccountSchema);

export const UniversityModel =
  mongoose.models.University ||
  mongoose.model<UniversityDocument>('University', UniversitySchema);

export const BattleRecordModel =
  mongoose.models.BattleRecord ||
  mongoose.model<BattleRecordDocument>('BattleRecord', BattleRecordSchema);

export const PopulationStatsModel =
  mongoose.models.PopulationStats ||
  mongoose.model<PopulationStatsDocument>('PopulationStats', PopulationStatsSchema);
