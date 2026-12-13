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
}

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
  };

  if (PROFILE_CACHE.size >= 24) {
    const firstKey = PROFILE_CACHE.keys().next().value;
    if (firstKey) PROFILE_CACHE.delete(firstKey);
  }
  PROFILE_CACHE.set(cacheKey, bundle);
  return bundle;
}
