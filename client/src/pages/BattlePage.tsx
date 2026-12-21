import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  CreditCard,
  Crown,
  Dna,
  Flame,
  Handshake,
  Loader2,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { BattleCategoryRow, RarityTier } from '@devdna/shared';
import { BattleCompareSlot } from '@/components/slots/21st/BattleCompareSlot';
import {
  RadarChartSlot,
  type RadarGeneDatum,
} from '@/components/slots/21st/RadarChartSlot';
import { TiltGlowCardSlot } from '@/components/slots/21st/TiltGlowCardSlot';
import { DnaSvgTwin } from '@/components/svg-dna/DnaSvgTwin';
import { LanguagePill } from '@/components/icons/LanguageIcon';
import { Badge } from '@/components/ui/badge';
import { BorderBeam } from '@/components/ui/border-beam';
import { parseRouteHandle } from '@/lib/security';
import { cn } from '@/lib/utils';
import {
  devdnaClient,
  validateGithubUsername,
} from '@/services/devdnaClient';
import { PRESET_MATCHUPS } from '@/services/previewCampus';
import type { FullDeveloperBundle } from '@/services/previewProfiles';

const RARITY_LABELS: Record<RarityTier, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface ArenaStageCardProps {
  bundle: FullDeveloperBundle;
  side: 'left' | 'right';
  isWinner: boolean;
}

/**
 * Full-bleed genome showcase rendered inside each half of the 21st.dev
 * `BattleCompareSlot` drag slider so dragging the plasma VS handle sweeps
 * smoothly across both developers' DNA helixes, scores, and language rings.
 */
function ArenaStageCard({ bundle, side, isWinner }: ArenaStageCardProps) {
  const { profile, dna } = bundle;
  const isLeft = side === 'left';
  const displayName = profile.profile.name || bundle.username;

  return (
    <div
      className={cn(
        'relative flex h-full w-full items-center justify-between overflow-hidden px-5 py-6 sm:px-9',
        isLeft
          ? 'bg-[radial-gradient(ellipse_75%_85%_at_22%_50%,rgba(56,189,248,0.22),#040A18_68%)]'
          : 'bg-[radial-gradient(ellipse_75%_85%_at_78%_50%,rgba(245,158,11,0.20),#060A16_68%)]',
      )}
    >
      {/* Subtle architectural lab grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.09) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Centered DNA SVG Twin anchor so both helixes morph across the exact same centerline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-2 left-1/2 z-0 flex -translate-x-1/2 items-center justify-center opacity-90"
      >
        <DnaSvgTwin genome={dna} compact className="h-[360px] w-[190px] sm:h-[400px] sm:w-[220px]" />
      </div>

      {/* Left or Right Challenger Metadata Block */}
      <div
        className={cn(
          'relative z-10 flex w-full items-center',
          isLeft ? 'justify-start text-left' : 'justify-end text-right',
        )}
      >
        <div
          className={cn(
            'max-w-[270px] rounded-2xl border p-4 backdrop-blur-xl sm:max-w-[330px] sm:p-5',
            isLeft
              ? 'border-sky-400/25 bg-[#050C1D]/82 shadow-[0_0_40px_rgba(56,189,248,0.14)]'
              : 'border-amber-400/25 bg-[#0A0D18]/82 shadow-[0_0_40px_rgba(245,158,11,0.14)]',
          )}
        >
          <div
            className={cn(
              'flex flex-wrap items-center gap-1.5',
              isLeft ? 'justify-start' : 'justify-end',
            )}
          >
            {isWinner && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                <Crown className="h-3 w-3" aria-hidden="true" />
                Leader
              </span>
            )}
            <Badge variant={profile.rarity.tier} className="text-[10px] uppercase">
              {RARITY_LABELS[profile.rarity.tier]}
            </Badge>
            <span
              className={cn(
                'rounded-full border px-2 py-0.5 font-mono-tabular text-[9px] uppercase tracking-wider',
                bundle.source === 'live-github'
                  ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-white/10 bg-white/[0.04] text-slate-400',
              )}
            >
              {bundle.source === 'live-github' ? 'Live' : 'Campus'}
            </span>
          </div>

          <div
            className={cn(
              'mt-3 flex items-center gap-3',
              !isLeft && 'flex-row-reverse',
            )}
          >
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-bold text-white',
                isLeft
                  ? 'border-sky-400/40 bg-gradient-to-br from-sky-500/30 to-blue-700/25'
                  : 'border-amber-400/40 bg-gradient-to-br from-amber-500/30 to-orange-700/25',
              )}
            >
              {getInitials(displayName)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-white sm:text-xl">
                {displayName}
              </h2>
              <p
                className={cn(
                  'truncate font-mono-tabular text-xs',
                  isLeft ? 'text-sky-300' : 'text-amber-300',
                )}
              >
                @{bundle.username}
              </p>
            </div>
          </div>

          <p className="mt-2.5 text-xs font-medium text-slate-300">
            {profile.archetype.title}
          </p>

          <div
            className={cn(
              'mt-3 flex items-baseline gap-1.5',
              isLeft ? 'justify-start' : 'justify-end',
            )}
          >
            <span
              className={cn(
                'font-mono-tabular text-3xl font-bold sm:text-4xl',
                isLeft ? 'text-sky-300' : 'text-amber-300',
              )}
            >
              {profile.devScore}
            </span>
            <span className="font-mono-tabular text-xs text-slate-400">/1000</span>
          </div>

          <div
            className={cn(
              'mt-3 flex flex-wrap gap-1.5',
              isLeft ? 'justify-start' : 'justify-end',
            )}
          >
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
    </div>
  );
}

