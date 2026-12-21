import type {
  DnaPalette,
  DnaRenderData,
  DnaRung,
  DnaSatellite,
  GeneScores,
  LanguageSlice,
  RarityTier,
  RepoTier,
  RhythmLabel,
  CollaborationStyle,
  YearMarker,
} from '../types/dna.js';

interface PresetSpec {
  id: string;
  label: string;
  username: string;
  displayName: string;
  archetype: string;
  tagline: string;
  devScore: number;
  rarityTier: RarityTier;
  rarityShare: number;
  genotype: string;
  rhythmLabel: RhythmLabel;
  peakHour: number;
  collaborationStyle: CollaborationStyle;
  palette: DnaPalette;
  twistRate: number;
  starfieldDensity: number;
  genes: GeneScores;
  languages: LanguageSlice[];
  repos: { name: string; lang: string; pci: number; tier: RepoTier; commits: number; year: number; mutations?: string[] }[];
  satellites: { label: string; type: 'org' | 'external-pr' | 'collaborator'; color: string }[];
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 100000;
}

function buildPresetGenome(spec: PresetSpec): DnaRenderData {
  const seed = hashSeed(spec.username);
  const totalRungs = 18;
  const langColorMap = new Map(spec.languages.map((l) => [l.name, l.color]));
  const sortedRepos = [...spec.repos].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
  const startYear = Math.min(...sortedRepos.map((r) => r.year));
  const endYear = Math.max(...sortedRepos.map((r) => r.year));

  // Distribute each unique repo across at most ONE slot (never repeating repo names)
  const repoSlots = new Map<number, PresetSpec['repos'][number]>();
  const usedSlots = new Set<number>();
  for (let r = 0; r < sortedRepos.length && r < totalRungs; r++) {
    let slot = Math.min(
      totalRungs - 1,
      Math.floor(((r + 0.5) / sortedRepos.length) * totalRungs),
    );
    while (usedSlots.has(slot) && slot < totalRungs - 1) slot++;
    while (usedSlots.has(slot) && slot > 0) slot--;
    usedSlots.add(slot);
    repoSlots.set(slot, sortedRepos[r]);
  }

  const segmentSlots = totalRungs - repoSlots.size;
  const segmentLangs: LanguageSlice[] = [];
  for (const lang of spec.languages) {
    const count = Math.max(1, Math.round((lang.percent / 100) * segmentSlots));
    for (let k = 0; k < count && segmentLangs.length < segmentSlots; k++) {
      segmentLangs.push(lang);
    }
  }
  while (segmentLangs.length < segmentSlots) {
    segmentLangs.push(spec.languages[segmentLangs.length % spec.languages.length]);
  }

  let segCursor = 0;
  const rungs: DnaRung[] = [];
  for (let i = 0; i < totalRungs; i++) {
    const normalizedY = i / (totalRungs - 1);
    const repo = repoSlots.get(i);
    const angle = normalizedY * Math.PI * 2 * spec.twistRate + (seed % 360) * (Math.PI / 180);

    if (repo) {
      const isMutation = Boolean(repo.mutations && repo.mutations.length > 0);
      const thickness = 0.55 + (repo.pci / 100) * 0.78;
      const radiusScale = 0.88 + (repo.pci / 100) * 0.28;

      rungs.push({
        id: `${spec.username}-rung-${i}`,
        index: i,
        kind: 'repo',
        year: repo.year,
        normalizedY,
        angle,
        language: repo.lang,
        color: langColorMap.get(repo.lang) ?? spec.palette.strandB,
        thickness,
        radiusScale,
        repoName: repo.name,
        repoTier: repo.tier,
        pci: repo.pci,
        commits: repo.commits,
        isMutation,
        mutations: isMutation ? (repo.mutations ?? []) : [],
      });
    } else {
      const slice = segmentLangs[segCursor++] ?? spec.languages[0];
      const year = Math.round(startYear + normalizedY * (endYear - startYear));
      rungs.push({
        id: `${spec.username}-rung-${i}`,
        index: i,
        kind: 'language-segment',
        year,
        normalizedY,
        angle,
        language: slice.name,
        color: slice.color,
        thickness: Number((0.58 + slice.percent / 180).toFixed(2)),
        radiusScale: 0.96,
        repoName: `${slice.name} Skill Strand (${slice.percent}%)`,
        repoTier: 'project',
        pci: spec.genes.pci,
        commits: Math.max(12, Math.round((slice.percent / 100) * 140)),
        isMutation: false,
        mutations: [],
      });
    }
  }

  const satellites: DnaSatellite[] = spec.satellites.map((sat, idx) => ({
    id: `${spec.username}-sat-${idx}`,
    label: sat.label,
    anchorRungIndex: Math.min(totalRungs - 4, 6 + idx * Math.floor(totalRungs / (spec.satellites.length + 1))),
    orbitRadius: 2.35 + (idx % 2) * 0.55,
    orbitAngle: (idx / spec.satellites.length) * Math.PI * 2 + 0.6,
    color: sat.color,
    type: sat.type,
  }));

  const uniqueYears = Array.from({ length: endYear - startYear + 1 }, (_, k) => startYear + k);
  const years: YearMarker[] = uniqueYears.map((yr, idx) => {
    const yrRepos = spec.repos.filter((r) => r.year === yr);
    const top = yrRepos.sort((a, b) => b.pci - a.pci)[0] ?? spec.repos[idx % spec.repos.length];
    const mutations = yrRepos.flatMap((r) => r.mutations ?? []);
    return {
      year: yr,
      normalizedY: uniqueYears.length === 1 ? 0.5 : idx / (uniqueYears.length - 1),
      commits: yrRepos.reduce((acc, r) => acc + r.commits, 120 + idx * 45),
      mutations: Array.from(new Set(mutations)),
      topRepo: top.name,
    };
  });

  return {
    seed,
    username: spec.username,
    displayName: spec.displayName,
    archetype: spec.archetype,
    tagline: spec.tagline,
    devScore: spec.devScore,
    rarityTier: spec.rarityTier,
    rarityShare: spec.rarityShare,
    genotype: spec.genotype,
    rhythmLabel: spec.rhythmLabel,
    peakHour: spec.peakHour,
    collaborationStyle: spec.collaborationStyle,
    palette: spec.palette,
    twistRate: spec.twistRate,
    starfieldDensity: spec.starfieldDensity,
    genes: spec.genes,
    languages: spec.languages,
    rungs,
    satellites,
    years,
  };
}

