import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Compass,
  Cpu,
  Expand,
  Eye,
  Flame,
  GitBranch,
  Layers,
  Palette,
  RotateCcw,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { SAMPLE_PRESET_LIST, type RarityTier } from '@devdna/shared';
import { DnaStageCanvas } from '@/three/DnaStageCanvas';
import { useDnaStageStore } from '@/store/dnaStageStore';
import { useAuthStore } from '@/store/authStore';
import {
  getSharpLanguageSpec,
  LanguageIcon,
  LanguagePill,
} from '@/components/icons/LanguageIcon';
import {
  DnaCursorSlot,
  QueuedSlotPlaceholder,
  SLOTS_21ST_REGISTRY,
} from '@/components/slots/21st';
import { Badge } from '@/components/ui/badge';
import { BorderBeam } from '@/components/ui/border-beam';
import { Button } from '@/components/ui/button';
import { NumberTicker } from '@/components/ui/number-ticker';
import { cn } from '@/lib/utils';

const RARITY_LABELS: Record<RarityTier, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

export function Phase1LabPage() {
  const stageContainerRef = useRef<HTMLDivElement>(null);

  const activePresetId = useDnaStageStore((s) => s.activePresetId);
  const genome = useDnaStageStore((s) => s.genome);
  const selectedRung = useDnaStageStore((s) => s.selectedRung);
  const hoveredRung = useDnaStageStore((s) => s.hoveredRung);
  const filterLanguage = useDnaStageStore((s) => s.filterLanguage);
  const exploded = useDnaStageStore((s) => s.exploded);
  const colorMode = useDnaStageStore((s) => s.colorMode);
  const orientation = useDnaStageStore((s) => s.orientation);
  const renderMode = useDnaStageStore((s) => s.renderMode);
  const fps = useDnaStageStore((s) => s.fps);
  const bloomActive = useDnaStageStore((s) => s.bloomActive);

  const selectPreset = useDnaStageStore((s) => s.selectPreset);
  const setSelectedRung = useDnaStageStore((s) => s.setSelectedRung);
  const setFilterLanguage = useDnaStageStore((s) => s.setFilterLanguage);
  const toggleExploded = useDnaStageStore((s) => s.toggleExploded);
  const setColorMode = useDnaStageStore((s) => s.setColorMode);
  const setOrientation = useDnaStageStore((s) => s.setOrientation);
  const setRenderMode = useDnaStageStore((s) => s.setRenderMode);

  const user = useAuthStore((s) => s.user);

  const activeRung = selectedRung ?? hoveredRung;
  const activeRungSpec = activeRung ? getSharpLanguageSpec(activeRung.language) : null;
  const liveSlotsCount = SLOTS_21ST_REGISTRY.filter((s) => s.status === 'live').length;
  const queuedSlots = SLOTS_21ST_REGISTRY.filter((s) => s.status === 'waiting-reset');

  return (
    <div className="min-h-screen bg-[#030712] pt-20 text-[#F3F6FC]">
      {/* Main Interactive Precision 3D DNA v2 Showcase */}
      <section
        ref={stageContainerRef}
        className="relative overflow-hidden border-b border-sky-300/10"
      >
        {/* Zero-GPU-Competition Obsidian-Sapphire Studio Spotlight (keeps 3D WebGL locked at 60fps!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_65%_55%_at_72%_46%,rgba(29,111,255,0.16),transparent_68%),radial-gradient(ellipse_45%_40%_at_18%_25%,rgba(56,189,248,0.08),transparent_62%)]"
        />

        {/* Click-reactive Double-Helix Cursor Trail tuned to Sapphire + Molten Gold */}
        <DnaCursorSlot
          containerRef={stageContainerRef}
          config={{
            color1: '#38BDF8',
            color2: '#F59E0B',
            amplitude: 13,
            speed: 0.08,
            clickAnim: true,
            clickAmpBoost: 32,
          }}
        />

        <div className="relative z-10 mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left Column: Controls, Archetype Morphs & Sharp Language Telemetry */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {user && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100">
                <span>
                  Signed in as <strong>{user.fullName}</strong> (@{user.githubUsername}) ·{' '}
                  {user.universityName}
                </span>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={genome.rarityTier} className="uppercase tracking-wider">
                  <Sparkles className="h-3 w-3" />
                  {RARITY_LABELS[genome.rarityTier]} · Top {genome.rarityShare}%
                </Badge>
                <Badge variant="default" className="font-mono-tabular">
                  {genome.rhythmLabel} · Peak {String(genome.peakHour).padStart(2, '0')}:00
                </Badge>
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl">
                Precision{' '}
                <span className="text-gradient-dna">3D Code DNA</span>
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-[#93A3C0] sm:text-base">
                Dark smoked-glass helix rails with slender split optical rods and crisp
                language coupler rings. Click any glowing joint to dive into macro close-up.
              </p>
            </div>

            {/* Archetype Morph Pills */}
            <div className="space-y-2">
              <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#93A3C0]">
                1. Switch Archetype Genome
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {SAMPLE_PRESET_LIST.map((preset) => {
                  const isActive = preset.id === activePresetId;
                  const topLang = preset.genome.languages[0]?.name ?? 'TypeScript';
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className={cn(
                        'group relative flex flex-col items-start gap-1.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 cursor-pointer',
                        isActive
                          ? 'border-sky-400/55 bg-[#0C1730]/95 shadow-[0_0_28px_-10px_rgba(56,189,248,0.55)]'
                          : 'border-white/10 bg-[#080F1F]/75 hover:border-sky-400/30 hover:bg-[#0C1730]/80',
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <LanguageIcon language={topLang} size={18} />
                        <span className="font-mono-tabular text-[11px] text-amber-300/90">
                          {preset.genome.devScore} pts
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-[#F3F6FC]">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Archetype Telemetry Card */}
            <div className="glass-panel relative overflow-hidden rounded-2xl p-5">
              <BorderBeam
                size={90}
                duration={7}
                colorFrom="#38BDF8"
                colorTo="#F59E0B"
              />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-wider text-sky-300">
                    @{genome.username}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#F3F6FC]">
                    {genome.archetype}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#93A3C0]">
                    {genome.tagline}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-widest text-[#93A3C0]">
                    DevScore
                  </div>
                  <NumberTicker
                    key={genome.username}
                    value={genome.devScore}
                    className="text-3xl font-bold text-gradient-dna"
                  />
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-sky-300/10 bg-[#030712]/75 px-3 py-2 font-mono-tabular text-[11px] tracking-wide text-sky-200/90">
                {genome.genotype}
              </div>

              {/* Sharp Language Isolation Chips with Official Vector Icons */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#93A3C0]">
                  <span className="font-mono-tabular uppercase tracking-wider">
                    2. Isolate Language Couplers
                  </span>
                  {filterLanguage && (
                    <button
                      type="button"
                      onClick={() => setFilterLanguage(null)}
                      className="cursor-pointer text-sky-300 hover:underline"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {genome.languages.map((lang) => (
                    <LanguagePill
                      key={lang.name}
                      language={lang.name}
                      percent={lang.percent}
                      active={filterLanguage === lang.name}
                      onClick={() => setFilterLanguage(lang.name)}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Precision 3D Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={colorMode === 'language' ? 'primary' : 'glass'}
                size="sm"
                onClick={() =>
                  setColorMode(colorMode === 'language' ? 'molten' : 'language')
                }
              >
                {colorMode === 'language' ? (
                  <>
                    <Palette className="h-3.5 w-3.5" />
                    Language Hues
                  </>
                ) : (
                  <>
                    <Flame className="h-3.5 w-3.5 text-amber-300" />
                    Molten Gold
                  </>
                )}
              </Button>

              <Button
                variant="glass"
                size="sm"
                onClick={() =>
                  setOrientation(orientation === 'diagonal' ? 'vertical' : 'diagonal')
                }
              >
                <Compass className="h-3.5 w-3.5" />
                {orientation === 'diagonal' ? 'Diagonal Cinema' : 'Vertical Strand'}
              </Button>

              <Button
                variant={exploded ? 'primary' : 'glass'}
                size="sm"
                onClick={toggleExploded}
              >
                <Expand className="h-3.5 w-3.5" />
                {exploded ? 'Reassemble' : 'X-Ray Split'}
              </Button>

              {selectedRung && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRung(null)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Macro
                </Button>
              )}

              {!user && (
                <Link
                  to="/signup"
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Live 3D Sign Up
                </Link>
              )}
            </div>
          </div>

          {/* Right Column: Sharp 3D WebGL DNA Canvas + Macro Gene Inspector HUD */}
          <div className="relative h-[540px] w-full sm:h-[620px] lg:col-span-7 lg:h-[720px]">
            <div className="relative h-full w-full overflow-hidden rounded-3xl border border-sky-300/12 bg-[#020612]/70 shadow-[0_0_90px_-28px_rgba(37,99,235,0.45)]">
              <DnaStageCanvas className="h-full w-full" />

              {/* Top-left interaction hint */}
              <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-sky-300/15 bg-[#040917]/80 px-3 py-1.5 text-[11px] text-[#93A3C0] backdrop-blur-md">
                <Eye className="h-3.5 w-3.5 text-sky-300" />
                Drag to orbit · Click any glowing coupler for macro dive
              </div>

              {/* Top-right FPS & 3D/SVG Mode Pill */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#040917]/80 px-2.5 py-1 font-mono-tabular text-[11px] text-slate-300 backdrop-blur-md sm:flex">
                  <Activity className="h-3 w-3 text-emerald-400" />
                  <span>{fps} FPS</span>
                  <span className="text-white/20">|</span>
                  <span>{bloomActive ? 'Bloom' : 'Lite'}</span>
                </div>
                <div className="flex rounded-full border border-white/10 bg-[#040917]/85 p-0.5 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setRenderMode('3d')}
                    className={cn(
                      'cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                      renderMode === '3d'
                        ? 'bg-sky-400 text-[#030712]'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenderMode('svg')}
                    className={cn(
                      'cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                      renderMode === 'svg'
                        ? 'bg-sky-400 text-[#030712]'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    SVG
                  </button>
                </div>
              </div>

              {/* Floating Macro Gene Inspector HUD with Crisp LanguageIcon */}
              {activeRung && activeRungSpec && (
                <div
                  className="glass-panel absolute right-4 bottom-4 left-4 z-20 rounded-2xl p-4 sm:left-auto sm:w-80"
                  style={{
                    borderColor: `${activeRungSpec.color}55`,
                    boxShadow: `0 18px 44px rgba(0,0,0,0.65), 0 0 28px -12px ${activeRungSpec.color}`,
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
                          Gene #{activeRung.index + 1} · {activeRung.year}
                        </span>
                      </div>
                    </div>
                    {selectedRung && (
                      <button
                        type="button"
                        aria-label="Close gene inspector"
                        onClick={() => setSelectedRung(null)}
                        className="cursor-pointer rounded-lg p-1 text-[#93A3C0] hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-4 w-4" />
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

                  <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tabular text-xs">
                    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                      <div className="text-[10px] text-[#93A3C0]">PCI</div>
                      <div className="font-semibold text-sky-200">{activeRung.pci}/100</div>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                      <div className="text-[10px] text-[#93A3C0]">Tier</div>
                      <div className="font-semibold capitalize text-amber-200">
                        {activeRung.repoTier}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                      <div className="text-[10px] text-[#93A3C0]">Commits</div>
                      <div className="font-semibold text-emerald-200">
                        {activeRung.commits}
                      </div>
                    </div>
                  </div>

                  {activeRung.mutations.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-amber-300">
                        Mutation:
                      </span>
                      {activeRung.mutations.map((m) => (
                        <Badge key={m} variant="cyan" className="px-2 py-0.5 text-[10px]">
                          {m}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Vault Status Footer */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="cyan" className="mb-2">
              <Layers className="h-3 w-3" />
              21st.dev Component Vault ({liveSlotsCount}/{SLOTS_21ST_REGISTRY.length} LIVE)
            </Badge>
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              Smoked-Glass Precision DNA Engine v3 Active
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[#93A3C0] sm:text-sm">
              Slender dark crystal-glass rails, flush glowing seam bands, true-hue language
              coupler rings, crisp SVG icons, and live 3D particle-wave Auth are now active.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#080F1F] px-3.5 py-2 font-mono-tabular text-xs text-[#93A3C0]">
            <Cpu className="h-4 w-4 text-sky-300" />
            <span>Three.js r185.1 · Clearcoat PBR + HDR Selective Bloom</span>
          </div>
        </div>

        {queuedSlots.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {queuedSlots.map((slot) => (
              <QueuedSlotPlaceholder key={slot.slotName} meta={slot} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
