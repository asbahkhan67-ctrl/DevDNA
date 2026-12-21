import {
  extractLocalTimeParts,
  parseManifestDependencies,
  type RawCollaboration,
  type RawCommit,
  type RawContributionDay,
  type RawGenome,
  type RawRepo,
  type RawRepoTreeStats,
  type RawYearActivity,
} from '@devdna/shared';
import { env } from '../config/env.js';
import { validateGithubUsername } from '../middleware/security.js';
import type { HeatmapPoint } from '../models/index.js';

export type CrawlerErrorCode =
  | 'INVALID_USERNAME'
  | 'USER_NOT_FOUND'
  | 'EMPTY_PROFILE'
  | 'RATE_LIMITED'
  | 'UPSTREAM_ERROR';

export class CrawlerError extends Error {
  readonly code: CrawlerErrorCode;
  readonly status: number;
  readonly retryAfterSec?: number;

  constructor(
    code: CrawlerErrorCode,
    message: string,
    status: number,
    retryAfterSec?: number,
  ) {
    super(message);
    this.name = 'CrawlerError';
    this.code = code;
    this.status = status;
    this.retryAfterSec = retryAfterSec;
  }
}

export type CrawlProgressCallback = (stageIndex: number, detail: string) => void;

export interface CrawlOutput {
  rawGenome: RawGenome;
  heatmap52w: HeatmapPoint[];
  mode: 'graphql+rest' | 'public-rest';
}

const GITHUB_API_BASE = 'https://api.github.com';
const SAFE_REPO_NAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const MANIFEST_NAMES = new Set([
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'cargo.toml',
  'go.mod',
  'pubspec.yaml',
  'pom.xml',
  'composer.json',
]);

const SOURCE_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.rs', '.go', '.java', '.kt',
  '.c', '.cc', '.cpp', '.h', '.hpp', '.cs', '.swift', '.dart', '.rb', '.php', '.vue',
  '.svelte', '.astro', '.glsl', '.wgsl', '.cu', '.zig', '.sol', '.sql', '.sh',
]);

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'DevDNA-Sequencer/1.0 (https://github.com/asbahkhan67-ctrl/DevDNA)',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
}

async function fetchGitHubJson<T>(
  pathOrEndpoint: string,
  init: RequestInit = {},
  timeoutMs = 10_000,
): Promise<{ ok: true; data: T } | { ok: false; status: number; retryAfterSec?: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = pathOrEndpoint.startsWith('/')
      ? `${GITHUB_API_BASE}${pathOrEndpoint}`
      : `${GITHUB_API_BASE}/${pathOrEndpoint}`;
    const response = await fetch(url, {
      ...init,
      headers: {
        ...buildHeaders(),
        ...(init.headers as Record<string, string> | undefined),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let retryAfterSec: number | undefined;
      if (response.status === 403 || response.status === 429) {
        const resetHeader = response.headers.get('x-ratelimit-reset');
        const retryHeader = response.headers.get('retry-after');
        if (retryHeader && /^\d+$/.test(retryHeader)) {
          retryAfterSec = Math.min(3600, Math.max(15, Number(retryHeader)));
        } else if (resetHeader && /^\d+$/.test(resetHeader)) {
          const delta = Number(resetHeader) - Math.floor(Date.now() / 1000);
          if (delta > 0) retryAfterSec = Math.min(3600, Math.max(15, delta));
        }
      }
      return { ok: false, status: response.status, retryAfterSec };
    }

    const data = (await response.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, status: 502 };
  } finally {
    clearTimeout(timer);
  }
}

async function mapBounded<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, idx: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return results;
}

function decodeBase64Truncated(b64: string, maxChars = 16_000): string {
  try {
    const clean = b64.replace(/\s+/g, '');
    const decoded = Buffer.from(clean, 'base64').toString('utf8');
    return decoded.slice(0, maxChars);
  } catch {
    return '';
  }
}

