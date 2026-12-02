// CDN build (TDD §5, P0-19): runs packages/components/vite.cdn.config.ts against the `cdn`
// fixture (two component directories, one defining two tags) and checks the output layout, the
// autoloader's tag map, shared chunks and sri.json. Runs in the Vitest `node` project.
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

const fixtureDir = resolve(import.meta.dirname, 'fixtures/cdn');
const configFile = resolve(import.meta.dirname, '../../components/vite.cdn.config.ts');
let outDir = '';

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), 'heliumui-cdn-'));
  const previous = process.cwd();
  // The config reads component sources from the working directory.
  process.chdir(fixtureDir);
  try {
    await build({ configFile, root: fixtureDir, logLevel: 'silent', build: { outDir } });
  } finally {
    process.chdir(previous);
  }
}, 60_000);

afterAll(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

const read = (file: string) => readFileSync(join(outDir, file), 'utf8');

describe('CDN build', () => {
  test('emits the autoloader and one entry per component directory', () => {
    expect(existsSync(join(outDir, 'autoloader.js'))).toBe(true);
    expect(
      readdirSync(join(outDir, 'components'))
        .filter((f) => f.endsWith('.js'))
        .sort(),
    ).toEqual(['cdn-badge.js', 'cdn-tabs.js']);
  });

  test('bundles Lit and core into shared chunks instead of leaving bare imports', () => {
    const chunks = readdirSync(join(outDir, 'chunks')).filter((f) => f.endsWith('.js'));
    expect(chunks.length).toBeGreaterThan(0);
    for (const entry of ['components/cdn-badge.js', 'components/cdn-tabs.js']) {
      const code = read(entry);
      expect(code).not.toMatch(/from\s*["'](lit|@heliumui\/core)/);
      expect(code).toMatch(/from\s*["']\.\.\/chunks\//);
    }
  });

  test('is minified and keeps the entry exports', () => {
    const code = read('components/cdn-tabs.js');
    expect(code.split('\n').length).toBeLessThan(5);
    expect(code).toMatch(/export\s*\{[^}]*\bas UiCdnTab\b/);
    expect(code).toMatch(/\bas UiCdnTabs\b/);
  });

  test('bakes the tag → module map into the autoloader and resolves modules next to it', () => {
    const code = read('autoloader.js');
    // The minifier may print string values with any quote style.
    const q = '[\'"`]';
    for (const [tag, dir] of [
      ['ui-cdn-badge', 'cdn-badge'],
      ['ui-cdn-tab', 'cdn-tabs'],
      ['ui-cdn-tabs', 'cdn-tabs'],
    ]) {
      expect(code).toMatch(new RegExp(`${q}${tag}${q}:${q}${dir}${q}`));
    }
    expect(code).toContain('components/${');
    expect(code).toContain('import.meta.url');
    // SSR-safe: guarded, and no Lit or core in the autoloader itself.
    expect(code).toMatch(/typeof document\s*<?[!=]*\s*["`]u["`]/);
    expect(code).not.toMatch(/from\s*["']/);
  });

  test('writes SRI hashes that match every script', () => {
    const sri = JSON.parse(read('sri.json')) as Record<string, string>;
    expect(Object.keys(sri)).toEqual(
      expect.arrayContaining([
        'autoloader.js',
        'components/cdn-badge.js',
        'components/cdn-tabs.js',
      ]),
    );
    for (const [file, hash] of Object.entries(sri)) {
      const digest = createHash('sha384')
        .update(readFileSync(join(outDir, file)))
        .digest('base64');
      expect(hash).toBe(`sha384-${digest}`);
    }
  });
});
