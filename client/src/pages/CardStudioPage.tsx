import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toPng } from 'html-to-image';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Dna,
  Flashlight,
  FlashlightOff,
  Loader2,
  RotateCw,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { GeneKey, RarityTier } from '@devdna/shared';
import {
  HOLO_FOIL_EFFECTS,
  HoloCardSlot,
  RARITY_TO_FOIL,
  type HoloFoilEffect,
} from '@/components/slots/21st/HoloCardSlot';
import { DnaSvgTwin } from '@/components/svg-dna/DnaSvgTwin';
import { LanguagePill } from '@/components/icons/LanguageIcon';
import { ReadmeBadgeBuilder } from '@/components/cards/ReadmeBadgeBuilder';
import { Badge } from '@/components/ui/badge';
import { BorderBeam } from '@/components/ui/border-beam';
import {
  copyToClipboardSafe,
  parseRouteHandle,
  sanitizeFilename,
} from '@/lib/security';
import { cn } from '@/lib/utils';
import { devdnaClient } from '@/services/devdnaClient';
import {
  getFullPreviewProfile,
  type FullDeveloperBundle,
} from '@/services/previewProfiles';

type ExportFormatId = 'story' | 'post' | 'linkedin';

interface ExportFormatSpec {
  id: ExportFormatId;
  label: string;
  platform: string;
  outputWidth: number;
  outputHeight: number;
  /** Base DOM px rendered at pixelRatio: 2 so exported PNG hits exact target resolution */
  baseWidth: number;
  baseHeight: number;
  aspectClass: string;
  maxWidthClass: string;
}

const EXPORT_FORMATS: ExportFormatSpec[] = [
  {
    id: 'linkedin',
    label: 'LinkedIn / CV',
    platform: '1200 × 628 px',
    outputWidth: 1200,
    outputHeight: 628,
    baseWidth: 600,
    baseHeight: 314,
    aspectClass: 'aspect-[600/314]',
    maxWidthClass: 'max-w-[560px]',
  },
  {
    id: 'post',
    label: 'Social Post',
    platform: '1080 × 1350 px',
    outputWidth: 1080,
    outputHeight: 1350,
    baseWidth: 540,
    baseHeight: 675,
    aspectClass: 'aspect-[4/5]',
    maxWidthClass: 'max-w-[400px]',
  },
  {
    id: 'story',
    label: 'Story / Reel',
    platform: '1080 × 1920 px',
    outputWidth: 1080,
    outputHeight: 1920,
    baseWidth: 540,
    baseHeight: 960,
    aspectClass: 'aspect-[9/16]',
    maxWidthClass: 'max-w-[330px]',
  },
];

const GENE_META: Array<{ key: GeneKey; label: string; short: string; color: string }> = [
  { key: 'pci', label: 'Project Depth', short: 'Project Depth', color: '#38BDF8' },
  { key: 'lvs', label: 'Learning Speed', short: 'Learning Speed', color: '#60A5FA' },
  { key: 'collab', label: 'Teamwork', short: 'Teamwork', color: '#34D399' },
  { key: 'consistency', label: 'Consistency', short: 'Consistency', color: '#F59E0B' },
  { key: 'diversity', label: 'Skill Variety', short: 'Skill Variety', color: '#A78BFA' },
  { key: 'impact', label: 'Community Reach', short: 'Reach', color: '#FB7185' },
];

const RARITY_LABELS: Record<RarityTier, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

const QUICK_HANDLES = ['asbahkhan67-ctrl', 'ayesha-umw', 'torvalds', 'shadcn'] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatCleanUniversity(name: string): string {
  if (!name || name.toLowerCase().includes('self-taught')) return 'Independent Developer';
  return name;
}

function getTopStrengthLabel(profile: FullDeveloperBundle['profile']): {
  label: string;
  score: number;
} {
  let best = GENE_META[0];
  for (const g of GENE_META) {
    if (profile.geneScores[g.key] > profile.geneScores[best.key]) {
      best = g;
    }
  }
  return { label: best.label, score: profile.geneScores[best.key] };
}

/**
 * Pure static-DOM + vector-SVG card artwork used inside BOTH the interactive
 * `HoloCardSlot` front face AND the pixel-exact offscreen 2× PNG export stage.
 * Designed for instant scannability with high-contrast text and plain-English labels.
 */
