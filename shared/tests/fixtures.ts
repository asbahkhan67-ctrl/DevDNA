import type { RawCommit, RawContributionDay, RawGenome, RawRepo } from '../src/types/genome.js';

const BASE_FETCHED_AT = '2026-11-28T10:00:00Z';

function makeCommits(
  count: number,
  options: {
    repo?: string;
    hours: number[];
    weekdays?: number[];
    tzOffset?: string;
    startDate?: string;
    stepDays?: number;
  },
): RawCommit[] {
  const tz = options.tzOffset ?? '+05:00';
  const start = new Date(`${options.startDate ?? '2026-01-05'}T00:00:00Z`);
  const commits: RawCommit[] = [];

  for (let i = 0; i < count; i++) {
    const d = new Date(start.getTime() + i * (options.stepDays ?? 2) * 86400000);
    if (options.weekdays && options.weekdays.length > 0) {
      const targetWd = options.weekdays[i % options.weekdays.length];
      const delta = (targetWd - d.getUTCDay() + 7) % 7;
      d.setUTCDate(d.getUTCDate() + delta);
    }
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(options.hours[i % options.hours.length]).padStart(2, '0');
    commits.push({
      repo: options.repo ?? 'main-repo',
      authoredDate: `${yyyy}-${mm}-${dd}T${hh}:25:00${tz}`,
    });
  }
  return commits;
}

function makeStreakCalendar(daysCount: number, activeEvery = 1, commitsPerDay = 3): RawContributionDay[] {
  const start = new Date('2026-01-01T00:00:00Z');
  const days: RawContributionDay[] = [];
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const date = d.toISOString().slice(0, 10);
    days.push({ date, count: i % activeEvery === 0 ? commitsPerDay : 0 });
  }
  return days;
}

function makeRichReadme(title: string): string {
  return `# ${title}

![Build](https://img.shields.io/badge/build-passing-brightgreen)

## Overview
A comprehensive full-stack production architecture engineered for real-time developer analytics and interactive 3D visualizations with high test coverage and deterministic scoring.

## Architecture
Clean monorepo workspace separation with zero-IO pure domain packages, GraphQL ingestion pipelines, and custom GLSL postprocessing shaders.

## Quick Start & Installation
\`\`\`bash
npm install
npm run dev
\`\`\`

## Usage
\`\`\`ts
import { scoreRawGenome } from '@devdna/shared';
const profile = scoreRawGenome(rawGenome);
\`\`\`

![Demo Screenshot](./docs/demo.png)
Read more at https://github.com/example/${title}.
`;
}

export const EMPTY_PROFILE_FIXTURE: RawGenome = {
  profile: {
    githubId: 1001,
    login: 'fresh-account',
    name: 'New Developer',
    avatarUrl: 'https://avatars.githubusercontent.com/u/1001',
    bio: null,
    company: null,
    location: null,
    followers: 0,
    following: 0,
    createdAt: '2026-10-01T00:00:00Z',
    orgs: [],
  },
  repos: [],
  commits: [],
  yearly: [],
  collab: {
    externalPrsOpened: 0,
    externalPrsMerged: 0,
    prReviewsGiven: 0,
    externalIssuesOpened: 0,
    uniqueCollaborators: 0,
    orgMemberships: 0,
    externalReposContributedTo: [],
    ownedReposWithExternalContributors: 0,
  },
  meta: { sampled: false, fetchedAt: BASE_FETCHED_AT, apiCost: 1, version: 1 },
};

export const FORK_ONLY_FIXTURE: RawGenome = {
  ...EMPTY_PROFILE_FIXTURE,
  profile: { ...EMPTY_PROFILE_FIXTURE.profile, githubId: 1002, login: 'fork-collector' },
  repos: Array.from({ length: 5 }, (_, i) => ({
    name: `forked-lib-${i}`,
    fullName: `fork-collector/forked-lib-${i}`,
    description: 'Forked project',
    isFork: true,
    stars: 0,
    forks: 0,
    watchers: 0,
    diskUsageKb: 4000,
    createdAt: '2025-05-01T00:00:00Z',
    pushedAt: '2025-05-01T00:00:00Z',
    primaryLanguage: 'TypeScript',
    languages: { TypeScript: 90000 },
    topics: ['react'],
    license: 'MIT',
    commitCount: 120,
    activeSpanWeeks: 20,
    dependencies: ['react', 'next'],
    readmeContent: makeRichReadme(`forked-lib-${i}`),
  })),
};

