import { Router } from 'express';
import { validateGithubUsername } from '../middleware/security.js';
import { getOrSequenceDeveloper } from '../services/analyzerJobs.js';
import {
  renderDeveloperBadgeSvg,
  renderFallbackBadgeSvg,
  type ServerBadgeTheme,
} from '../services/badgeSvg.js';
import { CrawlerError } from '../services/githubCrawler.js';

export const profilesRouter = Router();

profilesRouter.get('/profile/:username', async (req, res, next) => {
  try {
    const rawUsername = req.params.username;
    const forceRefresh = req.query.force === '1' || req.query.force === 'true';

    const { bundle, cached } = await getOrSequenceDeveloper(rawUsername, {
      forceRefresh,
      includeCoaching: true,
    });

    res.json({
      ok: true,
      cached,
      bundle,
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

profilesRouter.get('/badge/:handle', async (req, res) => {
  const rawParam = req.params.handle.replace(/\.svg$/i, '');
  const themeParam = req.query.theme === 'gold' ? 'gold' : 'sapphire';
  const theme: ServerBadgeTheme = themeParam;

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=1800');

  const check = validateGithubUsername(rawParam);
  if (!check.valid) {
    res.status(400).send(renderFallbackBadgeSvg('invalid-handle', 'Invalid GitHub handle format'));
    return;
  }

  try {
    const { bundle } = await getOrSequenceDeveloper(check.cleaned, {
      forceRefresh: false,
      includeCoaching: false,
    });
    res.status(200).send(renderDeveloperBadgeSvg(bundle, theme));
  } catch (err) {
    const message =
      err instanceof CrawlerError
        ? err.message
        : 'Profile temporarily unavailable — retry shortly';
    const status = err instanceof CrawlerError ? err.status : 503;
    res.status(status).send(renderFallbackBadgeSvg(check.cleaned, message));
  }
});