function CardFrontArtwork({
  bundle,
  format,
}: {
  bundle: FullDeveloperBundle;
  format: ExportFormatId;
}) {
  const { profile, dna, universityName } = bundle;
  const displayName = profile.profile.name || bundle.username;
  const cleanUni = formatCleanUniversity(universityName);
  const topStrength = getTopStrengthLabel(profile);
  const isWide = format === 'linkedin';
  const isStory = format === 'story';

  if (isWide) {
    return (
      <div className="relative flex h-full w-full items-stretch justify-between overflow-hidden bg-[radial-gradient(ellipse_75%_85%_at_18%_45%,rgba(56,189,248,0.20),#050A18_66%)] p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Left Helix Chamber */}
        <div className="relative z-10 flex w-[32%] shrink-0 flex-col items-center justify-center rounded-2xl border border-sky-400/25 bg-[#030712]/90 p-2">
          <DnaSvgTwin genome={dna} compact className="h-[215px] w-[124px]" />
          <span className="mt-1 rounded-full border border-sky-400/20 bg-sky-500/10 px-2.5 py-0.5 font-mono-tabular text-[10px] font-medium text-sky-200">
            {profile.rhythm.label}
          </span>
        </div>

        {/* Right Telemetry Stack */}
        <div className="relative z-10 flex w-[65%] flex-col justify-between pl-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold tracking-wide text-sky-300">
                <Dna className="h-3.5 w-3.5" aria-hidden="true" />
                DEVDNA
              </span>
              <Badge variant={profile.rarity.tier} className="text-[10px] font-semibold uppercase">
                {RARITY_LABELS[profile.rarity.tier]} · {profile.rarity.sharePercent.toFixed(1)}% Rare
              </Badge>
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-gradient-to-br from-sky-500/30 to-blue-700/25 font-display text-sm font-bold text-white">
                {getInitials(displayName)}
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-display text-xl font-bold text-white">
                  {displayName}
                </h3>
                <p className="truncate font-mono-tabular text-xs font-medium text-sky-300">
                  @{bundle.username} · {cleanUni}
                </p>
              </div>
            </div>

            <p className="mt-1.5 truncate text-xs font-medium text-amber-200">
              {profile.archetype.title}
            </p>
          </div>

          <div className="my-2 grid grid-cols-2 gap-3 rounded-2xl border border-white/12 bg-[#040A18]/92 px-4 py-2.5">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                Developer Score
              </span>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="font-mono-tabular text-3xl font-bold text-white">
                  {profile.devScore}
                </span>
                <span className="font-mono-tabular text-xs text-slate-300">/1000</span>
              </div>
            </div>
            <div className="flex flex-col justify-center border-l border-white/10 pl-3 text-left">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                Top Strength
              </span>
              <span className="mt-0.5 truncate text-xs font-bold text-emerald-300">
                {topStrength.label}
              </span>
              <span className="font-mono-tabular text-[10px] text-amber-200">
                {topStrength.score}/100 · 1 in {profile.rarity.oneInX.toLocaleString('en-US')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {profile.languages.slice(0, 3).map((lang) => (
              <LanguagePill
                key={lang.name}
                language={lang.name}
                percent={lang.percent}
                className="text-[11px]"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex h-full w-full flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_90%_55%_at_50%_22%,rgba(56,189,248,0.20),#050A18_66%)]',
        isStory ? 'p-6' : 'p-5',
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.11) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top Brand & Rarity */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold tracking-wider text-sky-300">
          <Dna className="h-4 w-4" aria-hidden="true" />
          DEVDNA PROFILE
        </span>
        <Badge variant={profile.rarity.tier} className="text-[10px] font-semibold uppercase">
          {RARITY_LABELS[profile.rarity.tier]} · {profile.rarity.sharePercent.toFixed(1)}% Rare
        </Badge>
      </div>

      {/* Central DNA Helix Chamber */}
      <div
        className={cn(
          'relative z-10 flex flex-1 items-center justify-center rounded-2xl border border-sky-400/20 bg-[#030712]/85',
          isStory ? 'my-3 py-4' : 'my-2 py-1.5',
        )}
      >
        <DnaSvgTwin
          genome={dna}
          compact={!isStory}
          className={isStory ? 'h-[280px] w-[156px]' : 'h-[144px] w-[92px]'}
        />
        <div className="absolute right-3 bottom-2.5 rounded-full border border-white/12 bg-[#060E20]/95 px-2.5 py-0.5 font-mono-tabular text-[10px] font-medium text-amber-200">
          {profile.rhythm.label}
        </div>
      </div>

      {/* Identity + Score + Plain-English Skill Grid */}
      <div className={cn('relative z-10', isStory ? 'space-y-3' : 'space-y-2')}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-xl font-bold text-white">
              {displayName}
            </h3>
            <p className="truncate font-mono-tabular text-xs font-medium text-sky-300">
              @{bundle.username}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-amber-200">
              {profile.archetype.title}
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border border-sky-400/35 bg-[#040A18]/95 px-4 py-2 text-right">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-300">
              Score
            </span>
            <span className="font-mono-tabular text-2xl font-bold text-white">
              {profile.devScore}
            </span>
          </div>
        </div>

        {/* Clean 2-Column Plain-English Skill Summary */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-[#040A18]/88 p-3">
          {GENE_META.map((gene) => (
            <div key={gene.key} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="truncate font-medium text-slate-200">{gene.short}</span>
                <span className="font-mono-tabular font-bold text-white">
                  {profile.geneScores[gene.key]}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${profile.geneScores[gene.key]}%`,
                    backgroundColor: gene.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {profile.languages.slice(0, 3).map((lang) => (
            <LanguagePill
              key={lang.name}
              language={lang.name}
              percent={lang.percent}
              className="text-[11px]"
            />
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-300">
          <span className="truncate">{cleanUni}</span>
          <span className="shrink-0 font-mono-tabular text-sky-300">devdna.app</span>
        </div>
      </div>
    </div>
  );
}

function CardBackArtwork({ bundle }: { bundle: FullDeveloperBundle }) {
  const { profile } = bundle;
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_80%_70%_at_80%_20%,rgba(245,158,11,0.18),#050A18_68%)] p-6">
      <div>
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
            6-Skill Breakdown
          </span>
          <span className="font-mono-tabular text-xs font-medium text-sky-300">
            @{bundle.username}
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {GENE_META.map((gene) => {
            const breakdown = profile.genes[gene.key];
            return (
              <div key={gene.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-100">{gene.label}</span>
                  <span className="font-mono-tabular text-slate-200">
                    {breakdown.value}/100 ·{' '}
                    <strong className="text-amber-200">Grade {breakdown.grade}</strong>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${breakdown.value}%`,
                      backgroundColor: gene.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5 rounded-2xl border border-white/12 bg-[#040915]/92 p-3.5">
        <span className="block text-[11px] font-semibold text-amber-200">
          1 in {profile.rarity.oneInX.toLocaleString('en-US')} developers share this coding profile
        </span>
        <p className="text-xs text-slate-300">
          Style: {profile.rhythm.label} · {profile.collaboration.style}
        </p>
        <p className="text-[11px] text-slate-400">
          Click card anywhere to flip back to the front.
        </p>
      </div>
    </div>
  );
}

export function CardStudioPage() {
  const { username } = useParams<{ username?: string }>();
  const navigate = useNavigate();

  const parsed = parseRouteHandle(username, 'asbahkhan67-ctrl');
  const { data: queriedBundle } = useQuery({
    queryKey: ['devdna-profile', parsed.handle.toLowerCase()],
    queryFn: () => devdnaClient.getFullProfile(parsed.handle),
    placeholderData: () => getFullPreviewProfile(parsed.handle),
  });
  const bundle = queriedBundle ?? getFullPreviewProfile(parsed.handle);
  const earnedFoil = RARITY_TO_FOIL[bundle.profile.rarity.tier];

  const [formatId, setFormatId] = useState<ExportFormatId>('linkedin');
  const [selectedFoil, setSelectedFoil] = useState<HoloFoilEffect>(earnedFoil);
  const [hoverGlareOn, setHoverGlareOn] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const exportNodeRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedFoil(RARITY_TO_FOIL[bundle.profile.rarity.tier]);
  }, [bundle]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const activeFormat =
    EXPORT_FORMATS.find((f) => f.id === formatId) ?? EXPORT_FORMATS[0];

  const handleDownloadPng = async () => {
    if (!exportNodeRef.current || isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setExportStatus(null);

    try {
      const dataUrl = await toPng(exportNodeRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        skipFonts: true,
        backgroundColor: '#030712',
        width: activeFormat.baseWidth,
        height: activeFormat.baseHeight,
      });

      if (!dataUrl.startsWith('data:image/png;base64,')) {
        throw new Error('Unexpected export image MIME type');
      }

      const filename = `${sanitizeFilename(`devdna-${bundle.username}-${activeFormat.id}`)}.png`;
      const anchor = document.createElement('a');
      anchor.href = dataUrl;
      anchor.download = filename;
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setExportStatus(
        `Exported ${activeFormat.outputWidth}×${activeFormat.outputHeight} PNG (${filename})`,
      );
    } catch {
      setExportError(
        'Could not generate PNG on this browser context. Try downloading the standalone .SVG badge below.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyShareUrl = async () => {
    const shareUrl = `${window.location.origin}/u/${encodeURIComponent(bundle.username)}/card`;
    const ok = await copyToClipboardSafe(shareUrl);
    if (ok) {
      setCopiedLink(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  return (
    <main className="min-h-screen bg-[#070D1A] pt-24 pb-24 text-[#F8FAFC]">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb + Quick Switcher */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/12 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/u/${encodeURIComponent(bundle.username)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#070E1E] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Back to @{bundle.username} Dashboard
            </Link>

            {QUICK_HANDLES.map((handle) => (
              <button
                key={handle}
                type="button"
                onClick={() => navigate(`/u/${encodeURIComponent(handle)}/card`)}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 font-mono-tabular text-xs transition-colors',
                  handle.toLowerCase() === bundle.username.toLowerCase()
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-sky-400/35 hover:text-white',
                )}
              >
                @{handle}
              </button>
            ))}
          </div>

          <Link
            to={`/battle/${encodeURIComponent(bundle.username)}/gaearon`}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/20"
          >
            <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            Challenge in DNA Battle
          </Link>
        </div>

        {!parsed.isValid && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Invalid handle in URL ({parsed.error}). Showing verified preview card for @
              {bundle.username}.
            </span>
          </div>
        )}

        {/* Main 2-Column Studio: Left Holographic 3D Stage + Right Export Controls */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Live 3D Interactive Holographic Foil Preview */}
          <section
            aria-label="Interactive 3D Holographic Card Preview"
            className="relative flex min-h-[540px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-sky-200/18 bg-[radial-gradient(ellipse_75%_65%_at_50%_42%,rgba(37,99,235,0.22),#0B1426_72%)] p-6 sm:p-10 lg:col-span-7"
          >
            <BorderBeam size={130} duration={10} colorFrom="#38BDF8" colorTo="#F59E0B" />

            <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#0D1628]/90 px-3 py-1 font-mono-tabular text-[11px]">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Click card to flip
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 font-mono-tabular text-[11px] text-sky-200">
                <RotateCw className="h-3 w-3" aria-hidden="true" />
                {activeFormat.label} ({activeFormat.platform})
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={hoverGlareOn}
                onClick={() => setHoverGlareOn((prev) => !prev)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono-tabular text-[11px] font-semibold transition-colors',
                  hoverGlareOn
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                    : 'border-sky-200/20 bg-[#0F1A2E] text-slate-300 hover:border-sky-300/40 hover:text-white',
                )}
              >
                {hoverGlareOn ? (
                  <>
                    <Flashlight className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Hover Torch: On
                  </>
                ) : (
                  <>
                    <FlashlightOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Hover Torch: Off
                  </>
                )}
              </button>
            </div>

            <HoloCardSlot
              key={`${bundle.username}-${formatId}`}
              effect={selectedFoil}
              intensity={0.62}
              enableGlare={hoverGlareOn}
              aspectClassName={activeFormat.aspectClass}
              className={cn('mx-auto transition-all duration-300', activeFormat.maxWidthClass)}
              front={<CardFrontArtwork bundle={bundle} format={formatId} />}
              back={<CardBackArtwork bundle={bundle} />}
            />

            <p className="mt-6 text-center font-mono-tabular text-[11px] text-slate-400">
              Earned Rarity Foil:{' '}
              <span className="font-semibold capitalize text-amber-300">{earnedFoil}</span> (
              {RARITY_LABELS[bundle.profile.rarity.tier]} tier)
            </p>
          </section>

          {/* RIGHT: Export Format Switcher, Foil Selector, Download Actions */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="glass-panel rounded-3xl p-6">
              <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                Shareable Card Studio
              </span>
              <h1 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
                Export Your <span className="text-gradient-dna">DevDNA Card</span>
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Choose your platform dimensions and download a crisp 2× retina PNG generated
                directly from pure vector SVG + DOM layers (zero blurry screenshots).
              </p>

              {/* Format Switcher */}
              <div className="mt-5">
                <span className="block font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  1. Card Dimensions
                </span>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {EXPORT_FORMATS.map((fmt) => {
                    const active = fmt.id === formatId;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setFormatId(fmt.id)}
                        className={cn(
                          'cursor-pointer rounded-2xl border p-3 text-left transition-all',
                          active
                            ? 'border-sky-400/55 bg-sky-500/15 text-white shadow-[0_0_24px_rgba(56,189,248,0.16)]'
                            : 'border-white/10 bg-[#040915] text-slate-300 hover:border-sky-400/35 hover:text-white',
                        )}
                      >
                        <span className="block font-display text-xs font-bold">{fmt.label}</span>
                        <span className="mt-0.5 block font-mono-tabular text-[10px] text-slate-400">
                          {fmt.platform}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 9 Holographic Foil Presets */}
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    2. Holographic Foil Shader
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedFoil(earnedFoil)}
                    className="cursor-pointer font-mono-tabular text-[11px] text-amber-300 hover:underline"
                  >
                    Reset to Earned ({earnedFoil})
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {HOLO_FOIL_EFFECTS.map((foil) => {
                    const active = selectedFoil === foil.id;
                    return (
                      <button
                        key={foil.id}
                        type="button"
                        onClick={() => setSelectedFoil(foil.id)}
                        className={cn(
                          'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                          active
                            ? 'border-amber-400/60 bg-amber-400/15 text-amber-100'
                            : 'border-white/10 bg-[#040915] text-slate-400 hover:border-white/25 hover:text-white',
                        )}
                      >
                        {foil.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Hover Torch / Glare Switch */}
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-sky-200/15 bg-[#0C1526] px-4 py-3">
                <div>
                  <span className="block text-xs font-semibold text-white">
                    Hover Flashlight &amp; Foil Glare
                  </span>
                  <span className="block text-[11px] text-slate-300">
                    Turn off for a clean glare-free view while reading the card.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hoverGlareOn}
                  onClick={() => setHoverGlareOn((prev) => !prev)}
                  className={cn(
                    'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono-tabular text-xs font-semibold transition-colors',
                    hoverGlareOn
                      ? 'border-amber-400/55 bg-amber-400/20 text-amber-100'
                      : 'border-sky-200/20 bg-[#15223B] text-slate-300 hover:text-white',
                  )}
                >
                  {hoverGlareOn ? (
                    <>
                      <Flashlight className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      On
                    </>
                  ) : (
                    <>
                      <FlashlightOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Off
                    </>
                  )}
                </button>
              </div>

              {/* Primary Export Buttons */}
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleDownloadPng()}
                  disabled={isExporting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-amber-400 px-5 py-3.5 font-display text-sm font-bold text-[#030712] shadow-[0_0_28px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.01] disabled:cursor-wait disabled:opacity-70"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Rendering 2× Retina PNG...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download 2× PNG ({activeFormat.platform})
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyShareUrl()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                      Copied Card Studio Link!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-sky-300" aria-hidden="true" />
                      Copy Shareable Card Link
                    </>
                  )}
                </button>
              </div>

              {exportStatus && (
                <p
                  role="status"
                  className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 font-mono-tabular text-xs text-emerald-200"
                >
                  {exportStatus}
                </p>
              )}

              {exportError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200"
                >
                  {exportError}
                </p>
              )}
            </div>
          </aside>
        </div>

        {/* Full-Width Live GitHub README SVG Badge Studio */}
        <div className="mt-10">
          <ReadmeBadgeBuilder bundle={bundle} />
        </div>
      </div>

      {/* Hidden Pixel-Exact Static Export Canvas (Pure DOM + Vector SVG, zero WebGL/CORS taint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 -left-[9999px] opacity-100"
      >
        <div
          ref={exportNodeRef}
          style={{
            width: `${activeFormat.baseWidth}px`,
            height: `${activeFormat.baseHeight}px`,
          }}
          className="overflow-hidden rounded-3xl border border-sky-400/35 bg-[#030712]"
        >
          <CardFrontArtwork bundle={bundle} format={formatId} />
        </div>
      </div>
    </main>
  );
}

export default CardStudioPage;
