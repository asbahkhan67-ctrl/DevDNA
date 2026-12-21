import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  DEFAULT_POPULATION_STATS,
  type PopulationStatsSnapshot,
} from '@devdna/shared';
import { env } from '../config/env.js';
import {
  BattleRecordModel,
  DeveloperModel,
  PopulationStatsModel,
  SnapshotModel,
  UniversityModel,
  UserAccountModel,
  type BattleRecordDocument,
  type DeveloperDocument,
  type UniversityDocument,
  type UserAccountDocument,
} from '../models/index.js';

export interface PublicAuthUser {
  id: string;
  fullName: string;
  email: string;
  githubUsername: string;
  universitySlug: string;
  universityName: string;
  githubVerified: boolean;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface StoredUserRecord extends UserAccountDocument {
  id: string;
}

export const DEFAULT_UNIVERSITIES: UniversityDocument[] = [
  {
    slug: 'university-of-mianwali',
    name: 'University of Mianwali',
    domain: 'umw.edu.pk',
    country: 'Pakistan',
    city: 'Mianwali',
    featured: true,
  },
  {
    slug: 'nust-islamabad',
    name: 'NUST — National University of Sciences & Technology',
    domain: 'nust.edu.pk',
    country: 'Pakistan',
    city: 'Islamabad',
    featured: false,
  },
  {
    slug: 'fast-nuces',
    name: 'FAST — National University of Computer & Emerging Sciences',
    domain: 'nu.edu.pk',
    country: 'Pakistan',
    city: 'Islamabad / Lahore / Karachi',
    featured: false,
  },
  {
    slug: 'lums-lahore',
    name: 'LUMS — Lahore University of Management Sciences',
    domain: 'lums.edu.pk',
    country: 'Pakistan',
    city: 'Lahore',
    featured: false,
  },
  {
    slug: 'comsats-university',
    name: 'COMSATS University Islamabad',
    domain: 'comsats.edu.pk',
    country: 'Pakistan',
    city: 'Islamabad',
    featured: false,
  },
  {
    slug: 'uet-lahore',
    name: 'UET — University of Engineering & Technology',
    domain: 'uet.edu.pk',
    country: 'Pakistan',
    city: 'Lahore',
    featured: false,
  },
  {
    slug: 'pucit-punjab-university',
    name: 'PUCIT — University of the Punjab',
    domain: 'pucit.edu.pk',
    country: 'Pakistan',
    city: 'Lahore',
    featured: false,
  },
  {
    slug: 'giki-topi',
    name: 'GIKI — Ghulam Ishaq Khan Institute',
    domain: 'giki.edu.pk',
    country: 'Pakistan',
    city: 'Topi',
    featured: false,
  },
  {
    slug: 'mit',
    name: 'Massachusetts Institute of Technology (MIT)',
    domain: 'mit.edu',
    country: 'United States',
    city: 'Cambridge',
    featured: false,
  },
  {
    slug: 'stanford-university',
    name: 'Stanford University',
    domain: 'stanford.edu',
    country: 'United States',
    city: 'Stanford',
    featured: false,
  },
  {
    slug: 'independent-developer',
    name: 'Independent / Self-Taught Developer',
    domain: 'github.com',
    country: 'Global',
    city: 'Remote',
    featured: false,
  },
];

// Bounded in-memory stores when running locally without MONGODB_URI
const MAX_MEM_DEVS = 200;
const MAX_MEM_USERS = 200;
const MAX_MEM_BATTLES = 200;

const memDevelopers = new Map<string, DeveloperDocument>();
const memUsersByEmail = new Map<string, StoredUserRecord>();
const memUsersById = new Map<string, StoredUserRecord>();
const memUniversities = new Map<string, UniversityDocument>(
  DEFAULT_UNIVERSITIES.map((u) => [u.slug, { ...u }]),
);
const memBattles: BattleRecordDocument[] = [];
let memPopStats: PopulationStatsSnapshot = structuredClone(DEFAULT_POPULATION_STATS);
let mongoConnected = false;

export function toPublicUser(u: StoredUserRecord): PublicAuthUser {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.emailLower,
    githubUsername: u.githubUsername,
    universitySlug: u.universitySlug,
    universityName: u.universityName,
    githubVerified: u.githubVerified,
    role: u.role,
    createdAt: u.createdAt.toISOString(),
  };
}

export async function initDatabase(): Promise<'mongodb' | 'memory'> {
  if (!env.mongoUri) {
    console.log(
      '[DevDNA DB] MONGODB_URI not configured — running in bounded in-memory mode (set MONGODB_URI in .env to persist to MongoDB Atlas).',
    );
    mongoConnected = false;
    return 'memory';
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 6000,
    });
    mongoConnected = true;
    console.log('[DevDNA DB] Connected to MongoDB.');

    // Seed universities idempotently
    for (const uni of DEFAULT_UNIVERSITIES) {
      await UniversityModel.updateOne(
        { slug: uni.slug },
        { $setOnInsert: uni },
        { upsert: true },
      );
    }

    // Ensure singleton population stats document exists
    await PopulationStatsModel.updateOne(
      { key: 'global' },
      { $setOnInsert: { key: 'global', snapshot: DEFAULT_POPULATION_STATS } },
      { upsert: true },
    );

    return 'mongodb';
  } catch (err) {
    mongoConnected = false;
    console.warn(
      '[DevDNA DB] Could not connect to MongoDB — falling back to in-memory store:',
      err instanceof Error ? err.message : 'connection error',
    );
    return 'memory';
  }
}

