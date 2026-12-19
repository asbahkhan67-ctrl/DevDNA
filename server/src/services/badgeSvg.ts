import { getLanguageColor } from '@devdna/shared';
import type { FullDeveloperApiBundle } from './analyzerJobs.js';

export type ServerBadgeTheme = 'sapphire' | 'gold';

const XML_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => XML_MAP[ch] ?? ch);
}

export function safeHexColor(color: string, fallback = '#38BDF8'): string {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color) ? color : fallback;
}

const THEME_PALETTE: Record<
  ServerBadgeTheme,
  { accent: string; accent2: string; border: string }
> = {
  sapphire: { accent: '#38BDF8', accent2: '#2563EB', border: '#1E3A5F' },
  gold: { accent: '#F59E0B', accent2: '#F97316', border: '#5C3B10' },
};

/**
 * Generates an XSS-hardened, standalone SVG badge for `/api/badge/:username.svg`.
 */
export function renderDeveloperBadgeSvg(
  bundle: FullDeveloperApiBundle,
  theme: ServerBadgeTheme = 'sapphire',
): string {
  const palette = THEME_PALETTE[theme] ?? THEME_PALETTE.sapphire;
  const { profile, dna } = bundle;

  const safeName = escapeXml((profile.profile.name || bundle.username).slice(0, 26));
  const safeHandle = escapeXml(`@${bundle.username}`.slice(0, 24));
  const safeArchetype = escapeXml(profile.archetype.title.slice(0, 36));
  const safeMeta = escapeXml(`@${bundle.username} · ${bundle.universityName}`.slice(0, 44));
  const safeRarity = escapeXml(
    `${profile.rarity.tier.toUpperCase()} · TOP ${profile.rarity.sharePercent.toFixed(1)}%`,
  );
  const safeScore = Math.max(0, Math.min(1000, Math.round(Number(profile.devScore) || 0)));

  const accent = safeHexColor(palette.accent, '#38BDF8');
  const accent2 = safeHexColor(palette.accent2, '#2563EB');
  const border = safeHexColor(palette.border, '#1E3A5F');

  const topLangs = profile.languages.slice(0, 3);
  const langChipsXml = topLangs
    .map((lang, idx) => {
      const x = 148 + idx * 124;
      const color = safeHexColor(getLanguageColor(lang.name), accent);
      const label = escapeXml(`${lang.name.slice(0, 11)} ${Math.round(lang.percent)}%`);
      return `<g transform="translate(${x}, 118)">
        <rect width="118" height="22" rx="11" fill="#0A1328" stroke="${color}" stroke-opacity="0.45" />
        <circle cx="12" cy="11" r="4" fill="${color}" />
        <text x="22" y="15" fill="#E2E8F0" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="600">${label}</text>
      </g>`;
    })
    .join('\n');

  const rungsXml = dna.rungs
    .slice(0, 10)
    .map((rung, idx) => {
      const y = 26 + idx * 12;
      const phase = idx * 0.65 + (dna.seed % 10) * 0.2;
      const dx = Math.sin(phase) * 24;
      const x1 = (66 - dx).toFixed(1);
      const x2 = (66 + dx).toFixed(1);
      const c = safeHexColor(getLanguageColor(rung.language), accent);
      return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity="0.88" />
        <circle cx="${x1}" cy="${y}" r="2.6" fill="${accent}" />
        <circle cx="${x2}" cy="${y}" r="2.6" fill="${accent2}" />`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="162" viewBox="0 0 540 162" role="img" aria-label="DevDNA badge for ${safeHandle}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#050B18" />
      <stop offset="100%" stop-color="#09132B" />
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="538" height="160" rx="18" fill="url(#bgGrad)" stroke="${border}" stroke-width="1.5" />
  <rect x="16" y="14" width="102" height="134" rx="14" fill="#030712" stroke="#1E293B" stroke-width="1" />
  ${rungsXml}
  <text x="148" y="34" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="700" letter-spacing="1.4">DEVDNA · ${safeRarity}</text>
  <text x="148" y="62" fill="#F8FAFC" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="20" font-weight="700">${safeName}</text>
  <text x="148" y="82" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${safeArchetype}</text>
  <text x="148" y="102" fill="#64748B" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10.5">${safeMeta}</text>
  ${langChipsXml}
  <rect x="436" y="20" width="88" height="68" rx="14" fill="#040A18" stroke="${accent}" stroke-opacity="0.4" />
  <text x="480" y="40" text-anchor="middle" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" font-weight="600" letter-spacing="1">DEVSCORE</text>
  <text x="480" y="67" text-anchor="middle" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="700">${safeScore}</text>
  <text x="480" y="80" text-anchor="middle" fill="#64748B" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9">/1000</text>
</svg>`;
}

export function renderFallbackBadgeSvg(username: string, reason: string): string {
  const safeHandle = escapeXml(`@${username}`.slice(0, 28));
  const safeReason = escapeXml(reason.slice(0, 48));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="110" viewBox="0 0 540 110" role="img" aria-label="DevDNA status badge">
  <rect x="1" y="1" width="538" height="108" rx="16" fill="#050B18" stroke="#1E3A5F" stroke-width="1.5" />
  <text x="24" y="42" fill="#38BDF8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700" letter-spacing="1.4">DEVDNA GENOME BADGE</text>
  <text x="24" y="68" fill="#F8FAFC" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="16" font-weight="700">${safeHandle}</text>
  <text x="24" y="90" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${safeReason}</text>
</svg>`;
}
