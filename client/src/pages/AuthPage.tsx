import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  ChevronDown,
  Dna,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { ParticleWaveCanvas } from '@/three/ParticleWaveCanvas';
import { LanguageIcon } from '@/components/icons/LanguageIcon';
import {
  devdnaClient,
  evaluatePasswordStrength,
  UNIVERSITIES,
  validateGithubUsername,
  type AuthFailure,
} from '@/services/devdnaClient';
import { useAuthStore } from '@/store/authStore';
import { useDnaStageStore } from '@/store/dnaStageStore';
import { cn } from '@/lib/utils';

export interface AuthPageProps {
  initialMode?: 'signup' | 'login';
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn('h-4 w-4 shrink-0', className)}
    >
      <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.58 7.18 9.97.53.1.72-.23.72-.5 0-.25-.01-1.08-.01-1.96-2.92.63-3.54-1.24-3.54-1.24-.48-1.22-1.17-1.54-1.17-1.54-.95-.65.07-.64.07-.64 1.06.08 1.61 1.09 1.61 1.09.94 1.61 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.26-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.09-2.82-.11-.27-.47-1.34.1-2.79 0 0 .88-.28 2.89 1.08a10.05 10.05 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.58 1.45.22 2.52.11 2.79.68.73 1.09 1.67 1.09 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.71.97.71 1.96 0 1.41-.01 2.55-.01 2.9 0 .28.19.61.73.5A10.51 10.51 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5Z" />
    </svg>
  );
}

const STRENGTH_BAR_COLORS = [
  'bg-white/10',
  'bg-rose-400',
  'bg-amber-400',
  'bg-sky-400',
  'bg-emerald-400',
] as const;

