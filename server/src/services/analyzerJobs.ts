import crypto from 'node:crypto';
import type { Response } from 'express';
import {
  encodeDnaRenderData,
  scoreRawGenome,
  type GeneScores,
} from '@devdna/shared';
import { dbStore } from '../db/store.js';
import type { DeveloperDocument, HeatmapPoint } from '../models/index.js';
import { validateGithubUsername } from '../middleware/security.js';
import { generateCoachingNarrative } from './aiCoach.js';
import { CrawlerError, crawlGitHubProfile } from './githubCrawler.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const JOB_TTL_MS = 5 * 60 * 1000;
const MAX_JOBS = 100;

export const UNIVERSITY_BENCHMARK_GENES: GeneScores = {
  pci: 58,
  lvs: 62,
  collab: 44,
  consistency: 56,
  diversity: 60,
  impact: 42,
};

export interface FullDeveloperApiBundle {
  username: string;
  profile: DeveloperDocument['profile'];
  dna: DeveloperDocument['dna'];
  heatmap52w: HeatmapPoint[];
  universityAvgGenes: GeneScores;
  universityName: string;
  universitySlug: string;
  source: 'live-github' | 'seed';
  analyzedAt: string;
  coachingNarrative?: string;
}

export function developerDocToBundle(
  doc: DeveloperDocument,
  coachingNarrative?: string,
): FullDeveloperApiBundle {
  return {
    username: doc.username,
    profile: doc.profile,
    dna: doc.dna,
    heatmap52w: doc.heatmap52w,
    universityAvgGenes: UNIVERSITY_BENCHMARK_GENES,
    universityName: doc.universityName,
    universitySlug: doc.universitySlug,
    source: doc.source,
    analyzedAt:
      doc.analyzedAt instanceof Date
        ? doc.analyzedAt.toISOString()
        : String(doc.analyzedAt),
    coachingNarrative,
  };
}

export interface SseProgressEvent {
  type: 'progress';
  stageIndex: number;
  detail: string;
}

export interface SseCompleteEvent {
  type: 'complete';
  username: string;
  bundle: FullDeveloperApiBundle;
}

export interface SseErrorEvent {
  type: 'error';
  code: string;
  message: string;
  retryAfterSec?: number;
}

export type SseEvent = SseProgressEvent | SseCompleteEvent | SseErrorEvent;

interface SequencingJob {
  id: string;
  username: string;
  usernameLower: string;
  status: 'running' | 'complete' | 'error';
  events: SseEvent[];
  listeners: Set<Response>;
  createdAt: number;
}

const jobs = new Map<string, SequencingJob>();
const activeByUsername = new Map<string, string>();

function sweepOldJobs(): void {
  const now = Date.now();
  for (const [id, job] of jobs.entries()) {
    if (job.status !== 'running' && now - job.createdAt > JOB_TTL_MS) {
      jobs.delete(id);
    }
  }
  while (jobs.size > MAX_JOBS) {
    const oldestKey = jobs.keys().next().value;
    if (!oldestKey) break;
    const old = jobs.get(oldestKey);
    if (old && old.status === 'running') break;
    jobs.delete(oldestKey);
  }
}

function writeSseEvent(res: Response, ev: SseEvent): void {
  if (res.writableEnded) return;
  res.write(`event: ${ev.type}\n`);
  res.write(`data: ${JSON.stringify(ev)}\n\n`);
}

function broadcast(job: SequencingJob, ev: SseEvent): void {
  job.events.push(ev);
  for (const res of job.listeners) {
    writeSseEvent(res, ev);
    if (ev.type === 'complete' || ev.type === 'error') {
      res.end();
    }
  }
  if (ev.type === 'complete' || ev.type === 'error') {
    job.listeners.clear();
  }
}

async function resolveUniversityForHandle(
  username: string,
  companyHint: string | null,
): Promise<{ slug: string; name: string }> {
  const account = await dbStore.findUserByGithubUsername(username);
  if (account) {
    return { slug: account.universitySlug, name: account.universityName };
  }
  if (companyHint && /mianwali/i.test(companyHint)) {
    return { slug: 'university-of-mianwali', name: 'University of Mianwali' };
  }
  if (username.toLowerCase() === 'asbahkhan67-ctrl') {
    return { slug: 'university-of-mianwali', name: 'University of Mianwali' };
  }
  return {
    slug: 'independent-developer',
    name: companyHint?.trim() || 'Independent / Self-Taught Developer',
  };
}

/**
 * Core sequencing pipeline: cache check -> live GitHub crawl -> real `@devdna/shared`
 * scoring & 3D encoding -> DB persistence + population stats update.
 */
