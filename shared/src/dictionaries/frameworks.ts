/**
 * Curated major frameworks, libraries, databases, AI engines, and infrastructure tools.
 * Normalizes raw dependency package names (npm, PyPI, Cargo, Go, Maven, Pub) to clean display labels.
 */
export const CURATED_FRAMEWORKS: Record<string, string> = {
  // Frontend & Web
  react: 'React',
  'react-dom': 'React',
  next: 'Next.js',
  vite: 'Vite',
  vue: 'Vue',
  nuxt: 'Nuxt',
  svelte: 'Svelte',
  '@sveltejs/kit': 'SvelteKit',
  '@angular/core': 'Angular',
  astro: 'Astro',
  solid: 'SolidJS',
  'solid-js': 'SolidJS',
  tailwindcss: 'Tailwind CSS',
  'framer-motion': 'Motion',
  motion: 'Motion',
  gsap: 'GSAP',
  three: 'Three.js',
  '@react-three/fiber': 'React Three Fiber',
  d3: 'D3.js',
  recharts: 'Recharts',
  '@tanstack/react-query': 'TanStack Query',
  zustand: 'Zustand',
  redux: 'Redux',
  '@reduxjs/toolkit': 'Redux Toolkit',
  webpack: 'Webpack',
  esbuild: 'esbuild',
  vitest: 'Vitest',
  jest: 'Jest',
  playwright: 'Playwright',
  cypress: 'Cypress',
  storybook: 'Storybook',
  electron: 'Electron',
  '@tauri-apps/api': 'Tauri',

  // Backend & APIs
  express: 'Express',
  fastify: 'Fastify',
  '@nestjs/core': 'NestJS',
  hono: 'Hono',
  koa: 'Koa',
  graphql: 'GraphQL',
  '@apollo/server': 'Apollo GraphQL',
  trpc: 'tRPC',
  '@trpc/server': 'tRPC',
  'socket.io': 'Socket.IO',
  zod: 'Zod',
  django: 'Django',
  flask: 'Flask',
  fastapi: 'FastAPI',
  starlette: 'Starlette',
  celery: 'Celery',
  sqlalchemy: 'SQLAlchemy',
  'spring-boot': 'Spring Boot',
  'org.springframework.boot': 'Spring Boot',
  laravel: 'Laravel',
  rails: 'Ruby on Rails',
  'github.com/gin-gonic/gin': 'Gin',
  'github.com/gofiber/fiber': 'Fiber',
  'github.com/labstack/echo': 'Echo',
  actix: 'Actix',
  'actix-web': 'Actix Web',
  axum: 'Axum',
  tokio: 'Tokio',
  rocket: 'Rocket',
  grpc: 'gRPC',

  // Databases & ORMs
  mongoose: 'MongoDB',
  mongodb: 'MongoDB',
  pymongo: 'MongoDB',
  prisma: 'Prisma',
  '@prisma/client': 'Prisma',
  'drizzle-orm': 'Drizzle ORM',
  typeorm: 'TypeORM',
  sequelize: 'Sequelize',
  pg: 'PostgreSQL',
  psycopg2: 'PostgreSQL',
  redis: 'Redis',
  ioredis: 'Redis',
  bullmq: 'BullMQ',
  '@supabase/supabase-js': 'Supabase',
  firebase: 'Firebase',
  'firebase-admin': 'Firebase',
  sqlite3: 'SQLite',
  'better-sqlite3': 'SQLite',
  qdrant: 'Qdrant',
  pinecone: 'Pinecone',

  // AI / ML / Data Science
  torch: 'PyTorch',
  pytorch: 'PyTorch',
  tensorflow: 'TensorFlow',
  keras: 'Keras',
  'scikit-learn': 'scikit-learn',
  sklearn: 'scikit-learn',
  numpy: 'NumPy',
  pandas: 'Pandas',
  scipy: 'SciPy',
  matplotlib: 'Matplotlib',
  transformers: 'HuggingFace',
  diffusers: 'Diffusers',
  langchain: 'LangChain',
  'langchain-core': 'LangChain',
  openai: 'OpenAI SDK',
  '@google/genai': 'Gemini API',
  'google-genai': 'Gemini API',
  '@anthropic-ai/sdk': 'Anthropic SDK',
  opencv: 'OpenCV',
  'opencv-python': 'OpenCV',
  onnxruntime: 'ONNX Runtime',
  xgboost: 'XGBoost',
  lightgbm: 'LightGBM',
  streamlit: 'Streamlit',
  gradio: 'Gradio',
  vllm: 'vLLM',

  // Mobile
  'react-native': 'React Native',
  expo: 'Expo',
  flutter: 'Flutter',
  riverpod: 'Riverpod',
  bloc: 'BLoC',
  capacitor: 'Capacitor',

  // DevOps / Cloud / Infra
  docker: 'Docker',
  kubernetes: 'Kubernetes',
  terraform: 'Terraform',
  ansible: 'Ansible',
  aws: 'AWS',
  '@aws-sdk/client-s3': 'AWS SDK',
  boto3: 'AWS Boto3',
  cloudflare: 'Cloudflare',
  wrangler: 'Cloudflare Workers',
  vercel: 'Vercel',
  prometheus: 'Prometheus',
  sentry: 'Sentry',
  '@sentry/node': 'Sentry',
  '@sentry/react': 'Sentry',
  stripe: 'Stripe',
  ethers: 'Ethers.js',
  wagmi: 'Wagmi',
};

