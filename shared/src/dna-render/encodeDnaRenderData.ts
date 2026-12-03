import type { DnaRenderData, DnaRung, DnaSatellite, YearMarker } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type { DnaProfile } from '../types/scoring.js';
import { getLanguageColor } from '../dictionaries/languages.js';
import { clamp, hashStringSeed } from '../scoring/math.js';

/**
 * Pure DNA Geometry Encoder: DnaProfile + RawGenome -> DnaRenderData.
 * Shared identically by the 3D WebGL Three.js engine, 2D SVG Twin, Card Studio PNGs, and README Badges.
 * Every pixel is real data:
 * - Vertical axis: account timeline (Year 1 -> Today)
 * - Rung colors: dominant languages in each slice
 * - Rung thickness/radius: repo PCI complexity
 * - Twist rate: Learning Velocity Score
 * - Satellites: real orgs & external repos contributed to
 * - Starfield density: stars + forks impact
 */
export function encodeDnaRenderData(
  profile: DnaProfile,
  raw?: RawGenome,
): DnaRenderData {
  const seed = hashStringSeed(`${profile.profile.githubId}:${profile.profile.login}`);
  // Twist rate driven by Learning Velocity (1.65 turns for steady specialist -> 3.05 for rapid learner)
  const twistRate = Number((1.65 + (profile.geneScores.lvs / 100) * 1.4).toFixed(2));
  const starfieldDensity = Number(clamp(0.25 + (profile.geneScores.impact / 100) * 0.75, 0.25, 1).toFixed(2));

  const evolution = profile.evolution;
  const totalRungs = clamp(18 + Math.round(evolution.length * 4), 22, 40);
  const topRepos = profile.complexity.topRepos;
  const languages = profile.languages;

  const rungs: DnaRung[] = [];
  for (let i = 0; i < totalRungs; i++) {
    const normalizedY = totalRungs === 1 ? 0.5 : i / (totalRungs - 1);
    const evoIdx = Math.min(
      evolution.length - 1,
      Math.floor(normalizedY * evolution.length),
    );
    const evo = evolution[evoIdx];
    const year = evo?.year ?? new Date().getUTCFullYear();

    // Pick matching repo for this year slice, or cycle through topRepos deterministically
    const yearRepo =
      topRepos.find((r) => new Date(r.createdAt).getUTCFullYear() === year) ??
      topRepos[(i + seed) % Math.max(1, topRepos.length)];

    // Language weighted proportionally to real language genome
    let langName = yearRepo?.primaryLanguage ?? evo?.dominantLanguage ?? languages[0]?.name ?? 'TypeScript';
    if (languages.length > 1 && i % 2 === 1) {
      // Distribute rungs proportionally across top languages
      const pctTarget = ((i * 37 + seed) % 100);
      let acc = 0;
      for (const l of languages) {
        acc += l.percent;
        if (pctTarget <= acc) {
          langName = l.name;
          break;
        }
      }
    }

    const pci = yearRepo?.pci ?? profile.geneScores.pci;
    const thickness = Number((0.52 + (pci / 100) * 0.78).toFixed(2));
    const radiusScale = Number((0.86 + (pci / 100) * 0.28).toFixed(2));
    const angle = normalizedY * Math.PI * 2 * twistRate + (seed % 360) * (Math.PI / 180);

    const hasYearMutations = Boolean(evo && evo.mutations.length > 0);
    // Mark first rung of a mutation year as a luminous plasma mutation ring
    const prevEvoIdx =
      i === 0 ? -1 : Math.min(evolution.length - 1, Math.floor(((i - 1) / (totalRungs - 1)) * evolution.length));
    const isMutation = hasYearMutations && evoIdx !== prevEvoIdx;

    rungs.push({
      id: `${profile.profile.login}-rung-${i}`,
      index: i,
      year,
      normalizedY,
      angle,
      language: langName,
      color: getLanguageColor(langName),
      thickness,
      radiusScale,
      repoName: yearRepo?.name ?? evo?.topRepo ?? 'public-contributions',
      repoTier: yearRepo?.tier ?? 'practice',
      pci,
      commits: yearRepo?.commitCount ?? Math.max(1, Math.round((evo?.totalContributions ?? 10) / 4)),
      isMutation,
      mutations: isMutation ? evo.mutations.slice(0, 3) : [],
    });
  }

  // Collaboration orbital satellites from real orgs + external PR repos
  const satLabels: { label: string; type: 'org' | 'external-pr' | 'collaborator' }[] = [];
  for (const org of profile.profile.orgs.slice(0, 3)) {
    satLabels.push({ label: org, type: 'org' });
  }
  for (const ext of (raw?.collab.externalReposContributedTo ?? []).slice(0, 3)) {
    satLabels.push({ label: ext, type: 'external-pr' });
  }
  const satCount = Math.min(6, satLabels.length);
  const satPalette = [
    profile.archetype.palette.strandB,
    profile.archetype.palette.strandA,
    '#34D399',
    '#F472B6',
    '#FACC15',
    '#60A5FA',
  ];

  const satellites: DnaSatellite[] = satLabels.slice(0, satCount).map((s, idx) => ({
    id: `${profile.profile.login}-sat-${idx}`,
    label: s.label,
    anchorRungIndex: Math.min(
      totalRungs - 3,
      Math.max(2, Math.round(((idx + 1) / (satCount + 1)) * (totalRungs - 1))),
    ),
    orbitRadius: Number((2.25 + (idx % 2) * 0.5).toFixed(2)),
    orbitAngle: (idx / Math.max(1, satCount)) * Math.PI * 2 + (seed % 6),
    color: satPalette[idx % satPalette.length],
    type: s.type,
  }));

  const years: YearMarker[] = evolution.map((e, idx) => ({
    year: e.year,
    normalizedY: evolution.length === 1 ? 0.5 : idx / (evolution.length - 1),
    commits: e.totalContributions,
    mutations: e.mutations,
    topRepo: e.topRepo ?? 'contributions',
  }));

  return {
    seed,
    username: profile.profile.login,
    displayName: profile.profile.name || profile.profile.login,
    archetype: profile.archetype.title,
    tagline: profile.archetype.tagline,
    devScore: profile.devScore,
    rarityTier: profile.rarity.tier,
    rarityShare: profile.rarity.sharePercent,
    genotype: profile.rarity.genotype,
    rhythmLabel: profile.rhythm.label,
    peakHour: profile.rhythm.peakHour,
    collaborationStyle: profile.collaboration.style,
    palette: profile.archetype.palette,
    twistRate,
    starfieldDensity,
    genes: profile.geneScores,
    languages: profile.languages.slice(0, 6),
    rungs,
    satellites,
    years,
  };
}
