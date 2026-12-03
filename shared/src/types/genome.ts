export interface RawProfile {
  githubId: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  followers: number;
  following: number;
  createdAt: string;
  orgs: string[];
}

export interface RawRepoTreeStats {
  sourceFileCount: number;
  totalFileCount: number;
  maxFolderDepth: number;
  avgFolderDepth: number;
  hasCi: boolean;
  hasTests: boolean;
  hasDocker: boolean;
  hasReleases: boolean;
}

export interface RawRepo {
  name: string;
  fullName: string;
  description: string | null;
  isFork: boolean;
  stars: number;
  forks: number;
  watchers: number;
  diskUsageKb: number;
  createdAt: string;
  pushedAt: string;
  primaryLanguage: string | null;
  languages: Record<string, number>;
  topics: string[];
  license: string | null;
  commitCount: number;
  activeSpanWeeks: number;
  treeStats?: RawRepoTreeStats;
  dependencies: string[];
  readmeContent?: string | null;
}

export interface RawCommit {
  repo: string;
  /** Original ISO timestamp with timezone offset (e.g., 2026-03-14T01:42:10+05:00) */
  authoredDate: string;
  /** Optional pre-parsed local hour (0-23); derived from authoredDate if omitted */
  localHour?: number;
  /** Optional pre-parsed weekday (0=Sun..6=Sat); derived from authoredDate if omitted */
  weekday?: number;
  /** YYYY-MM-DD in local date */
  date?: string;
  additions?: number;
  deletions?: number;
}

export interface RawContributionDay {
  date: string;
  count: number;
}

export interface RawYearActivity {
  year: number;
  totalContributions: number;
  commitContributions: number;
  prContributions: number;
  reviewContributions: number;
  issueContributions: number;
  calendar: RawContributionDay[];
}

export interface RawCollaboration {
  externalPrsOpened: number;
  externalPrsMerged: number;
  prReviewsGiven: number;
  externalIssuesOpened: number;
  uniqueCollaborators: number;
  orgMemberships: number;
  externalReposContributedTo: string[];
  ownedReposWithExternalContributors: number;
}

export interface RawGenomeMeta {
  sampled: boolean;
  fetchedAt: string;
  apiCost: number;
  version: number;
}

/**
 * Normalized intermediate snapshot stored in MongoDB.
 * Pure scoring operates strictly on RawGenome -> DnaProfile with zero network I/O.
 */
export interface RawGenome {
  profile: RawProfile;
  repos: RawRepo[];
  commits: RawCommit[];
  yearly: RawYearActivity[];
  collab: RawCollaboration;
  meta: RawGenomeMeta;
}
