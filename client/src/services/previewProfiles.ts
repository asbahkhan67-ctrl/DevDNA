import {
  encodeDnaRenderData,
  scoreRawGenome,
  type DnaProfile,
  type DnaRenderData,
  type GeneScores,
  type RawCollaboration,
  type RawCommit,
  type RawContributionDay,
  type RawGenome,
  type RawRepo,
  type RawYearActivity,
} from '@devdna/shared';
import type { HeatmapDatum } from '@/components/slots/21st/HeatmapCalendarSlot';

/**
 * Deterministic Preview Profile Synthesizer powered by the REAL `@devdna/shared`
 * scientific scoring engine (`scoreGenome` + `encodeDnaRenderData`).
 * Every chart, 7x24 circadian clock, 52-week heatmap, PCI tier, explainable formula,
 * evolution year, and 3D DNA rung on `/u/:username` is genuinely calculated by Phase 2.
 */

export interface FullDeveloperBundle {
  username: string;
  profile: DnaProfile;
  dna: DnaRenderData;
  heatmap52w: HeatmapDatum[];
  universityAvgGenes: GeneScores;
  universityName: string;
  source?: 'live-github' | 'preview';
  analyzedAt?: string;
  coachingNarrative?: string;
}

/**
 * Showcase campus handles that intentionally represent demo university peers
 * rather than external GitHub handles. All other handles route directly to the
 * live Phase 7 GitHub crawler when the Express API is running.
 */
export const SYNTHETIC_CAMPUS_HANDLES = new Set<string>([
  'ayesha-umw',
  'hamza-umw',
  'usman-umw',
  'fatima-umw',
  'bilal-umw',
  'zainab-nust',
  'saad-fast',
  'hira-lums',
  'omar-comsats',
  'taha-uet',
]);

const UNIVERSITY_BENCHMARK_GENES: GeneScores = {
  pci: 58,
  lvs: 62,
  collab: 44,
  consistency: 56,
  diversity: 60,
  impact: 42,
};

function makeSeededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = (h >>> 0) || 1337;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface ArchetypeBlueprint {
  displayName: string;
  bio: string;
  location: string;
  company: string;
  universityName: string;
  followers: number;
  following: number;
  orgs: string[];
  peakHours: number[];
  weekendBias: number;
  bursty: boolean;
  repos: Array<{
    name: string;
    description: string;
    primaryLanguage: string;
    languages: Record<string, number>;
    dependencies: string[];
    topics: string[];
    stars: number;
    forks: number;
    commitCount: number;
    year: number;
    sourceFiles: number;
    depth: number;
    ci: boolean;
    tests: boolean;
    docker: boolean;
    releases: boolean;
    license: string | null;
    readmeQuality: 'elite' | 'good' | 'basic';
  }>;
  collab: RawCollaboration;
}

const README_SNIPPETS: Record<'elite' | 'good' | 'basic', string> = {
  elite: `# Flagship Architecture\n\n[![CI](https://img.shields.io/badge/build-passing-brightgreen)]()\n\n## Overview\nProduction-grade architecture with strict TypeScript contracts, automated tests, and deterministic benchmarks.\n\n## Installation\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Usage\n\`\`\`ts\nimport { createEngine } from './engine';\nconst engine = createEngine({ mode: 'production' });\n\`\`\`\n\n## Architecture\nModular pipeline separating core scoring from I/O adapters for 60fps WebGL rendering.\n\n![Architecture Diagram](./docs/arch.png)\n\n## License\nMIT`,
  good: `# Project Overview\n\nFull-stack application with modular client and server layers.\n\n## Quick Start\n\`\`\`bash\nnpm install && npm run dev\n\`\`\`\n\n## Features\n- Live data processing\n- Responsive dark UI\n- Automated test coverage`,
  basic: `# Sandbox Repo\n\nQuick coursework experiment and prototype notes.`,
};