function analyzeFilePaths(paths: string[], hasReleases: boolean): RawRepoTreeStats {
  let sourceFileCount = 0;
  let maxFolderDepth = 1;
  let depthSum = 0;
  let hasCi = false;
  let hasTests = false;
  let hasDocker = false;

  for (const p of paths) {
    const lower = p.toLowerCase();
    const parts = p.split('/').filter(Boolean);
    const depth = Math.max(1, parts.length - 1);
    if (depth > maxFolderDepth) maxFolderDepth = depth;
    depthSum += depth;

    const extIdx = lower.lastIndexOf('.');
    if (extIdx > 0 && SOURCE_EXTENSIONS.has(lower.slice(extIdx))) {
      sourceFileCount++;
    }
    if (
      lower.startsWith('.github/workflows/') ||
      lower.includes('.gitlab-ci.yml') ||
      lower.includes('circleci/config.yml')
    ) {
      hasCi = true;
    }
    if (
      /(?:^|\/)(?:tests?|__tests__|spec)(?:\/|$)/i.test(lower) ||
      /\.(?:test|spec)\.[a-z0-9]+$/i.test(lower)
    ) {
      hasTests = true;
    }
    if (
      /(?:^|\/)dockerfile(?:\.|$)/i.test(lower) ||
      /(?:^|\/)docker-compose.*\.ya?ml$/i.test(lower)
    ) {
      hasDocker = true;
    }
  }

  return {
    sourceFileCount: Math.max(1, sourceFileCount),
    totalFileCount: Math.max(1, paths.length),
    maxFolderDepth: Math.min(12, maxFolderDepth),
    avgFolderDepth:
      paths.length > 0 ? Number((depthSum / paths.length).toFixed(1)) : 1,
    hasCi,
    hasTests,
    hasDocker,
    hasReleases,
  };
}

function buildHeatmap52wFromYearly(
  yearly: RawYearActivity[],
  commits: RawCommit[],
): HeatmapPoint[] {
  const dayCounts = new Map<string, number>();

  for (const yr of yearly) {
    for (const day of yr.calendar) {
      dayCounts.set(day.date, (dayCounts.get(day.date) ?? 0) + day.count);
    }
  }
  if (dayCounts.size === 0) {
    for (const c of commits) {
      const d = c.date ?? extractLocalTimeParts(c.authoredDate).date;
      dayCounts.set(d, (dayCounts.get(d) ?? 0) + 1);
    }
  }

  const now = new Date();
  const points: HeatmapPoint[] = [];
  for (let i = 364; i >= 0; i--) {
    const dt = new Date(now.getTime() - i * 86_400_000);
    const key = dt.toISOString().slice(0, 10);
    points.push({ date: key, value: dayCounts.get(key) ?? 0 });
  }
  return points;
}

/* ============================================================================
   REST Repo Enrichment (File Tree, Manifests, README, Local Authored Commits)
   ============================================================================ */

interface RestTreeResponse {
  tree?: Array<{ path?: string; type?: string }>;
}

interface RestContentResponse {
  content?: string;
  encoding?: string;
}

interface RestCommitItem {
  commit?: {
    author?: {
      date?: string;
    };
  };
}

