import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  FlaskConical,
  RefreshCw,
  SearchX,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { CodeScannerCanvas } from '@/three/CodeScannerCanvas';
import {
  DEFAULT_SEQUENCING_STEPS,
  HelixLoaderSlot,
  HeroSearchSlot,
  SequencingStepperSlot,
} from '@/components/slots/21st';
import { LanguageIcon } from '@/components/icons/LanguageIcon';
import {
  validateGithubUsername,
} from '@/services/devdnaClient';
import { getFullPreviewProfile } from '@/services/previewProfiles';
import { useDnaStageStore } from '@/store/dnaStageStore';
import { cn } from '@/lib/utils';

type SequencingErrorCode =
  | 'INVALID_USERNAME'
  | 'USER_NOT_FOUND'
  | 'EMPTY_PROFILE'
  | 'RATE_LIMITED';

interface SequencingErrorSpec {
  code: SequencingErrorCode;
  title: string;
  badge: string;
  description: string;
  hint: string;
}

const ERROR_SPECS: Record<SequencingErrorCode, SequencingErrorSpec> = {
  INVALID_USERNAME: {
    code: 'INVALID_USERNAME',
    title: 'Invalid GitHub Handle Format',
    badge: 'VALIDATION LOOP',
    description:
      'GitHub usernames must be 1–39 characters using only letters, numbers, or single internal hyphens.',
    hint: 'Check for typos, spaces, or leading/trailing hyphens and try again.',
  },
  USER_NOT_FOUND: {
    code: 'USER_NOT_FOUND',
    title: 'Extinct Genome — User Not Found',
    badge: '404 · NOT FOUND',
    description:
      'No public GitHub account matched this handle. Double-check the spelling or try another developer.',
    hint: 'GitHub handles are case-insensitive, e.g. torvalds, gaearon, or asbahkhan67-ctrl.',
  },
  EMPTY_PROFILE: {
    code: 'EMPTY_PROFILE',
    title: 'Empty Petri Dish — No Public Code Yet',
    badge: 'ZERO PUBLIC REPOS',
    description:
      'This account exists, but has zero public non-fork repositories with measurable code to sequence.',
    hint: 'Publish at least one public repository with commits to unlock a 3D Developer DNA.',
  },
  RATE_LIMITED: {
    code: 'RATE_LIMITED',
    title: 'Sequencer Cooldown — API Rate Limit Reached',
    badge: '429 · RATE LIMITED',
    description:
      'GitHub’s public API window is temporarily saturated. Link your GitHub account to unlock 5,000 req/hr priority sequencing.',
    hint: 'Retry after the cooldown timer or sign in with GitHub for dedicated throughput.',
  },
};

function detectDemoError(rawParam: string): SequencingErrorCode | null {
  const check = validateGithubUsername(rawParam);
  if (!check.valid) return 'INVALID_USERNAME';
  const lower = check.cleaned.toLowerCase();
  if (lower === 'notfound-404' || lower === 'ghost-404') return 'USER_NOT_FOUND';
  if (lower === 'empty-petri' || lower === 'zero-repos') return 'EMPTY_PROFILE';
  if (lower === 'rate-limit-test') return 'RATE_LIMITED';
  return null;
}

