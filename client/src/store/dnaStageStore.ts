import { create } from 'zustand';
import {
  SAMPLE_GENOME_PRESETS,
  type DnaRenderData,
  type DnaRung,
  type StageMode,
} from '@devdna/shared';

export type HelixColorMode = 'language' | 'molten';
export type HelixOrientation = 'vertical' | 'diagonal';

interface DnaStageState {
  mode: StageMode;
  activePresetId: string;
  genome: DnaRenderData;
  selectedRung: DnaRung | null;
  hoveredRung: DnaRung | null;
  filterLanguage: string | null;
  exploded: boolean;
  colorMode: HelixColorMode;
  orientation: HelixOrientation;
  renderMode: '3d' | 'svg';
  fps: number;
  bloomActive: boolean;
  morphNonce: number;

  setMode: (mode: StageMode) => void;
  selectPreset: (presetId: string) => void;
  setGenome: (genome: DnaRenderData) => void;
  setSelectedRung: (rung: DnaRung | null) => void;
  setHoveredRung: (rung: DnaRung | null) => void;
  setFilterLanguage: (lang: string | null) => void;
  toggleExploded: () => void;
  setColorMode: (mode: HelixColorMode) => void;
  setOrientation: (orientation: HelixOrientation) => void;
  setRenderMode: (mode: '3d' | 'svg') => void;
  setPerfStats: (fps: number, bloomActive: boolean) => void;
}

export const useDnaStageStore = create<DnaStageState>((set) => ({
  mode: 'hero',
  activePresetId: 'architect',
  genome: SAMPLE_GENOME_PRESETS.architect,
  selectedRung: null,
  hoveredRung: null,
  filterLanguage: null,
  exploded: false,
  colorMode: 'language',
  orientation: 'diagonal',
  renderMode: '3d',
  fps: 60,
  bloomActive: true,
  morphNonce: 0,

  setMode: (mode) => set({ mode }),

  selectPreset: (presetId) =>
    set((state) => {
      const next = SAMPLE_GENOME_PRESETS[presetId];
      if (!next) return state;
      return {
        activePresetId: presetId,
        genome: next,
        selectedRung: null,
        hoveredRung: null,
        filterLanguage: null,
        morphNonce: state.morphNonce + 1,
      };
    }),

  setGenome: (genome) =>
    set((state) => ({
      genome,
      selectedRung: null,
      hoveredRung: null,
      filterLanguage: null,
      morphNonce: state.morphNonce + 1,
    })),

  setSelectedRung: (selectedRung) => set({ selectedRung }),
  setHoveredRung: (hoveredRung) => set({ hoveredRung }),
  setFilterLanguage: (lang) =>
    set((state) => ({
      filterLanguage: state.filterLanguage === lang ? null : lang,
    })),
  toggleExploded: () => set((state) => ({ exploded: !state.exploded })),
  setColorMode: (colorMode) => set({ colorMode }),
  setOrientation: (orientation) => set({ orientation }),
  setRenderMode: (renderMode) => set({ renderMode }),
  setPerfStats: (fps, bloomActive) => set({ fps, bloomActive }),
}));