export const NIGHT_OWL_ARCHITECT_FIXTURE: RawGenome = {
  profile: {
    githubId: 2001,
    login: 'asbah-umw',
    name: 'Muhammad Asbah Khan',
    avatarUrl: 'https://avatars.githubusercontent.com/u/2001',
    bio: 'BS-CS @ University of Mianwali | 3D Web & Full-Stack',
    company: 'University of Mianwali',
    location: 'Mianwali, Pakistan',
    followers: 85,
    following: 42,
    createdAt: '2023-02-10T00:00:00Z',
    orgs: ['umw-cs-labs'],
  },
  repos: [
    {
      name: 'devdna-3d',
      fullName: 'asbah-umw/devdna-3d',
      description: 'Interactive 3D developer genome sequencer',
      isFork: false,
      stars: 64,
      forks: 12,
      watchers: 64,
      diskUsageKb: 2400,
      createdAt: '2026-02-01T00:00:00Z',
      pushedAt: '2026-11-25T00:00:00Z',
      primaryLanguage: 'TypeScript',
      languages: { TypeScript: 185000, GLSL: 32000, CSS: 18000 },
      topics: ['threejs', 'webgl', 'react', 'mongodb'],
      license: 'MIT',
      commitCount: 195,
      activeSpanWeeks: 30,
      treeStats: {
        sourceFileCount: 145,
        totalFileCount: 180,
        maxFolderDepth: 5,
        avgFolderDepth: 3.4,
        hasCi: true,
        hasTests: true,
        hasDocker: true,
        hasReleases: true,
      },
      dependencies: ['react', 'vite', 'three', 'gsap', 'express', 'mongoose', 'tailwindcss', 'vitest', 'zod'],
      readmeContent: makeRichReadme('DevDNA'),
    },
    {
      name: 'ai-study-copilot',
      fullName: 'asbah-umw/ai-study-copilot',
      description: 'FastAPI + PyTorch semantic study assistant',
      isFork: false,
      stars: 28,
      forks: 5,
      watchers: 28,
      diskUsageKb: 1100,
      createdAt: '2025-03-15T00:00:00Z',
      pushedAt: '2026-06-10T00:00:00Z',
      primaryLanguage: 'Python',
      languages: { Python: 94000, TypeScript: 24000 },
      topics: ['fastapi', 'pytorch', 'rag'],
      license: 'MIT',
      commitCount: 110,
      activeSpanWeeks: 18,
      treeStats: {
        sourceFileCount: 68,
        totalFileCount: 82,
        maxFolderDepth: 4,
        avgFolderDepth: 2.8,
        hasCi: true,
        hasTests: true,
        hasDocker: false,
        hasReleases: false,
      },
      dependencies: ['fastapi', 'torch', 'transformers', 'redis', 'pydantic'],
      readmeContent: makeRichReadme('AI Study Copilot'),
    },
    {
      name: 'dsa-lab-cpp',
      fullName: 'asbah-umw/dsa-lab-cpp',
      description: 'University C++ data structures assignments',
      isFork: false,
      stars: 4,
      forks: 1,
      watchers: 4,
      diskUsageKb: 220,
      createdAt: '2024-02-10T00:00:00Z',
      pushedAt: '2024-06-20T00:00:00Z',
      primaryLanguage: 'C++',
      languages: { 'C++': 45000 },
      topics: ['algorithms'],
      license: null,
      commitCount: 34,
      activeSpanWeeks: 12,
      treeStats: {
        sourceFileCount: 24,
        totalFileCount: 28,
        maxFolderDepth: 2,
        avgFolderDepth: 1.5,
        hasCi: false,
        hasTests: false,
        hasDocker: false,
        hasReleases: false,
      },
      dependencies: [],
      readmeContent: '# DSA Labs\nPractice files.',
    },
  ],
  commits: makeCommits(90, {
    repo: 'devdna-3d',
    hours: [23, 0, 1, 2, 1, 0, 3],
    tzOffset: '+05:00',
    startDate: '2026-02-01',
    stepDays: 2,
  }),
  yearly: [
    {
      year: 2024,
      totalContributions: 180,
      commitContributions: 170,
      prContributions: 6,
      reviewContributions: 2,
      issueContributions: 2,
      calendar: makeStreakCalendar(120, 3, 2),
    },
    {
      year: 2025,
      totalContributions: 390,
      commitContributions: 340,
      prContributions: 28,
      reviewContributions: 12,
      issueContributions: 10,
      calendar: makeStreakCalendar(220, 2, 3),
    },
    {
      year: 2026,
      totalContributions: 540,
      commitContributions: 470,
      prContributions: 40,
      reviewContributions: 18,
      issueContributions: 12,
      calendar: makeStreakCalendar(260, 2, 4),
    },
  ],
  collab: {
    externalPrsOpened: 8,
    externalPrsMerged: 6,
    prReviewsGiven: 14,
    externalIssuesOpened: 9,
    uniqueCollaborators: 7,
    orgMemberships: 1,
    externalReposContributedTo: ['vitejs/vite', 'pmndrs/drei'],
    ownedReposWithExternalContributors: 1,
  },
  meta: { sampled: false, fetchedAt: BASE_FETCHED_AT, apiCost: 14, version: 1 },
};

