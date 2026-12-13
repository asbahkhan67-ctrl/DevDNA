import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useDnaStageStore } from '@/store/dnaStageStore';
import { DnaStageEngine } from './DnaStageEngine';
import { DnaSvgTwin } from '@/components/svg-dna/DnaSvgTwin';

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

interface DnaStageCanvasProps {
  className?: string;
}

/**
 * Persistent 3D WebGL Stage bridge.
 * Mounts one Three.js DnaStageEngine v2 for the stage lifetime and automatically falls back
 * to our deterministic 2D SVG Twin when WebGL is unavailable or when SVG mode is chosen.
 */
export function DnaStageCanvas({ className }: DnaStageCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<DnaStageEngine | null>(null);
  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGLAvailable());

  const genome = useDnaStageStore((s) => s.genome);
  const mode = useDnaStageStore((s) => s.mode);
  const filterLanguage = useDnaStageStore((s) => s.filterLanguage);
  const exploded = useDnaStageStore((s) => s.exploded);
  const colorMode = useDnaStageStore((s) => s.colorMode);
  const orientation = useDnaStageStore((s) => s.orientation);
  const cameraPreset = useDnaStageStore((s) => s.cameraPreset);
  const cameraPresetNonce = useDnaStageStore((s) => s.cameraPresetNonce);
  const renderMode = useDnaStageStore((s) => s.renderMode);
  const selectedRung = useDnaStageStore((s) => s.selectedRung);
  const morphNonce = useDnaStageStore((s) => s.morphNonce);

  const setHoveredRung = useDnaStageStore((s) => s.setHoveredRung);
  const setSelectedRung = useDnaStageStore((s) => s.setSelectedRung);
  const setPerfStats = useDnaStageStore((s) => s.setPerfStats);

  useEffect(() => {
    if (!webglOk || renderMode !== '3d') return;
    const container = containerRef.current;
    if (!container) return;

    try {
      const initial = useDnaStageStore.getState();
      const engine = new DnaStageEngine(
        container,
        initial.genome,
        {
          onHoverRung: setHoveredRung,
          onSelectRung: setSelectedRung,
          onPerfUpdate: setPerfStats,
        },
        {
          colorMode: initial.colorMode,
          orientation: initial.orientation,
        },
      );
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglOk(false);
    }
  }, [webglOk, renderMode, setHoveredRung, setSelectedRung, setPerfStats]);

  useEffect(() => {
    if (morphNonce === 0) return;
    engineRef.current?.setGenome(genome, true);
  }, [genome, morphNonce]);

  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    engineRef.current?.setFilterLanguage(filterLanguage);
  }, [filterLanguage]);

  useEffect(() => {
    engineRef.current?.setExploded(exploded);
  }, [exploded]);

  useEffect(() => {
    engineRef.current?.setColorMode(colorMode);
  }, [colorMode]);

  useEffect(() => {
    engineRef.current?.setOrientation(orientation);
  }, [orientation]);

  useEffect(() => {
    if (cameraPresetNonce === 0) return;
    engineRef.current?.applyCameraPreset(cameraPreset);
  }, [cameraPreset, cameraPresetNonce]);

  const prevSelectedRef = useRef(selectedRung);
  useEffect(() => {
    if (prevSelectedRef.current && !selectedRung) {
      engineRef.current?.clearSelection();
    } else if (selectedRung && prevSelectedRef.current?.id !== selectedRung.id) {
      engineRef.current?.focusRung(selectedRung);
    }
    prevSelectedRef.current = selectedRung;
  }, [selectedRung]);

  if (!webglOk || renderMode === 'svg') {
    return (
      <div className={cn('relative flex h-full w-full items-center justify-center', className)}>
        <DnaSvgTwin
          genome={genome}
          filterLanguage={filterLanguage}
          selectedRungId={selectedRung?.id ?? null}
          onSelectRung={setSelectedRung}
          onHoverRung={setHoveredRung}
          className="h-full max-h-[680px] w-full max-w-[340px]"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative h-full w-full cursor-grab active:cursor-grabbing', className)}
    />
  );
}
