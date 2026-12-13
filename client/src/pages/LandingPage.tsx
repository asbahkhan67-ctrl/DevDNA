import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Compass,
  Dna,
  Flame,
  Focus,
  GitBranch,
  GraduationCap,
  Palette,
  RotateCcw,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { SAMPLE_PRESET_LIST } from '@devdna/shared';
import { DnaStageCanvas } from '@/three/DnaStageCanvas';
import { useDnaStageStore } from '@/store/dnaStageStore';
import {
  DnaCursorSlot,
  HeroSearchSlot,
  TiltGlowCardSlot,
} from '@/components/slots/21st';
import {
  getSharpLanguageSpec,
  LanguageIcon,
} from '@/components/icons/LanguageIcon';
import { validateGithubUsername } from '@/services/devdnaClient';
import { cn } from '@/lib/utils';

const QUICK_SAMPLE_HANDLES = ['asbahkhan67-ctrl', 'torvalds', 'gaearon', 'shadcn'];
const FEATURE_LANGUAGES = ['TypeScript', 'Python', 'Rust', 'Go', 'C++', 'JavaScript'];

export function LandingPage() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);

  const [usernameInput, setUsernameInput] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);

  const activePresetId = useDnaStageStore((s) => s.activePresetId);
  const selectedRung = useDnaStageStore((s) => s.selectedRung);
  const hoveredRung = useDnaStageStore((s) => s.hoveredRung);
  const colorMode = useDnaStageStore((s) => s.colorMode);
  const cameraPreset = useDnaStageStore((s) => s.cameraPreset);
  const fps = useDnaStageStore((s) => s.fps);
  const bloomActive = useDnaStageStore((s) => s.bloomActive);

  const setMode = useDnaStageStore((s) => s.setMode);
  const selectPreset = useDnaStageStore((s) => s.selectPreset);
  const setSelectedRung = useDnaStageStore((s) => s.setSelectedRung);
  const setColorMode = useDnaStageStore((s) => s.setColorMode);
  const triggerCameraPreset = useDnaStageStore((s) => s.triggerCameraPreset);

  useEffect(() => {
    setMode('hero');
  }, [setMode]);

  const activeRung = selectedRung ?? hoveredRung;
  const activeRungSpec = activeRung ? getSharpLanguageSpec(activeRung.language) : null;

  const handleSequenceSubmit = (rawValue: string) => {
    const check = validateGithubUsername(rawValue);
    if (!check.valid) {
      setSearchError(check.error ?? 'Please enter a valid GitHub username.');
      return;
    }
    setSearchError(null);
    navigate(`/sequencing/${encodeURIComponent(check.cleaned)}`);
  };

  return (
    <main className="min-h-screen bg-[#030916] text-[#F3F6FC]">
      {/* SECTION 1: FULL-BLEED SMOKED-GLASS 3D DNA HERO (Matched to DNA structure.mp4) */}
      <section
        ref={heroRef}
        aria-label="DevDNA Interactive 3D Hero"
        className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#030916]"
      >
        {/* Subtle studio sapphire radial backdrop behind the full-bleed 3D canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_70%_58%_at_58%_44%,rgba(29,111,255,0.16),transparent_70%),radial-gradient(ellipse_48%_42%_at_25%_82%,rgba(245,158,11,0.06),transparent_65%)]"
        />

        {/* Full-bleed interactive 3D smoked-glass DNA (zero box borders!) */}
        <div className="absolute inset-0 z-10">
          <DnaStageCanvas className="h-full w-full" />
        </div>

        {/* Soft bottom-left midnight readability scrim so Hero typography stays surgical-sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15] bg-[radial-gradient(ellipse_56%_56%_at_22%_82%,rgba(3,9,22,0.82)_0%,rgba(3,9,22,0.42)_54%,transparent_100%)]"
        />

        {/* Click-reactive subtle sapphire/gold cursor trail */}
        <DnaCursorSlot
          containerRef={heroRef}
          config={{
            color1: '#38BDF8',
            color2: '#F59E0B',
            amplitude: 11,
            speed: 0.075,
            clickAnim: true,
            clickAmpBoost: 26,
          }}
        />

        {/* Top-edge minimal Camera Story Controls (sits cleanly beneath FloatingNavbar) */}
        <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-4 pt-22 sm:px-6 lg:px-8">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-sky-300/15 bg-[#050C1C]/75 px-3 py-1.5 font-mono-tabular text-[11px] text-slate-300 backdrop-blur-md">
            <Activity className="h-3 w-3 text-emerald-400" aria-hidden="true" />
            <span>{fps} FPS</span>
            <span className="text-white/20">|</span>
            <span>{bloomActive ? 'Smoked Glass 3D' : 'Adaptive Lite'}</span>
          </div>

          {/* DNA structure.mp4 Camera Chapters + Coupler Hue Switch */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
            <div className="flex items-center rounded-full border border-white/10 bg-[#050C1C]/80 p-1 backdrop-blur-md">
              {(
                [
                  { id: 'wide', label: 'Wide Sweep', icon: Compass },
                  { id: 'macro', label: 'Macro Dive', icon: Focus },
                  { id: 'vertical', label: 'Vertical', icon: Dna },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active =
                  (id === 'macro' && Boolean(selectedRung)) ||
                  (id !== 'macro' && !selectedRung && cameraPreset === id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => triggerCameraPreset(id)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors',
                      active
                        ? 'bg-sky-400/20 text-sky-200 ring-1 ring-sky-400/40'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                setColorMode(colorMode === 'language' ? 'molten' : 'language')
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-[#050C1C]/80 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-amber-400/40 hover:text-white"
            >
              {colorMode === 'language' ? (
                <>
                  <Palette className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  <span>Language Rings</span>
                </>
              ) : (
                <>
                  <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Molten Gold</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Editorial Overlay: Crisp Minimalist Copy + Glowing GitHub Username Search Bar */}
        <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-10 pt-24 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:pb-12">
          <div className="pointer-events-auto max-w-2xl space-y-5">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-[#050C1C]/75 px-3 py-1 font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-sky-300 backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
                Developer Genome Sequencer
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.03] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(3,9,22,0.85)] sm:text-5xl lg:text-6xl">
                Find out what your{' '}
                <span className="bg-gradient-to-r from-white via-sky-300 to-amber-300 bg-clip-text text-transparent">
                  code DNA
                </span>{' '}
                says about you.
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                Drop any public GitHub username to build an interactive 3D smoked-glass DNA
                strand, a 0–1000 Developer Score, coding rhythm profile, and shareable holo card.
              </p>
            </div>

            {/* 21st.dev Banked HeroSearchSlot (ID #5514) */}
            <HeroSearchSlot
              value={usernameInput}
              onChange={(val) => {
                setUsernameInput(val);
                if (searchError) setSearchError(null);
              }}
              onSubmit={handleSequenceSubmit}
              prefix="github.com/"
              placeholder="Enter GitHub username..."
              accent="cyan"
              error={searchError}
              suggestions={QUICK_SAMPLE_HANDLES}
              className="mx-0 max-w-xl"
            />
          </div>

          {/* Floating Macro Gene Inspector HUD (Right Bottom when clicking/hovering any rung!) */}
          <div className="pointer-events-auto flex flex-col items-start gap-3 lg:items-end">
            {activeRung && activeRungSpec ? (
              <div
                className="glass-panel w-full max-w-xs rounded-2xl p-4"
                style={{
                  borderColor: `${activeRungSpec.color}55`,
                  boxShadow: `0 18px 46px rgba(0,0,0,0.7), 0 0 28px -12px ${activeRungSpec.color}`,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <LanguageIcon language={activeRung.language} size={24} />
                    <div>
                      <span className="block font-mono-tabular text-xs font-semibold text-white">
                        {activeRung.language}
                      </span>
                      <span className="block font-mono-tabular text-[10px] text-slate-400">
                        Base Pair #{activeRung.index + 1} · {activeRung.year}
                      </span>
                    </div>
                  </div>
                  {selectedRung && (
                    <button
                      type="button"
                      aria-label="Reset macro zoom"
                      onClick={() => setSelectedRung(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-[10px] font-medium text-slate-200 hover:bg-white/10"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  )}
                </div>

                <div className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-white">
                  <GitBranch
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: activeRungSpec.color }}
                  />
                  <span className="truncate">{activeRung.repoName}</span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono-tabular text-[11px]">
                  <div className="rounded-lg bg-white/[0.04] px-2 py-1">
                    <span className="block text-[9px] text-slate-400">PCI</span>
                    <span className="font-semibold text-sky-200">{activeRung.pci}/100</span>
                  </div>
                  <div className="rounded-lg bg-white/[0.04] px-2 py-1">
                    <span className="block text-[9px] text-slate-400">TIER</span>
                    <span className="font-semibold capitalize text-amber-200">
                      {activeRung.repoTier}
                    </span>
                  </div>
                  <div className="rounded-lg bg-white/[0.04] px-2 py-1">
                    <span className="block text-[9px] text-slate-400">COMMITS</span>
                    <span className="font-semibold text-emerald-200">
                      {activeRung.commits}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="hidden rounded-2xl border border-white/10 bg-[#050C1C]/72 px-4 py-3 text-right backdrop-blur-md lg:block">
                <p className="font-mono-tabular text-[11px] uppercase tracking-wider text-sky-300">
                  Interactive 3D Stage
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Drag to orbit · Click any glowing coupler ring for macro zoom
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: WHAT DEVDNA DECODES (Powered by Banked TiltGlowCardSlot) */}
      <section className="relative z-20 border-t border-sky-300/10 bg-[#030712] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
              INSIDE THE SEQUENCE
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Every commit shapes your 3D genome
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Built for students, builders, and open-source contributors—every metric is
              transparent and visually encoded right onto your DNA strand.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <TiltGlowCardSlot
              title="Sharp Language Genome"
              subtitle="Every glowing coupler ring reflects your real GitHub language stack and project complexity."
              icon={<Dna className="h-5 w-5 text-sky-300" />}
              glowColor="#38BDF8"
              accentColor="#38BDF8"
            >
              <div className="mt-4 flex flex-wrap gap-2">
                {FEATURE_LANGUAGES.map((lang) => (
                  <span
                    key={lang}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#050C1C] px-2.5 py-1 text-xs font-medium text-slate-200"
                  >
                    <LanguageIcon language={lang} size={15} />
                    {lang}
                  </span>
                ))}
              </div>
            </TiltGlowCardSlot>

            <TiltGlowCardSlot
              title="Digital Code-Scan & Battles"
              subtitle="Watch your repositories decode live through our holographic code-scanner, then battle any peer side by side."
              icon={<Swords className="h-5 w-5 text-amber-300" />}
              glowColor="#F59E0B"
              accentColor="#F59E0B"
              footer={
                <Link
                  to="/sequencing/torvalds"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  Watch Live Code-Scanner Demo
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />

            <TiltGlowCardSlot
              title="University Leaderboard & Holo Cards"
              subtitle="Claim your verified campus badge for University of Mianwali, climb rankings, and export 2× holographic share cards."
              icon={<GraduationCap className="h-5 w-5 text-emerald-300" />}
              glowColor="#34D399"
              accentColor="#34D399"
              footer={
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  Claim Your Campus Identity
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          </div>

          {/* Archetype Quick Preview Strip */}
          <div className="mt-14">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-slate-400">
                Preview Archetype Genomes
              </span>
              <Link
                to="/lab"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200"
              >
                Open Full 3D Engine Sandbox
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SAMPLE_PRESET_LIST.map((preset) => {
                const isActive = preset.id === activePresetId;
                const primaryLang = preset.genome.languages[0]?.name ?? 'TypeScript';
                return (
                  <div
                    key={preset.id}
                    className={cn(
                      'flex flex-col justify-between rounded-2xl border p-4 transition-all',
                      isActive
                        ? 'border-sky-400/50 bg-[#0A152B]'
                        : 'border-white/10 bg-[#060C1A]/85 hover:border-sky-400/30',
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <LanguageIcon language={primaryLang} size={20} />
                        <span className="font-mono-tabular text-xs font-semibold text-amber-300">
                          {preset.genome.devScore} pts
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-white">
                        {preset.label}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {preset.genome.tagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => {
                          selectPreset(preset.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="flex-1 cursor-pointer rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
                      >
                        Morph Hero DNA
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/sequencing/${encodeURIComponent(preset.genome.username)}`)
                        }
                        className="cursor-pointer rounded-lg bg-sky-400/15 px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-400/25"
                      >
                        Scan
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile macro close helper when selected */}
      {selectedRung && (
        <button
          type="button"
          onClick={() => setSelectedRung(null)}
          aria-label="Exit macro view"
          className="fixed right-4 bottom-4 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-400/40 bg-[#050C1C]/90 px-3.5 py-2 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-md lg:hidden"
        >
          <X className="h-3.5 w-3.5" />
          Exit Macro
        </button>
      )}
    </main>
  );
}

export default LandingPage;
