import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, Download, ShieldCheck } from 'lucide-react';
import type { FullDeveloperBundle } from '@/services/previewProfiles';
import {
  copyToClipboardSafe,
  downloadBlobSafely,
  escapeXml,
  safeHexColor,
  sanitizeFilename,
} from '@/lib/security';
import { getSharpLanguageSpec } from '@/components/icons/LanguageIcon';
import { cn } from '@/lib/utils';

export type BadgeTheme = 'sapphire' | 'gold';

export interface ReadmeBadgeBuilderProps {
  bundle: FullDeveloperBundle;
}

const THEME_TOKENS: Record<
  BadgeTheme,
  { label: string; accent: string; accentSecondary: string; border: string; glow: string }
> = {
  sapphire: {
    label: 'Obsidian Sapphire',
    accent: '#38BDF8',
    accentSecondary: '#2563EB',
    border: '#1E3A5F',
    glow: 'rgba(56,189,248,0.28)',
  },
  gold: {
    label: 'Molten Gold',
    accent: '#F59E0B',
    accentSecondary: '#F97316',
    border: '#5C3B10',
    glow: 'rgba(245,158,11,0.28)',
  },
};

/**
 * Generates a standalone, XSS-hardened SVG string suitable for downloading or serving
 * via Phase 7 `/api/badge/:username.svg`. Every dynamic string passes `escapeXml`
 * and every color passes `safeHexColor`.
 */
