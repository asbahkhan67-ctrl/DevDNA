import {
  compareDnaProfiles,
  type BattleResult,
  type RarityTier,
} from '@devdna/shared';
import type { LeaderboardPodiumEntry } from '@/components/slots/21st/LeaderboardPodiumSlot';
import type { LeaderboardEntry } from '@/components/slots/21st/LeaderboardSlot';
import {
  UNIVERSITIES,
  validateGithubUsername,
  type AuthUser,
  type UniversityOption,
} from '@/services/devdnaClient';
import {
  getFullPreviewProfile,
  type FullDeveloperBundle,
} from '@/services/previewProfiles';

/**
 * Preview Campus Leaderboard & DNA Battle adapter powered 100% by
 * the real `@devdna/shared` scoring engine (`scoreRawGenome`, `compareDnaProfiles`).
 * Every leaderboard row matches its `/u/:username` Dashboard score 1-for-1.
 */

export interface CampusRosterSeed {
  username: string;
  universitySlug: string;
  region: 'pakistan' | 'global';
  weeklyDelta: number;
}

export const CAMPUS_ROSTER_SEEDS: CampusRosterSeed[] = [
  // University of Mianwali (Featured Home Campus)
  { username: 'asbahkhan67-ctrl', universitySlug: 'university-of-mianwali', region: 'pakistan', weeklyDelta: 3 },
  { username: 'ayesha-umw', universitySlug: 'university-of-mianwali', region: 'pakistan', weeklyDelta: 2 },
  { username: 'hamza-umw', universitySlug: 'university-of-mianwali', region: 'pakistan', weeklyDelta: 1 },
  { username: 'usman-umw', universitySlug: 'university-of-mianwali', region: 'pakistan', weeklyDelta: 0 },
  { username: 'fatima-umw', universitySlug: 'university-of-mianwali', region: 'pakistan', weeklyDelta: 2 },
  { username: 'bilal-umw', universitySlug: 'university-of-mianwali', region: 'pakistan', weeklyDelta: -1 },
  // Partner Pakistan Campuses
  { username: 'zainab-nust', universitySlug: 'nust-islamabad', region: 'pakistan', weeklyDelta: 1 },
  { username: 'saad-fast', universitySlug: 'fast-nuces', region: 'pakistan', weeklyDelta: 2 },
  { username: 'hira-lums', universitySlug: 'lums-lahore', region: 'pakistan', weeklyDelta: 0 },
  { username: 'omar-comsats', universitySlug: 'comsats-university', region: 'pakistan', weeklyDelta: -1 },
  { username: 'taha-uet', universitySlug: 'uet-lahore', region: 'pakistan', weeklyDelta: 1 },
  // Global Benchmarks
  { username: 'torvalds', universitySlug: 'independent-developer', region: 'global', weeklyDelta: 0 },
  { username: 'gaearon', universitySlug: 'independent-developer', region: 'global', weeklyDelta: 1 },
  { username: 'shadcn', universitySlug: 'independent-developer', region: 'global', weeklyDelta: 4 },
];

export type LeaderboardScope = 'university-of-mianwali' | 'pakistan' | 'global' | string;

export interface CampusLeaderboardRow extends LeaderboardEntry {
  username: string;
  universitySlug: string;
  region: 'pakistan' | 'global';
  rarityTier: RarityTier;
  devScorePercentile: number;
  rhythmLabel: string;
}

export interface CampusAggregateStats {
  scopeLabel: string;
  activeGenomes: number;
  meanScore: number;
  topLanguage: string;
  topScore: number;
  featuredUniversity: UniversityOption | null;
}

export interface LeaderboardPayload {
  rows: CampusLeaderboardRow[];
  podium: LeaderboardPodiumEntry[];
  stats: CampusAggregateStats;
}

const RARITY_TITLE: Record<RarityTier, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

function findUniversityBySlug(slug: string): UniversityOption | null {
  return UNIVERSITIES.find((u) => u.slug === slug) ?? null;
}

/**
 * Computes real engine-scored leaderboard rankings for a given scope
 * (`university-of-mianwali`, `pakistan`, `global`, or any known university slug).
 * Also dynamically includes the currently signed-in preview user if they aren't already in the roster!
 */
