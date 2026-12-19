import { Router } from 'express';
import { z } from 'zod';
import { analyzeRateLimiter } from '../middleware/security.js';
import { attachSseStream, startSequencingJob } from '../services/analyzerJobs.js';
import { CrawlerError } from '../services/githubCrawler.js';

export const analyzeRouter = Router();

const analyzeBodySchema = z.object({
  username: z.string().min(1).max(60),
  force: z.boolean().optional(),
});

analyzeRouter.post('/', analyzeRateLimiter, async (req, res, next) => {
  try {
    const parsed = analyzeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_USERNAME',
        message: 'Please provide a valid GitHub username.',
      });
      return;
    }

    const started = await startSequencingJob(
      parsed.data.username,
      Boolean(parsed.data.force),
    );
    res.status(202).json({
      ok: true,
      jobId: started.jobId,
      username: started.username,
      cached: started.cached,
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

analyzeRouter.get('/:jobId/stream', (req, res) => {
  const attached = attachSseStream(req.params.jobId, res);
  if (!attached) {
    res.status(404).json({
      ok: false,
      code: 'JOB_NOT_FOUND',
      message: 'Sequencing job expired or does not exist.',
    });
  }
});
