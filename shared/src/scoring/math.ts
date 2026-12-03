import type { GradeLetter, TercileBucket } from '../types/scoring.js';

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function logScore(value: number, referenceMax: number): number {
  if (value <= 0 || referenceMax <= 0) return 0;
  return clamp((Math.log10(1 + value) / Math.log10(1 + referenceMax)) * 100, 0, 100);
}

export function hashStringSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 100000;
}

export function scoreToGrade(score: number): GradeLetter {
  if (score >= 88) return 'S';
  if (score >= 74) return 'A';
  if (score >= 58) return 'B';
  if (score >= 40) return 'C';
  return 'D';
}

export function scoreToBucket(score: number): TercileBucket {
  if (score >= 67) return 'HIGH';
  if (score >= 34) return 'MID';
  return 'LOW';
}

/**
 * Computes Gini inequality coefficient (0 = perfectly uniform, 1 = maximal concentration).
 */
export function giniCoefficient(values: number[]): number {
  const positive = values.filter((v) => Number.isFinite(v) && v >= 0);
  const n = positive.length;
  if (n === 0) return 0;
  const total = positive.reduce((a, b) => a + b, 0);
  if (total === 0) return 0;

  const sorted = [...positive].sort((a, b) => a - b);
  let weightedSum = 0;
  for (let i = 0; i < n; i++) {
    weightedSum += (2 * (i + 1) - n - 1) * sorted[i];
  }
  return clamp(weightedSum / (n * total), 0, 1);
}

/**
 * Computes burstiness B = (sigma - mu) / (sigma + mu) in [-1, 1].
 */
export function computeBurstiness(intervals: number[]): number {
  if (intervals.length < 2) return 0;
  const mu = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  if (mu <= 0) return 0;
  const variance =
    intervals.reduce((acc, v) => acc + (v - mu) * (v - mu), 0) / intervals.length;
  const sigma = Math.sqrt(variance);
  if (sigma + mu === 0) return 0;
  return clamp((sigma - mu) / (sigma + mu), -1, 1);
}

/**
 * Estimates a 1..99 percentile from a 9-element decile curve (p10..p90).
 */
export function estimatePercentile(score: number, deciles: number[]): number {
  if (deciles.length < 9) return clamp(Math.round(score), 1, 99);
  if (score <= deciles[0]) {
    const ratio = deciles[0] > 0 ? score / deciles[0] : 0;
    return clamp(Math.round(1 + ratio * 9), 1, 10);
  }
  for (let i = 0; i < deciles.length - 1; i++) {
    const low = deciles[i];
    const high = deciles[i + 1];
    if (score <= high) {
      const span = Math.max(0.001, high - low);
      const frac = (score - low) / span;
      return clamp(Math.round((i + 1) * 10 + frac * 10), 1, 99);
    }
  }
  const top = deciles[deciles.length - 1];
  const extra = top < 100 ? ((score - top) / (100 - top)) * 9 : 9;
  return clamp(Math.round(90 + extra), 90, 99);
}

/**
 * Extracts local hour (0..23), local weekday (0=Sun..6=Sat), and local YYYY-MM-DD
 * directly from an ISO timestamp preserving the author's original timezone offset.
 */
export function extractLocalTimeParts(authoredDate: string): {
  localHour: number;
  weekday: number;
  date: string;
} {
  const m = authoredDate.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const localHour = clamp(Number(m[4]), 0, 23);
    // Compute weekday for the author's local calendar date in UTC to avoid host TZ drift
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return {
      localHour,
      weekday,
      date: `${m[1]}-${m[2]}-${m[3]}`,
    };
  }
  const d = new Date(authoredDate);
  if (Number.isNaN(d.getTime())) {
    return { localHour: 12, weekday: 1, date: '1970-01-01' };
  }
  return {
    localHour: d.getUTCHours(),
    weekday: d.getUTCDay(),
    date: d.toISOString().slice(0, 10),
  };
}