export function BattlePage() {
  const params = useParams<{ a?: string; b?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const parsedA = parseRouteHandle(params.a, 'asbahkhan67-ctrl');
  const parsedB = parseRouteHandle(params.b, 'gaearon');

  const [inputA, setInputA] = useState(parsedA.handle);
  const [inputB, setInputB] = useState(parsedB.handle);
  const [formError, setFormError] = useState<string | null>(null);
  const [sliderValue, setSliderValue] = useState(50);

  // Sync controlled inputs whenever URL route params change
  useEffect(() => {
    setInputA(parsedA.handle);
    setInputB(parsedB.handle);
    setFormError(null);
  }, [parsedA.handle, parsedB.handle]);

  const routeValidationError = !parsedA.isValid
    ? `Challenger A: ${parsedA.error}`
    : !parsedB.isValid
      ? `Challenger B: ${parsedB.error}`
      : parsedA.handle.toLowerCase() === parsedB.handle.toLowerCase()
        ? 'Choose two different GitHub handles to run a head-to-head DNA Battle.'
        : null;

  const { data: battleRes, isFetching } = useQuery({
    queryKey: ['devdna-battle', parsedA.handle.toLowerCase(), parsedB.handle.toLowerCase()],
    queryFn: async () => {
      const res = await devdnaClient.compareBattle(parsedA.handle, parsedB.handle);
      if (res.ok) {
        queryClient.setQueryData(
          ['devdna-profile', res.bundleA.username.toLowerCase()],
          res.bundleA,
        );
        queryClient.setQueryData(
          ['devdna-profile', res.bundleB.username.toLowerCase()],
          res.bundleB,
        );
      }
      return res;
    },
    enabled: !routeValidationError,
    staleTime: 1000 * 60 * 5,
  });

  const comparison = useMemo(() => {
    if (routeValidationError) {
      return { ok: false as const, error: routeValidationError };
    }
    if (!battleRes) return null;
    if (!battleRes.ok) {
      return { ok: false as const, error: battleRes.error };
    }
    return battleRes;
  }, [routeValidationError, battleRes]);

  const validatePair = (rawA: string, rawB: string) => {
    const checkA = validateGithubUsername(rawA);
    if (!checkA.valid) {
      return { ok: false as const, error: `Challenger A: ${checkA.error ?? 'Invalid handle.'}` };
    }
    const checkB = validateGithubUsername(rawB);
    if (!checkB.valid) {
      return { ok: false as const, error: `Challenger B: ${checkB.error ?? 'Invalid handle.'}` };
    }
    if (checkA.cleaned.toLowerCase() === checkB.cleaned.toLowerCase()) {
      return {
        ok: false as const,
        error: 'Choose two different GitHub handles to run a head-to-head DNA Battle.',
      };
    }
    return { ok: true as const, a: checkA.cleaned, b: checkB.cleaned };
  };

  const handleBattleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const check = validatePair(inputA, inputB);
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    setFormError(null);
    const targetUrl = `/battle/${encodeURIComponent(check.a)}/${encodeURIComponent(check.b)}`;
    navigate(targetUrl);
    // If the user clicked Battle DNA on the currently loaded pair, refresh cleanly
    if (
      check.a.toLowerCase() === parsedA.handle.toLowerCase() &&
      check.b.toLowerCase() === parsedB.handle.toLowerCase()
    ) {
      void queryClient.invalidateQueries({
        queryKey: ['devdna-battle', check.a.toLowerCase(), check.b.toLowerCase()],
      });
    }
  };

  const handleSwap = () => {
    const nextA = inputB;
    const nextB = inputA;
    setInputA(nextA);
    setInputB(nextB);
    const check = validatePair(nextA, nextB);
    if (check.ok) {
      setFormError(null);
      navigate(
        `/battle/${encodeURIComponent(check.a)}/${encodeURIComponent(check.b)}`,
      );
    }
  };

  const radarData = useMemo<RadarGeneDatum[]>(() => {
    if (!comparison || !comparison.ok) return [];
    const { a, b } = comparison.battle;
    return [
      { metric: 'Complexity', primary: a.genes.pci, secondary: b.genes.pci },
      { metric: 'Velocity', primary: a.genes.lvs, secondary: b.genes.lvs },
      { metric: 'Collab', primary: a.genes.collab, secondary: b.genes.collab },
      { metric: 'Consistency', primary: a.genes.consistency, secondary: b.genes.consistency },
      { metric: 'Diversity', primary: a.genes.diversity, secondary: b.genes.diversity },
      { metric: 'Impact', primary: a.genes.impact, secondary: b.genes.impact },
    ];
  }, [comparison]);

  return (
    <main className="min-h-screen bg-[#070D1A] pt-24 pb-24 text-[#F8FAFC]">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-200/18 bg-[#0E172A]/95 p-6 shadow-[0_18px_46px_rgba(2,6,23,0.5)] sm:p-8">
          <BorderBeam size={120} duration={9} colorFrom="#38BDF8" colorTo="#F59E0B" />

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200">
                <Swords className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Live GitHub Head-to-Head Arena
              </div>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                DNA Battle <span className="text-gradient-dna">Showdown</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Enter any two real GitHub usernames to sequence and compare them live across all 6
                engineering genes, sweep the interactive VS divider, and calculate Hackathon Duo
                Compatibility.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Campus Leaderboard
              </Link>
              <Link
                to="/methodology"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
              >
                <Dna className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Scoring Formulas
              </Link>
            </div>
          </div>

          {/* Challenger Form */}
          <form
            onSubmit={handleBattleSubmit}
            className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto]"
          >
            <label className="relative block">
              <span className="sr-only">Challenger A GitHub username</span>
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono-tabular text-xs font-semibold text-sky-400">
                A · @
              </span>
              <input
                type="text"
                value={inputA}
                onChange={(e) => setInputA(e.target.value)}
                placeholder="asbahkhan67-ctrl"
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                className="h-12 w-full rounded-xl border border-sky-400/25 bg-[#040915] pr-4 pl-14 font-mono-tabular text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </label>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap challengers"
              title="Swap challengers"
              className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-white"
            >
              <ArrowLeftRight className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span className="md:hidden">Swap Challengers</span>
            </button>

            <label className="relative block">
              <span className="sr-only">Challenger B GitHub username</span>
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono-tabular text-xs font-semibold text-amber-400">
                B · @
              </span>
              <input
                type="text"
                value={inputB}
                onChange={(e) => setInputB(e.target.value)}
                placeholder="gaearon"
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                className="h-12 w-full rounded-xl border border-amber-400/25 bg-[#040915] pr-4 pl-14 font-mono-tabular text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
            </label>

            <button
              type="submit"
              disabled={isFetching}
              className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-blue-500 to-amber-400 px-6 font-display text-sm font-bold text-[#030712] shadow-[0_0_24px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.02] active:scale-[0.99] disabled:cursor-wait disabled:opacity-75"
            >
              {isFetching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sequencing...
                </>
              ) : (
                <>
                  <Swords className="h-4 w-4" aria-hidden="true" />
                  Battle DNA
                </>
              )}
            </button>
          </form>

          {/* Preset Matchups */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-slate-500">
              Quick Matchups:
            </span>
            {PRESET_MATCHUPS.map((match) => {
              const active =
                parsedA.handle.toLowerCase() === match.a.toLowerCase() &&
                parsedB.handle.toLowerCase() === match.b.toLowerCase();
              return (
                <button
                  key={match.label}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/battle/${encodeURIComponent(match.a)}/${encodeURIComponent(match.b)}`,
                    )
                  }
                  className={cn(
                    'cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors',
                    active
                      ? 'border-sky-400/50 bg-sky-500/15 font-semibold text-sky-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-sky-400/35 hover:text-white',
                  )}
                >
                  {match.label}
                </button>
              );
            })}
          </div>

          {(formError || (comparison && !comparison.ok)) && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              <span>{formError ?? (comparison && !comparison.ok ? comparison.error : '')}</span>
            </div>
          )}
        </section>

        {/* Live Battle Sequencing Loading State */}
        {isFetching && !comparison && !routeValidationError && (
          <section
            aria-label="Loading live GitHub battle"
            className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-sky-400/20 bg-[#060C1B]/85 px-6 py-20 text-center"
          >
            <Loader2 className="h-8 w-8 animate-spin text-sky-400" aria-hidden="true" />
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              Sequencing Live GitHub Genomes
            </h2>
            <p className="mt-1.5 font-mono-tabular text-xs text-slate-400">
              Crawling @{parsedA.handle} vs @{parsedB.handle} via GraphQL v4 + REST...
            </p>
          </section>
        )}

        {comparison && comparison.ok && (
          <div className="mt-8 space-y-8">
            {/* 1. 21st.dev BattleCompareSlot Interactive Genome Split Slider */}
            <section aria-label="Interactive Genome Comparison Slider">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Drag the glowing <strong className="text-slate-100">VS</strong> handle (or tap
                  quick views) to sweep across both genomes.
                </span>
                <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSliderValue(84)}
                    className="cursor-pointer rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 text-sky-200 hover:bg-sky-500/20"
                  >
                    Focus @{comparison.bundleA.username}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSliderValue(50)}
                    className="cursor-pointer rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-slate-300 hover:text-white"
                  >
                    50 / 50
                  </button>
                  <button
                    type="button"
                    onClick={() => setSliderValue(16)}
                    className="cursor-pointer rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-200 hover:bg-amber-500/20"
                  >
                    Focus @{comparison.bundleB.username}
                  </button>
                </div>
              </div>

              <BattleCompareSlot
                value={sliderValue}
                onValueChange={setSliderValue}
                leftLabel={`@${comparison.bundleA.username} · ${comparison.battle.a.devScore} pts`}
                rightLabel={`@${comparison.bundleB.username} · ${comparison.battle.b.devScore} pts`}
                handleVariant="plasma"
                handleBadge="VS"
                className="h-[430px] border-sky-300/18 sm:h-[460px]"
                leftContent={
                  <ArenaStageCard
                    bundle={comparison.bundleA}
                    side="left"
                    isWinner={comparison.battle.overallWinner === 'a'}
                  />
                }
                rightContent={
                  <ArenaStageCard
                    bundle={comparison.bundleB}
                    side="right"
                    isWinner={comparison.battle.overallWinner === 'b'}
                  />
                }
              />
            </section>

            {/* 2. Verdict Banner + Quick Dashboard / Holographic Card CTAs */}
            <section className="glass-panel rounded-3xl p-6 sm:p-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-400/20 via-sky-500/15 to-[#050C1D]">
                    <Crown className="h-7 w-7 text-amber-300" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                        6-Gene Battle Verdict
                      </span>
                      <span
                        className={cn(
                          'rounded-full border px-2 py-0.5 font-mono-tabular text-[10px] uppercase',
                          comparison.source === 'live-github'
                            ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                            : 'border-white/12 bg-white/[0.04] text-slate-300',
                        )}
                      >
                        {comparison.source === 'live-github'
                          ? 'Live GitHub Data'
                          : comparison.source === 'hybrid'
                            ? 'Live + Campus'
                            : 'Preview Mode'}
                      </span>
                    </div>
                    <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
                      {comparison.battle.overallWinner === 'tie'
                        ? 'Deadlock Tie!'
                        : comparison.battle.overallWinner === 'a'
                          ? `@${comparison.bundleA.username} takes the Arena`
                          : `@${comparison.bundleB.username} takes the Arena`}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Gene rounds won:{' '}
                      <span className="font-mono-tabular font-semibold text-sky-300">
                        @{comparison.bundleA.username} {comparison.battle.winsA}
                      </span>{' '}
                      ·{' '}
                      <span className="font-mono-tabular font-semibold text-amber-300">
                        @{comparison.bundleB.username} {comparison.battle.winsB}
                      </span>
                      {comparison.battle.ties > 0
                        ? ` · ${comparison.battle.ties} tie${comparison.battle.ties === 1 ? '' : 's'}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Link
                    to={`/u/${encodeURIComponent(comparison.bundleA.username)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/20"
                  >
                    @{comparison.bundleA.username} Dashboard
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={`/u/${encodeURIComponent(comparison.bundleA.username)}/card`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    Card A
                  </Link>
                  <Link
                    to={`/u/${encodeURIComponent(comparison.bundleB.username)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-500/20"
                  >
                    @{comparison.bundleB.username} Dashboard
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to={`/u/${encodeURIComponent(comparison.bundleB.username)}/card`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/40"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Card B
                  </Link>
                </div>
              </div>
            </section>

            {/* 3. Radar Overlay + Complementary DNA Compatibility */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <TiltGlowCardSlot
                className="lg:col-span-7"
                accentColor="#38BDF8"
                contentClassName="p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      6-Gene Overlapping Radar
                    </h3>
                    <p className="text-xs text-slate-400">
                      Hover legend badges to isolate either developer’s gene footprint.
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono-tabular text-[11px] text-slate-300">
                    Real @devdna/shared engine
                  </span>
                </div>

                <RadarChartSlot
                  data={radarData}
                  primarySeries={{
                    label: `@${comparison.bundleA.username}`,
                    color: '#38BDF8',
                  }}
                  secondarySeries={{
                    label: `@${comparison.bundleB.username}`,
                    color: '#F59E0B',
                  }}
                  height={330}
                />
              </TiltGlowCardSlot>

              <TiltGlowCardSlot
                className="lg:col-span-5"
                accentColor="#F59E0B"
                contentClassName="flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                    <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
                    Complementary DNA Synergy
                  </div>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-mono-tabular text-5xl font-bold text-gradient-dna">
                      {comparison.battle.compatibilityScore}
                    </span>
                    <span className="font-mono-tabular text-2xl font-semibold text-sky-300">%</span>
                  </div>

                  <p className="mt-1 font-display text-lg font-semibold text-white">
                    {comparison.battle.compatibilityLabel}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    Measures how well these two developers cover each other’s engineering gaps and
                    blend languages as a hackathon or startup duo.
                  </p>

                  {/* Animated Synergy Gauge */}
                  <div className="mt-5">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-all duration-700"
                        style={{ width: `${comparison.battle.compatibilityScore}%` }}
                      />
                    </div>
                  </div>

                  <ul className="mt-6 space-y-2.5">
                    {comparison.battle.synergyHighlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-xs leading-relaxed text-slate-200"
                      >
                        <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4 text-xs">
                  <div className="rounded-xl bg-white/[0.03] p-3">
                    <span className="block font-mono-tabular text-[10px] uppercase text-slate-400">
                      @{comparison.bundleA.username} Rhythm
                    </span>
                    <span className="mt-1 block font-semibold text-sky-200">
                      {comparison.battle.a.rhythmLabel}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] p-3">
                    <span className="block font-mono-tabular text-[10px] uppercase text-slate-400">
                      @{comparison.bundleB.username} Rhythm
                    </span>
                    <span className="mt-1 block font-semibold text-amber-200">
                      {comparison.battle.b.rhythmLabel}
                    </span>
                  </div>
                </div>
              </TiltGlowCardSlot>
            </div>

            {/* 4. Category-by-Category 7-Row Scoreboard */}
            <section
              aria-label="Category Breakdown Scoreboard"
              className="glass-panel rounded-3xl p-6 sm:p-7"
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Category-by-Category Breakdown
                  </h3>
                  <p className="text-xs text-slate-400">
                    Exact scores computed by DevDNA’s deterministic scoring engine.
                  </p>
                </div>
                <div className="flex items-center gap-4 font-mono-tabular text-xs">
                  <span className="flex items-center gap-1.5 text-sky-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                    @{comparison.bundleA.username}
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    @{comparison.bundleB.username}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {comparison.battle.categories.map((row: BattleCategoryRow) => {
                  const pctA = Math.min(100, Math.round((row.scoreA / row.maxScore) * 100));
                  const pctB = Math.min(100, Math.round((row.scoreB / row.maxScore) * 100));
                  const isHeadline = row.key === 'devScore';

                  return (
                    <div
                      key={row.key}
                      className={cn(
                        'rounded-2xl border p-4 transition-colors',
                        isHeadline
                          ? 'border-sky-400/25 bg-gradient-to-r from-sky-500/[0.08] via-[#070E1F] to-amber-500/[0.08]'
                          : 'border-white/[0.07] bg-white/[0.02]',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-semibold text-white">
                            {row.label}
                          </span>
                          {row.winner !== 'tie' ? (
                            <span
                              className={cn(
                                'rounded-full border px-2 py-0.5 font-mono-tabular text-[10px] font-semibold',
                                row.winner === 'a'
                                  ? 'border-sky-400/35 bg-sky-500/15 text-sky-200'
                                  : 'border-amber-400/35 bg-amber-500/15 text-amber-200',
                              )}
                            >
                              {row.winner === 'a'
                                ? `@${comparison.bundleA.username}`
                                : `@${comparison.bundleB.username}`}{' '}
                              +{row.delta}
                            </span>
                          ) : (
                            <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono-tabular text-[10px] text-slate-300">
                              Tie
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 font-mono-tabular text-xs">
                          <span
                            className={cn(
                              'font-semibold',
                              row.winner === 'a' ? 'text-sky-300' : 'text-slate-300',
                            )}
                          >
                            {row.scoreA}
                            <span className="text-slate-500">/{row.maxScore}</span>
                          </span>
                          <span className="text-slate-600">vs</span>
                          <span
                            className={cn(
                              'font-semibold',
                              row.winner === 'b' ? 'text-amber-300' : 'text-slate-300',
                            )}
                          >
                            {row.scoreB}
                            <span className="text-slate-500">/{row.maxScore}</span>
                          </span>
                        </div>
                      </div>

                      {/* Opposing Dual Bars */}
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="flex justify-end overflow-hidden rounded-l-full bg-white/[0.06] h-2">
                          <div
                            className="h-full rounded-l-full bg-gradient-to-l from-sky-400 to-blue-500 transition-all duration-500"
                            style={{ width: `${pctA}%` }}
                          />
                        </div>
                        <div className="flex justify-start overflow-hidden rounded-r-full bg-white/[0.06] h-2">
                          <div
                            className="h-full rounded-r-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                            style={{ width: `${pctB}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

export default BattlePage;
