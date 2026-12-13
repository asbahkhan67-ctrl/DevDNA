import {
  SAMPLE_GENOME_PRESETS,
  type DnaRenderData,
} from '@devdna/shared';
import {
  getFullPreviewProfile,
  type FullDeveloperBundle,
} from '@/services/previewProfiles';

export type { FullDeveloperBundle };

/**
 * Unified, swappable client contract for DevDNA.
 * Phase 3-6 runs on `PreviewDevDnaClient` (zero backend required, powered by
 * `@devdna/shared` + salted Web Crypto PBKDF2 preview accounts in localStorage).
 * Phase 7 swaps to `HttpDevDnaClient` backed by Express 5 + MongoDB + JWT/bcryptjs
 * without changing any page component.
 */

export interface UniversityOption {
  slug: string;
  name: string;
  domain: string;
  country: string;
  city: string;
  featured?: boolean;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  githubUsername: string;
  universitySlug: string;
  universityName: string;
  githubVerified: boolean;
  createdAt: string;
}

export interface SignUpPayload {
  fullName: string;
  email: string;
  password: string;
  githubUsername: string;
  universitySlug: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResult {
  ok: true;
  user: AuthUser;
}

export interface AuthFailure {
  ok: false;
  code:
    | 'INVALID_INPUT'
    | 'INVALID_USERNAME'
    | 'EMAIL_IN_USE'
    | 'INVALID_CREDENTIALS'
    | 'RATE_LIMITED';
  message: string;
  field?: 'fullName' | 'email' | 'password' | 'githubUsername' | 'universitySlug';
}

export type AuthResponse = AuthResult | AuthFailure;

export const UNIVERSITIES: UniversityOption[] = [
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
  },
  {
    slug: 'fast-nuces',
    name: 'FAST — National University of Computer & Emerging Sciences',
    domain: 'nu.edu.pk',
    country: 'Pakistan',
    city: 'Islamabad / Lahore / Karachi',
  },
  {
    slug: 'lums-lahore',
    name: 'LUMS — Lahore University of Management Sciences',
    domain: 'lums.edu.pk',
    country: 'Pakistan',
    city: 'Lahore',
  },
  {
    slug: 'comsats-university',
    name: 'COMSATS University Islamabad',
    domain: 'comsats.edu.pk',
    country: 'Pakistan',
    city: 'Islamabad',
  },
  {
    slug: 'uet-lahore',
    name: 'UET — University of Engineering & Technology',
    domain: 'uet.edu.pk',
    country: 'Pakistan',
    city: 'Lahore',
  },
  {
    slug: 'pucit-punjab-university',
    name: 'PUCIT — University of the Punjab',
    domain: 'pucit.edu.pk',
    country: 'Pakistan',
    city: 'Lahore',
  },
  {
    slug: 'giki-topi',
    name: 'GIKI — Ghulam Ishaq Khan Institute',
    domain: 'giki.edu.pk',
    country: 'Pakistan',
    city: 'Topi',
  },
  {
    slug: 'mit',
    name: 'Massachusetts Institute of Technology (MIT)',
    domain: 'mit.edu',
    country: 'United States',
    city: 'Cambridge',
  },
  {
    slug: 'stanford-university',
    name: 'Stanford University',
    domain: 'stanford.edu',
    country: 'United States',
    city: 'Stanford',
  },
  {
    slug: 'independent-developer',
    name: 'Independent / Self-Taught Developer',
    domain: 'github.com',
    country: 'Global',
    city: 'Remote',
  },
];

// Official GitHub username rules: 1–39 chars, alphanumeric or single internal hyphens
export const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function sanitizeText(value: string, maxLen = 80): string {
  // Remove ASCII control chars & trim whitespace to prevent spoofing/injection
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function validateGithubUsername(raw: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = raw.trim().replace(/^@+/, '');
  if (!cleaned) {
    return { valid: false, cleaned, error: 'GitHub username is required.' };
  }
  if (!GITHUB_USERNAME_REGEX.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Use 1–39 letters, numbers, or single hyphens (cannot start or end with a hyphen).',
    };
  }
  return { valid: true, cleaned };
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Strong' | 'Elite';
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (password.length < 8) return { score: 0, label: 'Too short' };
  let score = 0;
  if (password.length >= 10) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  const clamped = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrength['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Elite',
  };
  return { score: clamped, label: labels[clamped] };
}