async function enrichRepoViaRest(
  owner: string,
  repoName: string,
  defaultBranch: string,
  hasReleases: boolean,
  includeFullTree: boolean,
): Promise<{
  treeStats?: RawRepoTreeStats;
  dependencies: string[];
  readmeContent: string | null;
  commits: RawCommit[];
  apiCalls: number;
}> {
  if (!SAFE_REPO_NAME_REGEX.test(repoName)) {
    return { dependencies: [], readmeContent: null, commits: [], apiCalls: 0 };
  }

  let apiCalls = 0;
  let treeStats: RawRepoTreeStats | undefined;
  const manifestPaths: string[] = [];

  if (includeFullTree && defaultBranch) {
    apiCalls++;
    const treeRes = await fetchGitHubJson<RestTreeResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
    );
    if (treeRes.ok && Array.isArray(treeRes.data.tree)) {
      const blobPaths = treeRes.data.tree
        .filter((node) => node.type === 'blob' && typeof node.path === 'string')
        .map((node) => node.path as string);
      treeStats = analyzeFilePaths(blobPaths, hasReleases);
      for (const p of blobPaths) {
        const base = p.split('/').pop()?.toLowerCase() ?? '';
        if (MANIFEST_NAMES.has(base) && p.split('/').length <= 2) {
          manifestPaths.push(p);
        }
      }
    }
  } else {
    // Lightweight root contents check when running in public-REST quota-saving mode
    apiCalls++;
    const rootRes = await fetchGitHubJson<Array<{ name?: string; path?: string }>>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents`,
    );
    if (rootRes.ok && Array.isArray(rootRes.data)) {
      const names = rootRes.data
        .map((f) => f.path ?? f.name ?? '')
        .filter(Boolean);
      treeStats = analyzeFilePaths(names, hasReleases);
      for (const n of names) {
        if (MANIFEST_NAMES.has(n.toLowerCase())) {
          manifestPaths.push(n);
        }
      }
    }
  }

  // Parse up to 2 root/workspace manifests via @devdna/shared
  const deps = new Set<string>();
  for (const manifestPath of manifestPaths.slice(0, 2)) {
    apiCalls++;
    const mRes = await fetchGitHubJson<RestContentResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents/${manifestPath
        .split('/')
        .map(encodeURIComponent)
        .join('/')}`,
    );
    if (mRes.ok && mRes.data.content && mRes.data.encoding === 'base64') {
      const text = decodeBase64Truncated(mRes.data.content, 24_000);
      for (const dep of parseManifestDependencies(manifestPath, text)) {
        deps.add(dep);
      }
    }
  }

  // Fetch README
  apiCalls++;
  let readmeContent: string | null = null;
  const readmeRes = await fetchGitHubJson<RestContentResponse>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/readme`,
  );
  if (readmeRes.ok && readmeRes.data.content && readmeRes.data.encoding === 'base64') {
    readmeContent = decodeBase64Truncated(readmeRes.data.content, 16_000);
  }

  // Fetch recent commits preserving exact local author timezone offsets
  apiCalls++;
  const commits: RawCommit[] = [];
  const commitsRes = await fetchGitHubJson<RestCommitItem[]>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/commits?author=${encodeURIComponent(owner)}&per_page=30`,
  );
  if (commitsRes.ok && Array.isArray(commitsRes.data)) {
    for (const item of commitsRes.data) {
      const authoredDate = item.commit?.author?.date;
      if (!authoredDate) continue;
      const parts = extractLocalTimeParts(authoredDate);
      commits.push({
        repo: repoName,
        authoredDate,
        localHour: parts.localHour,
        weekday: parts.weekday,
        date: parts.date,
      });
    }
  }

  return {
    treeStats,
    dependencies: Array.from(deps),
    readmeContent,
    commits,
    apiCalls,
  };
}

/* ============================================================================
   PATH A: Authenticated Hybrid GitHub GraphQL v4 + REST v3 Crawler (5,000/hr)
   ============================================================================ */

interface GraphQLUserResponse {
  data?: {
    user?: {
      databaseId: number;
      login: string;
      name: string | null;
      avatarUrl: string;
      bio: string | null;
      company: string | null;
      location: string | null;
      createdAt: string;
      followers: { totalCount: number };
      following: { totalCount: number };
      organizations: { nodes: Array<{ login: string }> };
      pullRequests: { totalCount: number };
      mergedPrs: { totalCount: number };
      issues: { totalCount: number };
      repositories: {
        nodes: Array<{
          name: string;
          nameWithOwner: string;
          description: string | null;
          isFork: boolean;
          stargazerCount: number;
          forkCount: number;
          watchers: { totalCount: number };
          diskUsage: number;
          createdAt: string;
          pushedAt: string;
          primaryLanguage: { name: string } | null;
          licenseInfo: { spdxId: string | null } | null;
          defaultBranchRef: {
            name: string;
            target?: { history?: { totalCount?: number } };
          } | null;
          releases: { totalCount: number };
          languages: {
            edges: Array<{ size: number; node: { name: string } }>;
          };
          repositoryTopics: {
            nodes: Array<{ topic: { name: string } }>;
          };
        }>;
      };
      contributionsCollection: {
        totalCommitContributions: number;
        totalPullRequestContributions: number;
        totalPullRequestReviewContributions: number;
        totalIssueContributions: number;
        contributionCalendar: {
          totalContributions: number;
          weeks: Array<{
            contributionDays: Array<{ date: string; contributionCount: number }>;
          }>;
        };
      };
    } | null;
  };
  errors?: Array<{ type?: string; message?: string }>;
}

