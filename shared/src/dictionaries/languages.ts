import type { LanguageFamily } from '../types/scoring.js';

/**
 * GitHub Linguist language colors lightened slightly (~12%) for crisp dark-mode visibility on #050510.
 */
export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#38BDF8',
  JavaScript: '#FDE047',
  Python: '#FACC15',
  Rust: '#FB923C',
  Go: '#22D3EE',
  'C++': '#F472B6',
  C: '#94A3B8',
  'C#': '#4ADE80',
  Java: '#FB7185',
  Kotlin: '#C084FC',
  Swift: '#F97316',
  Dart: '#38BDF8',
  PHP: '#818CF8',
  Ruby: '#F87171',
  Scala: '#EF4444',
  Elixir: '#A855F7',
  Haskell: '#A78BFA',
  Clojure: '#60A5FA',
  OCaml: '#FBBF24',
  Zig: '#FCD34D',
  Lua: '#60A5FA',
  R: '#38BDF8',
  Julia: '#C084FC',
  MATLAB: '#FB923C',
  CUDA: '#34D399',
  GLSL: '#C084FC',
  WGSL: '#A78BFA',
  HLSL: '#818CF8',
  Solidity: '#93C5FD',
  SQL: '#F472B6',
  Vue: '#34D399',
  Svelte: '#FB7185',
  Astro: '#F97316',
  HTML: '#FB7185',
  CSS: '#818CF8',
  SCSS: '#F472B6',
  Sass: '#F472B6',
  Less: '#60A5FA',
  PostCSS: '#FB7185',
  Shell: '#4ADE80',
  PowerShell: '#60A5FA',
  Dockerfile: '#38BDF8',
  Makefile: '#94A3B8',
  CMake: '#60A5FA',
  'Jupyter Notebook': '#FB923C',
  Assembly: '#CBD5E1',
  Lean: '#A78BFA',
  Perl: '#60A5FA',
  ObjectiveC: '#60A5FA',
  'Objective-C': '#60A5FA',
  Groovy: '#38BDF8',
  FSharp: '#60A5FA',
  'F#': '#60A5FA',
  Nix: '#7DD3FC',
};

/**
 * Pure non-code config/document formats excluded from Language Genome percentages
 * (while real web/styling/scripting languages like CSS, HTML, SCSS, Shell, SQL, and Dockerfile ARE included!).
 */
export const NOISE_LANGUAGES = new Set<string>([
  'YAML',
  'JSON',
  'TOML',
  'INI',
  'Markdown',
  'MDX',
  'Procfile',
  'TeX',
  'Text',
  'CSV',
  'Rich Text Format',
  'Batchfile',
]);

export const LANGUAGE_TO_FAMILY: Record<string, LanguageFamily> = {
  TypeScript: 'Web',
  JavaScript: 'Web',
  HTML: 'Web',
  CSS: 'Web',
  SCSS: 'Web',
  Sass: 'Web',
  Less: 'Web',
  PostCSS: 'Web',
  Vue: 'Web',
  Svelte: 'Web',
  Astro: 'Web',
  PHP: 'Web',
  Ruby: 'Web',

  Rust: 'Systems',
  C: 'Systems',
  'C++': 'Systems',
  Zig: 'Systems',
  Assembly: 'Systems',
  Lean: 'Systems',
  CMake: 'Systems',
  Makefile: 'Systems',

  Python: 'AI/Data',
  'Jupyter Notebook': 'AI/Data',
  R: 'AI/Data',
  Julia: 'AI/Data',
  MATLAB: 'AI/Data',
  CUDA: 'AI/Data',
  SQL: 'AI/Data',

  Dart: 'Mobile',
  Swift: 'Mobile',
  Kotlin: 'Mobile',
  'Objective-C': 'Mobile',

  Go: 'Backend',
  Java: 'Backend',
  'C#': 'Backend',
  Scala: 'Backend',
  Elixir: 'Backend',
  Clojure: 'Backend',
  Haskell: 'Backend',
  OCaml: 'Backend',
  'F#': 'Backend',
  Shell: 'Backend',
  PowerShell: 'Backend',
  Dockerfile: 'Backend',
  Nix: 'Backend',

  GLSL: 'Graphics',
  WGSL: 'Graphics',
  HLSL: 'Graphics',
  Lua: 'Graphics',
};

const FALLBACK_COLORS = [
  '#38BDF8',
  '#A78BFA',
  '#34D399',
  '#F472B6',
  '#FBBF24',
  '#60A5FA',
  '#FB923C',
];

export function getLanguageColor(language: string): string {
  if (LANGUAGE_COLORS[language]) return LANGUAGE_COLORS[language];
  let hash = 0;
  for (let i = 0; i < language.length; i++) {
    hash = (hash * 31 + language.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

export function getLanguageFamily(language: string): LanguageFamily {
  return LANGUAGE_TO_FAMILY[language] ?? 'Polyglot';
}