/* ==========================================================================
   Hardened Preview Account Storage (Zero Plaintext Passwords!)
   Uses Web Crypto PBKDF2-HMAC-SHA-256 (120k iterations + random 16B salt)
   ========================================================================== */

interface StoredPreviewAccount extends AuthUser {
  passwordSaltHex: string;
  passwordHashHex: string;
}

const ACCOUNTS_KEY = 'devdna.preview.accounts.v1';
const SESSION_KEY = 'devdna.preview.session.v1';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

let failedAttempts = 0;
let lockedUntil = 0;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const buffer = new ArrayBuffer(clean.length / 2);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex),
        iterations: 120_000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256,
    );
    return bytesToHex(new Uint8Array(derivedBits));
  }

  // Fallback only if browser blocks SubtleCrypto (e.g. non-localhost HTTP): still never plaintext
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${saltHex}:${password}:devdna-preview`;
  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (c + round), 2246822519) >>> 0;
    }
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function safeReadAccounts(): StoredPreviewAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredPreviewAccount =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as StoredPreviewAccount).id === 'string' &&
        typeof (item as StoredPreviewAccount).email === 'string' &&
        typeof (item as StoredPreviewAccount).passwordSaltHex === 'string' &&
        typeof (item as StoredPreviewAccount).passwordHashHex === 'string',
    );
  } catch {
    return [];
  }
}

function safeWriteAccounts(accounts: StoredPreviewAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Storage quota or private browsing blocked — session still works in memory
  }
}

function toPublicUser(account: StoredPreviewAccount): AuthUser {
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    githubUsername: account.githubUsername,
    universitySlug: account.universitySlug,
    universityName: account.universityName,
    githubVerified: account.githubVerified,
    createdAt: account.createdAt,
  };
}

function saveSessionUser(user: AuthUser | null): void {
  try {
    if (!user) {
      window.localStorage.removeItem(SESSION_KEY);
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function readSessionUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as AuthUser).id === 'string' &&
      typeof (parsed as AuthUser).email === 'string' &&
      typeof (parsed as AuthUser).githubUsername === 'string'
    ) {
      return parsed as AuthUser;
    }
    return null;
  } catch {
    return null;
  }
}

export interface DevDnaClient {
  mode: 'preview' | 'live';
  signUp: (payload: SignUpPayload) => Promise<AuthResponse>;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  continueWithGithubPreview: (githubUsername?: string) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  getCurrentUser: () => AuthUser | null;
  searchUniversities: (query: string) => UniversityOption[];
  getPreviewGenomeForHandle: (username: string) => DnaRenderData;
  getFullProfile: (username: string) => Promise<FullDeveloperBundle>;
}

const PRESET_KEYS = Object.keys(SAMPLE_GENOME_PRESETS);

export const devdnaClient: DevDnaClient = {
  mode: 'preview',

  async signUp(payload: SignUpPayload): Promise<AuthResponse> {
    const fullName = sanitizeText(payload.fullName, 80);
    const email = sanitizeText(payload.email, 254).toLowerCase();
    const password = payload.password;
    const gh = validateGithubUsername(payload.githubUsername);
    const uni =
      UNIVERSITIES.find((u) => u.slug === payload.universitySlug) ?? UNIVERSITIES[0];

    if (fullName.length < 2) {
      return {
        ok: false,
        code: 'INVALID_INPUT',
        field: 'fullName',
        message: 'Please enter your full name (at least 2 characters).',
      };
    }
    if (!EMAIL_REGEX.test(email)) {
      return {
        ok: false,
        code: 'INVALID_INPUT',
        field: 'email',
        message: 'Please enter a valid email address.',
      };
    }
    if (password.trim().length < 8 || password.length > 128) {
      return {
        ok: false,
        code: 'INVALID_INPUT',
        field: 'password',
        message: 'Password must be at least 8 non-space characters (max 128).',
      };
    }
    if (!gh.valid) {
      return {
        ok: false,
        code: 'INVALID_USERNAME',
        field: 'githubUsername',
        message: gh.error ?? 'Invalid GitHub username.',
      };
    }

    const accounts = safeReadAccounts();
    if (accounts.some((a) => a.email === email)) {
      return {
        ok: false,
        code: 'EMAIL_IN_USE',
        field: 'email',
        message: 'An account with this email already exists. Try logging in instead.',
      };
    }

    const saltHex = generateSaltHex();
    const hashHex = await hashPassword(password, saltHex);
    const created: StoredPreviewAccount = {
      id: `dev_${Date.now().toString(36)}_${saltHex.slice(0, 8)}`,
      fullName,
      email,
      githubUsername: gh.cleaned,
      universitySlug: uni.slug,
      universityName: uni.name,
      githubVerified: false,
      createdAt: new Date().toISOString(),
      passwordSaltHex: saltHex,
      passwordHashHex: hashHex,
    };

    safeWriteAccounts([...accounts, created]);
    const publicUser = toPublicUser(created);
    saveSessionUser(publicUser);
    return { ok: true, user: publicUser };
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const now = Date.now();
    if (now < lockedUntil) {
      const seconds = Math.ceil((lockedUntil - now) / 1000);
      return {
        ok: false,
        code: 'RATE_LIMITED',
        message: `Too many login attempts. Please wait ${seconds}s and try again.`,
      };
    }

    const email = sanitizeText(payload.email, 254).toLowerCase();
    const password = payload.password;

    if (!EMAIL_REGEX.test(email) || password.length === 0 || password.length > 128) {
      return {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      };
    }

    const accounts = safeReadAccounts();
    const matched = accounts.find((a) => a.email === email);

    // Always run PBKDF2 even on unknown email to avoid timing side-channel
    const salt = matched?.passwordSaltHex ?? '00112233445566778899aabbccddeeff';
    const candidateHash = await hashPassword(password, salt);

    if (!matched || !constantTimeHexEqual(candidateHash, matched.passwordHashHex)) {
      failedAttempts++;
      if (failedAttempts >= MAX_LOGIN_ATTEMPTS) {
        lockedUntil = Date.now() + LOCKOUT_MS;
        failedAttempts = 0;
      }
      return {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      };
    }

    failedAttempts = 0;
    const publicUser = toPublicUser(matched);
    saveSessionUser(publicUser);
    return { ok: true, user: publicUser };
  },

  async continueWithGithubPreview(githubUsername = 'asbahkhan67-ctrl'): Promise<AuthResponse> {
    const gh = validateGithubUsername(githubUsername);
    const handle = gh.valid ? gh.cleaned : 'asbahkhan67-ctrl';
    const user: AuthUser = {
      id: `gh_${handle.toLowerCase()}`,
      fullName: handle === 'asbahkhan67-ctrl' ? 'Muhammad Asbah Khan' : handle,
      email: `${handle.toLowerCase()}@users.noreply.github.com`,
      githubUsername: handle,
      universitySlug: UNIVERSITIES[0].slug,
      universityName: UNIVERSITIES[0].name,
      githubVerified: true,
      createdAt: new Date().toISOString(),
    };
    saveSessionUser(user);
    return { ok: true, user };
  },

  async logout(): Promise<void> {
    saveSessionUser(null);
  },

  getCurrentUser(): AuthUser | null {
    return readSessionUser();
  },

  searchUniversities(query: string): UniversityOption[] {
    const q = query.trim().toLowerCase();
    if (!q) return UNIVERSITIES;
    return UNIVERSITIES.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.domain.toLowerCase().includes(q),
    );
  },

  getPreviewGenomeForHandle(username: string): DnaRenderData {
    const clean = username.trim().replace(/^@+/, '') || 'architect';
    let h = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const presetKey = PRESET_KEYS[Math.abs(h) % PRESET_KEYS.length] ?? 'architect';
    const base = SAMPLE_GENOME_PRESETS[presetKey];
    return {
      ...base,
      username: clean,
      displayName: clean,
    };
  },

  async getFullProfile(username: string): Promise<FullDeveloperBundle> {
    return getFullPreviewProfile(username);
  },
};