export function getCampusLeaderboard(
  rawScope: LeaderboardScope,
  currentUser?: AuthUser | null,
  searchQuery = '',
): LeaderboardPayload {
  const scope = rawScope.trim().toLowerCase() || 'university-of-mianwali';
  const seeds = [...CAMPUS_ROSTER_SEEDS];

  // Dynamically merge signed-in user into their chosen university if new
  if (currentUser) {
    const existing = seeds.some(
      (s) => s.username.toLowerCase() === currentUser.githubUsername.toLowerCase(),
    );
    if (!existing) {
      const uni = findUniversityBySlug(currentUser.universitySlug);
      seeds.push({
        username: currentUser.githubUsername,
        universitySlug: currentUser.universitySlug,
        region: uni?.country === 'Pakistan' ? 'pakistan' : 'global',
        weeklyDelta: 4,
      });
    }
  }

  const filteredSeeds = seeds.filter((seed) => {
    if (scope === 'global' || scope === 'all') return true;
    if (scope === 'pakistan') return seed.region === 'pakistan';
    return seed.universitySlug === scope;
  });

  // Compute every entry through the real Phase 2 `@devdna/shared` engine
  const computed = filteredSeeds.map((seed) => {
    const bundle = getFullPreviewProfile(seed.username);
    const { profile } = bundle;
    const uni = findUniversityBySlug(seed.universitySlug);
    const isSignedIn =
      currentUser &&
      currentUser.githubUsername.toLowerCase() === seed.username.toLowerCase();

    return {
      username: bundle.username,
      universitySlug: seed.universitySlug,
      universityName: uni?.name ?? bundle.universityName,
      region: seed.region,
      displayName: isSignedIn ? currentUser.fullName : profile.profile.name || bundle.username,
      score: profile.devScore,
      streak: Math.max(4, profile.rhythm.longestStreak),
      moved: seed.weeklyDelta,
      archetype: profile.archetype.title,
      rarityTier: profile.rarity.tier,
      rarityLabel: RARITY_TITLE[profile.rarity.tier],
      primaryLanguage: profile.languages[0]?.name ?? 'TypeScript',
      devScorePercentile: profile.devScorePercentile,
      rhythmLabel: profile.rhythm.label,
    };
  });

  // Deterministic ranking: DevScore DESC -> Streak DESC -> Handle ASC
  computed.sort(
    (a, b) =>
      b.score - a.score ||
      b.streak - a.streak ||
      a.username.localeCompare(b.username),
  );

  const rankedAll: CampusLeaderboardRow[] = computed.map((item, idx) => ({
    id: item.username.toLowerCase(),
    rank: idx + 1,
    username: item.username,
    name: item.displayName,
    handle: `@${item.username}`,
    score: item.score,
    streak: item.streak,
    moved: item.moved,
    university: item.universityName,
    universitySlug: item.universitySlug,
    region: item.region,
    archetype: item.archetype,
    rarity: item.rarityLabel,
    rarityTier: item.rarityTier,
    primaryLanguage: item.primaryLanguage,
    devScorePercentile: item.devScorePercentile,
    rhythmLabel: item.rhythmLabel,
  }));

  // Top-3 podium comes from the full scope before text search filtering
  const podium: LeaderboardPodiumEntry[] = rankedAll.slice(0, 3).map((row) => ({
    userId: row.username,
    userName: row.name,
    handle: row.handle,
    university: row.university,
    primaryLanguage: row.primaryLanguage,
    rank: row.rank,
    value: row.score,
  }));

  // Apply safe plain-text search filter for the table
  const q = searchQuery.trim().toLowerCase();
  const rows = q
    ? rankedAll.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.username.toLowerCase().includes(q) ||
          (r.university ?? '').toLowerCase().includes(q) ||
          (r.primaryLanguage ?? '').toLowerCase().includes(q) ||
          (r.archetype ?? '').toLowerCase().includes(q),
      )
    : rankedAll;

  // Compute scope aggregate stats
  const langFreq = new Map<string, number>();
  for (const r of rankedAll) {
    if (r.primaryLanguage) {
      langFreq.set(r.primaryLanguage, (langFreq.get(r.primaryLanguage) ?? 0) + 1);
    }
  }
  const topLanguage =
    Array.from(langFreq.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'TypeScript';

  const meanScore =
    rankedAll.length > 0
      ? Math.round(rankedAll.reduce((acc, r) => acc + r.score, 0) / rankedAll.length)
      : 0;

  const matchedUni = findUniversityBySlug(scope);
  const scopeLabel =
    scope === 'global' || scope === 'all'
      ? 'Global Hall of Fame'
      : scope === 'pakistan'
        ? 'Pakistan Universities'
        : matchedUni?.name ?? 'University Leaderboard';

  return {
    rows,
    podium,
    stats: {
      scopeLabel,
      activeGenomes: rankedAll.length,
      meanScore,
      topLanguage,
      topScore: rankedAll[0]?.score ?? 0,
      featuredUniversity: matchedUni,
    },
  };
}

export type BattleComparisonResponse =
  | {
      ok: true;
      battle: BattleResult;
      bundleA: FullDeveloperBundle;
      bundleB: FullDeveloperBundle;
    }
  | {
      ok: false;
      error: string;
    };

export function runPreviewBattle(
  rawA: string,
  rawB: string,
): BattleComparisonResponse {
  const checkA = validateGithubUsername(rawA);
  if (!checkA.valid) {
    return { ok: false, error: `Challenger A: ${checkA.error ?? 'Invalid GitHub handle.'}` };
  }
  const checkB = validateGithubUsername(rawB);
  if (!checkB.valid) {
    return { ok: false, error: `Challenger B: ${checkB.error ?? 'Invalid GitHub handle.'}` };
  }
  if (checkA.cleaned.toLowerCase() === checkB.cleaned.toLowerCase()) {
    return {
      ok: false,
      error: 'Choose two different GitHub handles to run a head-to-head DNA Battle.',
    };
  }

  const bundleA = getFullPreviewProfile(checkA.cleaned);
  const bundleB = getFullPreviewProfile(checkB.cleaned);
  const battle = compareDnaProfiles(bundleA.profile, bundleB.profile);

  return { ok: true, battle, bundleA, bundleB };
}

export interface PresetMatchup {
  label: string;
  subtitle: string;
  a: string;
  b: string;
}

export const PRESET_MATCHUPS: PresetMatchup[] = [
  {
    label: 'Student vs Legend (Live)',
    subtitle: '@asbahkhan67-ctrl vs @gaearon',
    a: 'asbahkhan67-ctrl',
    b: 'gaearon',
  },
  {
    label: 'Kernel vs Design UI (Live)',
    subtitle: '@torvalds vs @shadcn',
    a: 'torvalds',
    b: 'shadcn',
  },
  {
    label: 'UMW Campus Derby',
    subtitle: '@asbahkhan67-ctrl vs @ayesha-umw',
    a: 'asbahkhan67-ctrl',
    b: 'ayesha-umw',
  },
  {
    label: 'Systems Showdown',
    subtitle: '@hamza-umw vs @saad-fast',
    a: 'hamza-umw',
    b: 'saad-fast',
  },
];
