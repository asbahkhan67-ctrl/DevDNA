import { describe, expect, it } from 'vitest';
import {
  SAMPLE_PRESET_LIST,
  compareDnaProfiles,
  encodeDnaRenderData,
  evaluateReadmeQuality,
  scoreRawGenome,
  scoreSingleRepo,
} from '../src/index.js';
import {
  DEADLINE_SPRINTER_FIXTURE,
  EARLY_BIRD_MAINTAINER_FIXTURE,
  EMPTY_PROFILE_FIXTURE,
  FORK_ONLY_FIXTURE,
  NIGHT_OWL_ARCHITECT_FIXTURE,
  NINE_TO_FIVE_FIXTURE,
  SINGLE_LANG_STUDENT_WITH_HOMEWORK_FIXTURE,
  STREAK_MACHINE_FIXTURE,
} from './fixtures.js';

describe('DevDNA Pure Scoring Engine', () => {
  it('handles completely empty profiles gracefully with zero NaNs', () => {
    const profile = scoreRawGenome(EMPTY_PROFILE_FIXTURE);
    expect(Number.isFinite(profile.devScore)).toBe(true);
    expect(profile.devScore).toBeGreaterThanOrEqual(0);
    expect(profile.devScore).toBeLessThanOrEqual(1000);
    expect(profile.rhythm.notEnoughData).toBe(true);
    expect(profile.languages).toHaveLength(0);
    expect(profile.improvementPlan.length).toBeGreaterThanOrEqual(2);

    const renderData = encodeDnaRenderData(profile, EMPTY_PROFILE_FIXTURE);
    expect(renderData.rungs.length).toBeGreaterThanOrEqual(18);
    expect(renderData.devScore).toBe(profile.devScore);
  });

  it('ignores forked repos for Project Complexity so fork collectors cannot inflate PCI', () => {
    const profile = scoreRawGenome(FORK_ONLY_FIXTURE);
    expect(profile.geneScores.pci).toBe(0);
    expect(profile.complexity.topRepos).toHaveLength(0);
  });

  it('accurately detects Night Owl using author local timezone offset (+05:00)', () => {
    const profile = scoreRawGenome(NIGHT_OWL_ARCHITECT_FIXTURE);
    expect(profile.rhythm.label).toBe('Night Owl');
    expect([22, 23, 0, 1, 2, 3, 4]).toContain(profile.rhythm.peakHour);
    expect(profile.rhythm.notEnoughData).toBe(false);
    expect(profile.dominantFamily).toBe('Web');
    expect(profile.languages[0].name).toBe('TypeScript');
    // CSS & HTML are now first-class detected languages in Language Genome
    expect(profile.languages.some((l) => l.name === 'CSS')).toBe(true);
    expect(profile.allLanguages.some((l) => l.name === 'CSS')).toBe(true);
    expect(profile.devScore).toBeGreaterThan(600);
    expect(profile.archetype.title).toContain('Nocturnal');
  });

  it('prevents small binary/asset-heavy repos from inflating language percentages', () => {
    const skewed = scoreRawGenome({
      ...NIGHT_OWL_ARCHITECT_FIXTURE,
      repos: [
        ...NIGHT_OWL_ARCHITECT_FIXTURE.repos,
        {
          ...NIGHT_OWL_ARCHITECT_FIXTURE.repos[0],
          name: 'tiny-java-homework-with-jars',
          fullName: 'dev/tiny-java-homework-with-jars',
          primaryLanguage: 'Java',
          languages: {},
          diskUsageKb: 18_000, // 18 MB of screenshots/JARs, zero exact byte map
        },
      ],
    });
    const javaSlice = skewed.languages.find((l) => l.name === 'Java');
    expect((javaSlice?.percent ?? 0)).toBeLessThan(12);
    expect(skewed.languages[0].name).toBe('TypeScript');
  });

  it('accurately identifies Early Bird & Maintainer collaboration style', () => {
    const profile = scoreRawGenome(EARLY_BIRD_MAINTAINER_FIXTURE);
    expect(profile.rhythm.label).toBe('Early Bird');
    expect(profile.collaboration.style).toBe('Maintainer');
    expect(profile.geneScores.collab).toBeGreaterThanOrEqual(75);
    expect(profile.geneScores.pci).toBeGreaterThanOrEqual(75);
    expect(profile.devScore).toBeGreaterThan(750);
    expect(['rare', 'epic', 'legendary']).toContain(profile.rarity.tier);
  });

  it('detects Weekend Warrior, Deadline Sprinter, and 9-to-5 Engineer patterns', () => {
    const weekend = scoreRawGenome(SINGLE_LANG_STUDENT_WITH_HOMEWORK_FIXTURE);
    expect(weekend.rhythm.label).toBe('Weekend Warrior');

    const sprinter = scoreRawGenome(DEADLINE_SPRINTER_FIXTURE);
    expect(sprinter.rhythm.label).toBe('Deadline Sprinter');
    expect(sprinter.rhythm.gini).toBeGreaterThanOrEqual(0.72);

    const nineToFive = scoreRawGenome(NINE_TO_FIVE_FIXTURE);
    expect(nineToFive.rhythm.label).toBe('9-to-5 Engineer');

    const streakMachine = scoreRawGenome(STREAK_MACHINE_FIXTURE);
    expect(streakMachine.rhythm.label).toBe('Streak Machine');
    expect(streakMachine.rhythm.longestStreak).toBeGreaterThanOrEqual(45);
  });

  it('protects students with top-5 PCI fairness and emits actionable Improvement Quests', () => {
    const student = scoreRawGenome(SINGLE_LANG_STUDENT_WITH_HOMEWORK_FIXTURE);
    // Flagship repo should be ranked #1 and score above practice tier
    expect(student.complexity.topRepos[0].name).toBe('smart-campus-portal');
    expect(student.complexity.topRepos[0].pci).toBeGreaterThan(45);
    // Quests should specifically target README upgrade & CI/tests on smart-campus-portal + external PR
    const questIds = student.improvementPlan.map((q) => q.id).join(',');
    expect(questIds).toContain('smart-campus-portal');
    expect(student.improvementPlan.some((q) => q.gene === 'collab')).toBe(true);
    expect(student.improvementPlan.every((q) => q.expectedScoreGain > 0)).toBe(true);
  });

  it('dampens single-commit giant copy-paste repo uploads', () => {
    const genuine = scoreSingleRepo(NIGHT_OWL_ARCHITECT_FIXTURE.repos[0]);
    const copyPaste = scoreSingleRepo({
      ...NIGHT_OWL_ARCHITECT_FIXTURE.repos[0],
      commitCount: 1,
      activeSpanWeeks: 1,
    });
    expect(copyPaste.pci).toBeLessThan(genuine.pci - 15);
  });

  it('computes head-to-head DNA Battle winner and Complementary Compatibility %', () => {
    const a = scoreRawGenome(NIGHT_OWL_ARCHITECT_FIXTURE);
    const b = scoreRawGenome(EARLY_BIRD_MAINTAINER_FIXTURE);
    const battle = compareDnaProfiles(a, b);

    expect(battle.categories).toHaveLength(7);
    expect(battle.winsA + battle.winsB + battle.ties).toBe(6);
    expect(battle.overallWinner).toBe('b');
    expect(battle.compatibilityScore).toBeGreaterThanOrEqual(55);
    expect(battle.compatibilityScore).toBeLessThanOrEqual(99);
    expect(battle.synergyHighlights.length).toBeGreaterThanOrEqual(1);
  });

  it('scores README quality accurately across empty vs rich documentation', () => {
    expect(evaluateReadmeQuality(null)).toBe(0);
    expect(evaluateReadmeQuality('# Tiny')).toBe(0);
    const rich = evaluateReadmeQuality(NIGHT_OWL_ARCHITECT_FIXTURE.repos[0].readmeContent);
    expect(rich).toBeGreaterThanOrEqual(0.75);
  });

  it('is 100% deterministic: identical RawGenome produces identical DnaProfile & DnaRenderData', () => {
    const p1 = scoreRawGenome(NIGHT_OWL_ARCHITECT_FIXTURE);
    const p2 = scoreRawGenome(NIGHT_OWL_ARCHITECT_FIXTURE);
    expect(p1).toEqual(p2);

    const r1 = encodeDnaRenderData(p1, NIGHT_OWL_ARCHITECT_FIXTURE);
    const r2 = encodeDnaRenderData(p2, NIGHT_OWL_ARCHITECT_FIXTURE);
    expect(r1).toEqual(r2);
    expect(r1.satellites.length).toBeGreaterThan(0);
  });

  it('never repeats repository names across DNA rungs for live profiles or presets', () => {
    const profile = scoreRawGenome(NIGHT_OWL_ARCHITECT_FIXTURE);
    const dna = encodeDnaRenderData(profile, NIGHT_OWL_ARCHITECT_FIXTURE);
    const repoRungs = dna.rungs.filter((r) => r.kind === 'repo');
    const uniqueNames = new Set(repoRungs.map((r) => r.repoName.toLowerCase()));
    expect(repoRungs.length).toBeGreaterThan(0);
    expect(uniqueNames.size).toBe(repoRungs.length);

    for (const preset of SAMPLE_PRESET_LIST) {
      const presetRepoRungs = preset.genome.rungs.filter((r) => r.kind === 'repo');
      const presetUnique = new Set(presetRepoRungs.map((r) => r.repoName.toLowerCase()));
      expect(presetUnique.size).toBe(presetRepoRungs.length);
    }
  });
});