export async function getOrSequenceDeveloper(
  rawUsername: string,
  options: {
    forceRefresh?: boolean;
    onProgress?: (stageIndex: number, detail: string) => void;
    includeCoaching?: boolean;
  } = {},
): Promise<{ doc: DeveloperDocument; bundle: FullDeveloperApiBundle; cached: boolean }> {
  const check = validateGithubUsername(rawUsername);
  if (!check.valid) {
    throw new CrawlerError(
      'INVALID_USERNAME',
      check.error ?? 'Invalid GitHub username.',
      400,
    );
  }

  const cleanHandle = check.cleaned;
  const now = Date.now();
  const existing = await dbStore.getDeveloper(cleanHandle);

  if (
    existing &&
    !options.forceRefresh &&
    new Date(existing.expiresAt).getTime() > now
  ) {
    options.onProgress?.(0, `Verified cached genome for @${existing.username}...`);
    options.onProgress?.(3, `Loaded ${existing.dna.rungs.length} scored repository genes from cache...`);
    options.onProgress?.(6, `3D DNA model ready (${existing.devScore}/1000).`);
    const coaching = options.includeCoaching
      ? await generateCoachingNarrative(existing.profile)
      : undefined;
    return { doc: existing, bundle: developerDocToBundle(existing, coaching), cached: true };
  }

  const crawled = await crawlGitHubProfile(cleanHandle, options.onProgress);

  options.onProgress?.(5, 'Running deterministic 6-gene scientific scoring & Bayesian rarity...');
  const popStats = await dbStore.getPopulationStats();
  const profile = scoreRawGenome(crawled.rawGenome, popStats);
  const dna = encodeDnaRenderData(profile);

  options.onProgress?.(
    6,
    `Synthesized 3D double-helix (${profile.devScore}/1000 · ${profile.archetype.title})...`,
  );

  const uni = await resolveUniversityForHandle(
    crawled.rawGenome.profile.login,
    crawled.rawGenome.profile.company,
  );

  const analyzedAt = new Date();
  const expiresAt = new Date(analyzedAt.getTime() + CACHE_TTL_MS);

  const doc: DeveloperDocument = {
    usernameLower: crawled.rawGenome.profile.login.toLowerCase(),
    username: crawled.rawGenome.profile.login,
    displayName: crawled.rawGenome.profile.name || crawled.rawGenome.profile.login,
    universitySlug: uni.slug,
    universityName: uni.name,
    devScore: profile.devScore,
    rarityTier: profile.rarity.tier,
    primaryLanguage: profile.languages[0]?.name ?? 'TypeScript',
    streak: Math.max(1, profile.rhythm.longestStreak),
    archetype: profile.archetype.title,
    rhythmLabel: profile.rhythm.label,
    devScorePercentile: profile.devScorePercentile,
    source: 'live-github',
    rawGenome: crawled.rawGenome,
    profile,
    dna,
    heatmap52w: crawled.heatmap52w,
    analyzedAt,
    expiresAt,
  };

  await dbStore.upsertDeveloper(doc);
  await dbStore.recordGenotypeObservation(profile.rarity.genotype);

  const coaching = options.includeCoaching
    ? await generateCoachingNarrative(profile)
    : undefined;

  return { doc, bundle: developerDocToBundle(doc, coaching), cached: false };
}

export async function startSequencingJob(
  rawUsername: string,
  forceRefresh = false,
): Promise<{ jobId: string; username: string; cached: boolean }> {
  const check = validateGithubUsername(rawUsername);
  if (!check.valid) {
    throw new CrawlerError(
      'INVALID_USERNAME',
      check.error ?? 'Invalid GitHub username.',
      400,
    );
  }

  sweepOldJobs();

  const clean = check.cleaned;
  const lower = clean.toLowerCase();

  // Deduplicate concurrent scans for the same handle
  const existingJobId = activeByUsername.get(lower);
  if (existingJobId && jobs.has(existingJobId)) {
    return { jobId: existingJobId, username: clean, cached: false };
  }

  const cachedDoc = !forceRefresh ? await dbStore.getDeveloper(clean) : null;
  const isCached = Boolean(cachedDoc && new Date(cachedDoc.expiresAt).getTime() > Date.now());

  const id = crypto.randomBytes(12).toString('hex');
  const job: SequencingJob = {
    id,
    username: clean,
    usernameLower: lower,
    status: 'running',
    events: [],
    listeners: new Set(),
    createdAt: Date.now(),
  };

  jobs.set(id, job);
  activeByUsername.set(lower, id);

  // Execute asynchronously so POST /api/analyze returns immediately with jobId
  void (async () => {
    try {
      const result = await getOrSequenceDeveloper(clean, {
        forceRefresh,
        includeCoaching: true,
        onProgress: (stageIndex, detail) => {
          broadcast(job, { type: 'progress', stageIndex, detail });
        },
      });
      job.status = 'complete';
      broadcast(job, {
        type: 'complete',
        username: result.bundle.username,
        bundle: result.bundle,
      });
    } catch (err) {
      job.status = 'error';
      if (err instanceof CrawlerError) {
        broadcast(job, {
          type: 'error',
          code: err.code,
          message: err.message,
          retryAfterSec: err.retryAfterSec,
        });
      } else {
        broadcast(job, {
          type: 'error',
          code: 'UPSTREAM_ERROR',
          message: 'Unable to sequence GitHub profile right now. Please try again.',
        });
      }
    } finally {
      activeByUsername.delete(lower);
    }
  })();

  return { jobId: id, username: clean, cached: isCached };
}

export function attachSseStream(jobId: string, res: Response): boolean {
  if (!/^[a-f0-9]{24}$/.test(jobId)) return false;
  const job = jobs.get(jobId);
  if (!job) return false;

  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  // Replay any events emitted before EventSource connected
  for (const ev of job.events) {
    writeSseEvent(res, ev);
  }

  if (job.status !== 'running') {
    res.end();
    return true;
  }

  job.listeners.add(res);

  const heartbeat = setInterval(() => {
    if (!res.writableEnded) {
      res.write(': keepalive\n\n');
    }
  }, 15_000);

  res.on('close', () => {
    clearInterval(heartbeat);
    job.listeners.delete(res);
  });

  return true;
}
