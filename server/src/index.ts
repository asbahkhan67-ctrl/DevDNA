import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import { SAMPLE_PRESET_LIST } from '@devdna/shared';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT ?? 5000);
const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173';

app.use(helmet());
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'devdna-api',
    phase: 1,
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

app.listen(PORT, () => {
  console.log(`[DevDNA API] listening on http://localhost:${PORT}`);
});