export function buildSafeReadmeBadgeSvg(
  bundle: FullDeveloperBundle,
  theme: BadgeTheme,
): string {
  const { profile, dna } = bundle;
  const tokens = THEME_TOKENS[theme];
  const safeName = escapeXml((profile.profile.name || bundle.username).slice(0, 26));
  const safeHandle = escapeXml(`@${bundle.username}`.slice(0, 24));
  const safeArchetype = escapeXml(profile.archetype.title.slice(0, 36));
  const safeRarity = escapeXml(
    `${profile.rarity.tier.toUpperCase()} · TOP ${profile.rarity.sharePercent.toFixed(1)}%`,
  );
  const safeMetaLine = escapeXml(`@${bundle.username} · ${bundle.universityName}`.slice(0, 44));
  const safeScore = Math.max(0, Math.min(1000, Math.round(Number(profile.devScore) || 0)));
  const accent = safeHexColor(tokens.accent, '#38BDF8');
  const accent2 = safeHexColor(tokens.accentSecondary, '#2563EB');
  const border = safeHexColor(tokens.border, '#1E3A5F');

  const topLangs = profile.languages.slice(0, 3);
  const langChipsXml = topLangs
    .map((lang, idx) => {
      const x = 148 + idx * 124;
      const spec = getSharpLanguageSpec(lang.name);
      const color = safeHexColor(spec.color, '#38BDF8');
      const label = escapeXml(`${lang.name.slice(0, 11)} ${Math.round(lang.percent)}%`);
      return `<g transform="translate(${x}, 118)">
        <rect width="118" height="22" rx="11" fill="#0A1328" stroke="${color}" stroke-opacity="0.45" />
        <circle cx="12" cy="11" r="4" fill="${color}" />
        <text x="22" y="15" fill="#E2E8F0" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="600">${label}</text>
      </g>`;
    })
    .join('\n');

  // Mini deterministic SVG helix rungs on left side of badge
  const rungsXml = dna.rungs
    .slice(0, 10)
    .map((rung, idx) => {
      const y = 26 + idx * 12;
      const phase = idx * 0.65 + (dna.seed % 10) * 0.2;
      const dx = Math.sin(phase) * 24;
      const x1 = (66 - dx).toFixed(1);
      const x2 = (66 + dx).toFixed(1);
      const c = safeHexColor(getSharpLanguageSpec(rung.language).color, accent);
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
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accent}" />
      <stop offset="100%" stop-color="${accent2}" />
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="538" height="160" rx="18" fill="url(#bgGrad)" stroke="${border}" stroke-width="1.5" />
  <rect x="16" y="14" width="102" height="134" rx="14" fill="#030712" stroke="#1E293B" stroke-width="1" />
  ${rungsXml}
  <text x="148" y="34" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="700" letter-spacing="1.4">DEVDNA · ${safeRarity}</text>
  <text x="148" y="62" fill="#F8FAFC" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="20" font-weight="700">${safeName}</text>
  <text x="148" y="82" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${safeArchetype}</text>
  <text x="148" y="102" fill="#64748B" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="10.5">${safeMetaLine}</text>
  ${langChipsXml}
  <rect x="436" y="20" width="88" height="68" rx="14" fill="#040A18" stroke="${accent}" stroke-opacity="0.4" />
  <text x="480" y="40" text-anchor="middle" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" font-weight="600" letter-spacing="1">DEVSCORE</text>
  <text x="480" y="67" text-anchor="middle" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="700">${safeScore}</text>
  <text x="480" y="80" text-anchor="middle" fill="#64748B" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9">/1000</text>
</svg>`;
}

export function ReadmeBadgeBuilder({ bundle }: ReadmeBadgeBuilderProps) {
  const [theme, setTheme] = useState<BadgeTheme>('sapphire');
  const [copiedMode, setCopiedMode] = useState<'markdown' | 'svg' | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const encodedHandle = encodeURIComponent(bundle.username);
  const markdownSnippet = `[![DevDNA Genome for @${bundle.username}](https://devdna.app/api/badge/${encodedHandle}.svg?theme=${theme})](https://devdna.app/u/${encodedHandle})`;

  const svgMarkup = useMemo(
    () => buildSafeReadmeBadgeSvg(bundle, theme),
    [bundle, theme],
  );

  const tokens = THEME_TOKENS[theme];
  const { profile, dna } = bundle;
  const topLangs = profile.languages.slice(0, 3);

  const flashCopied = (mode: 'markdown' | 'svg') => {
    setCopiedMode(mode);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopiedMode(null), 2200);
  };

  const handleCopyMarkdown = async () => {
    const ok = await copyToClipboardSafe(markdownSnippet);
    if (ok) flashCopied('markdown');
  };

  const handleCopySvg = async () => {
    const ok = await copyToClipboardSafe(svgMarkup);
    if (ok) flashCopied('svg');
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const file = `${sanitizeFilename(`devdna-badge-${bundle.username}-${theme}`)}.svg`;
    downloadBlobSafely(blob, file);
  };

  return (
    <section
      aria-label="Live GitHub README SVG Badge Builder"
      className="glass-panel rounded-3xl p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            XML-Escaped Vector Badge
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-white">
            GitHub README Live SVG Badge
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Drop directly into your <code className="font-mono-tabular text-sky-300">README.md</code>{' '}
            or download the clean standalone vector SVG.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#040915] p-1">
          {(['sapphire', 'gold'] as BadgeTheme[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={cn(
                'cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors',
                theme === t
                  ? t === 'sapphire'
                    ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                    : 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200',
              )}
            >
              {THEME_TOKENS[t].label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Declarative React SVG Preview (zero dangerouslySetInnerHTML!) */}
      <div className="mt-5 flex justify-center overflow-x-auto rounded-2xl border border-white/[0.07] bg-[#02050E] p-5">
        <svg
          width="540"
          height="162"
          viewBox="0 0 540 162"
          role="img"
          aria-label={`Live GitHub README badge preview for @${bundle.username}`}
          className="h-auto w-full max-w-[540px] drop-shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
        >
          <defs>
            <linearGradient id={`badge-bg-${theme}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#050B18" />
              <stop offset="100%" stopColor="#09132B" />
            </linearGradient>
          </defs>

          <rect
            x="1"
            y="1"
            width="538"
            height="160"
            rx="18"
            fill={`url(#badge-bg-${theme})`}
            stroke={tokens.border}
            strokeWidth="1.5"
          />
          <rect
            x="16"
            y="14"
            width="102"
            height="134"
            rx="14"
            fill="#030712"
            stroke="#1E293B"
            strokeWidth="1"
          />

          {dna.rungs.slice(0, 10).map((rung, idx) => {
            const y = 26 + idx * 12;
            const phase = idx * 0.65 + (dna.seed % 10) * 0.2;
            const dx = Math.sin(phase) * 24;
            const x1 = 66 - dx;
            const x2 = 66 + dx;
            const color = getSharpLanguageSpec(rung.language).color;
            return (
              <g key={rung.id}>
                <line
                  x1={x1}
                  y1={y}
                  x2={x2}
                  y2={y}
                  stroke={color}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                <circle cx={x1} cy={y} r="2.6" fill={tokens.accent} />
                <circle cx={x2} cy={y} r="2.6" fill={tokens.accentSecondary} />
              </g>
            );
          })}

          <text
            x="148"
            y="34"
            fill={tokens.accent}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="10"
            fontWeight="700"
            letterSpacing="1.4"
          >
            DEVDNA · {profile.rarity.tier.toUpperCase()} · TOP{' '}
            {profile.rarity.sharePercent.toFixed(1)}%
          </text>
          <text
            x="148"
            y="62"
            fill="#F8FAFC"
            fontFamily="system-ui, -apple-system, Segoe UI, sans-serif"
            fontSize="20"
            fontWeight="700"
          >
            {(profile.profile.name || bundle.username).slice(0, 28)}
          </text>
          <text
            x="148"
            y="82"
            fill="#94A3B8"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="11"
          >
            {profile.archetype.title.slice(0, 36)}
          </text>
          <text
            x="148"
            y="102"
            fill="#64748B"
            fontFamily="system-ui, -apple-system, Segoe UI, sans-serif"
            fontSize="10.5"
          >
            {`@${bundle.username} · ${bundle.universityName}`.slice(0, 44)}
          </text>

          {topLangs.map((lang, idx) => {
            const x = 148 + idx * 124;
            const spec = getSharpLanguageSpec(lang.name);
            return (
              <g key={lang.name} transform={`translate(${x}, 118)`}>
                <rect
                  width="118"
                  height="22"
                  rx="11"
                  fill="#0A1328"
                  stroke={spec.color}
                  strokeOpacity="0.45"
                />
                <circle cx="12" cy="11" r="4" fill={spec.color} />
                <text
                  x="22"
                  y="15"
                  fill="#E2E8F0"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontSize="10"
                  fontWeight="600"
                >
                  {lang.name.slice(0, 11)} {Math.round(lang.percent)}%
                </text>
              </g>
            );
          })}

          <rect
            x="436"
            y="20"
            width="88"
            height="68"
            rx="14"
            fill="#040A18"
            stroke={tokens.accent}
            strokeOpacity="0.4"
          />
          <text
            x="480"
            y="40"
            textAnchor="middle"
            fill="#94A3B8"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="9"
            fontWeight="600"
            letterSpacing="1"
          >
            DEVSCORE
          </text>
          <text
            x="480"
            y="67"
            textAnchor="middle"
            fill={tokens.accent}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="24"
            fontWeight="700"
          >
            {profile.devScore}
          </text>
          <text
            x="480"
            y="80"
            textAnchor="middle"
            fill="#64748B"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="9"
          >
            /1000
          </text>
        </svg>
      </div>

      {/* Markdown Embed Snippet */}
      <div className="mt-4 rounded-xl border border-white/10 bg-[#040915] p-3.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular">
            <Code2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            README.md Markdown Embed
          </span>
          <span className="font-mono-tabular text-[10px] text-emerald-300">Live Express SVG API</span>
        </div>
        <code className="block overflow-x-auto whitespace-nowrap font-mono-tabular text-xs text-sky-200">
          {markdownSnippet}
        </code>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleCopyMarkdown()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/25"
        >
          {copiedMode === 'markdown' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Copied Markdown!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy README Markdown
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-500/25"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download .SVG Badge
        </button>

        <button
          type="button"
          onClick={() => void handleCopySvg()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white"
        >
          {copiedMode === 'svg' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              SVG Copied
            </>
          ) : (
            <>
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Raw SVG
            </>
          )}
        </button>
        <a
          href={`/api/badge/${encodedHandle}.svg?theme=${theme}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20"
        >
          Open Live .SVG Endpoint
        </a>
      </div>
    </section>
  );
}

export default ReadmeBadgeBuilder;
