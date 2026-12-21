import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { SAMPLE_PRESET_LIST } from '@devdna/shared';
import { env } from './config/env.js';
import { closeDatabase, getDbMode, initDatabase } from './db/store.js';
import {
  globalApiLimiter,
  globalErrorHandler,
  optionalAuth,
  sanitizeRequestBody,
} from './middleware/security.js';
import { adminRouter } from './routes/admin.js';
import { analyzeRouter } from './routes/analyze.js';
import { authRouter } from './routes/auth.js';
import { campusRouter } from './routes/campus.js';
import { profilesRouter } from './routes/profiles.js';

export function createApp() {
  const app = express();

  // Behind Render/Vercel/reverse proxies in production
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(sanitizeRequestBody);
  app.use('/api', globalApiLimiter);
  app.use('/api', optionalAuth);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'devdna-api',
      phase: 8,
      db: getDbMode(),
      githubApi: env.githubToken ? 'graphql+rest' : 'public-rest',
      oauthEnabled: Boolean(env.githubOAuth),
      aiCoachEnabled: Boolean(env.geminiApiKey),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/presets', (_req, res) => {
    res.json({
      presets: SAMPLE_PRESET_LIST.map((p) => ({
        id: p.id,
        label: p.label,
        rarityTier: p.rarityTier,
        devScore: p.genome.devScore,
        archetype: p.genome.archetype,
      })),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/analyze', analyzeRouter);
  app.use('/api', profilesRouter);
  app.use('/api', campusRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({
      ok: false,
      code: 'NOT_FOUND',
      message: 'API route not found.',
    });
  });

  app.use(globalErrorHandler);
  return app;
}

async function bootstrap() {
  await initDatabase();
  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(
      `[DevDNA API] Live on http://localhost:${env.port} (db=${getDbMode()}, github=${env.githubToken ? 'graphql+rest' : 'public-rest'})`,
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[DevDNA API] Received ${signal}, shutting down cleanly...`);
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

if (env.nodeEnv !== 'test') {
  void bootstrap();
}
