import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { dbStore, getDbMode } from '../db/store.js';
import {
  adminRateLimiter,
  requireAdmin,
  requireAuth,
  sanitizePlainText,
  validateGithubUsername,
  type AuthenticatedRequest,
} from '../middleware/security.js';
import { getOrSequenceDeveloper } from '../services/analyzerJobs.js';
import { CrawlerError } from '../services/githubCrawler.js';

export const adminRouter = Router();

// Every admin endpoint requires valid JWT + admin role + live DB role verification + rate limiting
adminRouter.use(adminRateLimiter, requireAuth, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.auth) {
      res.status(401).json({ ok: false, code: 'UNAUTHENTICATED', message: 'Authentication required.' });
      return;
    }
    const dbUser = await dbStore.findUserById(req.auth.sub);
    if (!dbUser || dbUser.role !== 'admin') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        message: 'Admin privileges could not be verified.',
      });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
});

const visibilitySchema = z.object({
  hidden: z.boolean(),
});

const addUniversitySchema = z.object({
  name: z.string().min(3).max(90),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, or hyphens only.'),
  domain: z
    .string()
    .min(3)
    .max(80)
    .regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Enter a valid university domain (e.g., umw.edu.pk).'),
  city: z.string().min(2).max(60),
  country: z.string().min(2).max(60),
  featured: z.boolean().optional(),
});

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [developers, users, universities, battles, popStats] = await Promise.all([
      dbStore.listDevelopers(100),
      dbStore.listUsers(100),
      dbStore.listUniversities(),
      dbStore.listRecentBattles(20),
      dbStore.getPopulationStats(),
    ]);

    res.json({
      ok: true,
      telemetry: {
        dbMode: getDbMode(),
        githubApi: env.githubToken ? 'graphql+rest' : 'public-rest',
        oauthEnabled: Boolean(env.githubOAuth),
        aiCoachEnabled: Boolean(env.geminiApiKey),
        totalDevelopers: developers.length,
        hiddenDevelopers: developers.filter((d) => d.hidden).length,
        totalUsers: users.length,
        totalUniversities: universities.length,
        totalBattles: battles.length,
        populationObservations: popStats.totalProfiles,
      },
      developers: developers.map((d) => ({
        username: d.username,
        displayName: d.displayName,
        universityName: d.universityName,
        universitySlug: d.universitySlug,
        devScore: d.devScore,
        rarityTier: d.rarityTier,
        primaryLanguage: d.primaryLanguage,
        source: d.source,
        hidden: Boolean(d.hidden),
        analyzedAt:
          d.analyzedAt instanceof Date ? d.analyzedAt.toISOString() : String(d.analyzedAt),
      })),
      users,
      universities,
      recentBattles: battles.map((b) => ({
        challengerA: b.challengerA,
        challengerB: b.challengerB,
        scoreA: b.scoreA,
        scoreB: b.scoreB,
        winner: b.winner,
        compatibilityScore: b.compatibilityScore,
        createdAt:
          b.createdAt instanceof Date ? b.createdAt.toISOString() : String(b.createdAt),
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/developers/:username/visibility', async (req, res, next) => {
  try {
    const gh = validateGithubUsername(req.params.username);
    if (!gh.valid) {
      res.status(400).json({ ok: false, code: 'INVALID_USERNAME', message: gh.error });
      return;
    }
    const parsed = visibilitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, code: 'INVALID_INPUT', message: 'Expected boolean hidden flag.' });
      return;
    }

    const updated = await dbStore.setDeveloperVisibility(gh.cleaned, parsed.data.hidden);
    if (!updated) {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Sequenced developer not found.' });
      return;
    }

    res.json({
      ok: true,
      username: updated.username,
      hidden: Boolean(updated.hidden),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/developers/:username', async (req, res, next) => {
  try {
    const gh = validateGithubUsername(req.params.username);
    if (!gh.valid) {
      res.status(400).json({ ok: false, code: 'INVALID_USERNAME', message: gh.error });
      return;
    }
    const deleted = await dbStore.deleteDeveloper(gh.cleaned);
    if (!deleted) {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Sequenced developer not found.' });
      return;
    }
    res.json({ ok: true, deleted: gh.cleaned });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/reanalyze/:username', async (req, res, next) => {
  try {
    const gh = validateGithubUsername(req.params.username);
    if (!gh.valid) {
      res.status(400).json({ ok: false, code: 'INVALID_USERNAME', message: gh.error });
      return;
    }
    const { bundle } = await getOrSequenceDeveloper(gh.cleaned, {
      forceRefresh: true,
      includeCoaching: true,
    });
    res.json({
      ok: true,
      username: bundle.username,
      devScore: bundle.profile.devScore,
      analyzedAt: bundle.analyzedAt,
    });
  } catch (err) {
    if (err instanceof CrawlerError) {
      res.status(err.status).json({
        ok: false,
        code: err.code,
        message: err.message,
      });
      return;
    }
    next(err);
  }
});

adminRouter.post('/universities', async (req, res, next) => {
  try {
    const parsed = addUniversitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        message: parsed.error.issues[0]?.message ?? 'Invalid university details.',
      });
      return;
    }

    const created = await dbStore.addUniversity({
      name: sanitizePlainText(parsed.data.name, 90),
      slug: parsed.data.slug.trim().toLowerCase(),
      domain: parsed.data.domain.trim().toLowerCase(),
      city: sanitizePlainText(parsed.data.city, 60),
      country: sanitizePlainText(parsed.data.country, 60),
      featured: Boolean(parsed.data.featured),
    });

    res.status(201).json({ ok: true, university: created });
  } catch (err) {
    next(err);
  }
});