export const EARLY_BIRD_MAINTAINER_FIXTURE: RawGenome = {
  profile: {
    githubId: 2002,
    login: 'elena-oss',
    name: 'Elena Vance',
    avatarUrl: 'https://avatars.githubusercontent.com/u/2002',
    bio: 'Open-source infrastructure maintainer',
    company: 'Open Foundation',
    location: 'Berlin',
    followers: 620,
    following: 90,
    createdAt: '2019-06-01T00:00:00Z',
    orgs: ['cncf-labs', 'rust-tools', 'go-cloud'],
  },
  repos: [
    {
      name: 'hyper-mesh',
      fullName: 'elena-oss/hyper-mesh',
      description: 'High-throughput Rust service mesh proxy',
      isFork: false,
      stars: 840,
      forks: 145,
      watchers: 840,
      diskUsageKb: 5200,
      createdAt: '2024-01-15T00:00:00Z',
      pushedAt: '2026-11-26T00:00:00Z',
      primaryLanguage: 'Rust',
      languages: { Rust: 320000, Go: 90000 },
      topics: ['rust', 'kubernetes', 'grpc', 'tokio'],
      license: 'Apache-2.0',
      commitCount: 540,
      activeSpanWeeks: 95,
      treeStats: {
        sourceFileCount: 380,
        totalFileCount: 440,
        maxFolderDepth: 6,
        avgFolderDepth: 4.1,
        hasCi: true,
        hasTests: true,
        hasDocker: true,
        hasReleases: true,
      },
      dependencies: ['tokio', 'axum', 'grpc', 'docker', 'kubernetes', 'prometheus'],
      readmeContent: makeRichReadme('HyperMesh'),
    },
    {
      name: 'cloud-cli',
      fullName: 'elena-oss/cloud-cli',
      description: 'Zero-config Go deployment runner',
      isFork: false,
      stars: 290,
      forks: 48,
      watchers: 290,
      diskUsageKb: 1800,
      createdAt: '2022-04-10T00:00:00Z',
      pushedAt: '2026-10-12T00:00:00Z',
      primaryLanguage: 'Go',
      languages: { Go: 165000, Shell: 14000 },
      topics: ['golang', 'cli', 'devops'],
      license: 'MIT',
      commitCount: 280,
      activeSpanWeeks: 80,
      treeStats: {
        sourceFileCount: 160,
        totalFileCount: 190,
        maxFolderDepth: 5,
        avgFolderDepth: 3.2,
        hasCi: true,
        hasTests: true,
        hasDocker: true,
        hasReleases: true,
      },
      dependencies: ['github.com/gin-gonic/gin', 'docker', 'terraform'],
      readmeContent: makeRichReadme('Cloud CLI'),
    },
  ],
  commits: makeCommits(80, {
    repo: 'hyper-mesh',
    hours: [5, 6, 7, 8, 6, 7],
    tzOffset: '+01:00',
    startDate: '2026-01-10',
    stepDays: 2,
  }),
  yearly: [
    {
      year: 2024,
      totalContributions: 620,
      commitContributions: 480,
      prContributions: 70,
      reviewContributions: 50,
      issueContributions: 20,
      calendar: makeStreakCalendar(300, 1, 2),
    },
    {
      year: 2025,
      totalContributions: 740,
      commitContributions: 550,
      prContributions: 95,
      reviewContributions: 75,
      issueContributions: 20,
      calendar: makeStreakCalendar(320, 1, 2),
    },
    {
      year: 2026,
      totalContributions: 680,
      commitContributions: 500,
      prContributions: 90,
      reviewContributions: 70,
      issueContributions: 20,
      calendar: makeStreakCalendar(310, 1, 2),
    },
  ],
  collab: {
    externalPrsOpened: 45,
    externalPrsMerged: 38,
    prReviewsGiven: 92,
    externalIssuesOpened: 28,
    uniqueCollaborators: 24,
    orgMemberships: 3,
    externalReposContributedTo: ['tokio-rs/tokio', 'kubernetes/kubernetes', 'golang/go'],
    ownedReposWithExternalContributors: 4,
  },
  meta: { sampled: false, fetchedAt: BASE_FETCHED_AT, apiCost: 22, version: 1 },
};

