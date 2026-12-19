import type { DnaProfile } from '@devdna/shared';
import { env } from '../config/env.js';

/**
 * Optional Gemini Flash narrative coach for personalized genome insights.
 * Uses pure fetch with a strict timeout and falls back deterministically
 * to `@devdna/shared` improvement plan metadata when GEMINI_API_KEY is unset.
 */
export async function generateCoachingNarrative(profile: DnaProfile): Promise<string> {
  const topLang = profile.languages[0]?.name ?? 'software engineering';
  const topQuest = profile.improvementPlan[0];

  const deterministicFallback = topQuest
    ? `Your ${profile.archetype.title} genome shines in ${topLang} (${profile.devScore}/1000). Next highest-leverage unlock: ${topQuest.title} (+${topQuest.expectedScoreGain} pts est.).`
    : `Your ${profile.archetype.title} genome demonstrates balanced craft in ${topLang} with a verified DevScore of ${profile.devScore}/1000.`;

  if (!env.geminiApiKey) {
    return deterministicFallback;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const prompt = [
      'Write a concise 2-sentence encouraging developer coaching summary (max 45 words, plain text, no markdown).',
      `Archetype: ${profile.archetype.title}`,
      `DevScore: ${profile.devScore}/1000`,
      `Top Language: ${topLang}`,
      `Rhythm: ${profile.rhythm.label}`,
      topQuest ? `Top Priority Quest: ${topQuest.title}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.geminiApiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 90, temperature: 0.5 },
        }),
        signal: controller.signal,
      },
    );

    if (!res.ok) return deterministicFallback;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text ? text.slice(0, 280) : deterministicFallback;
  } catch {
    return deterministicFallback;
  } finally {
    clearTimeout(timer);
  }
}