const GRAPHQL_PROFILE_QUERY = `
query DevDnaProfile($login: String!) {
  user(login: $login) {
    databaseId
    login
    name
    avatarUrl
    bio
    company
    location
    createdAt
    followers { totalCount }
    following { totalCount }
    organizations(first: 10) { nodes { login } }
    pullRequests(first: 1) { totalCount }
    mergedPrs: pullRequests(states: MERGED, first: 1) { totalCount }
    issues(first: 1) { totalCount }
    repositories(first: 50, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name
        nameWithOwner
        description
        isFork
        stargazerCount
        forkCount
        watchers { totalCount }
        diskUsage
        createdAt
        pushedAt
        primaryLanguage { name }
        licenseInfo { spdxId }
        defaultBranchRef {
          name
          target {
            ... on Commit {
              history { totalCount }
            }
          }
        }
        releases(first: 1) { totalCount }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
        repositoryTopics(first: 10) {
          nodes { topic { name } }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
`;

async function crawlViaGraphQLAndRest(
  username: string,
  onProgress?: CrawlProgressCallback,
): Promise<CrawlOutput> {
  onProgress?.(0, `Connecting to GitHub GraphQL v4 for @${username}...`);

  const gqlRes = await fetchGitHubJson<GraphQLUserResponse>('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: GRAPHQL_PROFILE_QUERY,
      variables: { login: username },
    }),
  });

  if (!gqlRes.ok) {
    if (gqlRes.status === 401) {
      // Token may be expired or lacks GraphQL scope; fall back cleanly to public REST
      return crawlViaPublicRest(username, onProgress);
    }
    if (gqlRes.status === 403 || gqlRes.status === 429) {
      throw new CrawlerError(
        'RATE_LIMITED',
        'GitHub API rate limit reached. Please retry after cooldown.',
        429,
        gqlRes.retryAfterSec ?? 60,
      );
    }
    throw new CrawlerError(
      'UPSTREAM_ERROR',
      'Unable to reach GitHub GraphQL API right now.',
      502,
    );
  }

  const notFound = gqlRes.data.errors?.some((e) => e.type === 'NOT_FOUND');
  const user = gqlRes.data.data?.user;
  if (notFound || !user) {
    throw new CrawlerError(
      'USER_NOT_FOUND',
      `No public GitHub account found for @${username}.`,
      404,
    );
  }

  if (user.repositories.nodes.length === 0) {
    throw new CrawlerError(
      'EMPTY_PROFILE',
      `@${user.login} has zero public original repositories to sequence.`,
      422,
    );
  }

  onProgress?.(
    1,
    `Decoded ${user.repositories.nodes.length} public repositories & language weights...`,
  );

  let apiCost = 1;
  const allCommits: RawCommit[] = [];

  // Enrich top 6 flagship repos with full file trees, manifests, READMEs, and local commits
  const topNodes = user.repositories.nodes.slice(0, 6);
  onProgress?.(2, `Sampling file trees, manifests & commit timestamps across top ${topNodes.length} repos...`);

  const enrichedTop = await mapBounded(topNodes, 4, async (node) => {
    const branch = node.defaultBranchRef?.name || 'main';
    const extra = await enrichRepoViaRest(
      user.login,
      node.name,
      branch,
      node.releases.totalCount > 0,
      true,
    );
    apiCost += extra.apiCalls;
    allCommits.push(...extra.commits);
    return extra;
  });

  onProgress?.(3, `Scoring repository complexity, tests, CI workflows & documentation...`);

  const repos: RawRepo[] = user.repositories.nodes.map((node, idx) => {
    const languages: Record<string, number> = {};
    for (const edge of node.languages.edges) {
      languages[edge.node.name] = edge.size;
    }
    const extra = enrichedTop[idx];
    const createdMs = Date.parse(node.createdAt);
    const pushedMs = Date.parse(node.pushedAt);
    const spanWeeks =
      !Number.isNaN(createdMs) && !Number.isNaN(pushedMs)
        ? Math.max(1, Math.round((pushedMs - createdMs) / (1000 * 60 * 60 * 24 * 7)))
        : 4;

    return {
      name: node.name,
      fullName: node.nameWithOwner,
      description: node.description,
      isFork: node.isFork,
      stars: node.stargazerCount,
      forks: node.forkCount,
      watchers: node.watchers.totalCount,
      diskUsageKb: node.diskUsage,
      createdAt: node.createdAt,
      pushedAt: node.pushedAt,
      primaryLanguage: node.primaryLanguage?.name ?? null,
      languages,
      topics: node.repositoryTopics.nodes.map((t) => t.topic.name),
      license: node.licenseInfo?.spdxId ?? null,
      commitCount:
        node.defaultBranchRef?.target?.history?.totalCount ??
        Math.max(1, extra?.commits.length ?? 5),
      activeSpanWeeks: spanWeeks,
      treeStats: extra?.treeStats,
      dependencies: extra?.dependencies ?? [],
      readmeContent: extra?.readmeContent ?? null,
    };
  });

  onProgress?.(4, `Mapping 52-week contribution calendar & collaboration telemetry...`);

  const calendarDays: RawContributionDay[] = [];
  for (const week of user.contributionsCollection.contributionCalendar.weeks) {
    for (const day of week.contributionDays) {
      calendarDays.push({ date: day.date, count: day.contributionCount });
    }
  }

  const byYear = new Map<number, RawContributionDay[]>();
  for (const d of calendarDays) {
    const yr = Number(d.date.slice(0, 4));
    const arr = byYear.get(yr) ?? [];
    arr.push(d);
    byYear.set(yr, arr);
  }

  // Also ensure repo creation years appear on Evolution Timeline
  for (const r of repos) {
    const yr = new Date(r.createdAt).getUTCFullYear();
    if (!Number.isNaN(yr) && !byYear.has(yr)) {
      byYear.set(yr, []);
    }
  }

  const currentYear = new Date().getUTCFullYear();
  const yearly: RawYearActivity[] = Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(-5)
    .map(([year, cal]) => {
      const calTotal = cal.reduce((s, d) => s + d.count, 0);
      const total =
        year === currentYear
          ? Math.max(calTotal, user.contributionsCollection.contributionCalendar.totalContributions)
          : calTotal || repos.filter((r) => new Date(r.createdAt).getUTCFullYear() === year).length * 24;
      return {
        year,
        totalContributions: total,
        commitContributions:
          year === currentYear
            ? user.contributionsCollection.totalCommitContributions
            : Math.round(total * 0.8),
        prContributions:
          year === currentYear
            ? user.contributionsCollection.totalPullRequestContributions
            : Math.round(total * 0.1),
        reviewContributions:
          year === currentYear
            ? user.contributionsCollection.totalPullRequestReviewContributions
            : Math.round(total * 0.05),
        issueContributions:
          year === currentYear
            ? user.contributionsCollection.totalIssueContributions
            : Math.round(total * 0.05),
        calendar: cal,
      };
    });

  const collab: RawCollaboration = {
    externalPrsOpened: user.pullRequests.totalCount,
    externalPrsMerged: user.mergedPrs.totalCount,
    prReviewsGiven: user.contributionsCollection.totalPullRequestReviewContributions,
    externalIssuesOpened: user.issues.totalCount,
    uniqueCollaborators: Math.min(
      60,
      Math.round(
        user.mergedPrs.totalCount * 0.5 +
          user.contributionsCollection.totalPullRequestReviewContributions * 0.3 +
          user.organizations.nodes.length * 3,
      ),
    ),
    orgMemberships: user.organizations.nodes.length,
    externalReposContributedTo: [],
    ownedReposWithExternalContributors: repos.filter((r) => r.forks >= 3).length,
  };

  const rawGenome: RawGenome = {
    profile: {
      githubId: user.databaseId,
      login: user.login,
      name: user.name,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      company: user.company,
      location: user.location,
      followers: user.followers.totalCount,
      following: user.following.totalCount,
      createdAt: user.createdAt,
      orgs: user.organizations.nodes.map((o) => o.login),
    },
    repos,
    commits: allCommits,
    yearly,
    collab,
    meta: {
      sampled: user.repositories.nodes.length >= 30,
      fetchedAt: new Date().toISOString(),
      apiCost,
      version: 1,
    },
  };

  const heatmap52w = buildHeatmap52wFromYearly(yearly, allCommits);

  return { rawGenome, heatmap52w, mode: 'graphql+rest' };
}