export const SINGLE_LANG_STUDENT_WITH_HOMEWORK_FIXTURE: RawGenome = {
  profile: {
    githubId: 3001,
    login: 'cs-student-101',
    name: 'Bilal Student',
    avatarUrl: 'https://avatars.githubusercontent.com/u/3001',
    bio: 'CS Student',
    company: null,
    location: 'Pakistan',
    followers: 5,
    following: 10,
    createdAt: '2025-01-01T00:00:00Z',
    orgs: [],
  },
  repos: [
    // 1 strong flagship project
    {
      name: 'smart-campus-portal',
      fullName: 'cs-student-101/smart-campus-portal',
      description: 'Full-stack portal',
      isFork: false,
      stars: 12,
      forks: 2,
      watchers: 12,
      diskUsageKb: 1400,
      createdAt: '2026-01-15T00:00:00Z',
      pushedAt: '2026-11-10T00:00:00Z',
      primaryLanguage: 'JavaScript',
      languages: { JavaScript: 120000, HTML: 25000, CSS: 22000 },
      topics: ['react', 'express'],
      license: 'MIT',
      commitCount: 95,
      activeSpanWeeks: 16,
      treeStats: {
        sourceFileCount: 75,
        totalFileCount: 90,
        maxFolderDepth: 4,
        avgFolderDepth: 2.5,
        hasCi: false,
        hasTests: false,
        hasDocker: false,
        hasReleases: false,
      },
      dependencies: ['react', 'express', 'mongoose', 'tailwindcss'],
      readmeContent: '# Campus Portal\nWIP project.',
    },
    // 10 tiny homework practice repos (must NOT drag down flagship PCI!)
    ...Array.from({ length: 10 }, (_, i): RawRepo => ({
      name: `assignment-${i + 1}`,
      fullName: `cs-student-101/assignment-${i + 1}`,
      description: null,
      isFork: false,
      stars: 0,
      forks: 0,
      watchers: 0,
      diskUsageKb: 12,
      createdAt: '2025-09-01T00:00:00Z',
      pushedAt: '2025-09-02T00:00:00Z',
      primaryLanguage: 'JavaScript',
      languages: { JavaScript: 2500 },
      topics: [],
      license: null,
      commitCount: 2,
      activeSpanWeeks: 1,
      treeStats: {
        sourceFileCount: 2,
        totalFileCount: 3,
        maxFolderDepth: 1,
        avgFolderDepth: 1,
        hasCi: false,
        hasTests: false,
        hasDocker: false,
        hasReleases: false,
      },
      dependencies: [],
      readmeContent: null,
    })),
  ],
  commits: makeCommits(40, {
    repo: 'smart-campus-portal',
    hours: [15, 16, 17, 19, 20],
    weekdays: [0, 6], // Weekend Warrior!
    tzOffset: '+05:00',
    startDate: '2026-02-01',
    stepDays: 4,
  }),
  yearly: [
    {
      year: 2026,
      totalContributions: 65,
      commitContributions: 65,
      prContributions: 0,
      reviewContributions: 0,
      issueContributions: 0,
      calendar: makeStreakCalendar(120, 6, 3),
    },
  ],
  collab: {
    externalPrsOpened: 0,
    externalPrsMerged: 0,
    prReviewsGiven: 0,
    externalIssuesOpened: 0,
    uniqueCollaborators: 0,
    orgMemberships: 0,
    externalReposContributedTo: [],
    ownedReposWithExternalContributors: 0,
  },
  meta: { sampled: false, fetchedAt: BASE_FETCHED_AT, apiCost: 8, version: 1 },
};

