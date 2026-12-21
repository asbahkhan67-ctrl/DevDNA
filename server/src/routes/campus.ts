import { Router } from 'express';
import { compareDnaProfiles } from '@devdna/shared';
import { dbStore } from '../db/store.js';
import { validateGithubUsername } from '../middleware/security.js';
import { getOrSequenceDeveloper } from '../services/analyzerJobs.js';
import { CrawlerError } from '../services/githubCrawler.js';

export const campusRouter = Router();

const RARITY_TITLE: Record<string, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

campusRouter.get('/universities', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const all = await dbStore.listUniversities();
    const filtered = q
      ? all.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.city.toLowerCase().includes(q) ||
            u.domain.toLowerCase().includes(q),
        )
      : all;
    res.json({ ok: true, universities: filtered });
  } catch (err) {
    next(err);
  }
});

campusRouter.get('/leaderboard', async (req, res, next) => {
  try {
    const scope =
      typeof req.query.scope === 'string' && req.query.scope.trim()
        ? req.query.scope.trim().toLowerCase()
        : 'university-of-mianwali';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const [allDevs, universities] = await Promise.all([
      dbStore.listDevelopers(150),
      dbStore.listUniversities(),
    ]);

    const uniMap = new Map(universities.map((u) => [u.slug, u]));

    const scoped = allDevs.filter((dev) => {
      if (dev.hidden) return false;
      if (scope === 'global' || scope === 'all') return true;
      const uni = uniMap.get(dev.universitySlug);
      if (scope === 'pakistan') return uni?.country === 'Pakistan';
      return dev.universitySlug === scope;
    });

    const ranked = scoped.map((dev, idx) => ({
      id: dev.usernameLower,
      rank: idx + 1,
      username: dev.username,
      name: dev.displayName,
      handle: `@${dev.username}`,
      score: dev.devScore,
      streak: dev.streak,
      moved: 0,
      university: dev.universityName,
      universitySlug: dev.universitySlug,
      archetype: dev.archetype,
      rarity: RARITY_TITLE[dev.rarityTier] ?? 'Common',
      rarityTier: dev.rarityTier,
      primaryLanguage: dev.primaryLanguage,
      devScorePercentile: dev.devScorePercentile,
      rhythmLabel: dev.rhythmLabel,
      source: dev.source,
    }));

    const rows = q
      ? ranked.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.username.toLowerCase().includes(q) ||
            r.university.toLowerCase().includes(q) ||
            r.primaryLanguage.toLowerCase().includes(q),
        )
      : ranked;

    res.json({
      ok: true,
      scope,
      total: ranked.length,
      rows,
    });
  } catch (err) {
    next(err);
  }
});

campusRouter.get('/battle/:a/:b', async (req, res, next) => {
  try {
    const checkA = validateGithubUsername(req.params.a);
    if (!checkA.valid) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_USERNAME',
        message: `Challenger A: ${checkA.error ?? 'Invalid GitHub handle.'}`,
      });
      return;
    }

    const checkB = validateGithubUsername(req.params.b);
    if (!checkB.valid) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_USERNAME',
        message: `Challenger B: ${checkB.error ?? 'Invalid GitHub handle.'}`,
      });
      return;
    }

    if (checkA.cleaned.toLowerCase() === checkB.cleaned.toLowerCase()) {
      res.status(400).json({
        ok: false,
        code: 'SELF_BATTLE',
        message: 'Choose two different GitHub handles to run a head-to-head DNA Battle.',
      });
      return;
    }

    const [resA, resB] = await Promise.all([
      getOrSequenceDeveloper(checkA.cleaned),
      getOrSequenceDeveloper(checkB.cleaned),
    ]);

    const battle = compareDnaProfiles(resA.bundle.profile, resB.bundle.profile);

    await dbStore.saveBattle({
      challengerA: resA.bundle.username.toLowerCase(),
      challengerB: resB.bundle.username.toLowerCase(),
      scoreA: battle.a.devScore,
      scoreB: battle.b.devScore,
      winner: battle.overallWinner,
      compatibilityScore: battle.compatibilityScore,
      createdAt: new Date(),
    });

    res.json({
      ok: true,
      battle,
      bundleA: resA.bundle,
      bundleB: resB.bundle,
    });
  } catch (err) {
    if (err instanceof CrawlerError) {
      res.status(err.status).json({
        ok: false,
        code: err.code,
        message: err.message,
        retryAfterSec: err.retryAfterSec,
      });
      return;
    }
    next(err);
  }
});