/**
 * Curated tech adjacency graph used by the Improvement Plan Engine to suggest high-leverage next skills.
 */
export const TECH_ADJACENCY: Record<string, string[]> = {
  React: ['TypeScript', 'Next.js', 'Three.js', 'TanStack Query', 'Playwright'],
  JavaScript: ['TypeScript', 'Node.js', 'Vitest', 'Docker'],
  TypeScript: ['Zod', 'GraphQL', 'Three.js', 'Rust', 'Playwright'],
  Express: ['GraphQL', 'Redis', 'Docker', 'Vitest', 'Fastify'],
  MongoDB: ['PostgreSQL', 'Redis', 'Prisma', 'Docker'],
  Python: ['FastAPI', 'PyTorch', 'Docker', 'PostgreSQL', 'Rust'],
  Django: ['FastAPI', 'Celery', 'Redis', 'Docker'],
  PyTorch: ['ONNX Runtime', 'FastAPI', 'CUDA', 'HuggingFace'],
  'C++': ['Rust', 'CMake', 'WebAssembly', 'GLSL'],
  Java: ['Spring Boot', 'Kotlin', 'Docker', 'PostgreSQL'],
  Flutter: ['Dart', 'Firebase', 'GraphQL', 'Riverpod'],
  Go: ['gRPC', 'Docker', 'Kubernetes', 'PostgreSQL'],
  Rust: ['Tokio', 'WebAssembly', 'Axum', 'Docker'],
  'Three.js': ['GLSL', 'GSAP', 'WebGPU', 'React Three Fiber'],
};

/**
 * Normalizes a raw dependency token or repo topic into a canonical framework name if recognized.
 */
export function normalizeFrameworkToken(rawToken: string): {
  canonical: string;
  isMajor: boolean;
} {
  const cleaned = rawToken.trim().toLowerCase().replace(/^["']|["']$/g, '');
  if (CURATED_FRAMEWORKS[cleaned]) {
    return { canonical: CURATED_FRAMEWORKS[cleaned], isMajor: true };
  }
  // Check substring matches for scoped Go/Java/Python packages
  for (const [key, label] of Object.entries(CURATED_FRAMEWORKS)) {
    if (cleaned === key || cleaned.endsWith(`/${key}`) || cleaned.startsWith(`${key}@`)) {
      return { canonical: label, isMajor: true };
    }
  }
  return { canonical: cleaned, isMajor: false };
}

/**
 * Pure manifest parsers so Phase 3 can pass raw file contents directly into dependency extraction.
 */
export function parseManifestDependencies(filename: string, content: string): string[] {
  const lower = filename.toLowerCase();
  const deps = new Set<string>();

  if (lower.endsWith('package.json')) {
    try {
      const parsed = JSON.parse(content) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      Object.keys(parsed.dependencies ?? {}).forEach((k) => deps.add(k));
      Object.keys(parsed.devDependencies ?? {}).forEach((k) => deps.add(k));
    } catch {
      return [];
    }
  } else if (lower.endsWith('requirements.txt')) {
    for (const line of content.split(/\r?\n/)) {
      const stripped = line.split('#')[0].trim();
      if (!stripped || stripped.startsWith('-')) continue;
      const pkg = stripped.split(/[=<>!~;[\s]/)[0]?.trim();
      if (pkg) deps.add(pkg);
    }
  } else if (lower.endsWith('pyproject.toml')) {
    const matches = content.matchAll(/["']([a-zA-Z0-9_.-]+)(?:[=<>!~[\s][^"']*)?["']/g);
    for (const m of matches) {
      if (m[1]) deps.add(m[1]);
    }
  } else if (lower.endsWith('cargo.toml')) {
    const inDeps = content.split(/\[(?:dev-)?dependencies\]/i).slice(1);
    for (const section of inDeps) {
      const block = section.split(/\n\[/)[0] ?? '';
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(/^\s*([a-zA-Z0-9_-]+)\s*=/);
        if (m?.[1]) deps.add(m[1]);
      }
    }
  } else if (lower.endsWith('go.mod')) {
    for (const line of content.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:require\s+)?([a-zA-Z0-9.-]+\/[a-zA-Z0-9._/-]+)\s+v/);
      if (m?.[1]) deps.add(m[1]);
    }
  } else if (lower.endsWith('pubspec.yaml')) {
    const inDeps = content.split(/(?:^|\r?\n)dependencies:\s*\r?\n/i).slice(1);
    for (const section of inDeps) {
      for (const line of section.split(/\r?\n/)) {
        if (/^\S/.test(line)) break;
        const m = line.match(/^\s{2}([a-zA-Z0-9_-]+)\s*:/);
        if (m?.[1] && m[1] !== 'sdk') deps.add(m[1]);
      }
    }
  } else if (lower.endsWith('pom.xml')) {
    const matches = content.matchAll(/<artifactId>([^<]+)<\/artifactId>/g);
    for (const m of matches) {
      if (m[1]) deps.add(m[1]);
    }
  } else if (lower.endsWith('composer.json')) {
    try {
      const parsed = JSON.parse(content) as {
        require?: Record<string, string>;
        'require-dev'?: Record<string, string>;
      };
      Object.keys(parsed.require ?? {}).forEach((k) => deps.add(k));
      Object.keys(parsed['require-dev'] ?? {}).forEach((k) => deps.add(k));
    } catch {
      return [];
    }
  }

  return Array.from(deps);
}