export const DEADLINE_SPRINTER_FIXTURE: RawGenome = {
  ...SINGLE_LANG_STUDENT_WITH_HOMEWORK_FIXTURE,
  profile: { ...SINGLE_LANG_STUDENT_WITH_HOMEWORK_FIXTURE.profile, githubId: 3002, login: 'exam-sprinter' },
  commits: makeCommits(45, {
    repo: 'smart-campus-portal',
    hours: [14, 15, 16, 17, 18, 19, 20],
    tzOffset: '+05:00',
    startDate: '2026-05-01',
    stepDays: 0,
  }),
  yearly: [
    {
      year: 2026,
      totalContributions: 120,
      commitContributions: 120,
      prContributions: 0,
      reviewContributions: 0,
      issueContributions: 0,
      // 180 days tracked, 176 zeros and 4 massive deadline sprint days!
      calendar: Array.from({ length: 180 }, (_, i) => {
        const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
        const isBurst = i === 30 || i === 31 || i === 120 || i === 121;
        return { date: d, count: isBurst ? 30 : 0 };
      }),
    },
  ],
};

export const NINE_TO_FIVE_FIXTURE: RawGenome = {
  ...NIGHT_OWL_ARCHITECT_FIXTURE,
  profile: { ...NIGHT_OWL_ARCHITECT_FIXTURE.profile, githubId: 3003, login: 'corp-engineer' },
  commits: makeCommits(60, {
    repo: 'devdna-3d',
    hours: [10, 11, 13, 14, 15, 16],
    weekdays: [1, 2, 3, 4, 5],
    tzOffset: '-05:00',
    startDate: '2026-02-02',
    stepDays: 1,
  }),
  yearly: [
    {
      year: 2026,
      totalContributions: 160,
      commitContributions: 160,
      prContributions: 10,
      reviewContributions: 5,
      issueContributions: 2,
      calendar: makeStreakCalendar(180, 4, 2),
    },
  ],
};

export const STREAK_MACHINE_FIXTURE: RawGenome = {
  ...NIGHT_OWL_ARCHITECT_FIXTURE,
  profile: { ...NIGHT_OWL_ARCHITECT_FIXTURE.profile, githubId: 3004, login: 'streak-legend' },
  commits: makeCommits(60, {
    repo: 'devdna-3d',
    hours: [11, 14, 17, 19, 20, 21],
    tzOffset: '+05:00',
    startDate: '2026-02-01',
    stepDays: 1,
  }),
  yearly: [
    {
      year: 2026,
      totalContributions: 240,
      commitContributions: 240,
      prContributions: 15,
      reviewContributions: 10,
      issueContributions: 5,
      calendar: makeStreakCalendar(60, 1, 4), // 60-day consecutive streak!
    },
  ],
};
