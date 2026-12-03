import type {
  BattleCategoryRow,
  BattleParticipantSummary,
  BattleResult,
  DnaProfile,
  GeneKey,
} from '../types/scoring.js';
import { clamp } from './math.js';

const CATEGORY_SPECS: { key: GeneKey | 'devScore'; label: string; maxScore: number }[] = [
  { key: 'devScore', label: 'Overall DevScore', maxScore: 1000 },
  { key: 'pci', label: 'Project Complexity', maxScore: 100 },
  { key: 'lvs', label: 'Learning Velocity', maxScore: 100 },
  { key: 'collab', label: 'Collaboration DNA', maxScore: 100 },
  { key: 'consistency', label: 'Commit Consistency', maxScore: 100 },
  { key: 'diversity', label: 'Language Diversity', maxScore: 100 },
  { key: 'impact', label: 'Community Impact', maxScore: 100 },
];

function toParticipantSummary(p: DnaProfile): BattleParticipantSummary {
  return {
    username: p.profile.login,
    displayName: p.profile.name || p.profile.login,
    avatarUrl: p.profile.avatarUrl,
    archetype: p.archetype.title,
    devScore: p.devScore,
    rarityTier: p.rarity.tier,
    rarityShare: p.rarity.sharePercent,
    rhythmLabel: p.rhythm.label,
    topLanguages: p.languages.slice(0, 4),
    genes: p.geneScores,
  };
}

/**
 * Head-to-head DNA Battle comparison + Complementary DNA Compatibility %.
 */
export function compareDnaProfiles(a: DnaProfile, b: DnaProfile): BattleResult {
  const categories: BattleCategoryRow[] = CATEGORY_SPECS.map((spec) => {
    const scoreA = spec.key === 'devScore' ? a.devScore : a.geneScores[spec.key];
    const scoreB = spec.key === 'devScore' ? b.devScore : b.geneScores[spec.key];
    const delta = Math.round(scoreA - scoreB);
    const winner: 'a' | 'b' | 'tie' = delta > 0 ? 'a' : delta < 0 ? 'b' : 'tie';
    return {
      key: spec.key,
      label: spec.label,
      scoreA,
      scoreB,
      maxScore: spec.maxScore,
      winner,
      delta: Math.abs(delta),
    };
  });

  // Count wins across the 6 genes (excluding headline devScore so it's 6-round + tiebreaker)
  const geneRows = categories.filter((c) => c.key !== 'devScore');
  const winsA = geneRows.filter((c) => c.winner === 'a').length;
  const winsB = geneRows.filter((c) => c.winner === 'b').length;
  const ties = geneRows.filter((c) => c.winner === 'tie').length;

  let overallWinner: 'a' | 'b' | 'tie' = 'tie';
  if (winsA > winsB) overallWinner = 'a';
  else if (winsB > winsA) overallWinner = 'b';
  else if (a.devScore > b.devScore) overallWinner = 'a';
  else if (b.devScore > a.devScore) overallWinner = 'b';

  // Complementary DNA Compatibility % (ideal hackathon/project partner score)
  // 1) Coverage: max(geneA, geneB) averaged across all 6 genes (together, do you cover weaknesses?)
  const geneKeys: GeneKey[] = ['pci', 'lvs', 'collab', 'consistency', 'diversity', 'impact'];
  const teamCoverage =
    geneKeys.reduce((acc, k) => acc + Math.max(a.geneScores[k], b.geneScores[k]), 0) /
    geneKeys.length;

  // 2) Complementarity bonus: pairs where one shines where the other is weaker
  const complementarity =
    geneKeys.reduce((acc, k) => acc + Math.abs(a.geneScores[k] - b.geneScores[k]), 0) /
    geneKeys.length;
  const compBonus = clamp(complementarity * 0.45, 0, 18);

  // 3) Language synergy: at least 1 shared language for communication + unique languages for breadth
  const langsA = new Set(a.languages.slice(0, 5).map((l) => l.name));
  const langsB = new Set(b.languages.slice(0, 5).map((l) => l.name));
  const sharedLangs = Array.from(langsA).filter((l) => langsB.has(l));
  const uniqueUnion = new Set([...langsA, ...langsB]).size;
  const langScore = (sharedLangs.length > 0 ? 12 : 4) + clamp((uniqueUnion - sharedLangs.length) * 2.5, 0, 10);

  const compatibilityScore = Math.round(clamp(teamCoverage * 0.68 + compBonus + langScore, 25, 99));

  const compatibilityLabel =
    compatibilityScore >= 85
      ? 'Unstoppable Hackathon Duo'
      : compatibilityScore >= 72
        ? 'High-Synergy Engineering Pair'
        : compatibilityScore >= 58
          ? 'Balanced Collaborators'
          : 'Distinct Specialist Pair';

  const synergyHighlights: string[] = [];
  if (sharedLangs.length > 0) {
    synergyHighlights.push(`Shared core fluency in ${sharedLangs.slice(0, 3).join(', ')} for fast handoffs.`);
  } else {
    synergyHighlights.push('Zero language overlap — ideal for full polyglot cross-disciplinary builds.');
  }

  const bestGeneA = [...geneKeys].sort((x, y) => a.geneScores[y] - a.geneScores[x])[0];
  const bestGeneB = [...geneKeys].sort((x, y) => b.geneScores[y] - b.geneScores[x])[0];
  if (bestGeneA !== bestGeneB) {
    synergyHighlights.push(
      `@${a.profile.login}'s peak ${bestGeneA.toUpperCase()} complements @${b.profile.login}'s peak ${bestGeneB.toUpperCase()}.`,
    );
  }
  if (a.rhythm.label !== b.rhythm.label) {
    synergyHighlights.push(
      `${a.rhythm.label} × ${b.rhythm.label} schedule pairing expands your team's active hours.`,
    );
  }

  return {
    a: toParticipantSummary(a),
    b: toParticipantSummary(b),
    categories,
    winsA,
    winsB,
    ties,
    overallWinner,
    compatibilityScore,
    compatibilityLabel,
    synergyHighlights,
  };
}