/* ============================================================================
   PATH B: Public GitHub REST v3 Crawler (Zero Token Needed, Quota-Frugal)
   ============================================================================ */

interface RestUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  followers: number;
  following: number;
  created_at: string;
}

interface RestRepo {
  name: string;
  full_name: string;
  description: string | null;
  fork: boolean;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  size: number;
  created_at: string;
  pushed_at: string;
  language: string | null;
  topics?: string[];
  license?: { spdx_id?: string | null } | null;
  default_branch?: string;
}

interface RestPublicEvent {
  type?: string;
  created_at?: string;
  repo?: { name?: string };
  payload?: {
    action?: string;
    commits?: Array<{ sha?: string }>;
    pull_request?: { merged?: boolean };
  };
}

async function crawlViaPublicRest(
  username: string,
  onProgress?: CrawlProgressCallback,
): Promise<CrawlOutput> {
  onProgress?.(0, `Fetching public GitHub profile for @${username}...`);

  const userRes = await fetchGitHubJson<RestUser>(
    `/users/${encodeURIComponent(username)}`,
  );

  if (!userRes.ok) {
    if (userRes.status === 404) {
      throw new CrawlerError(
        'USER_NOT_FOUND',
        `No public GitHub account matched @${username}.`,
        404,
      );
    }
    if (userRes.status === 403 || userRes.status === 429) {
      throw new CrawlerError(
        'RATE_LIMITED',
        'GitHub public REST rate limit reached. Add GITHUB_TOKEN in .env for 5,000 req/hr.',
        429,
        userRes.retryAfterSec ?? 60,
      );
    }
    throw new CrawlerError(
      'UPSTREAM_ERROR',
      'Unable to reach GitHub public API right now.',
      502,
    );
  }

  const user = userRes.data;
  let apiCost = 1;

  onProgress?.(1, `Reading public repositories & organizations for @${user.login}...`);

  const [reposRes, orgsRes, eventsRes] = await Promise.all([
    fetchGitHubJson<RestRepo[]>(
      `/users/${encodeURIComponent(user.login)}/repos?per_page=30&sort=pushed&type=owner`,
    ),
    fetchGitHubJson<Array<{ login: string }>>(
      `/users/${encodeURIComponent(user.login)}/orgs?per_page=10`,
    ),
    fetchGitHubJson<RestPublicEvent[]>(
      `/users/${encodeURIComponent(user.login)}/events/public?per_page=100`,
    ),
  ]);
  apiCost += 3;

  if (!reposRes.ok) {
    if (reposRes.status === 403 || reposRes.status === 429) {
      throw new CrawlerError(
        'RATE_LIMITED',
        'GitHub public REST rate limit reached. Add GITHUB_TOKEN in .env for 5,000 req/hr.',
        429,
        reposRes.retryAfterSec ?? 60,
      );
    }
    throw new CrawlerError('UPSTREAM_ERROR', 'Failed to read GitHub repositories.', 502);
  }

  const originalRepos = reposRes.data.filter((r) => !r.fork);
  if (originalRepos.length === 0) {
    throw new CrawlerError(
      'EMPTY_PROFILE',
      `@${user.login} has zero public non-fork repositories to sequence.`,
      422,
    );
  }

  // Enrich top 5 flagship repos for accurate language bytes even without a GraphQL token
  const flagship = originalRepos.slice(0, 5);
  onProgress?.(
    2,
    `Inspecting top ${flagship.length} repos for real language bytes & commit clock...`,
  );

  const allCommits: RawCommit[] = [];
  const enriched = await mapBounded(flagship, 3, async (repo, idx) => {
    const langRes = await fetchGitHubJson<Record<string, number>>(
      `/repos/${encodeURIComponent(user.login)}/${encodeURIComponent(repo.name)}/languages`,
    );
    apiCost += 1;
    // Deep README/tree/commit inspection only on top 2 repos in unauthenticated mode to stay quota-friendly
    if (idx < 2) {
      const extra = await enrichRepoViaRest(
        user.login,
        repo.name,
        repo.default_branch || 'main',
        false,
        false,
      );
      apiCost += extra.apiCalls;
      allCommits.push(...extra.commits);
      return {
        languages: langRes.ok ? langRes.data : {},
        ...extra,
      };
    }
    return {
      languages: langRes.ok ? langRes.data : {},
      treeStats: undefined,
      dependencies: [] as string[],
      readmeContent: null as string | null,
      commits: [] as RawCommit[],
      apiCalls: 0,
    };
  });

  onProgress?.(3, `Computing project complexity & architecture signals...`);

  const repos: RawRepo[] = originalRepos.map((repo, idx) => {
    const extra = enriched[idx];
    const conservativeFallback = Math.round(
      Math.min(18_000, 1200 + Math.log1p(Math.max(0, repo.size)) * 2200),
    );
    const languages: Record<string, number> =
      extra && Object.keys(extra.languages).length > 0
        ? extra.languages
        : repo.language
          ? { [repo.language]: conservativeFallback }
          : {};
    const createdMs = Date.parse(repo.created_at);
    const pushedMs = Date.parse(repo.pushed_at);
    const spanWeeks =
      !Number.isNaN(createdMs) && !Number.isNaN(pushedMs)
        ? Math.max(1, Math.round((pushedMs - createdMs) / (1000 * 60 * 60 * 24 * 7)))
        : 4;

    return {
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      isFork: repo.fork,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      watchers: repo.watchers_count,
      diskUsageKb: repo.size,
      createdAt: repo.created_at,
      pushedAt: repo.pushed_at,
      primaryLanguage: repo.language,
      languages,
      topics: repo.topics ?? [],
      license: repo.license?.spdx_id ?? null,
      commitCount: Math.max(extra?.commits.length ?? 0, Math.min(80, Math.max(3, Math.round(repo.size / 18)))),
      activeSpanWeeks: spanWeeks,
      treeStats: extra?.treeStats,
      dependencies: extra?.dependencies ?? [],
      readmeContent: extra?.readmeContent ?? null,
    };
  });

  onProgress?.(4, `Decoding public collaboration events & circadian commit rhythm...`);

  const events = eventsRes.ok && Array.isArray(eventsRes.data) ? eventsRes.data : [];
  let externalPrsOpened = 0;
  let externalPrsMerged = 0;
  let prReviewsGiven = 0;
  let externalIssuesOpened = 0;
  const externalRepoSet = new Set<string>();
  const calendarMap = new Map<string, number>();

  for (const ev of events) {
    const repoFull = ev.repo?.name ?? '';
    const isExternal =
      repoFull.length > 0 && !repoFull.toLowerCase().startsWith(`${user.login.toLowerCase()}/`);

    if (ev.created_at) {
      const day = ev.created_at.slice(0, 10);
      const weight = ev.type === 'PushEvent' ? Math.max(1, ev.payload?.commits?.length ?? 1) : 1;
      calendarMap.set(day, (calendarMap.get(day) ?? 0) + weight);
    }

    if (ev.type === 'PullRequestEvent' && isExternal) {
      externalPrsOpened++;
      if (ev.payload?.pull_request?.merged) externalPrsMerged++;
      externalRepoSet.add(repoFull);
    } else if (ev.type === 'PullRequestReviewEvent') {
      prReviewsGiven++;
      if (isExternal) externalRepoSet.add(repoFull);
    } else if (ev.type === 'IssuesEvent' && isExternal) {
      externalIssuesOpened++;
      externalRepoSet.add(repoFull);
    }
  }

  for (const c of allCommits) {
    const d = c.date ?? extractLocalTimeParts(c.authoredDate).date;
    calendarMap.set(d, (calendarMap.get(d) ?? 0) + 1);
  }

  const yearsSet = new Set<number>();
  for (const r of repos) {
    const y = new Date(r.createdAt).getUTCFullYear();
    if (!Number.isNaN(y)) yearsSet.add(y);
  }
  yearsSet.add(new Date().getUTCFullYear());

  const yearly: RawYearActivity[] = Array.from(yearsSet)
    .sort((a, b) => a - b)
    .slice(-5)
    .map((year) => {
      const cal: RawContributionDay[] = [];
      for (const [date, count] of calendarMap.entries()) {
        if (date.startsWith(`${year}-`)) cal.push({ date, count });
      }
      const calTotal = cal.reduce((s, x) => s + x.count, 0);
      const repoBonus =
        repos.filter((r) => new Date(r.createdAt).getUTCFullYear() === year).length * 16;
      const total = Math.max(calTotal, repoBonus);
      return {
        year,
        totalContributions: total,
        commitContributions: Math.round(total * 0.8),
        prContributions: Math.round(total * 0.1),
        reviewContributions: Math.round(total * 0.05),
        issueContributions: Math.round(total * 0.05),
        calendar: cal,
      };
    });

  const orgs = orgsRes.ok && Array.isArray(orgsRes.data) ? orgsRes.data.map((o) => o.login) : [];
  const collab: RawCollaboration = {
    externalPrsOpened,
    externalPrsMerged,
    prReviewsGiven,
    externalIssuesOpened,
    uniqueCollaborators: Math.min(40, externalRepoSet.size * 2 + orgs.length * 2),
    orgMemberships: orgs.length,
    externalReposContributedTo: Array.from(externalRepoSet).slice(0, 10),
    ownedReposWithExternalContributors: repos.filter((r) => r.forks >= 2).length,
  };

  const rawGenome: RawGenome = {
    profile: {
      githubId: user.id,
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio,
      company: user.company,
      location: user.location,
      followers: user.followers,
      following: user.following,
      createdAt: user.created_at,
      orgs,
    },
    repos,
    commits: allCommits,
    yearly,
    collab,
    meta: {
      sampled: true,
      fetchedAt: new Date().toISOString(),
      apiCost,
      version: 1,
    },
  };

  const heatmap52w = buildHeatmap52wFromYearly(yearly, allCommits);
  return { rawGenome, heatmap52w, mode: 'public-rest' };
}

export async function crawlGitHubProfile(
  rawUsername: string,
  onProgress?: CrawlProgressCallback,
): Promise<CrawlOutput> {
  const check = validateGithubUsername(rawUsername);
  if (!check.valid) {
    throw new CrawlerError(
      'INVALID_USERNAME',
      check.error ?? 'Invalid GitHub username.',
      400,
    );
  }

  if (env.githubToken) {
    return crawlViaGraphQLAndRest(check.cleaned, onProgress);
  }
  return crawlViaPublicRest(check.cleaned, onProgress);
}