export async function closeDatabase(): Promise<void> {
  if (mongoConnected) {
    await mongoose.disconnect();
    mongoConnected = false;
  }
}

export function getDbMode(): 'mongodb' | 'memory' {
  return mongoConnected ? 'mongodb' : 'memory';
}

export const dbStore = {
  async listUniversities(): Promise<UniversityDocument[]> {
    if (mongoConnected) {
      const docs = await UniversityModel.find().lean<UniversityDocument[]>();
      return docs.length > 0 ? docs : Array.from(memUniversities.values());
    }
    return Array.from(memUniversities.values());
  },

  async findUniversity(slug: string): Promise<UniversityDocument | null> {
    const clean = slug.trim().toLowerCase();
    if (mongoConnected) {
      const doc = await UniversityModel.findOne({ slug: clean }).lean<UniversityDocument | null>();
      if (doc) return doc;
    }
    return memUniversities.get(clean) ?? null;
  },

  async getPopulationStats(): Promise<PopulationStatsSnapshot> {
    if (mongoConnected) {
      const doc = await PopulationStatsModel.findOne({ key: 'global' }).lean<{
        snapshot: PopulationStatsSnapshot;
      } | null>();
      if (doc?.snapshot) return doc.snapshot;
    }
    return memPopStats;
  },

  async recordGenotypeObservation(genotype: string): Promise<void> {
    if (mongoConnected) {
      const doc = await PopulationStatsModel.findOne({ key: 'global' });
      if (doc) {
        const snap = doc.snapshot as PopulationStatsSnapshot;
        snap.totalProfiles = (snap.totalProfiles ?? 0) + 1;
        snap.genotypeCounts[genotype] = (snap.genotypeCounts[genotype] ?? 0) + 1;
        doc.markModified('snapshot');
        await doc.save();
        return;
      }
    }
    memPopStats.totalProfiles += 1;
    memPopStats.genotypeCounts[genotype] = (memPopStats.genotypeCounts[genotype] ?? 0) + 1;
  },

  async getDeveloper(username: string): Promise<DeveloperDocument | null> {
    const key = username.trim().toLowerCase();
    if (mongoConnected) {
      return DeveloperModel.findOne({ usernameLower: key }).lean<DeveloperDocument | null>();
    }
    return memDevelopers.get(key) ?? null;
  },

  async upsertDeveloper(doc: DeveloperDocument): Promise<DeveloperDocument> {
    const key = doc.usernameLower.toLowerCase();
    if (mongoConnected) {
      await DeveloperModel.updateOne(
        { usernameLower: key },
        { $set: doc },
        { upsert: true },
      );
      await SnapshotModel.create({
        usernameLower: key,
        capturedAt: doc.analyzedAt,
        devScore: doc.devScore,
        rarityTier: doc.rarityTier,
        primaryLanguage: doc.primaryLanguage,
        geneScores: doc.profile.geneScores,
      });
      return doc;
    }

    if (memDevelopers.size >= MAX_MEM_DEVS && !memDevelopers.has(key)) {
      const oldest = memDevelopers.keys().next().value;
      if (oldest) memDevelopers.delete(oldest);
    }
    memDevelopers.set(key, doc);
    return doc;
  },

  async listDevelopers(limit = 100): Promise<DeveloperDocument[]> {
    const safeLimit = Math.min(200, Math.max(1, limit));
    if (mongoConnected) {
      return DeveloperModel.find()
        .sort({ devScore: -1, streak: -1 })
        .limit(safeLimit)
        .lean<DeveloperDocument[]>();
    }
    return Array.from(memDevelopers.values())
      .sort((a, b) => b.devScore - a.devScore || b.streak - a.streak)
      .slice(0, safeLimit);
  },

  async findUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const key = email.trim().toLowerCase();
    if (mongoConnected) {
      const doc = await UserAccountModel.findOne({ emailLower: key }).lean<
        (UserAccountDocument & { _id: mongoose.Types.ObjectId }) | null
      >();
      if (!doc) return null;
      return { ...doc, id: String(doc._id) };
    }
    return memUsersByEmail.get(key) ?? null;
  },

  async findUserById(id: string): Promise<StoredUserRecord | null> {
    if (mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserAccountModel.findById(id).lean<
        (UserAccountDocument & { _id: mongoose.Types.ObjectId }) | null
      >();
      if (!doc) return null;
      return { ...doc, id: String(doc._id) };
    }
    return memUsersById.get(id) ?? null;
  },

  async findUserByGithubUsername(username: string): Promise<StoredUserRecord | null> {
    const lower = username.trim().toLowerCase();
    if (mongoConnected) {
      const doc = await UserAccountModel.findOne({
        githubUsername: { $regex: `^${lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      }).lean<(UserAccountDocument & { _id: mongoose.Types.ObjectId }) | null>();
      if (!doc) return null;
      return { ...doc, id: String(doc._id) };
    }
    for (const u of memUsersById.values()) {
      if (u.githubUsername.toLowerCase() === lower) return u;
    }
    return null;
  },

  async createUser(input: Omit<UserAccountDocument, 'createdAt'>): Promise<StoredUserRecord> {
    if (mongoConnected) {
      const created = await UserAccountModel.create({
        ...input,
        createdAt: new Date(),
      });
      return {
        id: String(created._id),
        fullName: created.fullName,
        emailLower: created.emailLower,
        passwordHash: created.passwordHash,
        githubUsername: created.githubUsername,
        universitySlug: created.universitySlug,
        universityName: created.universityName,
        githubVerified: created.githubVerified,
        role: created.role,
        createdAt: created.createdAt,
      };
    }

    if (memUsersById.size >= MAX_MEM_USERS) {
      const oldestId = memUsersById.keys().next().value;
      if (oldestId) {
        const old = memUsersById.get(oldestId);
        memUsersById.delete(oldestId);
        if (old) memUsersByEmail.delete(old.emailLower);
      }
    }

    const record: StoredUserRecord = {
      ...input,
      id: `usr_${crypto.randomBytes(10).toString('hex')}`,
      createdAt: new Date(),
    };
    memUsersByEmail.set(record.emailLower, record);
    memUsersById.set(record.id, record);
    return record;
  },

  async markGithubVerified(userId: string, githubUsername: string): Promise<StoredUserRecord | null> {
    if (mongoConnected) {
      if (!mongoose.Types.ObjectId.isValid(userId)) return null;
      const updated = await UserAccountModel.findByIdAndUpdate(
        userId,
        { $set: { githubUsername, githubVerified: true } },
        { new: true },
      ).lean<(UserAccountDocument & { _id: mongoose.Types.ObjectId }) | null>();
      return updated ? { ...updated, id: String(updated._id) } : null;
    }
    const existing = memUsersById.get(userId);
    if (!existing) return null;
    existing.githubUsername = githubUsername;
    existing.githubVerified = true;
    return existing;
  },

  async saveBattle(record: BattleRecordDocument): Promise<void> {
    if (mongoConnected) {
      await BattleRecordModel.create(record);
      return;
    }
    if (memBattles.length >= MAX_MEM_BATTLES) memBattles.shift();
    memBattles.push(record);
  },

  /* ========================================================================
     Admin Moderation & Telemetry Store Operations
     ======================================================================== */

  async setDeveloperVisibility(
    username: string,
    hidden: boolean,
  ): Promise<DeveloperDocument | null> {
    const key = username.trim().toLowerCase();
    if (mongoConnected) {
      return DeveloperModel.findOneAndUpdate(
        { usernameLower: key },
        { $set: { hidden } },
        { new: true },
      ).lean<DeveloperDocument | null>();
    }
    const existing = memDevelopers.get(key);
    if (!existing) return null;
    const updated: DeveloperDocument = { ...existing, hidden };
    memDevelopers.set(key, updated);
    return updated;
  },

  async deleteDeveloper(username: string): Promise<boolean> {
    const key = username.trim().toLowerCase();
    if (mongoConnected) {
      const res = await DeveloperModel.deleteOne({ usernameLower: key });
      return (res.deletedCount ?? 0) > 0;
    }
    return memDevelopers.delete(key);
  },

  async addUniversity(uni: UniversityDocument): Promise<UniversityDocument> {
    const clean: UniversityDocument = {
      ...uni,
      slug: uni.slug.trim().toLowerCase(),
    };
    if (mongoConnected) {
      await UniversityModel.updateOne(
        { slug: clean.slug },
        { $set: clean },
        { upsert: true },
      );
      return clean;
    }
    memUniversities.set(clean.slug, clean);
    return clean;
  },

  async listUsers(limit = 100): Promise<PublicAuthUser[]> {
    const safeLimit = Math.min(200, Math.max(1, limit));
    if (mongoConnected) {
      const docs = await UserAccountModel.find()
        .sort({ createdAt: -1 })
        .limit(safeLimit)
        .lean<(UserAccountDocument & { _id: mongoose.Types.ObjectId })[]>();
      return docs.map((d) => toPublicUser({ ...d, id: String(d._id) }));
    }
    return Array.from(memUsersById.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, safeLimit)
      .map(toPublicUser);
  },

  async listRecentBattles(limit = 25): Promise<BattleRecordDocument[]> {
    const safeLimit = Math.min(100, Math.max(1, limit));
    if (mongoConnected) {
      return BattleRecordModel.find()
        .sort({ createdAt: -1 })
        .limit(safeLimit)
        .lean<BattleRecordDocument[]>();
    }
    return [...memBattles].reverse().slice(0, safeLimit);
  },
};
