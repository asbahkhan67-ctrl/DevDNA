import type { CollaborationStyle } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type { GeneBreakdown, PopulationStatsSnapshot } from '../types/scoring.js';
import { clamp, estimatePercentile, logScore, scoreToGrade } from './math.js';

export interface CollaborationOutput {
  collabBreakdown: GeneBreakdown;
  style: CollaborationStyle;
}

/**
 * Collaboration DNA: scores external merged PRs, PR reviews, unique collaborators,
 * community stars/forks, org memberships, and external issues.
 */
export function scoreCollaborationDna(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot,
): CollaborationOutput {
  const c = raw.collab;
  const nonForkRepos = raw.repos.filter((r) => !r.isFork);
  const totalStars = nonForkRepos.reduce((sum, r) => sum + r.stars, 0);
  const totalForks = nonForkRepos.reduce((sum, r) => sum + r.forks, 0);

  const extPrScore = logScore(c.externalPrsMerged, 40); // 30%
  const reviewsScore = logScore(c.prReviewsGiven, 60); // 15%
  const collabUsersScore = logScore(c.uniqueCollaborators, 25); // 15%
  const communityScore = logScore(totalStars + totalForks * 2, 300); // 20%
  const orgsScore = logScore(c.orgMemberships + raw.profile.orgs.length * 0.5, 6); // 10%
  const issuesScore = logScore(c.externalIssuesOpened, 30); // 10%

  const collabValue = Math.round(
    clamp(
      extPrScore * 0.3 +
        reviewsScore * 0.15 +
        collabUsersScore * 0.15 +
        communityScore * 0.2 +
        orgsScore * 0.1 +
        issuesScore * 0.1,
      0,
      100,
    ),
  );

  let style: CollaborationStyle = 'Lone Wolf';
  if (
    c.ownedReposWithExternalContributors >= 2 ||
    (c.uniqueCollaborators >= 8 && totalStars >= 50)
  ) {
    style = 'Maintainer';
  } else if (c.externalPrsMerged >= 5 || c.prReviewsGiven >= 10) {
    style = 'Open-Source Contributor';
  } else if (
    c.uniqueCollaborators >= 2 ||
    c.orgMemberships >= 1 ||
    c.externalPrsMerged >= 1
  ) {
    style = 'Team Player';
  }

  const percentile = estimatePercentile(collabValue, popStats.percentileCurves.collab);

  return {
    style,
    collabBreakdown: {
      value: collabValue,
      percentile,
      grade: scoreToGrade(collabValue),
      inputs: {
        style,
        externalPrsMerged: c.externalPrsMerged,
        prReviewsGiven: c.prReviewsGiven,
        uniqueCollaborators: c.uniqueCollaborators,
        orgs: Math.max(c.orgMemberships, raw.profile.orgs.length),
        starsAndForks: totalStars + totalForks,
      },
      explanation: [
        `Collaboration Style: ${style}.`,
        `Counted ${c.externalPrsMerged} merged external PR${c.externalPrsMerged === 1 ? '' : 's'}, ${c.prReviewsGiven} code review${c.prReviewsGiven === 1 ? '' : 's'}, and ${c.uniqueCollaborators} unique collaborator${c.uniqueCollaborators === 1 ? '' : 's'}.`,
        `Public repositories earned ${totalStars} stars and ${totalForks} forks across ${nonForkRepos.length} original projects.`,
      ],
    },
  };
}