export function SequencingPage() {
  const { username: rawParam = '' } = useParams<{ username: string }>();
  const navigate = useNavigate();

  const [retryInput, setRetryInput] = useState('');
  const [retryError, setRetryError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const [scanNonce, setScanNonce] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(42);
  const timerIdsRef = useRef<number[]>([]);

  const setGenome = useDnaStageStore((s) => s.setGenome);

  const decodedUsername = useMemo(() => {
    try {
      return decodeURIComponent(rawParam).trim();
    } catch {
      return rawParam.trim();
    }
  }, [rawParam]);

  const errorCode = useMemo(
    () => detectDemoError(decodedUsername),
    [decodedUsername],
  );

  const cleanHandle = useMemo(() => {
    const check = validateGithubUsername(decodedUsername);
    return check.valid ? check.cleaned : decodedUsername || 'unknown';
  }, [decodedUsername]);

  const previewGenome = useMemo(
    () => getFullPreviewProfile(cleanHandle).dna,
    [cleanHandle],
  );

  // Stage-specific realistic teaser snippets backed by our deterministic preview genome
  const stageTeasers = useMemo(() => {
    const topLangs = previewGenome.languages
      .slice(0, 2)
      .map((l) => `${l.name} (${Math.round(l.percent)}%)`)
      .join(' · ');
    return [
      `Validated @${cleanHandle} · Preparing repository graph...`,
      `Decoded primary stack: ${topLangs}`,
      `Circadian signature locked: ${previewGenome.rhythmLabel} (Peak ${String(
        previewGenome.peakHour,
      ).padStart(2, '0')}:00)`,
      `Top flagship gene: ${previewGenome.rungs[0]?.repoName ?? 'core-engine'} (PCI ${
        previewGenome.rungs[0]?.pci ?? 84
      }/100)`,
      `Collaboration style: ${previewGenome.collaborationStyle}`,
      `Genotype rarity: ${previewGenome.rarityTier.toUpperCase()} · Top ${previewGenome.rarityShare}%`,
      `3D Smoked-Glass DNA assembled · DevScore ${previewGenome.devScore}/1000`,
    ];
  }, [cleanHandle, previewGenome]);

  // Run staged preview sequence simulation (Phase 7 swaps this to live Express SSE!)
  useEffect(() => {
    timerIdsRef.current.forEach((id) => window.clearTimeout(id));
    timerIdsRef.current = [];
    setActiveStep(0);
    setComplete(false);

    if (errorCode) {
      // Simulate brief profile lookup before surfacing non-format errors
      if (errorCode === 'INVALID_USERNAME') return;
      return;
    }

    const stepDelays = [550, 1150, 1750, 2350, 2950, 3550, 4150];
    stepDelays.forEach((ms, idx) => {
      const id = window.setTimeout(() => {
        setActiveStep(idx);
        if (idx === stepDelays.length - 1) {
          setComplete(true);
          setGenome(previewGenome);
        }
      }, ms);
      timerIdsRef.current.push(id);
    });

    return () => {
      timerIdsRef.current.forEach((id) => window.clearTimeout(id));
      timerIdsRef.current = [];
    };
  }, [cleanHandle, errorCode, previewGenome, setGenome, scanNonce]);

  // Live countdown ticker for RATE_LIMITED state
  useEffect(() => {
    if (errorCode !== 'RATE_LIMITED') return;
    setCooldownSec(42);
    const id = window.setInterval(() => {
      setCooldownSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [errorCode]);

  const handleRetrySearch = (value: string) => {
    const check = validateGithubUsername(value);
    if (!check.valid) {
      setRetryError(check.error ?? 'Invalid GitHub username.');
      return;
    }
    setRetryError(null);
    setRetryInput('');
    navigate(`/sequencing/${encodeURIComponent(check.cleaned)}`);
  };

  const scannerStatus = errorCode
    ? 'error'
    : complete
      ? 'complete'
      : 'scanning';
  const progressRatio = complete
    ? 1
    : (activeStep + 1) / DEFAULT_SEQUENCING_STEPS.length;

  const ErrorIcon =
    errorCode === 'USER_NOT_FOUND'
      ? SearchX
      : errorCode === 'EMPTY_PROFILE'
        ? FlaskConical
        : errorCode === 'RATE_LIMITED'
          ? Clock
          : ShieldAlert;

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#020612] pt-20 text-[#F3F6FC]">
      {/* FULL-BLEED 3D DIGITAL CODE-SCANNER HELIX (Comparing_Searching profile section.mp4) */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <CodeScannerCanvas
          username={cleanHandle}
          stageProgress={progressRatio}
          status={scannerStatus}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_50%,rgba(2,6,18,0.45),rgba(2,6,18,0.88))]"
        />
      </div>

      {/* FOREGROUND SEQUENCING HUD */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] max-w-4xl flex-col items-center justify-center px-4 py-8 sm:px-6">
        {errorCode ? (
          /* PROPOSAL FLOWCHART ERROR RECOVERY CARD */
          <section
            aria-label="Sequencing error state"
            className="w-full max-w-xl rounded-3xl border border-rose-400/25 bg-[#060D1E]/88 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:p-8"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
                <ErrorIcon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-rose-200">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  {ERROR_SPECS[errorCode].badge}
                </span>
                <h1 className="mt-2 font-display text-2xl font-bold text-white">
                  {ERROR_SPECS[errorCode].title}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {ERROR_SPECS[errorCode].description}
                </p>
              </div>
            </div>

            {errorCode === 'RATE_LIMITED' && (
              <div className="mt-5 flex items-center justify-between rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
                <span>Estimated cooldown reset</span>
                <span className="font-mono-tabular text-sm font-bold text-amber-300">
                  00:{String(cooldownSec).padStart(2, '0')}
                </span>
              </div>
            )}

            <div className="mt-6">
              <HeroSearchSlot
                value={retryInput}
                onChange={(val) => {
                  setRetryInput(val);
                  if (retryError) setRetryError(null);
                }}
                onSubmit={handleRetrySearch}
                prefix="github.com/"
                placeholder="Try another GitHub handle..."
                accent="amber"
                error={retryError}
                suggestions={['asbahkhan67-ctrl', 'torvalds', 'gaearon']}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-400">
              <span>{ERROR_SPECS[errorCode].hint}</span>
              <div className="flex items-center gap-2">
                {errorCode === 'RATE_LIMITED' && (
                  <Link
                    to="/signup"
                    className="rounded-lg bg-sky-400/15 px-3 py-1.5 font-semibold text-sky-300 hover:bg-sky-400/25"
                  >
                    Link GitHub
                  </Link>
                )}
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-slate-200 hover:bg-white/[0.06]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Hero
                </Link>
              </div>
            </div>
          </section>
        ) : (
          /* LIVE CODE-SCANNER SEQUENCING CONSOLE */
          <section
            aria-label="Genome sequencing progress"
            className="w-full rounded-3xl border border-sky-300/18 bg-[#050C1D]/82 p-6 shadow-[0_28px_80px_rgba(0,0,0,0.82)] backdrop-blur-xl sm:p-8"
          >
            {/* Header row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/25 bg-[#030816]/90">
                  <HelixLoaderSlot
                    dots={7}
                    speed={1.5}
                    variant="dna"
                    strandAColor="#38BDF8"
                    strandBColor="#FF7A2F"
                    label={`Sequencing @${cleanHandle}`}
                  />
                </div>
                <div>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-sky-300">
                    {complete ? 'SEQUENCE LOCKED · READY' : 'LIVE CODE-DNA SCANNER'}
                  </p>
                  <h1 className="mt-0.5 font-display text-2xl font-bold text-white sm:text-3xl">
                    @{cleanHandle}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'rounded-full border px-3 py-1 font-mono-tabular text-xs font-semibold',
                    complete
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/35 bg-amber-500/15 text-amber-200',
                  )}
                >
                  {Math.round(progressRatio * 100)}%
                </span>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Hero
                </Link>
              </div>
            </div>

            {/* Banked 21st.dev SequencingStepperSlot (ID #28558) */}
            <div className="mt-6">
              <SequencingStepperSlot
                steps={DEFAULT_SEQUENCING_STEPS}
                activeStep={activeStep}
                teaser={stageTeasers[activeStep]}
              />
            </div>

            {/* Decoded Preview Strip once sequence locks */}
            {complete && (
              <div className="mt-6 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {previewGenome.rarityTier} Genotype · Top {previewGenome.rarityShare}%
                    </div>
                    <h2 className="mt-1 font-display text-xl font-bold text-white">
                      {previewGenome.archetype} ·{' '}
                      <span className="text-amber-300">
                        {previewGenome.devScore}/1000
                      </span>
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {previewGenome.languages.slice(0, 4).map((lang) => (
                        <span
                          key={lang.name}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#050C1C] px-2.5 py-1 text-xs font-medium text-slate-200"
                        >
                          <LanguageIcon language={lang.name} size={15} />
                          <span>{lang.name}</span>
                          <span className="font-mono-tabular text-[11px] text-slate-400">
                            {Math.round(lang.percent)}%
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGenome(previewGenome);
                        navigate(`/u/${encodeURIComponent(cleanHandle)}`);
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-blue-500 to-sky-400 px-5 py-2.5 text-sm font-semibold text-[#020612] shadow-[0_0_28px_rgba(56,189,248,0.4)] transition-all hover:brightness-110"
                    >
                      <span>Open Genome Dashboard</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanNonce((n) => n + 1)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Re-scan
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Discreet Proposal Error-State Demo Bar (handy for viva walkthroughs!) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
          <span className="font-mono-tabular uppercase tracking-wider text-slate-500">
            Flowchart States:
          </span>
          {(
            [
              { label: 'Live Scan', target: 'asbahkhan67-ctrl' },
              { label: 'Invalid Handle', target: '-bad--handle-' },
              { label: '404 Not Found', target: 'notfound-404' },
              { label: 'Empty Profile', target: 'empty-petri' },
              { label: 'Rate Limit', target: 'rate-limit-test' },
            ] as const
          ).map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => navigate(`/sequencing/${encodeURIComponent(item.target)}`)}
              className="cursor-pointer rounded-full border border-white/10 bg-[#050C1C]/75 px-2.5 py-1 text-slate-300 backdrop-blur-md transition-colors hover:border-sky-400/40 hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

export default SequencingPage;
