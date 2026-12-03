import type { PopulationStatsSnapshot } from '../types/scoring.js';

/**
 * Calibrated baseline population prior (representing a broad CS student & GitHub developer cohort).
 * Ensures Day-1 Bayesian rarity and percentiles feel realistic and trustworthy before
 * MongoDB accumulates thousands of analyzed profiles.
 */
export const DEFAULT_POPULATION_STATS: PopulationStatsSnapshot = {
  totalProfiles: 0,
  genotypeCounts: {},
  marginals: {
    family: {
      Web: 0.36,
      'AI/Data': 0.24,
      Backend: 0.16,
      Systems: 0.1,
      Mobile: 0.08,
      Graphics: 0.03,
      Polyglot: 0.03,
    },
    rhythm: {
      'Night Owl': 0.24,
      '9-to-5 Engineer': 0.22,
      'Free Spirit': 0.2,
      'Deadline Sprinter': 0.13,
      'Weekend Warrior': 0.09,
      'Streak Machine': 0.07,
      'Early Bird': 0.05,
    },
    pci: { LOW: 0.38, MID: 0.44, HIGH: 0.18 },
    lvs: { LOW: 0.32, MID: 0.46, HIGH: 0.22 },
    collab: { LOW: 0.52, MID: 0.34, HIGH: 0.14 },
    diversity: { LOW: 0.3, MID: 0.45, HIGH: 0.25 },
  },
  percentileCurves: {
    pci: [18, 28, 37, 45, 53, 61, 69, 77, 86],
    lvs: [15, 25, 35, 44, 53, 62, 71, 80, 89],
    collab: [6, 12, 20, 30, 40, 52, 65, 77, 88],
    consistency: [14, 24, 34, 44, 54, 64, 74, 83, 91],
    diversity: [18, 30, 42, 52, 61, 70, 78, 85, 92],
    impact: [5, 11, 18, 27, 37, 49, 62, 76, 89],
  },
};
