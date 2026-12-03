import type { RhythmLabel } from '../types/dna.js';
import type { RawGenome } from '../types/genome.js';
import type {
  GeneBreakdown,
  PopulationStatsSnapshot,
  RhythmAnalysis,
} from '../types/scoring.js';
import {
  clamp,
  computeBurstiness,
  estimatePercentile,
  extractLocalTimeParts,
  giniCoefficient,
  round1,
  scoreToGrade,
} from './math.js';

export interface CommitRhythmOutput {
  rhythm: RhythmAnalysis;
  consistencyBreakdown: GeneBreakdown;
}

const MIN_COMMITS_FOR_RHYTHM = 20;

/**
 * Analyzes developer commit timing using author local timezone offsets (authoredDate)
 * plus yearly contribution calendars for streak & weekly consistency.
 */
export function scoreCommitRhythm(
  raw: RawGenome,
  popStats: PopulationStatsSnapshot,
): CommitRhythmOutput {
  const matrix7x24: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  const hourlyTotals = Array<number>(24).fill(0);
  const weekdayTotals = Array<number>(7).fill(0);
  const dailyMap = new Map<string, number>();

  for (const commit of raw.commits) {
    const parsed = extractLocalTimeParts(commit.authoredDate);
    const h = commit.localHour !== undefined ? clamp(commit.localHour, 0, 23) : parsed.localHour;
    const wd = commit.weekday !== undefined ? clamp(commit.weekday, 0, 6) : parsed.weekday;
    const dateKey = commit.date ?? parsed.date;

    matrix7x24[wd][h] += 1;
    hourlyTotals[h] += 1;
    weekdayTotals[wd] += 1;
    dailyMap.set(dateKey, (dailyMap.get(dateKey) ?? 0) + 1);
  }

  // Merge contribution calendar days for streak & active weeks calculation
  const calendarDaysMap = new Map<string, number>();
  for (const yr of raw.yearly) {
    for (const day of yr.calendar) {
      calendarDaysMap.set(day.date, (calendarDaysMap.get(day.date) ?? 0) + day.count);
    }
  }
  if (calendarDaysMap.size === 0) {
    for (const [date, count] of dailyMap.entries()) {
      calendarDaysMap.set(date, count);
    }
  }

  const sortedCalendar = Array.from(calendarDaysMap.entries()).sort((a, b) =>
    a[0].localeCompare(b[0]),
  );

  // Longest streak & inter-activity intervals
  let longestStreak = 0;
  let currentStreak = 0;
  let prevActiveDayMs: number | null = null;
  const activeIntervalsDays: number[] = [];
  const activeWeekKeys = new Set<string>();
  const allWeekKeys = new Set<string>();

  for (const [dateStr, count] of sortedCalendar) {
    const d = new Date(`${dateStr}T00:00:00Z`);
    const weekNum = Math.floor(d.getTime() / (1000 * 60 * 60 * 24 * 7));
    allWeekKeys.add(String(weekNum));

    if (count > 0) {
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
      activeWeekKeys.add(String(weekNum));

      const ms = d.getTime();
      if (prevActiveDayMs !== null) {
        const gapDays = Math.max(1, Math.round((ms - prevActiveDayMs) / (1000 * 60 * 60 * 24)));
        activeIntervalsDays.push(gapDays);
      }
      prevActiveDayMs = ms;
    } else {
      currentStreak = 0;
    }
  }

  const totalCalendarWeeks = Math.max(1, allWeekKeys.size);
  const activeWeeksRatio = clamp(activeWeekKeys.size / totalCalendarWeeks, 0, 1);

  const dailyCounts = sortedCalendar.map(([, c]) => c);
  const gini = round1(giniCoefficient(dailyCounts) * 100) / 100;
  const burst = round1(computeBurstiness(activeIntervalsDays) * 100) / 100;

  // Peak local hour
  let peakHour = 14;
  let maxHourCommits = -1;
  for (let h = 0; h < 24; h++) {
    if (hourlyTotals[h] > maxHourCommits) {
      maxHourCommits = hourlyTotals[h];
      peakHour = h;
    }
  }

  const totalCommits = raw.commits.length;
  const notEnoughData = totalCommits < MIN_COMMITS_FOR_RHYTHM;

  // Time-of-day & weekday ratios
  const nightCommits = [22, 23, 0, 1, 2, 3, 4].reduce((s, h) => s + hourlyTotals[h], 0);
  const earlyCommits = [5, 6, 7, 8, 9].reduce((s, h) => s + hourlyTotals[h], 0);
  const weekendCommits = weekdayTotals[0] + weekdayTotals[6];
  let workHoursCommits = 0;
  for (let wd = 1; wd <= 5; wd++) {
    for (let h = 9; h <= 18; h++) {
      workHoursCommits += matrix7x24[wd][h];
    }
  }

  const nightShare = totalCommits > 0 ? nightCommits / totalCommits : 0;
  const earlyShare = totalCommits > 0 ? earlyCommits / totalCommits : 0;
  const weekendShare = totalCommits > 0 ? weekendCommits / totalCommits : 0;
  const workShare = totalCommits > 0 ? workHoursCommits / totalCommits : 0;

  // Burst share: fraction of total commits concentrated inside the top 5% heaviest calendar days
  const sortedDescDays = [...dailyCounts].sort((a, b) => b - a);
  const totalDaySum = sortedDescDays.reduce((a, b) => a + b, 0);
  const topWindowSize = Math.max(2, Math.ceil(sortedDescDays.length * 0.05));
  const topSlice = sortedDescDays.slice(0, topWindowSize);
  const burstShare = totalDaySum > 0 ? topSlice.reduce((a, b) => a + b, 0) / totalDaySum : 0;

  // Evaluate candidate labels with confidence strength
  const candidates: { label: RhythmLabel; matched: boolean; score: number }[] = [
    { label: 'Night Owl', matched: nightShare >= 0.4, score: nightShare / 0.4 },
    { label: 'Early Bird', matched: earlyShare >= 0.35, score: earlyShare / 0.35 },
    {
      label: 'Deadline Sprinter',
      matched: gini >= 0.72 && burstShare >= 0.45,
      score: ((gini / 0.72) + (burstShare / 0.45)) / 2,
    },
    { label: 'Weekend Warrior', matched: weekendShare >= 0.42, score: weekendShare / 0.42 },
    {
      label: 'Streak Machine',
      matched: longestStreak >= 21 || (longestStreak >= 10 && activeWeeksRatio >= 0.8),
      score: Math.max(longestStreak / 21, activeWeeksRatio / 0.8),
    },
    { label: '9-to-5 Engineer', matched: workShare >= 0.55, score: workShare / 0.55 },
  ];

  let label: RhythmLabel = 'Free Spirit';
  let secondaryLabel: RhythmLabel | null = null;
  let confidence = 0.55;

  if (!notEnoughData) {
    const matchedList = candidates.filter((c) => c.matched);
    if (matchedList.length > 0) {
      // Ordered specificity first, with strong secondary hybrid if another matches
      label = matchedList[0].label;
      confidence = clamp(round1(0.58 + Math.min(0.4, (matchedList[0].score - 1) * 0.45)), 0.58, 0.98);
      if (matchedList.length > 1) {
        secondaryLabel = matchedList[1].label;
      }
    } else {
      const closest = [...candidates].sort((a, b) => b.score - a.score)[0];
      label = 'Free Spirit';
      confidence = 0.68;
      if (closest && closest.score >= 0.75) {
        secondaryLabel = closest.label;
      }
    }
  } else {
    confidence = 0.25;
  }

  // Consistency Score (0-100): NEVER penalizes Night Owl or Weekend timing — only regularity & stamina
  const streakNorm = clamp(Math.log10(1 + longestStreak) / Math.log10(1 + 90), 0, 1);
  const regularityNorm = clamp((1 - burst) / 2, 0, 1);
  const consistencyRaw =
    totalCalendarWeeks <= 1 && totalCommits === 0
      ? 0
      : (activeWeeksRatio * 0.48 + streakNorm * 0.3 + regularityNorm * 0.22) * 100;
  const consistencyValue = Math.round(clamp(consistencyRaw, 0, 100));
  const percentile = estimatePercentile(consistencyValue, popStats.percentileCurves.consistency);

  return {
    rhythm: {
      label,
      secondaryLabel,
      confidence,
      peakHour,
      burstiness: burst,
      gini,
      longestStreak,
      activeWeeksRatio: round1(activeWeeksRatio * 100) / 100,
      totalCommitsAnalyzed: totalCommits,
      notEnoughData,
      matrix7x24,
      hourlyTotals,
      weekdayTotals,
    },
    consistencyBreakdown: {
      value: consistencyValue,
      percentile,
      grade: scoreToGrade(consistencyValue),
      inputs: {
        rhythmLabel: label,
        peakLocalHour: `${String(peakHour).padStart(2, '0')}:00`,
        longestStreakDays: longestStreak,
        activeWeeksPercent: `${Math.round(activeWeeksRatio * 100)}%`,
        burstiness: burst,
        commitsSampled: totalCommits,
      },
      explanation: notEnoughData
        ? [
            `Only ${totalCommits} timestamped commits sampled (minimum ${MIN_COMMITS_FOR_RHYTHM} needed for confident rhythm labeling).`,
            `Consistency is measured strictly from active weeks (${Math.round(activeWeeksRatio * 100)}%) and streaks (${longestStreak}d)—time of day is never penalized.`,
          ]
        : [
            `Classified as ${label}${secondaryLabel ? ` × ${secondaryLabel}` : ''} (${Math.round(confidence * 100)}% confidence) with peak coding activity around ${String(peakHour).padStart(2, '0')}:00 local time.`,
            `Active in ${Math.round(activeWeeksRatio * 100)}% of tracked weeks with a longest streak of ${longestStreak} day${longestStreak === 1 ? '' : 's'}.`,
            'Rhythm personality is descriptive only—Night Owls and Early Birds are scored purely on steadiness, never clock hour.',
          ],
    },
  };
}
