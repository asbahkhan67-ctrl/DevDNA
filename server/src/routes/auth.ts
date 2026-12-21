import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { dbStore, toPublicUser } from '../db/store.js';
import {
  authRateLimiter,
  clearAuthCookie,
  EMAIL_REGEX,
  parseCookieHeader,
  sanitizePlainText,
  setAuthCookie,
  signAuthToken,
  validateGithubUsername,
  type AuthenticatedRequest,
} from '../middleware/security.js';

export const authRouter = Router();

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy bcrypt hash so unknown emails take identical time to verify (prevents email enumeration)
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5l/3jZ0o5k2kP2o0A7k3C9n3d4P6f2a';
const OAUTH_STATE_COOKIE = 'devdna_oauth_state';

const signupSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().min(5).max(254),
  password: z.string().min(8).max(128),
  githubUsername: z.string().min(1).max(40),
  universitySlug: z.string().max(80).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().min(3).max(254),
  password: z.string().min(1).max(128),
});

authRouter.post('/signup', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        message: 'Please fill out all required fields cleanly.',
      });
      return;
    }

    const fullName = sanitizePlainText(parsed.data.fullName, 60);
    const email = sanitizePlainText(parsed.data.email, 254).toLowerCase();
    const password = parsed.data.password;

    if (fullName.length < 2) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        field: 'fullName',
        message: 'Please enter your full name (at least 2 characters).',
      });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        field: 'email',
        message: 'Please enter a valid email address.',
      });
      return;
    }
    if (password.trim().length < 8) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        field: 'password',
        message: 'Password must be at least 8 non-whitespace characters.',
      });
      return;
    }

    const gh = validateGithubUsername(parsed.data.githubUsername);
    if (!gh.valid) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_USERNAME',
        field: 'githubUsername',
        message: gh.error ?? 'Invalid GitHub username.',
      });
      return;
    }

    const requestedUniSlug = (parsed.data.universitySlug ?? '').trim().toLowerCase();
    const uni = requestedUniSlug
      ? await dbStore.findUniversity(requestedUniSlug)
      : {
          slug: 'independent-developer',
          name: 'Independent Developer',
          domain: 'github.com',
          country: 'Global',
          city: 'Remote',
          featured: false,
        };
    if (!uni) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        field: 'universitySlug',
        message: 'Please select a valid university from the list, or leave it blank.',
      });
      return;
    }

    const existing = await dbStore.findUserByEmail(email);
    if (existing) {
      res.status(409).json({
        ok: false,
        code: 'EMAIL_IN_USE',
        field: 'email',
        message: 'An account with this email already exists. Try logging in instead.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const assignedRole: 'user' | 'admin' = env.adminEmails.includes(email)
      ? 'admin'
      : 'user';
    const created = await dbStore.createUser({
      fullName,
      emailLower: email,
      passwordHash,
      githubUsername: gh.cleaned,
      universitySlug: uni.slug,
      universityName: uni.name,
      githubVerified: false,
      role: assignedRole,
    });

    const token = signAuthToken({
      sub: created.id,
      email: created.emailLower,
      githubUsername: created.githubUsername,
      role: created.role,
    });
    setAuthCookie(res, token);

    res.status(201).json({
      ok: true,
      user: toPublicUser(created),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(401).json({
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
      return;
    }

    const email = sanitizePlainText(parsed.data.email, 254).toLowerCase();
    const password = parsed.data.password;

    const matched = await dbStore.findUserByEmail(email);
    const hashToCompare = matched?.passwordHash ?? DUMMY_BCRYPT_HASH;
    const isValid = await bcrypt.compare(password, hashToCompare);

    if (!matched || !isValid) {
      res.status(401).json({
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = signAuthToken({
      sub: matched.id,
      email: matched.emailLower,
      githubUsername: matched.githubUsername,
      role: matched.role,
    });
    setAuthCookie(res, token);

    res.json({
      ok: true,
      user: toPublicUser(matched),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.auth) {
      res.json({ ok: true, user: null });
      return;
    }
    const user = await dbStore.findUserById(req.auth.sub);
    res.json({ ok: true, user: user ? toPublicUser(user) : null });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   Optional GitHub OAuth ("Verify Ownership" Flow with Cryptographic CSRF State)
   ============================================================================ */

authRouter.get('/github', (_req, res) => {
  if (!env.githubOAuth) {
    res.status(501).json({
      ok: false,
      code: 'OAUTH_NOT_CONFIGURED',
      message:
        'GitHub OAuth is not configured yet. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env to enable verified GitHub sign-in.',
    });
    return;
  }

  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/api/auth/github',
  });

  const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
  authorizeUrl.searchParams.set('client_id', env.githubOAuth.clientId);
  authorizeUrl.searchParams.set('redirect_uri', env.githubOAuth.callbackUrl);
  authorizeUrl.searchParams.set('scope', 'read:user user:email');
  authorizeUrl.searchParams.set('state', state);

  res.redirect(authorizeUrl.toString());
});

authRouter.get('/github/callback', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!env.githubOAuth) {
      res.redirect(`${env.clientUrl}/signup?oauth=unconfigured`);
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const cookies = parseCookieHeader(req.headers.cookie);
    const expectedState = cookies[OAUTH_STATE_COOKIE] ?? '';

    res.clearCookie(OAUTH_STATE_COOKIE, { path: '/api/auth/github' });

    if (
      !code ||
      !state ||
      !expectedState ||
      state.length !== expectedState.length ||
      !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))
    ) {
      res.redirect(`${env.clientUrl}/signup?oauth=invalid_state`);
      return;
    }

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: env.githubOAuth.clientId,
        client_secret: env.githubOAuth.clientSecret,
        code,
        redirect_uri: env.githubOAuth.callbackUrl,
      }),
    });

    if (!tokenRes.ok) {
      res.redirect(`${env.clientUrl}/signup?oauth=token_error`);
      return;
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      res.redirect(`${env.clientUrl}/signup?oauth=token_error`);
      return;
    }

    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${tokenJson.access_token}`,
        'User-Agent': 'DevDNA-OAuth/1.0',
      },
    });
    if (!userRes.ok) {
      res.redirect(`${env.clientUrl}/signup?oauth=profile_error`);
      return;
    }

    const ghUser = (await userRes.json()) as {
      login?: string;
      name?: string | null;
      email?: string | null;
    };

    const ghCheck = validateGithubUsername(ghUser.login ?? '');
    if (!ghCheck.valid) {
      res.redirect(`${env.clientUrl}/signup?oauth=profile_error`);
      return;
    }

    // Either verify currently signed-in account or find/create an OAuth user
    let account = req.auth
      ? await dbStore.markGithubVerified(req.auth.sub, ghCheck.cleaned)
      : await dbStore.findUserByGithubUsername(ghCheck.cleaned);

    if (!account) {
      const fallbackEmail =
        ghUser.email && EMAIL_REGEX.test(ghUser.email)
          ? ghUser.email.toLowerCase()
          : `${ghCheck.cleaned.toLowerCase()}@users.noreply.github.com`;
      const existingByEmail = await dbStore.findUserByEmail(fallbackEmail);
      if (existingByEmail) {
        account =
          (await dbStore.markGithubVerified(existingByEmail.id, ghCheck.cleaned)) ??
          existingByEmail;
      } else {
        const randomPasswordHash = await bcrypt.hash(
          crypto.randomBytes(24).toString('hex'),
          BCRYPT_ROUNDS,
        );
        account = await dbStore.createUser({
          fullName: sanitizePlainText(ghUser.name || ghCheck.cleaned, 60),
          emailLower: fallbackEmail,
          passwordHash: randomPasswordHash,
          githubUsername: ghCheck.cleaned,
          universitySlug: 'university-of-mianwali',
          universityName: 'University of Mianwali',
          githubVerified: true,
          role: 'user',
        });
      }
    }

    const token = signAuthToken({
      sub: account.id,
      email: account.emailLower,
      githubUsername: account.githubUsername,
      role: account.role,
    });
    setAuthCookie(res, token);

    res.redirect(`${env.clientUrl}/u/${encodeURIComponent(account.githubUsername)}`);
  } catch (err) {
    next(err);
  }
});