const BLUEPRINTS: Record<string, ArchetypeBlueprint> = {
  'asbahkhan67-ctrl': {
    displayName: 'Muhammad Asbah Khan',
    bio: 'BS Computer Science @ University of Mianwali · Building real-time 3D WebGL systems, full-stack MERN + TypeScript apps, and AI workflows.',
    location: 'Mianwali, Pakistan',
    company: 'University of Mianwali',
    universityName: 'University of Mianwali',
    followers: 94,
    following: 42,
    orgs: ['umw-cs-lab', 'devdna-studio'],
    peakHours: [23, 0, 1, 2, 22, 1],
    weekendBias: 0.34,
    bursty: false,
    repos: [
      {
        name: 'DevDNA',
        description: 'Real-time 3D WebGL developer identity genome sequencer built with Three.js, React 19, TypeScript, and Express.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 218_000, GLSL: 44_000, CSS: 28_000, JavaScript: 16_000 },
        dependencies: ['react', 'three', 'gsap', 'tailwindcss', 'express', 'mongoose', 'vitest', 'zod'],
        topics: ['threejs', 'webgl', 'typescript', 'react', 'fullstack', '3d'],
        stars: 68,
        forks: 14,
        commitCount: 164,
        year: 2026,
        sourceFiles: 86,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'neural-code-indexer',
        description: 'Semantic AST repository indexer using embeddings and FastAPI for instant codebase Q&A.',
        primaryLanguage: 'Python',
        languages: { Python: 148_000, TypeScript: 32_000, Dockerfile: 4_200 },
        dependencies: ['fastapi', 'pydantic', 'pytorch', 'uvicorn', 'pytest'],
        topics: ['ai', 'nlp', 'python', 'ast'],
        stars: 42,
        forks: 9,
        commitCount: 112,
        year: 2025,
        sourceFiles: 54,
        depth: 4,
        ci: true,
        tests: true,
        docker: true,
        releases: false,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'campus-mesh-api',
        description: 'University of Mianwali student project collaboration & leaderboard backend with JWT auth.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 124_000, SQL: 18_000, Shell: 5_000 },
        dependencies: ['express', 'prisma', 'zod', 'jsonwebtoken', 'bcryptjs'],
        topics: ['nodejs', 'api', 'backend', 'university'],
        stars: 29,
        forks: 7,
        commitCount: 94,
        year: 2024,
        sourceFiles: 46,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'good',
      },
      {
        name: 'shader-fluid-forge',
        description: 'Interactive GLSL particle & smoked-glass refraction shader playground running at 60fps.',
        primaryLanguage: 'GLSL',
        languages: { GLSL: 76_000, TypeScript: 48_000 },
        dependencies: ['three', 'vite'],
        topics: ['shaders', 'glsl', 'webgl', 'creative-coding'],
        stars: 51,
        forks: 6,
        commitCount: 78,
        year: 2025,
        sourceFiles: 31,
        depth: 3,
        ci: false,
        tests: false,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
      {
        name: 'rust-kv-engine',
        description: 'Lightweight LSM-tree embedded key-value store written in Rust for systems coursework.',
        primaryLanguage: 'Rust',
        languages: { Rust: 82_000, 'C++': 19_000 },
        dependencies: ['tokio', 'serde', 'clap'],
        topics: ['rust', 'systems', 'database'],
        stars: 23,
        forks: 4,
        commitCount: 64,
        year: 2024,
        sourceFiles: 28,
        depth: 3,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'Apache-2.0',
        readmeQuality: 'good',
      },
      {
        name: 'dsa-cpp-visualizer',
        description: 'Interactive C++ & JavaScript graph pathfinding and sorting visualizations.',
        primaryLanguage: 'C++',
        languages: { 'C++': 64_000, JavaScript: 22_000 },
        dependencies: ['cmake'],
        topics: ['algorithms', 'cpp', 'university'],
        stars: 15,
        forks: 3,
        commitCount: 48,
        year: 2023,
        sourceFiles: 22,
        depth: 3,
        ci: false,
        tests: false,
        docker: false,
        releases: false,
        license: null,
        readmeQuality: 'basic',
      },
    ],
    collab: {
      externalPrsOpened: 19,
      externalPrsMerged: 16,
      prReviewsGiven: 28,
      externalIssuesOpened: 14,
      uniqueCollaborators: 12,
      orgMemberships: 2,
      externalReposContributedTo: ['umw-cs-lab/portal', 'threejs-addons/lab', 'shadcn/ui'],
      ownedReposWithExternalContributors: 3,
    },
  },
  torvalds: {
    displayName: 'Linus Torvalds',
    bio: 'Creator of Linux kernel & Git. Low-level systems architecture, C, and performance engineering.',
    location: 'Portland, OR',
    company: 'Linux Foundation',
    universityName: 'University of Helsinki',
    followers: 245_000,
    following: 0,
    orgs: ['linux-kernel', 'git'],
    peakHours: [10, 11, 14, 15, 16, 13],
    weekendBias: 0.22,
    bursty: false,
    repos: [
      {
        name: 'linux',
        description: 'Linux kernel source tree — core scheduler, memory management, filesystems, and drivers.',
        primaryLanguage: 'C',
        languages: { C: 980_000, Assembly: 92_000, Shell: 48_000, Rust: 42_000, Python: 24_000 },
        dependencies: ['make', 'gcc', 'rustc'],
        topics: ['kernel', 'linux', 'operating-system', 'c', 'systems'],
        stars: 192_000,
        forks: 55_000,
        commitCount: 1450,
        year: 2026,
        sourceFiles: 420,
        depth: 6,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'GPL-2.0',
        readmeQuality: 'elite',
      },
      {
        name: 'subsurface-for-dirk',
        description: 'Divelog program written in C++ and Qt with multi-device dive computer telemetry.',
        primaryLanguage: 'C++',
        languages: { 'C++': 240_000, C: 65_000, QML: 22_000 },
        dependencies: ['cmake', 'qt'],
        topics: ['cpp', 'diving', 'desktop'],
        stars: 2400,
        forks: 410,
        commitCount: 280,
        year: 2024,
        sourceFiles: 120,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'GPL-2.0',
        readmeQuality: 'elite',
      },
      {
        name: 'uemacs',
        description: 'Random version of microemacs with personal patches and terminal speedups.',
        primaryLanguage: 'C',
        languages: { C: 130_000, Makefile: 8_000 },
        dependencies: ['make'],
        topics: ['editor', 'c', 'terminal'],
        stars: 1600,
        forks: 220,
        commitCount: 95,
        year: 2023,
        sourceFiles: 44,
        depth: 3,
        ci: false,
        tests: false,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
      {
        name: 'rust-kernel-probes',
        description: 'Experimental Rust memory-safe driver interface abstractions and benchmark harness.',
        primaryLanguage: 'Rust',
        languages: { Rust: 112_000, C: 36_000 },
        dependencies: ['cargo'],
        topics: ['rust', 'kernel', 'systems'],
        stars: 4800,
        forks: 390,
        commitCount: 140,
        year: 2025,
        sourceFiles: 62,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'GPL-2.0',
        readmeQuality: 'elite',
      },
    ],
    collab: {
      externalPrsOpened: 45,
      externalPrsMerged: 42,
      prReviewsGiven: 320,
      externalIssuesOpened: 38,
      uniqueCollaborators: 180,
      orgMemberships: 3,
      externalReposContributedTo: ['git/git', 'torvalds/linux', 'rust-for-linux/linux'],
      ownedReposWithExternalContributors: 5,
    },
  },
  gaearon: {
    displayName: 'Dan Abramov',
    bio: 'Working on React, JavaScript architecture, distributed UI mental models, and open-source tooling.',
    location: 'London, UK',
    company: 'Bluesky / React Core',
    universityName: 'Independent / Self-Taught Developer',
    followers: 88_000,
    following: 175,
    orgs: ['reactjs', 'bluesky-social', 'reduxjs'],
    peakHours: [14, 15, 16, 17, 11, 20],
    weekendBias: 0.25,
    bursty: false,
    repos: [
      {
        name: 'overreacted.io',
        description: 'Personal blog built with React Server Components, MDX, and custom dark typography.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 195_000, JavaScript: 68_000, CSS: 28_000 },
        dependencies: ['react', 'next', 'tailwindcss', 'mdx'],
        topics: ['react', 'rsc', 'typescript', 'blog'],
        stars: 7200,
        forks: 1400,
        commitCount: 240,
        year: 2026,
        sourceFiles: 78,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'redux-core-patterns',
        description: 'Predictable state container patterns and time-travel debugging architecture.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 175_000, JavaScript: 84_000 },
        dependencies: ['typescript', 'vitest', 'rollup'],
        topics: ['redux', 'state-management', 'typescript'],
        stars: 14_500,
        forks: 2200,
        commitCount: 310,
        year: 2024,
        sourceFiles: 92,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'atproto-feed-explorer',
        description: 'Real-time decentralized social graph inspector built in Go and React.',
        primaryLanguage: 'Go',
        languages: { Go: 128_000, TypeScript: 82_000 },
        dependencies: ['react', 'tailwindcss', 'gin'],
        topics: ['atproto', 'go', 'distributed', 'react'],
        stars: 1850,
        forks: 210,
        commitCount: 132,
        year: 2025,
        sourceFiles: 64,
        depth: 4,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'whatthefuck.is',
        description: 'Visual glossary of JavaScript runtime semantics, closures, and prototypes.',
        primaryLanguage: 'JavaScript',
        languages: { JavaScript: 98_000, HTML: 14_000, CSS: 12_000 },
        dependencies: ['vite', 'react'],
        topics: ['javascript', 'education', 'mental-models'],
        stars: 4100,
        forks: 390,
        commitCount: 118,
        year: 2023,
        sourceFiles: 40,
        depth: 3,
        ci: true,
        tests: false,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 112,
      externalPrsMerged: 98,
      prReviewsGiven: 245,
      externalIssuesOpened: 86,
      uniqueCollaborators: 94,
      orgMemberships: 4,
      externalReposContributedTo: ['facebook/react', 'bluesky-social/social-app', 'vercel/next.js'],
      ownedReposWithExternalContributors: 5,
    },
  },
  shadcn: {
    displayName: 'shadcn',
    bio: 'Design engineer building accessible component registries, Tailwind design systems, and CLI tooling.',
    location: 'San Francisco, CA',
    company: 'Vercel',
    universityName: 'Independent / Self-Taught Developer',
    followers: 62_000,
    following: 84,
    orgs: ['shadcn-ui', 'vercel'],
    peakHours: [21, 22, 23, 0, 15, 16],
    weekendBias: 0.42,
    bursty: true,
    repos: [
      {
        name: 'ui',
        description: 'Accessible and customizable open-code component registry built with Radix UI and Tailwind CSS.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 410_000, CSS: 64_000, MDX: 45_000 },
        dependencies: ['react', 'tailwindcss', 'zod', 'next', 'vitest', 'lucide-react'],
        topics: ['design-system', 'components', 'tailwindcss', 'radix-ui', 'typescript'],
        stars: 86_000,
        forks: 5800,
        commitCount: 620,
        year: 2026,
        sourceFiles: 280,
        depth: 5,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'taxonomy',
        description: 'Full-stack open-source application showcasing modern React Server Components and Auth.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 164_000, CSS: 22_000 },
        dependencies: ['next', 'prisma', 'tailwindcss', 'zod'],
        topics: ['nextjs', 'fullstack', 'typescript'],
        stars: 18_400,
        forks: 2900,
        commitCount: 210,
        year: 2024,
        sourceFiles: 98,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'registry-cli',
        description: 'Zero-config CLI for distributing typed React components and CSS design tokens.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 132_000, Shell: 12_000 },
        dependencies: ['commander', 'zod', 'vitest'],
        topics: ['cli', 'registry', 'devtools'],
        stars: 4200,
        forks: 380,
        commitCount: 156,
        year: 2025,
        sourceFiles: 64,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'tokens-rust-compiler',
        description: 'Fast Rust CSS variable parser and OKLCH palette contrast checker.',
        primaryLanguage: 'Rust',
        languages: { Rust: 74_000, TypeScript: 28_000 },
        dependencies: ['serde', 'clap'],
        topics: ['rust', 'css', 'design-tokens'],
        stars: 1900,
        forks: 112,
        commitCount: 84,
        year: 2025,
        sourceFiles: 36,
        depth: 3,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 64,
      externalPrsMerged: 58,
      prReviewsGiven: 190,
      externalIssuesOpened: 52,
      uniqueCollaborators: 115,
      orgMemberships: 2,
      externalReposContributedTo: ['vercel/next.js', 'radix-ui/primitives', 'tailwindlabs/tailwindcss'],
      ownedReposWithExternalContributors: 4,
    },
  },

  'ayesha-umw': {
    displayName: 'Ayesha Tariq',
    bio: 'BS CS @ University of Mianwali · Applied Machine Learning, PyTorch vision pipelines, and reproducible Python notebooks.',
    location: 'Mianwali, Pakistan',
    company: 'University of Mianwali',
    universityName: 'University of Mianwali',
    followers: 72,
    following: 38,
    orgs: ['umw-ai-society', 'umw-cs-lab'],
    peakHours: [9, 10, 11, 14, 15, 21],
    weekendBias: 0.28,
    bursty: false,
    repos: [
      {
        name: 'agri-vision-pakistan',
        description: 'Crop disease detection computer vision pipeline built with PyTorch, FastAPI, and ONNX edge inference.',
        primaryLanguage: 'Python',
        languages: { Python: 196_000, TypeScript: 34_000, Dockerfile: 3_800 },
        dependencies: ['pytorch', 'fastapi', 'scikit-learn', 'pytest', 'numpy', 'pandas'],
        topics: ['pytorch', 'computer-vision', 'ml', 'fastapi'],
        stars: 54,
        forks: 12,
        commitCount: 138,
        year: 2026,
        sourceFiles: 68,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'urdu-sentiment-transformer',
        description: 'Fine-tuned Roman Urdu sentiment classifier with benchmark evaluation suite and HuggingFace dataset loaders.',
        primaryLanguage: 'Python',
        languages: { Python: 132_000, 'Jupyter Notebook': 42_000 },
        dependencies: ['transformers', 'pytorch', 'pandas', 'pytest'],
        topics: ['nlp', 'urdu', 'transformers', 'ai'],
        stars: 39,
        forks: 8,
        commitCount: 92,
        year: 2025,
        sourceFiles: 44,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'Apache-2.0',
        readmeQuality: 'elite',
      },
      {
        name: 'umw-timetable-solver',
        description: 'Constraint-satisfaction university timetable generator with interactive React viewer.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 78_000, Python: 46_000, CSS: 14_000 },
        dependencies: ['react', 'tailwindcss', 'vite', 'fastapi'],
        topics: ['algorithms', 'react', 'university'],
        stars: 21,
        forks: 5,
        commitCount: 64,
        year: 2024,
        sourceFiles: 36,
        depth: 4,
        ci: false,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 16,
      externalPrsMerged: 13,
      prReviewsGiven: 28,
      externalIssuesOpened: 11,
      uniqueCollaborators: 11,
      orgMemberships: 2,
      externalReposContributedTo: ['huggingface/datasets', 'umw-cs-lab/campus-mesh-api'],
      ownedReposWithExternalContributors: 2,
    },
  },

  'hamza-umw': {
    displayName: 'Hamza Raza',
    bio: 'Systems & CLI Engineer @ University of Mianwali · Writing zero-allocation Rust tools, WebAssembly parsers, and Linux utilities.',
    location: 'Mianwali, Pakistan',
    company: 'University of Mianwali',
    universityName: 'University of Mianwali',
    followers: 58,
    following: 31,
    orgs: ['umw-cs-lab'],
    peakHours: [22, 23, 0, 1, 20, 21],
    weekendBias: 0.42,
    bursty: false,
    repos: [
      {
        name: 'oxidize-http',
        description: 'Async HTTP/1.1 & WebSocket reverse proxy written in Rust with Tokio and lock-free metrics.',
        primaryLanguage: 'Rust',
        languages: { Rust: 184_000, Shell: 9_000, Dockerfile: 2_800 },
        dependencies: ['tokio', 'serde', 'clap', 'hyper'],
        topics: ['rust', 'networking', 'systems', 'async'],
        stars: 47,
        forks: 9,
        commitCount: 126,
        year: 2026,
        sourceFiles: 62,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'wasm-markdown-fast',
        description: 'SIMD-accelerated Markdown AST tokenizer compiled to WebAssembly for browser editors.',
        primaryLanguage: 'Rust',
        languages: { Rust: 92_000, TypeScript: 26_000 },
        dependencies: ['wasm-bindgen', 'serde', 'vitest'],
        topics: ['wasm', 'rust', 'compiler', 'markdown'],
        stars: 31,
        forks: 6,
        commitCount: 78,
        year: 2025,
        sourceFiles: 38,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'Apache-2.0',
        readmeQuality: 'good',
      },
      {
        name: 'mini-os-kernel',
        description: 'Educational x86_64 hobby bootloader and paging allocator for OS coursework at UMW.',
        primaryLanguage: 'C',
        languages: { C: 86_000, Shell: 11_000 },
        dependencies: ['cmake'],
        topics: ['osdev', 'kernel', 'c', 'x86-64'],
        stars: 19,
        forks: 4,
        commitCount: 71,
        year: 2024,
        sourceFiles: 41,
        depth: 4,
        ci: true,
        tests: false,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 11,
      externalPrsMerged: 9,
      prReviewsGiven: 18,
      externalIssuesOpened: 9,
      uniqueCollaborators: 8,
      orgMemberships: 1,
      externalReposContributedTo: ['tokio-rs/tokio', 'umw-cs-lab/DevDNA'],
      ownedReposWithExternalContributors: 1,
    },
  },

  'usman-umw': {
    displayName: 'Usman Farooq',
    bio: 'Cloud & Backend Developer @ University of Mianwali · Go microservices, Docker compose stacks, and PostgreSQL performance.',
    location: 'Mianwali, Pakistan',
    company: 'University of Mianwali',
    universityName: 'University of Mianwali',
    followers: 41,
    following: 29,
    orgs: ['umw-cs-lab'],
    peakHours: [10, 11, 13, 15, 16, 17],
    weekendBias: 0.22,
    bursty: false,
    repos: [
      {
        name: 'gopher-queue',
        description: 'Distributed Redis-backed background job worker pool in Go with exponential backoff and Prometheus metrics.',
        primaryLanguage: 'Go',
        languages: { Go: 142_000, SQL: 18_000, Dockerfile: 4_500 },
        dependencies: ['gin', 'redis', 'postgresql', 'docker'],
        topics: ['golang', 'distributed-systems', 'backend', 'microservices'],
        stars: 34,
        forks: 7,
        commitCount: 108,
        year: 2026,
        sourceFiles: 52,
        depth: 4,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'good',
      },
      {
        name: 'campus-auth-gateway',
        description: 'OIDC + JWT API gateway with token bucket rate limiting for student lab services.',
        primaryLanguage: 'Go',
        languages: { Go: 94_000, TypeScript: 22_000 },
        dependencies: ['gin', 'zod', 'docker'],
        topics: ['security', 'auth', 'golang', 'gateway'],
        stars: 18,
        forks: 3,
        commitCount: 68,
        year: 2025,
        sourceFiles: 34,
        depth: 4,
        ci: true,
        tests: true,
        docker: true,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 8,
      externalPrsMerged: 6,
      prReviewsGiven: 14,
      externalIssuesOpened: 6,
      uniqueCollaborators: 6,
      orgMemberships: 1,
      externalReposContributedTo: ['gin-gonic/gin'],
      ownedReposWithExternalContributors: 1,
    },
  },

  'fatima-umw': {
    displayName: 'Fatima Noor',
    bio: 'Mobile & Cross-Platform Builder @ University of Mianwali · Flutter apps, Dart animations, and Firebase realtime sync.',
    location: 'Mianwali, Pakistan',
    company: 'University of Mianwali',
    universityName: 'University of Mianwali',
    followers: 49,
    following: 34,
    orgs: ['umw-gdsc'],
    peakHours: [18, 19, 20, 21, 22, 16],
    weekendBias: 0.36,
    bursty: false,
    repos: [
      {
        name: 'mianwali-transit-app',
        description: 'Offline-first Flutter campus shuttle tracker with live route maps and push alerts.',
        primaryLanguage: 'Dart',
        languages: { Dart: 148_000, TypeScript: 26_000, Kotlin: 14_000 },
        dependencies: ['flutter', 'firebase', 'riverpod', 'express'],
        topics: ['flutter', 'dart', 'mobile', 'firebase'],
        stars: 29,
        forks: 6,
        commitCount: 98,
        year: 2026,
        sourceFiles: 58,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'good',
      },
      {
        name: 'study-pomodoro-wear',
        description: 'Minimalist focus timer with synced streak analytics and custom Material 3 widgets.',
        primaryLanguage: 'Dart',
        languages: { Dart: 84_000, Swift: 12_000 },
        dependencies: ['flutter', 'sqlite'],
        topics: ['mobile', 'ui', 'flutter'],
        stars: 16,
        forks: 3,
        commitCount: 56,
        year: 2025,
        sourceFiles: 31,
        depth: 3,
        ci: false,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 7,
      externalPrsMerged: 5,
      prReviewsGiven: 12,
      externalIssuesOpened: 5,
      uniqueCollaborators: 5,
      orgMemberships: 1,
      externalReposContributedTo: ['umw-gdsc/workshops'],
      ownedReposWithExternalContributors: 1,
    },
  },

  'bilal-umw': {
    displayName: 'Bilal Mehmood',
    bio: 'Competitive Programmer & Graphics Tinkerer @ University of Mianwali · C++20, OpenGL shaders, and algorithm visualizers.',
    location: 'Mianwali, Pakistan',
    company: 'University of Mianwali',
    universityName: 'University of Mianwali',
    followers: 33,
    following: 22,
    orgs: ['umw-icpc'],
    peakHours: [23, 0, 1, 2, 19, 20],
    weekendBias: 0.48,
    bursty: true,
    repos: [
      {
        name: 'voxel-raytracer-cpp',
        description: 'Interactive C++20 and GLSL path tracer with BVH spatial acceleration and HDR bloom.',
        primaryLanguage: 'C++',
        languages: { 'C++': 126_000, GLSL: 32_000, Python: 14_000 },
        dependencies: ['cmake', 'opengl'],
        topics: ['cpp', 'graphics', 'raytracing', 'glsl'],
        stars: 24,
        forks: 5,
        commitCount: 86,
        year: 2026,
        sourceFiles: 44,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
      {
        name: 'icpc-graph-templates',
        description: 'Tested C++ competitive programming library covering flows, segment trees, and suffix automata.',
        primaryLanguage: 'C++',
        languages: { 'C++': 76_000, Python: 12_000 },
        dependencies: ['cmake'],
        topics: ['algorithms', 'icpc', 'cpp'],
        stars: 18,
        forks: 9,
        commitCount: 64,
        year: 2025,
        sourceFiles: 38,
        depth: 3,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 5,
      externalPrsMerged: 4,
      prReviewsGiven: 8,
      externalIssuesOpened: 4,
      uniqueCollaborators: 4,
      orgMemberships: 1,
      externalReposContributedTo: ['umw-icpc/solutions'],
      ownedReposWithExternalContributors: 0,
    },
  },

  'zainab-nust': {
    displayName: 'Zainab Malik',
    bio: 'SE @ NUST Islamabad · Next.js, TypeScript design engineering, and GraphQL developer tooling.',
    location: 'Islamabad, Pakistan',
    company: 'NUST Islamabad',
    universityName: 'NUST — National University of Sciences & Technology',
    followers: 118,
    following: 56,
    orgs: ['nust-acm', 'pk-oss'],
    peakHours: [10, 11, 14, 15, 20, 21],
    weekendBias: 0.3,
    bursty: false,
    repos: [
      {
        name: 'prism-schema-studio',
        description: 'Visual ER diagram and GraphQL codegen IDE built with React, TypeScript, and WebWorkers.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 210_000, CSS: 24_000, Go: 38_000 },
        dependencies: ['react', 'nextjs', 'tailwindcss', 'graphql', 'prisma', 'vitest', 'zod'],
        topics: ['typescript', 'graphql', 'devtools', 'nextjs'],
        stars: 86,
        forks: 19,
        commitCount: 158,
        year: 2026,
        sourceFiles: 82,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
      {
        name: 'edge-rate-shield',
        description: 'Zero-dependency sliding window rate limiter for Cloudflare Workers and Node.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 84_000, JavaScript: 12_000 },
        dependencies: ['vitest', 'zod'],
        topics: ['security', 'edge', 'typescript'],
        stars: 41,
        forks: 8,
        commitCount: 74,
        year: 2025,
        sourceFiles: 32,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: true,
        license: 'MIT',
        readmeQuality: 'elite',
      },
    ],
    collab: {
      externalPrsOpened: 22,
      externalPrsMerged: 18,
      prReviewsGiven: 34,
      externalIssuesOpened: 14,
      uniqueCollaborators: 15,
      orgMemberships: 2,
      externalReposContributedTo: ['prisma/prisma', 'vercel/next.js'],
      ownedReposWithExternalContributors: 2,
    },
  },

  'saad-fast': {
    displayName: 'Saad Qureshi',
    bio: 'CS @ FAST-NUCES · Distributed consensus in Go, Kubernetes operators, and high-throughput telemetry.',
    location: 'Lahore, Pakistan',
    company: 'FAST-NUCES',
    universityName: 'FAST — National University of Computer & Emerging Sciences',
    followers: 88,
    following: 44,
    orgs: ['fast-systems', 'pk-oss'],
    peakHours: [21, 22, 23, 0, 14, 15],
    weekendBias: 0.35,
    bursty: false,
    repos: [
      {
        name: 'raft-kv-fabric',
        description: 'Fault-tolerant Raft key-value cluster in Go with snapshotting, chaos tests, and gRPC transport.',
        primaryLanguage: 'Go',
        languages: { Go: 192_000, Rust: 42_000, Shell: 14_000 },
        dependencies: ['grpc', 'docker', 'kubernetes', 'prometheus'],
        topics: ['raft', 'distributed-systems', 'golang', 'grpc'],
        stars: 74,
        forks: 16,
        commitCount: 146,
        year: 2026,
        sourceFiles: 74,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'Apache-2.0',
        readmeQuality: 'elite',
      },
      {
        name: 'trace-pulse-collector',
        description: 'Lightweight OpenTelemetry span collector and flamegraph UI.',
        primaryLanguage: 'TypeScript',
        languages: { TypeScript: 88_000, Go: 64_000 },
        dependencies: ['react', 'vite', 'tailwindcss', 'docker'],
        topics: ['observability', 'telemetry', 'golang'],
        stars: 33,
        forks: 7,
        commitCount: 84,
        year: 2025,
        sourceFiles: 46,
        depth: 4,
        ci: true,
        tests: true,
        docker: true,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 19,
      externalPrsMerged: 16,
      prReviewsGiven: 26,
      externalIssuesOpened: 12,
      uniqueCollaborators: 13,
      orgMemberships: 2,
      externalReposContributedTo: ['etcd-io/etcd', 'kubernetes/kubernetes'],
      ownedReposWithExternalContributors: 2,
    },
  },

  'hira-lums': {
    displayName: 'Hira Siddiqui',
    bio: 'CS @ LUMS · Multimodal LLM evaluation, CUDA kernels, and reproducible ML systems.',
    location: 'Lahore, Pakistan',
    company: 'LUMS',
    universityName: 'LUMS — Lahore University of Management Sciences',
    followers: 104,
    following: 48,
    orgs: ['lums-ai-lab'],
    peakHours: [11, 12, 13, 15, 16, 22],
    weekendBias: 0.31,
    bursty: false,
    repos: [
      {
        name: 'flash-eval-bench',
        description: 'Automated benchmark runner for open-weight code models with deterministic sandboxed grading.',
        primaryLanguage: 'Python',
        languages: { Python: 178_000, CUDA: 44_000, TypeScript: 28_000 },
        dependencies: ['pytorch', 'transformers', 'fastapi', 'pytest', 'docker'],
        topics: ['llm', 'cuda', 'benchmarks', 'pytorch'],
        stars: 79,
        forks: 18,
        commitCount: 134,
        year: 2026,
        sourceFiles: 64,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'Apache-2.0',
        readmeQuality: 'elite',
      },
      {
        name: 'sparse-attention-kernels',
        description: 'Educational CUDA and Triton kernels demonstrating tiled matrix multiplication.',
        primaryLanguage: 'CUDA',
        languages: { CUDA: 82_000, Python: 54_000, 'C++': 22_000 },
        dependencies: ['pytorch', 'cmake'],
        topics: ['cuda', 'gpu', 'deep-learning'],
        stars: 46,
        forks: 9,
        commitCount: 72,
        year: 2025,
        sourceFiles: 36,
        depth: 4,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'elite',
      },
    ],
    collab: {
      externalPrsOpened: 17,
      externalPrsMerged: 14,
      prReviewsGiven: 24,
      externalIssuesOpened: 10,
      uniqueCollaborators: 12,
      orgMemberships: 1,
      externalReposContributedTo: ['pytorch/pytorch', 'vllm-project/vllm'],
      ownedReposWithExternalContributors: 2,
    },
  },

  'omar-comsats': {
    displayName: 'Omar Khalid',
    bio: 'CS @ COMSATS Islamabad · Kotlin Spring Boot APIs, event-driven Kafka pipelines, and clean architecture.',
    location: 'Islamabad, Pakistan',
    company: 'COMSATS University',
    universityName: 'COMSATS University Islamabad',
    followers: 52,
    following: 36,
    orgs: ['comsats-devclub'],
    peakHours: [9, 10, 11, 14, 15, 16],
    weekendBias: 0.2,
    bursty: false,
    repos: [
      {
        name: 'ledger-event-mesh',
        description: 'Double-entry fintech ledger microservice in Kotlin with idempotent Kafka consumers.',
        primaryLanguage: 'Kotlin',
        languages: { Kotlin: 152_000, Java: 34_000, SQL: 18_000 },
        dependencies: ['spring-boot', 'postgresql', 'docker', 'redis'],
        topics: ['kotlin', 'spring-boot', 'fintech', 'backend'],
        stars: 37,
        forks: 8,
        commitCount: 112,
        year: 2026,
        sourceFiles: 58,
        depth: 5,
        ci: true,
        tests: true,
        docker: true,
        releases: true,
        license: 'Apache-2.0',
        readmeQuality: 'good',
      },
      {
        name: 'kotlintest-fixtures',
        description: 'Deterministic property-based fixture builders for JVM backend test suites.',
        primaryLanguage: 'Kotlin',
        languages: { Kotlin: 68_000, Java: 18_000 },
        dependencies: ['gradle', 'junit'],
        topics: ['testing', 'kotlin', 'jvm'],
        stars: 19,
        forks: 4,
        commitCount: 58,
        year: 2025,
        sourceFiles: 28,
        depth: 3,
        ci: true,
        tests: true,
        docker: false,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 10,
      externalPrsMerged: 8,
      prReviewsGiven: 16,
      externalIssuesOpened: 7,
      uniqueCollaborators: 8,
      orgMemberships: 1,
      externalReposContributedTo: ['spring-projects/spring-boot'],
      ownedReposWithExternalContributors: 1,
    },
  },

  'taha-uet': {
    displayName: 'Taha Javed',
    bio: 'Computer Engineering @ UET Lahore · C++ robotics middleware, ROS2 simulation nodes, and Python control scripts.',
    location: 'Lahore, Pakistan',
    company: 'UET Lahore',
    universityName: 'UET — University of Engineering & Technology',
    followers: 47,
    following: 30,
    orgs: ['uet-robotics'],
    peakHours: [15, 16, 17, 19, 20, 21],
    weekendBias: 0.38,
    bursty: false,
    repos: [
      {
        name: 'rover-slam-nav',
        description: 'Real-time LiDAR SLAM localization stack in C++ and Python with WebGL telemetry dashboard.',
        primaryLanguage: 'C++',
        languages: { 'C++': 148_000, Python: 52_000, TypeScript: 24_000 },
        dependencies: ['cmake', 'numpy', 'react', 'three'],
        topics: ['robotics', 'slam', 'cpp', 'telemetry'],
        stars: 35,
        forks: 9,
        commitCount: 104,
        year: 2026,
        sourceFiles: 56,
        depth: 4,
        ci: true,
        tests: true,
        docker: true,
        releases: false,
        license: 'MIT',
        readmeQuality: 'good',
      },
    ],
    collab: {
      externalPrsOpened: 9,
      externalPrsMerged: 7,
      prReviewsGiven: 13,
      externalIssuesOpened: 6,
      uniqueCollaborators: 7,
      orgMemberships: 1,
      externalReposContributedTo: ['ros2/rclcpp'],
      ownedReposWithExternalContributors: 1,
    },
  },
};

const BLUEPRINT_KEYS = Object.keys(BLUEPRINTS);

function buildRawGenomeFromBlueprint(
  handle: string,
  bp: ArchetypeBlueprint,
  isExactKnown: boolean,
): { raw: RawGenome; heatmap52w: HeatmapDatum[] } {
  const rand = makeSeededRng(handle.toLowerCase());
  const now = new Date('2026-12-12T12:00:00+05:00');
  const displayName = isExactKnown ? bp.displayName : handle;

  // Build RawRepos
  const repos: RawRepo[] = bp.repos.map((r, idx) => ({
    name: r.name,
    fullName: `${handle}/${r.name}`,
    description: r.description,
    isFork: false,
    stars: isExactKnown ? r.stars : Math.max(2, Math.round((r.stars % 120) * (0.4 + rand()))),
    forks: isExactKnown ? r.forks : Math.max(0, Math.round((r.forks % 28) * (0.3 + rand()))),
    watchers: Math.max(1, Math.round(r.stars * 0.15)),
    diskUsageKb: r.sourceFiles * 48 + idx * 180,
    createdAt: `${r.year}-0${(idx % 8) + 1}-14T10:00:00Z`,
    pushedAt: `${Math.min(2026, r.year + (idx === 0 ? 0 : 1))}-11-28T16:30:00Z`,
    primaryLanguage: r.primaryLanguage,
    languages: r.languages,
    topics: r.topics,
    license: r.license,
    commitCount: r.commitCount,
    activeSpanWeeks: Math.max(6, Math.round(r.commitCount / 3.5)),
    treeStats: {
      sourceFileCount: r.sourceFiles,
      totalFileCount: Math.round(r.sourceFiles * 1.45),
      maxFolderDepth: r.depth,
      avgFolderDepth: Number((r.depth * 0.62).toFixed(1)),
      hasCi: r.ci,
      hasTests: r.tests,
      hasDocker: r.docker,
      hasReleases: r.releases,
    },
    dependencies: r.dependencies,
    readmeContent: README_SNIPPETS[r.readmeQuality],
  }));

  // Build 52-week contribution heatmap + local-timezone commits for real 7x24 circadian analysis!
  const heatmap52w: HeatmapDatum[] = [];
  const commits: RawCommit[] = [];
  const yearlyBuckets = new Map<number, RawContributionDay[]>();

  const totalDays = 365;
  for (let d = totalDays - 1; d >= 0; d--) {
    const dayDate = new Date(now.getTime() - d * 86_400_000);
    const yyyy = dayDate.getUTCFullYear();
    const mm = String(dayDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dayDate.getUTCDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const weekday = dayDate.getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;

    // Generate realistic streak & activity rhythm
    const activityRoll = rand();
    const activeProb = isWeekend
      ? bp.weekendBias + 0.28
      : bp.bursty
        ? 0.42
        : 0.68;

    let count = 0;
    if (activityRoll < activeProb) {
      const surge = bp.bursty && rand() > 0.86 ? 9 : 1;
      count = Math.max(1, Math.round((1 + rand() * 5.2) * surge));
    }
    // Keep a realistic recent 14-day active streak for showcase richness
    if (d < 14 && count === 0 && rand() > 0.2) {
      count = 2 + Math.floor(rand() * 4);
    }

    heatmap52w.push({ date: dateStr, value: count });
    const list = yearlyBuckets.get(yyyy) ?? [];
    list.push({ date: dateStr, count });
    yearlyBuckets.set(yyyy, list);

    // Emit realistic local-timezone RawCommit records (up to 3 per active day)
    const sampleCommits = Math.min(count, 3);
    for (let c = 0; c < sampleCommits; c++) {
      const chosenHour =
        rand() < 0.76
          ? bp.peakHours[Math.floor(rand() * bp.peakHours.length)]
          : Math.floor(rand() * 24);
      const minute = Math.floor(rand() * 60);
      const hh = String(chosenHour).padStart(2, '0');
      const min = String(minute).padStart(2, '0');
      const repoPick = repos[Math.floor(rand() * repos.length)]?.name ?? 'core';
      commits.push({
        repo: repoPick,
        authoredDate: `${dateStr}T${hh}:${min}:12+05:00`,
        localHour: chosenHour,
        weekday,
        date: dateStr,
        additions: 15 + Math.floor(rand() * 140),
        deletions: 4 + Math.floor(rand() * 55),
      });
    }
  }

  // Multi-year yearly activity (2023..2026) for Evolution Timeline
  const years = [2023, 2024, 2025, 2026];
  const yearly: RawYearActivity[] = years.map((year, idx) => {
    const cal = yearlyBuckets.get(year) ?? [];
    const calTotal = cal.reduce((sum, x) => sum + x.count, 0);
    const totalContributions =
      calTotal > 0 ? calTotal : Math.round(180 + idx * 145 + rand() * 160);
    return {
      year,
      totalContributions,
      commitContributions: Math.round(totalContributions * 0.78),
      prContributions: Math.round(totalContributions * 0.1),
      reviewContributions: Math.round(totalContributions * 0.07),
      issueContributions: Math.round(totalContributions * 0.05),
      calendar: cal,
    };
  });

  const raw: RawGenome = {
    profile: {
      githubId: Math.floor(100_000 + rand() * 8_000_000),
      login: handle,
      name: displayName,
      avatarUrl: '',
      bio: isExactKnown
        ? bp.bio
        : `Developer exploring ${repos[0]?.primaryLanguage ?? 'TypeScript'} & ${
            repos[1]?.primaryLanguage ?? 'Python'
          } systems.`,
      company: isExactKnown ? bp.company : 'University of Mianwali',
      location: isExactKnown ? bp.location : 'Pakistan',
      followers: isExactKnown ? bp.followers : Math.round(18 + rand() * 140),
      following: isExactKnown ? bp.following : Math.round(12 + rand() * 65),
      createdAt: '2022-09-10T08:00:00Z',
      orgs: bp.orgs,
    },
    repos,
    commits,
    yearly,
    collab: bp.collab,
    meta: {
      sampled: false,
      fetchedAt: now.toISOString(),
      apiCost: 4,
      version: 1,
    },
  };

  return { raw, heatmap52w };
}

// Bounded cache (max 24 profiles) so switching routes is instant with zero memory growth
const PROFILE_CACHE = new Map<string, FullDeveloperBundle>();

export function getFullPreviewProfile(rawHandle: string): FullDeveloperBundle {
  const cleaned = rawHandle.trim().replace(/^@+/, '') || 'asbahkhan67-ctrl';
  const cacheKey = cleaned.toLowerCase();
  const cached = PROFILE_CACHE.get(cacheKey);
  if (cached) return cached;

  const exact = BLUEPRINTS[cacheKey];
  let bp: ArchetypeBlueprint;
  if (exact) {
    bp = exact;
  } else {
    const rng = makeSeededRng(cacheKey);
    const chosenKey = BLUEPRINT_KEYS[Math.floor(rng() * BLUEPRINT_KEYS.length)] ?? 'asbahkhan67-ctrl';
    bp = BLUEPRINTS[chosenKey];
  }

  const { raw, heatmap52w } = buildRawGenomeFromBlueprint(cleaned, bp, Boolean(exact));
  const profile = scoreRawGenome(raw);
  const dna = encodeDnaRenderData(profile);

  const bundle: FullDeveloperBundle = {
    username: cleaned,
    profile,
    dna,
    heatmap52w,
    universityAvgGenes: UNIVERSITY_BENCHMARK_GENES,
    universityName: exact ? bp.universityName : 'University of Mianwali',
    source: 'preview',
  };

  if (PROFILE_CACHE.size >= 48) {
    const firstKey = PROFILE_CACHE.keys().next().value;
    if (firstKey) PROFILE_CACHE.delete(firstKey);
  }
  PROFILE_CACHE.set(cacheKey, bundle);
  return bundle;
}
