import type { GeneScores, LanguageSlice } from '../types/dna.js';
import type {
  GeneKey,
  ImprovementQuest,
  RhythmAnalysis,
  ScoredRepo,
} from '../types/scoring.js';
import { TECH_ADJACENCY } from '../dictionaries/frameworks.js';

export interface ImprovementPlanInputs {
  genes: GeneScores;
  languages: LanguageSlice[];
  topRepos: ScoredRepo[];
  rhythm: RhythmAnalysis;
  knownTechs: Set<string>;
}

/**
 * Deterministic "Dormant Gene" Improvement Plan Engine.
 * Produces concrete, encouraging, repo-specific quests with estimated +DevScore gains.
 * (Optional Gemini Flash in Phase 6 wraps these structured quests in personalized prose.)
 */
export function buildImprovementPlan(input: ImprovementPlanInputs): ImprovementQuest[] {
  const quests: ImprovementQuest[] = [];
  const topLang = input.languages[0]?.name ?? 'TypeScript';
  const flagship = input.topRepos[0];

  // 1. README Quality opportunity on flagship repo
  if (flagship && flagship.readmeQuality < 0.65) {
    quests.push({
      id: `quest-readme-${flagship.name}`,
      gene: 'pci',
      priority: 'high',
      title: `Upgrade the README on ${flagship.name}`,
      why: `Your flagship repo scored ${Math.round(flagship.readmeQuality * 100)}% on documentation quality. Recruiters judge project maturity in the first 10 seconds.`,
      targetRepo: flagship.name,
      steps: [
        'Add a 1-sentence problem statement and architecture diagram at the top.',
        'Include a copy-paste Quick Start / Installation block with environment variables.',
        'Embed a screenshot or 10-second demo GIF showing the live app.',
      ],
      estimatedEffort: '45 mins',
      expectedScoreGain: 28,
    });
  }

  // 2. Engineering Maturity (CI / Tests) opportunity
  const missingCiRepo = input.topRepos.find((r) => !r.flags.ci || !r.flags.tests);
  if (missingCiRepo && input.genes.pci < 82) {
    quests.push({
      id: `quest-ci-${missingCiRepo.name}`,
      gene: 'pci',
      priority: input.genes.pci < 55 ? 'high' : 'medium',
      title: `Add Automated Tests & GitHub Actions CI to ${missingCiRepo.name}`,
      why: `Adding automated checks moves "${missingCiRepo.name}" closer to Product-tier complexity.`,
      targetRepo: missingCiRepo.name,
      steps: [
        'Write 5–10 core unit tests covering your main business logic.',
        'Create `.github/workflows/ci.yml` to run build + tests on every push.',
        'Add a passing CI badge to your README header.',
      ],
      estimatedEffort: '1–2 hours',
      expectedScoreGain: 34,
    });
  }

  // 3. Collaboration DNA quest
  if (input.genes.collab < 65) {
    quests.push({
      id: 'quest-collab-ext-pr',
      gene: 'collab',
      priority: input.genes.collab < 35 ? 'high' : 'medium',
      title: `Ship Your First External Open-Source PR in ${topLang}`,
      why: 'External merged PRs carry the highest weight (30%) in your Collaboration DNA and add glowing satellite nodes to your 3D helix.',
      steps: [
        `Search GitHub for label:"good first issue" language:${topLang} state:open.`,
        'Fork a well-maintained repo, reproduce the issue locally, and open a clean PR with tests.',
        'Review 1 classmate or teammate PR this week with constructive feedback.',
      ],
      estimatedEffort: '2–3 hours',
      expectedScoreGain: 42,
    });
  }

  // 4. Learning Velocity quest using curated Tech Adjacency Graph
  if (input.genes.lvs < 72) {
    const knownArray = [topLang, ...Array.from(input.knownTechs)];
    let suggested: string[] = [];
    for (const tech of knownArray) {
      const neighbors = TECH_ADJACENCY[tech] ?? [];
      const fresh = neighbors.filter((n) => !input.knownTechs.has(n));
      if (fresh.length > 0) {
        suggested = fresh.slice(0, 2);
        break;
      }
    }
    const nextSkill = suggested[0] ?? 'Docker';
    const altSkill = suggested[1] ?? 'TypeScript';

    quests.push({
      id: `quest-lvs-${nextSkill.toLowerCase().replace(/\s+/g, '-')}`,
      gene: 'lvs',
      priority: input.genes.lvs < 45 ? 'high' : 'medium',
      title: `Trigger a New Genetic Mutation: Adopt ${nextSkill}`,
      why: `Developers with your ${topLang} background get the fastest career leverage by pairing it with ${nextSkill} or ${altSkill}.`,
      steps: [
        `Build a focused weekend mini-project (or upgrade an existing repo) using ${nextSkill}.`,
        'Commit its manifest file (e.g., package.json / Dockerfile / requirements.txt) so DevDNA detects the mutation.',
        'Tag your repository with descriptive GitHub topics.',
      ],
      estimatedEffort: '1 weekend',
      expectedScoreGain: 30,
    });
  }

  // 5. Consistency / Rhythm quest
  if (input.genes.consistency < 65) {
    quests.push({
      id: 'quest-consistency-cadence',
      gene: 'consistency',
      priority: input.genes.consistency < 40 ? 'high' : 'low',
      title: 'Start a 4-Week Steady Commit Cadence',
      why:
        input.rhythm.burstiness > 0.35
          ? 'Your commits arrive in intense bursts separated by quiet stretches. Steady weekly progress raises Consistency without changing your favorite hours.'
          : 'Building a 4-week active streak dramatically boosts your Consistency percentile.',
      steps: [
        'Aim for at least 3 meaningful commits per week rather than one giant weekend upload.',
        'Break features into small, descriptive commits that tell the story of your build.',
        'Re-sequence your DevDNA in 30 days to compare your growth diff!',
      ],
      estimatedEffort: '20 mins / week',
      expectedScoreGain: 26,
    });
  }

  // 6. Language Diversity quest if hyper-specialized
  if (input.genes.diversity < 50) {
    quests.push({
      id: 'quest-diversity-family',
      gene: 'diversity',
      priority: 'low',
      title: 'Explore a Second Programming Paradigm',
      why: 'Adding a complementary second language family widens your Shannon Diversity score and makes your Developer Genotype significantly rarer.',
      steps: [
        topLang === 'Python'
          ? 'Build a typed frontend or API client in TypeScript to complement Python.'
          : 'Build a small CLI utility or data pipeline in Python, Go, or Rust.',
        'Publish it as a clean public repo with a clear README.',
      ],
      estimatedEffort: '1 weekend',
      expectedScoreGain: 22,
    });
  }

  // Sort by priority (high -> medium -> low) then expectedScoreGain desc, keeping top 4-5 quests
  const prioWeight = { high: 3, medium: 2, low: 1 };
  const sorted = quests.sort(
    (a, b) => prioWeight[b.priority] - prioWeight[a.priority] || b.expectedScoreGain - a.expectedScoreGain,
  );

  // Guarantee at least 2 quests even for legendary developers
  if (sorted.length < 2) {
    const weakest = (Object.entries(input.genes) as [GeneKey, number][]).sort(
      (a, b) => a[1] - b[1],
    )[0];
    sorted.push({
      id: `quest-mastery-${weakest[0]}`,
      gene: weakest[0],
      priority: 'low',
      title: `Push Your ${weakest[0].toUpperCase()} Gene into S-Tier`,
      why: 'Your profile is already elite—targeting your lowest relative gene unlocks Legendary balance.',
      steps: [
        'Document architecture decisions in your top repositories and publish a release tag.',
        'Mentor newer contributors by labeling good-first-issues on your flagship project.',
      ],
      estimatedEffort: 'Ongoing',
      expectedScoreGain: 15,
    });
  }

  return sorted.slice(0, 5);
}
