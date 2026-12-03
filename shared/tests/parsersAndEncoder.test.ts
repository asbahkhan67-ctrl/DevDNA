import { describe, expect, it } from 'vitest';
import {
  extractLocalTimeParts,
  normalizeFrameworkToken,
  parseManifestDependencies,
} from '../src/index.js';

describe('Manifest Parsers & Timezone Utilities', () => {
  it('parses package.json dependencies and devDependencies cleanly', () => {
    const pkg = JSON.stringify({
      dependencies: { react: '^19.0.0', three: '0.185.1', express: '^5.0.0' },
      devDependencies: { vitest: '^3.0.0', tailwindcss: '^4.0.0' },
    });
    const deps = parseManifestDependencies('package.json', pkg);
    expect(deps).toEqual(expect.arrayContaining(['react', 'three', 'express', 'vitest', 'tailwindcss']));
    expect(normalizeFrameworkToken('three')).toEqual({ canonical: 'Three.js', isMajor: true });
    expect(normalizeFrameworkToken('@tanstack/react-query')).toEqual({
      canonical: 'TanStack Query',
      isMajor: true,
    });
  });

  it('parses requirements.txt, Cargo.toml, go.mod, and pubspec.yaml', () => {
    const reqs = `
      # ML deps
      torch>=2.3.0
      fastapi==0.115.0
      transformers[sentencepiece]
    `;
    expect(parseManifestDependencies('requirements.txt', reqs)).toEqual([
      'torch',
      'fastapi',
      'transformers',
    ]);

    const cargo = `
      [package]
      name = "demo"
      [dependencies]
      tokio = { version = "1", features = ["full"] }
      axum = "0.7"
    `;
    expect(parseManifestDependencies('Cargo.toml', cargo)).toEqual(['tokio', 'axum']);

    const goMod = `
      module example.com/app
      require (
        github.com/gin-gonic/gin v1.10.0
      )
    `;
    expect(parseManifestDependencies('go.mod', goMod)).toEqual(['github.com/gin-gonic/gin']);

    const pubspec = `
name: app
dependencies:
  flutter:
    sdk: flutter
  riverpod: ^2.5.1
dev_dependencies:
  flutter_test:
`;
    expect(parseManifestDependencies('pubspec.yaml', pubspec)).toEqual(['flutter', 'riverpod']);
  });

  it('preserves author local hour & weekday from ISO timezone offset regardless of host TZ', () => {
    // 2026-11-28 is Saturday (weekday 6), local hour 01 in PKT (+05:00)
    const pkt = extractLocalTimeParts('2026-11-28T01:45:00+05:00');
    expect(pkt).toEqual({ localHour: 1, weekday: 6, date: '2026-11-28' });

    // 2026-11-27 is Friday (weekday 5), local hour 22 in EST (-05:00)
    const est = extractLocalTimeParts('2026-11-27T22:15:00-05:00');
    expect(est).toEqual({ localHour: 22, weekday: 5, date: '2026-11-27' });
  });
});