const PRESET_SPECS: PresetSpec[] = [
  {
    id: 'architect',
    label: 'Night Owl Architect',
    username: 'asbah-architect',
    displayName: 'Full-Stack Architect',
    archetype: 'Nocturnal Full-Stack Architect',
    tagline: 'Builds high-complexity TypeScript & 3D WebGL systems after midnight.',
    devScore: 864,
    rarityTier: 'epic',
    rarityShare: 0.7,
    genotype: 'TS-PY | NIGHT_OWL | PCI:HIGH | LVS:HIGH | COLLAB:MID',
    rhythmLabel: 'Night Owl',
    peakHour: 1,
    collaborationStyle: 'Team Player',
    palette: {
      strandA: '#8B5CF6',
      strandB: '#22D3EE',
      glow: '#A78BFA',
      ambient: '#1A103D',
    },
    twistRate: 2.35,
    starfieldDensity: 0.78,
    genes: { pci: 88, lvs: 84, collab: 74, consistency: 81, diversity: 79, impact: 72 },
    languages: [
      { name: 'TypeScript', percent: 48, color: '#38BDF8', firstSeenYear: 2023 },
      { name: 'Python', percent: 22, color: '#FACC15', firstSeenYear: 2022 },
      { name: 'GLSL', percent: 14, color: '#C084FC', firstSeenYear: 2025 },
      { name: 'C++', percent: 10, color: '#F472B6', firstSeenYear: 2022 },
      { name: 'Rust', percent: 6, color: '#FB923C', firstSeenYear: 2026 },
    ],
    repos: [
      { name: 'devdna-genome-engine', lang: 'TypeScript', pci: 91, tier: 'product', commits: 284, year: 2026, mutations: ['+Three.js', '+GLSL'] },
      { name: 'nebula-shader-lab', lang: 'GLSL', pci: 82, tier: 'product', commits: 146, year: 2025, mutations: ['+WebGL2', '+GSAP'] },
      { name: 'neural-code-indexer', lang: 'Python', pci: 76, tier: 'product', commits: 192, year: 2024, mutations: ['+FastAPI', '+PyTorch'] },
      { name: 'campus-mesh-api', lang: 'TypeScript', pci: 69, tier: 'project', commits: 118, year: 2024, mutations: ['+MongoDB', '+GraphQL'] },
      { name: 'algo-visualizer-cpp', lang: 'C++', pci: 58, tier: 'project', commits: 94, year: 2023, mutations: ['+CMake'] },
      { name: 'wasm-helix-parser', lang: 'Rust', pci: 79, tier: 'product', commits: 88, year: 2026, mutations: ['+Rust', '+WASM'] },
    ],
    satellites: [
      { label: 'umw-cs-labs', type: 'org', color: '#22D3EE' },
      { label: 'threejs/addons', type: 'external-pr', color: '#C084FC' },
      { label: 'shadcn-community', type: 'external-pr', color: '#34D399' },
      { label: 'open-edu-pk', type: 'collaborator', color: '#F472B6' },
    ],
  },
  {
    id: 'alchemist',
    label: 'AI/ML Alchemist',
    username: 'sara-alchemist',
    displayName: 'AI/ML Researcher',
    archetype: 'Sprinting Data Alchemist',
    tagline: 'Rapidly mutates stacks across transformers, CUDA kernels, and vector pipelines.',
    devScore: 812,
    rarityTier: 'rare',
    rarityShare: 2.1,
    genotype: 'PY-CU | SPRINTER | PCI:HIGH | LVS:ULTRA | COLLAB:MID',
    rhythmLabel: 'Deadline Sprinter',
    peakHour: 23,
    collaborationStyle: 'Open-Source Contributor',
    palette: {
      strandA: '#22D3EE',
      strandB: '#34D399',
      glow: '#2DD4BF',
      ambient: '#0A252C',
    },
    twistRate: 2.95,
    starfieldDensity: 0.65,
    genes: { pci: 81, lvs: 95, collab: 76, consistency: 68, diversity: 86, impact: 79 },
    languages: [
      { name: 'Python', percent: 56, color: '#FACC15', firstSeenYear: 2022 },
      { name: 'CUDA', percent: 18, color: '#34D399', firstSeenYear: 2025 },
      { name: 'TypeScript', percent: 14, color: '#38BDF8', firstSeenYear: 2024 },
      { name: 'Rust', percent: 12, color: '#FB923C', firstSeenYear: 2025 },
    ],
    repos: [
      { name: 'flash-attn-mini', lang: 'CUDA', pci: 89, tier: 'product', commits: 164, year: 2026, mutations: ['+CUDA', '+Triton'] },
      { name: 'genome-llm-eval', lang: 'Python', pci: 84, tier: 'product', commits: 231, year: 2025, mutations: ['+PyTorch', '+vLLM'] },
      { name: 'vector-rag-studio', lang: 'TypeScript', pci: 72, tier: 'product', commits: 138, year: 2024, mutations: ['+Next.js', '+Qdrant'] },
      { name: 'tokenizer-rs', lang: 'Rust', pci: 77, tier: 'product', commits: 112, year: 2025, mutations: ['+Rust'] },
      { name: 'vision-edge-kit', lang: 'Python', pci: 62, tier: 'project', commits: 95, year: 2023, mutations: ['+ONNX'] },
    ],
    satellites: [
      { label: 'huggingface/transformers', type: 'external-pr', color: '#FACC15' },
      { label: 'pytorch/labs', type: 'external-pr', color: '#34D399' },
      { label: 'ml-research-group', type: 'org', color: '#22D3EE' },
    ],
  },
  {
    id: 'systems',
    label: 'Systems Hacker',
    username: 'linus-systems',
    displayName: 'Systems Engineer',
    archetype: 'Steady Systems Vanguard',
    tagline: 'Ultra-consistent low-level craftsmanship in Rust, C, and Go with rock-solid CI.',
    devScore: 918,
    rarityTier: 'legendary',
    rarityShare: 0.14,
    genotype: 'RS-C | STREAK | PCI:ULTRA | LVS:MID | COLLAB:HIGH',
    rhythmLabel: 'Streak Machine',
    peakHour: 10,
    collaborationStyle: 'Maintainer',
    palette: {
      strandA: '#FB923C',
      strandB: '#FACC15',
      glow: '#FDBA74',
      ambient: '#2B1609',
    },
    twistRate: 1.85,
    starfieldDensity: 0.96,
    genes: { pci: 96, lvs: 72, collab: 92, consistency: 95, diversity: 74, impact: 94 },
    languages: [
      { name: 'Rust', percent: 44, color: '#FB923C', firstSeenYear: 2021 },
      { name: 'C', percent: 26, color: '#94A3B8', firstSeenYear: 2020 },
      { name: 'Go', percent: 20, color: '#38BDF8', firstSeenYear: 2022 },
      { name: 'Zig', percent: 10, color: '#FACC15', firstSeenYear: 2025 },
    ],
    repos: [
      { name: 'hyper-kv-engine', lang: 'Rust', pci: 97, tier: 'product', commits: 612, year: 2026, mutations: ['+io_uring', '+Tokio'] },
      { name: 'tiny-os-kernel', lang: 'C', pci: 94, tier: 'product', commits: 488, year: 2024, mutations: ['+eBPF'] },
      { name: 'mesh-raft-go', lang: 'Go', pci: 88, tier: 'product', commits: 310, year: 2023, mutations: ['+gRPC', '+Protobuf'] },
      { name: 'zig-simd-json', lang: 'Zig', pci: 85, tier: 'product', commits: 144, year: 2025, mutations: ['+Zig'] },
      { name: 'lockfree-queues', lang: 'Rust', pci: 82, tier: 'product', commits: 205, year: 2022, mutations: ['+LLVM'] },
    ],
    satellites: [
      { label: 'rust-lang/cargo', type: 'external-pr', color: '#FB923C' },
      { label: 'tokio-rs/tokio', type: 'external-pr', color: '#FACC15' },
      { label: 'cncf-runtime', type: 'org', color: '#38BDF8' },
      { label: 'kernel-maintainers', type: 'org', color: '#F472B6' },
      { label: 'ziglang/std', type: 'external-pr', color: '#34D399' },
    ],
  },
  {
    id: 'maintainer',
    label: 'OSS Maintainer',
    username: 'elena-oss',
    displayName: 'Open-Source Maintainer',
    archetype: 'Solar Polyglot Diplomat',
    tagline: 'High-impact collaborator shipping sunrise PR reviews across 40+ global repos.',
    devScore: 891,
    rarityTier: 'legendary',
    rarityShare: 0.18,
    genotype: 'TS-GO | EARLY_BIRD | PCI:HIGH | LVS:HIGH | COLLAB:ULTRA',
    rhythmLabel: 'Early Bird',
    peakHour: 7,
    collaborationStyle: 'Maintainer',
    palette: {
      strandA: '#F472B6',
      strandB: '#60A5FA',
      glow: '#F9A8D4',
      ambient: '#240E29',
    },
    twistRate: 2.55,
    starfieldDensity: 0.92,
    genes: { pci: 86, lvs: 85, collab: 98, consistency: 89, diversity: 91, impact: 90 },
    languages: [
      { name: 'TypeScript', percent: 38, color: '#38BDF8', firstSeenYear: 2021 },
      { name: 'Go', percent: 24, color: '#22D3EE', firstSeenYear: 2022 },
      { name: 'Python', percent: 18, color: '#FACC15', firstSeenYear: 2021 },
      { name: 'Ruby', percent: 11, color: '#F87171', firstSeenYear: 2023 },
      { name: 'Swift', percent: 9, color: '#FB923C', firstSeenYear: 2025 },
    ],
    repos: [
      { name: 'open-design-tokens', lang: 'TypeScript', pci: 92, tier: 'product', commits: 421, year: 2026, mutations: ['+Vite', '+Tailwind v4'] },
      { name: 'cloud-cli-runner', lang: 'Go', pci: 86, tier: 'product', commits: 279, year: 2025, mutations: ['+Cobra', '+Docker'] },
      { name: 'docs-ast-sync', lang: 'Python', pci: 79, tier: 'product', commits: 164, year: 2024, mutations: ['+TreeSitter'] },
      { name: 'swift-lens-sdk', lang: 'Swift', pci: 74, tier: 'product', commits: 118, year: 2025, mutations: ['+SwiftUI'] },
      { name: 'gem-release-bot', lang: 'Ruby', pci: 68, tier: 'project', commits: 132, year: 2023, mutations: ['+GitHub Actions'] },
    ],
    satellites: [
      { label: 'vitejs/vite', type: 'external-pr', color: '#F472B6' },
      { label: 'tailwindlabs/ui', type: 'external-pr', color: '#38BDF8' },
      { label: 'open-js-foundation', type: 'org', color: '#34D399' },
      { label: 'dev-guild-global', type: 'org', color: '#FACC15' },
      { label: 'vercel/turborepo', type: 'external-pr', color: '#A78BFA' },
    ],
  },
];

export const SAMPLE_GENOME_PRESETS: Record<string, DnaRenderData> = Object.fromEntries(
  PRESET_SPECS.map((spec) => [spec.id, buildPresetGenome(spec)]),
);

export const SAMPLE_PRESET_LIST = PRESET_SPECS.map((spec) => ({
  id: spec.id,
  label: spec.label,
  rarityTier: spec.rarityTier,
  accent: spec.palette.strandA,
  genome: SAMPLE_GENOME_PRESETS[spec.id],
}));
