import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load workspace root .env first, then optional server/.env overrides
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const serverEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(rootEnvPath)) dotenv.config({ path: rootEnvPath });
if (fs.existsSync(serverEnvPath)) dotenv.config({ path: serverEnvPath, override: true });

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes('replace-with-') ||
    trimmed.includes('replace_me') ||
    trimmed.includes('<user>') ||
    trimmed.includes('<password>') ||
    trimmed.includes('<cluster>')
  );
}

const rawEnvSchema = z.object({
  PORT: z.coerce.number().int().min(1024).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  GITHUB_TOKEN: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GITHUB_CALLBACK_URL: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  ADMIN_EMAILS: z.string().optional(),
});

const parsed = rawEnvSchema.parse(process.env);

const isProduction = parsed.NODE_ENV === 'production';

// Never allow a weak or hardcoded fallback secret in production
const jwtSecret = !isPlaceholder(parsed.JWT_SECRET) && (parsed.JWT_SECRET?.length ?? 0) >= 32
  ? parsed.JWT_SECRET!
  : isProduction
    ? (() => {
        throw new Error(
          '[DevDNA Security] JWT_SECRET must be set (>= 32 chars) in production!',
        );
      })()
    : crypto.randomBytes(32).toString('hex');

const mongoUri =
  !isPlaceholder(parsed.MONGODB_URI) &&
  /^mongodb(?:\+srv)?:\/\/.+/.test(parsed.MONGODB_URI ?? '')
    ? parsed.MONGODB_URI!
    : null;

const githubToken = !isPlaceholder(parsed.GITHUB_TOKEN) ? parsed.GITHUB_TOKEN!.trim() : null;

const githubClientId = !isPlaceholder(parsed.GITHUB_CLIENT_ID)
  ? parsed.GITHUB_CLIENT_ID!.trim()
  : null;
const githubClientSecret = !isPlaceholder(parsed.GITHUB_CLIENT_SECRET)
  ? parsed.GITHUB_CLIENT_SECRET!.trim()
  : null;

const geminiApiKey = !isPlaceholder(parsed.GEMINI_API_KEY)
  ? parsed.GEMINI_API_KEY!.trim()
  : null;

const configuredAdminEmails = (parsed.ADMIN_EMAILS ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter((e) => e.length > 3 && e.includes('@'));

// In production, never enable default admin emails; require explicit ADMIN_EMAILS env config.
const adminEmails: readonly string[] =
  configuredAdminEmails.length > 0
    ? configuredAdminEmails
    : isProduction
      ? []
      : ['admin@umw.edu.pk'];

export const env = {
  port: parsed.PORT,
  nodeEnv: parsed.NODE_ENV,
  isProduction,
  clientUrl: parsed.CLIENT_URL.replace(/\/+$/, ''),
  mongoUri,
  jwtSecret,
  githubToken,
  githubOAuth:
    githubClientId && githubClientSecret
      ? {
          clientId: githubClientId,
          clientSecret: githubClientSecret,
          callbackUrl:
            parsed.GITHUB_CALLBACK_URL?.trim() ||
            `http://localhost:${parsed.PORT}/api/auth/github/callback`,
        }
      : null,
  geminiApiKey,
  adminEmails,
} as const;
