import { useMemo, useRef } from 'react';
import {
  Activity,
  Cpu,
  Dna,
  Expand,
  Eye,
  GitBranch,
  Layers,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { SAMPLE_PRESET_LIST, type RarityTier } from '@devdna/shared';
import { DnaStageCanvas } from '@/three/DnaStageCanvas';
import { useDnaStageStore } from '@/store/dnaStageStore';
import {
  DnaCursorSlot,
  QueuedSlotPlaceholder,
  SilkShaderSlot,
  SLOTS_21ST_REGISTRY,
} from '@/components/slots/21st';
import { Badge } from '@/components/ui/badge';
import { BorderBeam } from '@/components/ui/border-beam';
import { Button } from '@/components/ui/button';
import { NumberTicker } from '@/components/ui/number-ticker';
import { cn } from '@/lib/utils';

const SILK_PALETTES: Record<string, [string, string, string, string]> = {
  architect: ['#050510', '#11092B', '#281166', '#0A1E35'],
  alchemist: ['#040C10', '#062028', '#0D3B46', '#0B1C2C'],
  systems: ['#0C0705', '#211008', '#3F1B0A', '#1A110C'],
  maintainer: ['#0D0610', '#240B29', '#3E1348', '#0D1D3A'],
};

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
  const renderMode = useDnaStageStore((s) => s.renderMode);
  const fps = useDnaStageStore((s) => s.fps);
  const bloomActive = useDnaStageStore((s) => s.bloomActive);

  const selectPreset = useDnaStageStore((s) => s.selectPreset);
  const setSelectedRung = useDnaStageStore((s) => s.setSelectedRung);
  const setFilterLanguage = useDnaStageStore((s) => s.setFilterLanguage);
  const toggleExploded = useDnaStageStore((s) => s.toggleExploded);
  const setRenderMode = useDnaStageStore((s) => s.setRenderMode);

  const silkPalette = useMemo(
    () => SILK_PALETTES[activePresetId] ?? SILK_PALETTES.architect,
    [activePresetId],
  );

  const activeRung = selectedRung ?? hoveredRung;
  const queuedSlots = SLOTS_21ST_REGISTRY.filter((s) => s.status === 'waiting-reset');

  return (
    <div className="min-h-screen bg-[#050510] text-[#F0F2FA]">
      {/* Top Lab Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#050510]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-[#050510] shadow-[0_0_24px_-4px_rgba(34,211,238,0.65)]">
              <Dna className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight">DevDNA</span>
                <Badge variant="cyan" className="font-mono-tabular text-[10px] uppercase">
                  Phase 1 · 3D Engine Lab
                </Badge>
              </div>
              <p className="hidden text-[11px] text-[#98A0BE] sm:block">
                Your Entire Developer Identity, Encoded Like a Genome
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono-tabular text-xs text-[#98A0BE] md:flex">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-[#F0F2FA]">{fps} FPS</span>
              <span className="text-white/20">|</span>
              <span>{bloomActive ? 'Bloom ON' : 'Adaptive Lite'}</span>
            </div>

            <div className="flex rounded-xl border border-white/10 bg-[#0D0E1B] p-1">
              <button
                type="button"
                onClick={() => setRenderMode('3d')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                  renderMode === '3d'
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] text-[#050510] font-semibold'
                    : 'text-[#98A0BE] hover:text-white',
                )}
              >
                3D WebGL
              </button>
              <button
                type="button"
                onClick={() => setRenderMode('svg')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                  renderMode === 'svg'
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] text-[#050510] font-semibold'
                    : 'text-[#98A0BE] hover:text-white',
                )}
              >
                2D SVG Twin
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Interactive 3D Stage Showcase */}
      <section
        ref={stageContainerRef}
        className="relative overflow-hidden border-b border-white/[0.07]"
      >
        {/* 21st.dev LIVE #27195 — Cursor-reactive Silk WebGL Background */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <SilkShaderSlot colors={silkPalette} opacity={0.78} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050510]/30 via-transparent to-[#050510]" />
        </div>

        {/* 21st.dev LIVE #44778 — Click-reactive Double-Helix Cursor Trail */}
        <DnaCursorSlot
          containerRef={stageContainerRef}
          config={{
            color1: genome.palette.strandA,
            color2: genome.palette.strandB,
            amplitude: 14,
            speed: 0.085,
            clickAnim: true,
            clickAmpBoost: 36,
          }}
        />

        <div className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left Column: Controls, Archetype Morphs & Live Genome Telemetry */}
          <div className="flex flex-col gap-6 lg:col-span-5">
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

              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
                Interactive{' '}
                <span className="text-gradient-dna">3D Code Genome</span>
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-[#98A0BE] sm:text-base">
                Click any archetype pill to trigger a GLSL shockwave morph, click any glowing
                base pair on the helix to macro-zoom into its repository, or toggle X-Ray view.
              </p>
            </div>

            {/* Archetype Morph Pills (Click Transition #1) */}
            <div className="space-y-2.5">
              <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#98A0BE]">
                1. Click Archetype to Morph 3D DNA
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {SAMPLE_PRESET_LIST.map((preset) => {
                  const isActive = preset.id === activePresetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className={cn(
                        'group relative flex flex-col items-start gap-1 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 cursor-pointer',
                        isActive
                          ? 'border-cyan-400/50 bg-[#15172A]/90 shadow-[0_0_30px_-10px_rgba(34,211,238,0.5)]'
                          : 'border-white/10 bg-[#0D0E1B]/70 hover:border-white/25 hover:bg-[#15172A]/75',
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: preset.accent,
                            boxShadow: `0 0 12px ${preset.accent}`,
                          }}
                        />
                        <span className="font-mono-tabular text-[11px] text-[#98A0BE]">
                          {preset.genome.devScore} pts
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-[#F0F2FA]">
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
                colorFrom={genome.palette.strandA}
                colorTo={genome.palette.strandB}
              />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono-tabular text-[11px] uppercase tracking-wider text-cyan-300">
                    @{genome.username}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#F0F2FA]">
                    {genome.archetype}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#98A0BE]">
                    {genome.tagline}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#98A0BE]">
                    DevScore
                  </div>
                  <NumberTicker
                    key={genome.username}
                    value={genome.devScore}
                    className="text-3xl font-bold text-gradient-dna"
                  />
                </div>
              </div>

              {/* Genotype Signature */}
              <div className="mt-4 rounded-lg border border-white/[0.08] bg-[#050510]/70 px-3 py-2 font-mono-tabular text-[11px] tracking-wide text-cyan-200/90">
                {genome.genotype}
              </div>

              {/* Language Isolation Chips (Click Transition #3) */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#98A0BE]">
                  <span className="font-mono-tabular uppercase tracking-wider">
                    2. Isolate Language Rungs
                  </span>
                  {filterLanguage && (
                    <button
                      type="button"
                      onClick={() => setFilterLanguage(null)}
                      className="text-cyan-300 hover:underline cursor-pointer"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {genome.languages.map((lang) => {
                    const active = filterLanguage === lang.name;
                    return (
                      <button
                        key={lang.name}
                        type="button"
                        onClick={() => setFilterLanguage(lang.name)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
                          active
                            ? 'border-white/50 bg-white/15 text-white scale-[1.03]'
                            : 'border-white/10 bg-white/[0.04] text-[#C8CEE3] hover:border-white/25',
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: lang.color }}
                        />
                        {lang.name}
                        <span className="font-mono-tabular text-[11px] text-[#98A0BE]">
                          {lang.percent}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3D Action Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant={exploded ? 'primary' : 'glass'}
                size="md"
                onClick={toggleExploded}
              >
                <Expand className="h-4 w-4" />
                {exploded ? 'Reassemble Strands' : 'X-Ray Explode View'}
              </Button>
              {selectedRung && (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setSelectedRung(null)}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Camera
                </Button>
              )}
            </div>
          </div>

          {/* Right Column: Live 3D WebGL DNA Canvas + Floating Gene Inspector HUD */}
          <div className="relative h-[540px] w-full sm:h-[620px] lg:col-span-7 lg:h-[720px]">
            <div className="relative h-full w-full overflow-hidden rounded-3xl border border-white/[0.08] bg-[#050510]/35 shadow-[0_0_80px_-24px_rgba(139,92,246,0.45)]">
              <DnaStageCanvas className="h-full w-full" />

              {/* Top-left subtle interaction hint */}
              <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-[#050510]/70 px-3 py-1.5 text-[11px] text-[#98A0BE] backdrop-blur-md">
                <Eye className="h-3.5 w-3.5 text-cyan-300" />
                Drag to orbit · Click any glowing rung to zoom
              </div>

              {/* Floating Gene Inspector HUD (Click or Hover on any 3D Rung!) */}
              {activeRung && (
                <div className="glass-panel absolute right-4 bottom-4 left-4 z-20 rounded-2xl p-4 sm:left-auto sm:w-80">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor: activeRung.color,
                          boxShadow: `0 0 14px ${activeRung.color}`,
                        }}
                      />
                      <span className="font-mono-tabular text-xs font-semibold text-[#F0F2FA]">
                        {activeRung.year} · {activeRung.language}
                      </span>
                    </div>
                    {selectedRung && (
                      <button
                        type="button"
                        aria-label="Close gene inspector"
                        onClick={() => setSelectedRung(null)}
                        className="rounded-lg p-1 text-[#98A0BE] hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-white">
                    <GitBranch className="h-3.5 w-3.5 text-violet-300" />
                    <span className="truncate">{activeRung.repoName}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 font-mono-tabular text-xs">
                    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                      <div className="text-[10px] text-[#98A0BE]">PCI</div>
                      <div className="font-semibold text-violet-200">{activeRung.pci}/100</div>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                      <div className="text-[10px] text-[#98A0BE]">Tier</div>
                      <div className="font-semibold capitalize text-cyan-200">
                        {activeRung.repoTier}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
                      <div className="text-[10px] text-[#98A0BE]">Commits</div>
                      <div className="font-semibold text-emerald-200">{activeRung.commits}</div>
                    </div>
                  </div>

                  {activeRung.mutations.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-pink-300">
                        Mutation:
                      </span>
                      {activeRung.mutations.map((m) => (
                        <Badge key={m} variant="plasma" className="px-2 py-0.5 text-[10px]">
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

      {/* 21st.dev Quality-First Slot Registry Status */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="violet" className="mb-2">
              <Layers className="h-3 w-3" />
              21st.dev Slot Architecture
            </Badge>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Visual Quality Queue (2/2 Pulled Today)
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[#98A0BE]">
              DNA Helix Cursor (#44778) and Silk WebGL Shader (#27195) are LIVE above. Remaining
              signature slots below are scaffolded with typed drop-in wrappers ready for daily
              2/2 resets.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D0E1B] px-3.5 py-2 font-mono-tabular text-xs text-[#98A0BE]">
            <Cpu className="h-4 w-4 text-cyan-300" />
            <span>Three.js r185.1 · InstancedMesh + Custom GLSL</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {queuedSlots.map((slot) => (
            <QueuedSlotPlaceholder key={slot.slotName} meta={slot} />
          ))}
        </div>
      </section>
    </div>
  );
}
