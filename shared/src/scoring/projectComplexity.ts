import type { RepoTier } from '../types/dna.js';
import type { RawGenome, RawRepo } from '../types/genome.js';
import type {
  GeneBreakdown,
  PopulationStatsSnapshot,
  ScoredRepo,
} from '../types/scoring.js';
import { normalizeFrameworkToken } from '../dictionaries/frameworks.js';
import { getLanguageColor } from '../dictionaries/languages.js';
import { clamp, estimatePercentile, logScore, round1, scoreToGrade } from './math.js';

export interface ProjectComplexityOutput {
  pciBreakdown: GeneBreakdown;
  topRepos: ScoredRepo[];
  scoredRepos: ScoredRepo[];
  allScoredReposCount: number;
  repoCountsByTier: Record<RepoTier, number>;
  avgReadmeQuality: number;
}

/**
 * Evaluates Markdown README quality on a [0..1] scale.
 */
export function evaluateReadmeQuality(content: string | null | undefined): number {
  if (!content || content.trim().length < 20) return 0;

  const words = content.trim().split(/\s+/).length;
  // Sweet spot 250 - 2500 words
  const lengthScore =
    words < 60
      ? (words / 60) * 0.1
      : words <= 2500
        ? clamp(0.1 + ((words - 60) / 500) * 0.15, 0.1, 0.25)
        : 0.25;

  const headings = (content.match(/^#{1,4}\s+.+/gm) ?? []).length;
  const headingScore = clamp(headings / 4, 0, 1) * 0.15;

  const hasInstallOrUsage =
    /(install|getting started|quick\s*start|usage|setup|run locally|architecture|features)/i.test(
      content,
    );
  const structureScore = hasInstallOrUsage ? 0.2 : 0;

  const codeBlocks = Math.floor((content.match(/```/g) ?? []).length / 2);
  const codeScore = clamp(codeBlocks / 2, 0, 1) * 0.15;

  const hasMedia = /(!\[.*?\]\(.*?\)|<img\s|\.gif|\.png|\.webp|youtube|demo)/i.test(content);
  const mediaScore = hasMedia ? 0.15 : 0;

  const hasLinksOrBadges = /(shields\.io|badge|https?:\/\/)/i.test(content);
  const linkScore = hasLinksOrBadges ? 0.1 : 0;

  return round1(clamp(lengthScore + headingScore + structureScore + codeScore + mediaScore + linkScore, 0, 1) * 100) / 100;
}

export function classifyRepoTier(pci: number): RepoTier {
  if (pci > 65) return 'product';
  if (pci >= 30) return 'project';
  return 'practice';
}

export function scoreSingleRepo(repo: RawRepo): ScoredRepo {
  const stats = repo.treeStats;
  const estimatedFiles =
    stats?.sourceFileCount ?? Math.max(1, Math.round(Math.sqrt(Math.max(1, repo.diskUsageKb)) * 1.4));
  const maxDepth = stats?.maxFolderDepth ?? (estimatedFiles > 25 ? 4 : estimatedFiles > 8 ? 2 : 1);
  const depCount = repo.dependencies?.length ?? 0;
  const readmeQuality = evaluateReadmeQuality(repo.readmeContent);

  const fileScore = logScore(estimatedFiles, 420); // 20%
  const depthScore = clamp((maxDepth / 6) * 100, 0, 100); // 10%
  const depScore = logScore(depCount, 45); // 15%
  const readmeScore = readmeQuality * 100; // 15%
  const commitMaturity =
    logScore(repo.commitCount, 220) * 0.65 + logScore(repo.activeSpanWeeks, 36) * 0.35; // 15%

  const flags = {
    ci: Boolean(stats?.hasCi),
    tests: Boolean(stats?.hasTests),
    docker: Boolean(stats?.hasDocker),
    license: Boolean(repo.license),
    releases: Boolean(stats?.hasReleases),
  };
  const maturityFlagsScore =
    (flags.ci ? 26 : 0) +
    (flags.tests ? 26 : 0) +
    (flags.docker ? 18 : 0) +
    (flags.license ? 15 : 0) +
    (flags.releases ? 15 : 0); // 15%

  const communityScore = logScore(repo.stars * 2 + repo.forks * 3, 180); // 10%

  let pci =
    fileScore * 0.2 +
    depthScore * 0.1 +
    depScore * 0.15 +
    readmeScore * 0.15 +
    commitMaturity * 0.15 +
    maturityFlagsScore * 0.15 +
    communityScore * 0.1;

  // Mild anti-gaming penalty: single giant upload with >= 25 files but <= 2 commits
  if (estimatedFiles >= 25 && repo.commitCount <= 2) {
    pci *= 0.72;
  }

  const roundedPci = Math.round(clamp(pci, 0, 100));

  const stackSet = new Set<string>();
  if (repo.primaryLanguage) stackSet.add(repo.primaryLanguage);
  for (const dep of repo.dependencies ?? []) {
    const { canonical, isMajor } = normalizeFrameworkToken(dep);
    if (isMajor) stackSet.add(canonical);
  }

  return {
    name: repo.name,
    fullName: repo.fullName,
    description: repo.description,
    primaryLanguage: repo.primaryLanguage,
    languageColor: getLanguageColor(repo.primaryLanguage ?? 'TypeScript'),
    pci: roundedPci,
    tier: classifyRepoTier(roundedPci),
    readmeQuality,
    stars: repo.stars,
    forks: repo.forks,
    commitCount: repo.commitCount,
    stack: Array.from(stackSet).slice(0, 7),
    flags,
    createdAt: repo.createdAt,
    pushedAt: repo.pushedAt,
  };
}

/**
 * User-level Project Complexity Index (PCI):
 * Uses mean of the TOP 5 non-fork repositories × breadth factor so small lab/practice repos
 * never drag down a student's real engineering work.
 */
export function scoreProjectComplexity(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot,
): ProjectComplexityOutput {
  const nonForkRepos = raw.repos.filter((r) => !r.isFork);
  const scored = nonForkRepos.map(scoreSingleRepo).sort((a, b) => b.pci - a.pci);

  const repoCountsByTier: Record<RepoTier, number> = {
    practice: 0,
    project: 0,
    product: 0,
  };
  for (const r of scored) {
    repoCountsByTier[r.tier] += 1;
  }

  const topK = scored.slice(0, 5);
  const meanTopK =
    topK.length > 0 ? topK.reduce((acc, r) => acc + r.pci, 0) / topK.length : 0;

  const substantialCount = repoCountsByTier.project + repoCountsByTier.product;
  // Breadth multiplier: 1 substantial repo = 0.86, 3+ = 1.0, 6+ = 1.06
  const breadthFactor =
    scored.length === 0
      ? 0
      : clamp(0.78 + Math.min(substantialCount, 6) * 0.048, 0.78, 1.06);

  const pciValue = Math.round(clamp(meanTopK * breadthFactor, 0, 100));
  const percentile = estimatePercentile(pciValue, popStats.percentileCurves.pci);

  const avgReadmeQuality =
    topK.length > 0
      ? round1((topK.reduce((acc, r) => acc + r.readmeQuality, 0) / topK.length) * 100) / 100
      : 0;

  return {
    pciBreakdown: {
      value: pciValue,
      percentile,
      grade: scoreToGrade(pciValue),
      inputs: {
        nonForkReposEvaluated: scored.length,
        productTierRepos: repoCountsByTier.product,
        projectTierRepos: repoCountsByTier.project,
        practiceTierRepos: repoCountsByTier.practice,
        top5MeanPci: round1(meanTopK),
        avgReadmeQuality: `${Math.round(avgReadmeQuality * 100)}%`,
      },
      explanation:
        scored.length === 0
          ? ['No original (non-fork) public repositories found yet. Create an original project to unlock Project Complexity scoring.']
          : [
              `Evaluated ${scored.length} original repos: ${repoCountsByTier.product} Product, ${repoCountsByTier.project} Project, and ${repoCountsByTier.practice} Practice tier.`,
              `Top-5 fairness weighting prevents small practice/homework repos from penalizing your flagship work (Top-5 avg: ${round1(meanTopK)}).`,
              `Flagship repository "${topK[0].name}" scored ${topK[0].pci}/100 (${topK[0].tier} tier) with ${Math.round(topK[0].readmeQuality * 100)}% README quality.`,
            ],
    },
    topRepos: scored.slice(0, 8),
    scoredRepos: scored.slice(0, 30),
    allScoredReposCount: scored.length,
    repoCountsByTier,
    avgReadmeQuality,
  };
}