export function AuthPage({ initialMode = 'signup' }: AuthPageProps) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion() ?? false;

  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [pulseNonce, setPulseNonce] = useState(0);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [universitySlug, setUniversitySlug] = useState('');
  const [uniDropdownOpen, setUniDropdownOpen] = useState(false);
  const [uniSearch, setUniSearch] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Feedback state
  const [error, setError] = useState<AuthFailure | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const uniBoxRef = useRef<HTMLDivElement>(null);
  const navTimerRef = useRef<number | null>(null);

  const signUp = useAuthStore((s) => s.signUp);
  const login = useAuthStore((s) => s.login);
  const continueWithGithub = useAuthStore((s) => s.continueWithGithub);
  const loading = useAuthStore((s) => s.loading);
  const setGenome = useDnaStageStore((s) => s.setGenome);

  const triggerWavePulse = () => setPulseNonce((n) => n + 1);

  // Sync mode if user navigates directly via top FloatingNavbar (/signup <-> /login)
  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setSuccessMsg(null);
    setUniDropdownOpen(false);
  }, [initialMode]);

  // Close university dropdown on Escape or outside click
  useEffect(() => {
    if (!uniDropdownOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUniDropdownOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (uniBoxRef.current && !uniBoxRef.current.contains(e.target as Node)) {
        setUniDropdownOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [uniDropdownOpen]);

  // Clear pending navigation timer on unmount
  useEffect(() => {
    return () => {
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, []);

  const switchMode = (nextMode: 'signup' | 'login') => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setError(null);
    setSuccessMsg(null);
    setUniDropdownOpen(false);
    triggerWavePulse();
    navigate(nextMode === 'signup' ? '/signup' : '/login', { replace: true });
  };

  const ghValidation = useMemo(
    () => (githubUsername.trim() ? validateGithubUsername(githubUsername) : null),
    [githubUsername],
  );

  const passwordStrength = useMemo(
    () => evaluatePasswordStrength(password),
    [password],
  );

  const selectedUniversity = useMemo(
    () =>
      universitySlug
        ? UNIVERSITIES.find((u) => u.slug === universitySlug) ?? null
        : null,
    [universitySlug],
  );

  const filteredUniversities = useMemo(
    () => devdnaClient.searchUniversities(uniSearch),
    [uniSearch],
  );

  const previewGenome = useMemo(
    () => devdnaClient.getPreviewGenomeForHandle(ghValidation?.cleaned || 'asbahkhan'),
    [ghValidation?.cleaned],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    triggerWavePulse();

    const result =
      mode === 'signup'
        ? await signUp({
            fullName,
            email,
            password,
            githubUsername,
            universitySlug,
          })
        : await login({ email, password });

    if (!result.ok) {
      setError(result);
      return;
    }

    const userGenome = devdnaClient.getPreviewGenomeForHandle(result.user.githubUsername);
    setPassword('');
    setGenome(userGenome);
    setSuccessMsg(
      mode === 'signup'
        ? `Genome ID created for @${result.user.githubUsername}! Launching 3D Lab...`
        : `Welcome back, ${result.user.fullName}!`,
    );

    if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    navTimerRef.current = window.setTimeout(() => {
      navigate(`/u/${encodeURIComponent(result.user.githubUsername)}`);
    }, 550);
  };

  const handleGithubContinue = async () => {
    setError(null);
    triggerWavePulse();
    const res = await continueWithGithub(ghValidation?.cleaned || 'asbahkhan67-ctrl');
    if (res.ok) {
      setGenome(devdnaClient.getPreviewGenomeForHandle(res.user.githubUsername));
      setSuccessMsg(`Linked GitHub @${res.user.githubUsername} (Preview OAuth)`);
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
      navTimerRef.current = window.setTimeout(
        () => navigate(`/u/${encodeURIComponent(res.user.githubUsername)}`),
        450,
      );
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#02050D] pt-20 text-[#F3F6FC] lg:pt-0">
      <div className="mx-auto grid min-h-screen w-full max-w-[1600px] grid-cols-1 lg:grid-cols-12">
        {/* LEFT COLUMN (55%): Live 3D Silver-Sapphire Particle Wave Sculpture (Sign up 2.mp4 + 3.mp4) */}
        <section
          aria-label="Live 3D Genome Preview"
          className="relative flex min-h-[340px] flex-col justify-between overflow-hidden border-b border-sky-300/10 bg-[#02050D] p-6 sm:p-8 lg:col-span-7 lg:min-h-screen lg:border-r lg:border-b-0 lg:px-12 lg:pb-8 lg:pt-24"
        >
          {/* Procedural 3D GLSL Particle Waves */}
          <div className="pointer-events-none absolute inset-0 z-0">
            <ParticleWaveCanvas pulseNonce={pulseNonce} mode={mode} />
            {/* Right-edge luminous sapphire spine aura inspired by Sign up 3.mp4 */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 w-40 bg-[radial-gradient(ellipse_at_right,rgba(37,99,235,0.28),transparent_70%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#02050D]/90 via-transparent to-[#02050D]/60"
            />
          </div>

          {/* Top Editorial Copy */}
          <div className="relative z-10 max-w-xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-[#080F1F]/75 px-3.5 py-1.5 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.16em] text-sky-300 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38BDF8]" />
              Obsidian Genome Lab · Live 3D WebGL
            </div>

            <h1 className="font-display text-3xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl">
              {mode === 'signup' ? (
                <>
                  Encode Your{' '}
                  <span className="bg-gradient-to-r from-white via-sky-300 to-amber-300 bg-clip-text text-transparent">
                    Developer DNA
                  </span>
                </>
              ) : (
                <>
                  Resume Your{' '}
                  <span className="bg-gradient-to-r from-white via-sky-300 to-amber-300 bg-clip-text text-transparent">
                    3D Sequence
                  </span>
                </>
              )}
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-slate-300/90 sm:text-base">
              {mode === 'signup'
                ? 'Link your GitHub profile and university to generate your sharp 3D DNA helix, track yearly mutations, and join the campus leaderboard.'
                : 'Sign back in to inspect your saved genome snapshots, battle peers, and export your holographic developer card.'}
            </p>
          </div>

          {/* Bottom Interactive Live Genome Preview Chip (Reacts as you type!) */}
          <div className="relative z-10 mt-8 max-w-lg">
            <div className="relative overflow-hidden rounded-2xl border border-sky-300/15 bg-[#070E1E]/78 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-5">
              {/* Crisp ice-blue top specular line */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/45 to-transparent"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-sky-500/20 to-amber-500/15 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]">
                    <Dna className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-xs font-semibold text-sky-300">
                      @{ghValidation?.cleaned || 'your-github-handle'}
                    </p>
                    <p className="truncate text-xs text-slate-300">
                      {selectedUniversity?.name ?? 'Independent Developer (No campus selected)'}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="block font-mono-tabular text-[10px] uppercase tracking-widest text-slate-400">
                    Preview Score
                  </span>
                  <span className="font-mono-tabular text-lg font-bold text-amber-300">
                    {previewGenome.devScore}
                    <span className="text-xs font-normal text-slate-400">/1000</span>
                  </span>
                </div>
              </div>

              {/* Razor-Sharp Vector Language Icons Preview */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  {previewGenome.languages.slice(0, 4).map((lang) => (
                    <span
                      key={lang.name}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-slate-200"
                    >
                      <LanguageIcon language={lang.name} size={15} />
                      <span>{lang.name}</span>
                    </span>
                  ))}
                </div>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  {previewGenome.archetype}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (45%): Precision Obsidian Glass Auth Form */}
        <section
          aria-label={mode === 'signup' ? 'Create DevDNA account' : 'Log in to DevDNA'}
          className="relative flex items-center justify-center bg-[#030712] px-4 py-8 sm:px-8 lg:col-span-5 lg:px-10 lg:pb-6 lg:pt-20"
        >
          {/* Subtle ambient radial light behind form card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_20%,rgba(37,99,235,0.12),transparent_70%)]"
          />

          <div className="relative z-10 w-full max-w-md rounded-3xl border border-sky-300/12 bg-[#070D1C]/88 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-6">
            {/* Specular top hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/50 to-transparent"
            />

            {/* Animated Sign Up / Log In Mode Pill Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-2xl border border-white/10 bg-[#030712]/80 p-1"
            >
              {(['signup', 'login'] as const).map((tab) => {
                const active = mode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(tab)}
                    className={cn(
                      'relative cursor-pointer rounded-xl py-2 text-sm font-semibold transition-colors',
                      active ? 'text-white' : 'text-slate-400 hover:text-slate-200',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-xl border border-sky-400/35 bg-gradient-to-r from-blue-600/30 to-sky-500/25 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                      />
                    )}
                    <span className="relative z-10">
                      {tab === 'signup' ? 'Create Account' : 'Log In'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Heading */}
            <div className="mt-4">
              <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                {mode === 'signup' ? 'Claim your DevDNA' : 'Welcome back'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {mode === 'signup'
                  ? 'Type your GitHub handle to feel the 3D particle ribbon respond in real time.'
                  : 'Enter your registered email and password to unlock your lab.'}
              </p>
            </div>

            {/* Continue with GitHub CTA */}
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGithubContinue()}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-100 transition-all hover:border-sky-400/40 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <GithubMark />
              <span>Continue with GitHub</span>
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono-tabular text-[10px] text-amber-300">
                Verified Badge
              </span>
            </button>

            <div className="my-3.5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-slate-500">
              <span className="h-px flex-1 bg-white/10" />
              <span>or with email</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            {/* Form */}
            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-3">
              <AnimatePresence mode="wait" initial={false}>
                {mode === 'signup' && (
                  <motion.div
                    key="signup-fields"
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="mb-1.5 block text-xs font-medium text-slate-300"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User
                          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-fullname"
                          type="text"
                          autoComplete="name"
                          required
                          maxLength={80}
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (error?.field === 'fullName') setError(null);
                          }}
                          placeholder="Muhammad Asbah Khan"
                          className={cn(
                            'w-full rounded-xl border bg-[#040915] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-sky-400/70',
                            error?.field === 'fullName'
                              ? 'border-rose-400/70'
                              : 'border-white/10',
                          )}
                        />
                      </div>
                    </div>

                    {/* GitHub Username (pulses 3D wave live!) */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="auth-github"
                          className="text-xs font-medium text-slate-300"
                        >
                          GitHub Username
                        </label>
                        {ghValidation && (
                          <span
                            className={cn(
                              'font-mono-tabular text-[11px]',
                              ghValidation.valid ? 'text-emerald-300' : 'text-rose-300',
                            )}
                          >
                            {ghValidation.valid ? 'Valid handle' : 'Invalid format'}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <AtSign
                          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-github"
                          type="text"
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck={false}
                          required
                          maxLength={39}
                          value={githubUsername}
                          onChange={(e) => {
                            setGithubUsername(e.target.value);
                            triggerWavePulse();
                            if (error?.field === 'githubUsername') setError(null);
                          }}
                          placeholder="asbahkhan67-ctrl"
                          className={cn(
                            'w-full rounded-xl border bg-[#040915] py-2.5 pl-10 pr-9 font-mono-tabular text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-sky-400/70',
                            error?.field === 'githubUsername' ||
                              (ghValidation && !ghValidation.valid)
                              ? 'border-rose-400/70'
                              : ghValidation?.valid
                                ? 'border-emerald-400/45'
                                : 'border-white/10',
                          )}
                        />
                        {ghValidation?.valid && (
                          <CheckCircle2
                            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      {ghValidation && !ghValidation.valid && (
                        <p className="mt-1 text-[11px] text-rose-300">
                          {ghValidation.error}
                        </p>
                      )}
                    </div>

                    {/* Optional Searchable University Selector */}
                    <div ref={uniBoxRef} className="relative">
                      <label
                        htmlFor="auth-university-trigger"
                        className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-300"
                      >
                        <span>
                          University / Campus{' '}
                          <span className="font-normal text-slate-500">(Optional)</span>
                        </span>
                        {selectedUniversity ? (
                          <button
                            type="button"
                            onClick={() => {
                              setUniversitySlug('');
                              setUniDropdownOpen(false);
                            }}
                            className="cursor-pointer font-mono-tabular text-[10px] text-sky-300 hover:underline"
                          >
                            Clear
                          </button>
                        ) : (
                          <span className="font-mono-tabular text-[10px] text-slate-400">
                            Skip anytime
                          </span>
                        )}
                      </label>
                      <button
                        id="auth-university-trigger"
                        type="button"
                        aria-expanded={uniDropdownOpen}
                        onClick={() => setUniDropdownOpen((v) => !v)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#040915] px-3.5 py-2.5 text-left text-sm text-white transition-colors hover:border-sky-400/40 focus-visible:border-sky-400/70"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <GraduationCap
                            className={cn(
                              'h-4 w-4 shrink-0',
                              selectedUniversity ? 'text-amber-300' : 'text-slate-500',
                            )}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              'truncate',
                              !selectedUniversity && 'text-slate-400',
                            )}
                          >
                            {selectedUniversity
                              ? selectedUniversity.name
                              : 'None — Skip (Independent Developer)'}
                          </span>
                        </span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-slate-400 transition-transform',
                            uniDropdownOpen && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>

                      {uniDropdownOpen && (
                        <div className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-sky-300/20 bg-[#070E1F] shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
                          <div className="relative border-b border-white/10 p-2">
                            <Search
                              className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                              aria-hidden="true"
                            />
                            <input
                              type="text"
                              value={uniSearch}
                              onChange={(e) => setUniSearch(e.target.value)}
                              placeholder="Search university or city..."
                              aria-label="Filter universities"
                              className="w-full rounded-lg bg-[#030712] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:ring-1 focus:ring-sky-400/60"
                            />
                          </div>
                          <ul
                            role="listbox"
                            className="max-h-48 divide-y divide-white/[0.04] overflow-y-auto p-1"
                          >
                            <li>
                              <button
                                type="button"
                                role="option"
                                aria-selected={!universitySlug}
                                onClick={() => {
                                  setUniversitySlug('');
                                  setUniDropdownOpen(false);
                                  setUniSearch('');
                                  triggerWavePulse();
                                }}
                                className={cn(
                                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors',
                                  !universitySlug
                                    ? 'bg-sky-500/15 text-sky-100'
                                    : 'text-slate-300 hover:bg-white/[0.06]',
                                )}
                              >
                                <span className="min-w-0">
                                  <span className="block truncate font-medium">
                                    None — Skip University (Independent Developer)
                                  </span>
                                  <span className="block truncate text-[10px] text-slate-400">
                                    You can join a campus leaderboard later
                                  </span>
                                </span>
                              </button>
                            </li>
                            {filteredUniversities.length === 0 ? (
                              <li className="px-3 py-3 text-center text-xs text-slate-400">
                                No matching universities.
                              </li>
                            ) : (
                              filteredUniversities
                                .filter((u) => u.slug !== 'independent-developer')
                                .map((uni) => {
                                const isChosen = uni.slug === universitySlug;
                                return (
                                  <li key={uni.slug}>
                                    <button
                                      type="button"
                                      role="option"
                                      aria-selected={isChosen}
                                      onClick={() => {
                                        setUniversitySlug(uni.slug);
                                        setUniDropdownOpen(false);
                                        setUniSearch('');
                                        triggerWavePulse();
                                      }}
                                      className={cn(
                                        'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors',
                                        isChosen
                                          ? 'bg-sky-500/15 text-sky-100'
                                          : 'text-slate-200 hover:bg-white/[0.06]',
                                      )}
                                    >
                                      <span className="min-w-0">
                                        <span className="block truncate font-medium">
                                          {uni.name}
                                        </span>
                                        <span className="block truncate text-[10px] text-slate-400">
                                          {uni.city}, {uni.country} · {uni.domain}
                                        </span>
                                      </span>
                                      {uni.featured && (
                                        <span className="shrink-0 rounded-full border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                                          Featured
                                        </span>
                                      )}
                                    </button>
                                  </li>
                                );
                              })
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error?.field === 'email' || error?.code === 'INVALID_CREDENTIALS') {
                        setError(null);
                      }
                    }}
                    placeholder="you@umw.edu.pk"
                    className={cn(
                      'w-full rounded-xl border bg-[#040915] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-sky-400/70',
                      error?.field === 'email' ? 'border-rose-400/70' : 'border-white/10',
                    )}
                  />
                </div>
              </div>

              {/* Password + Strength Meter */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-medium text-slate-300"
                  >
                    Password
                  </label>
                  {mode === 'signup' && password.length > 0 && (
                    <span className="font-mono-tabular text-[11px] text-slate-300">
                      {passwordStrength.label}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    minLength={8}
                    maxLength={128}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (
                        error?.field === 'password' ||
                        error?.code === 'INVALID_CREDENTIALS'
                      ) {
                        setError(null);
                      }
                    }}
                    placeholder={
                      mode === 'signup' ? 'Min 8 characters (letters + numbers)' : '••••••••'
                    }
                    className={cn(
                      'w-full rounded-xl border bg-[#040915] py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-sky-400/70',
                      error?.field === 'password' ? 'border-rose-400/70' : 'border-white/10',
                    )}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {mode === 'signup' && password.length > 0 && (
                  <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={cn(
                          'h-1 rounded-full transition-colors',
                          passwordStrength.score >= step
                            ? STRENGTH_BAR_COLORS[passwordStrength.score]
                            : 'bg-white/10',
                        )}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Error or Success Alert */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  {error.message}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="group relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-400 via-blue-500 to-sky-400 px-5 py-3 text-sm font-semibold text-[#020612] shadow-[0_0_28px_rgba(56,189,248,0.35)] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <>
                    <span>
                      {mode === 'signup' ? 'Generate My DevDNA' : 'Enter Genome Lab'}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Security Transparency Footer */}
            <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] leading-snug text-slate-400">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400"
                aria-hidden="true"
              />
              <span>
                Secured with HttpOnly JWT + bcryptjs via the DevDNA Express API (with salted
                PBKDF2 local fallback when offline — zero plaintext passwords).
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AuthPage;
