import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { distTag, snapshotVersion } from '../src/channel.ts';
import { publishArgs } from '../src/publish.ts';
import { isPublished } from '../src/registry.ts';
import { buildSbom, purl, sbomFileName } from '../src/sbom.ts';
import { computeSri, syncSri } from '../src/sri.ts';
import { checkTarball, entryTargets, readTarball } from '../src/tarball.ts';
import { publishOrder } from '../src/workspace.ts';
import { fakeExec, makeTarball } from './helpers.ts';

describe('distTag', () => {
  it('puts stable versions on latest', () => {
    assert.equal(distTag('1.4.2'), 'latest');
    assert.equal(distTag('1.4.2', 'main'), 'latest');
  });
  it('puts prereleases on their channel, never latest', () => {
    assert.equal(distTag('2.0.0-next.3', 'next'), 'next');
    assert.equal(distTag('2.0.0-next.0', 'main'), 'next');
    assert.equal(distTag('2.0.0-beta.1'), 'beta');
    assert.throws(() => distTag('2.0.0-1'), /no channel name/);
    assert.throws(() => distTag('2.0.0-latest.1'), /latest/);
  });
  it('maps release/vN branches to vN-lts', () => {
    assert.equal(distTag('1.9.4', 'release/v1'), 'v1-lts');
  });
  it('maps PR snapshots to pr-<n>', () => {
    assert.equal(distTag('0.0.0-pr-42-abc1234'), 'pr-42');
  });
  it('rejects non-semver input', () => {
    assert.throws(() => distTag('v1.2'), /semver/);
  });
});

describe('snapshotVersion', () => {
  it('builds 0.0.0-pr-<n>-<sha7>', () => {
    assert.equal(
      snapshotVersion(42, 'ABCDEF0123456789abcdef0123456789abcdef01'),
      '0.0.0-pr-42-abcdef0',
    );
    assert.equal(snapshotVersion('7', '1234567'), '0.0.0-pr-7-1234567');
  });
  it('rejects bad input', () => {
    assert.throws(() => snapshotVersion(0, 'abcdef0'), /pull request/);
    assert.throws(() => snapshotVersion('1; rm -rf', 'abcdef0'), /pull request/);
    assert.throws(() => snapshotVersion(1, 'not-a-sha'), /SHA/);
  });
});

describe('isPublished', () => {
  it('is true only when npm view returns the version', () => {
    const { exec } = fakeExec({ published: new Set(['@heliumui/ui@1.0.0']) });
    assert.equal(isPublished('@heliumui/ui', '1.0.0', exec), true);
    assert.equal(isPublished('@heliumui/ui', '1.0.1', exec), false);
  });
  it('treats E404 (no such package) as not published', () => {
    const { exec } = fakeExec({ missing: new Set(['@heliumui/new']) });
    assert.equal(isPublished('@heliumui/new', '1.0.0', exec), false);
  });
  it('throws on other registry errors instead of guessing', () => {
    const { exec } = fakeExec({ registryDown: true });
    assert.throws(() => isPublished('@heliumui/ui', '1.0.0', exec), /ECONNRESET/);
  });
});

describe('publishArgs', () => {
  const target = { name: '@heliumui/ui', version: '1.0.0', tarball: '/t/ui.tgz' };
  it('publishes the tarball publicly under the tag, without lifecycle scripts', () => {
    assert.deepEqual(publishArgs(target, { tag: 'latest', mode: 'publish', provenance: true }), [
      'publish',
      '/t/ui.tgz',
      '--access',
      'public',
      '--tag',
      'latest',
      '--ignore-scripts',
      '--provenance',
    ]);
  });
  it('stages with npm stage publish', () => {
    assert.deepEqual(publishArgs(target, { tag: 'next', mode: 'stage' }).slice(0, 3), [
      'stage',
      'publish',
      '/t/ui.tgz',
    ]);
  });
  it('dry-runs without provenance', () => {
    const args = publishArgs(target, { tag: 'latest', mode: 'dry-run', provenance: true });
    assert.ok(args.includes('--dry-run'));
    assert.ok(!args.includes('--provenance'));
  });
});

describe('publishOrder', () => {
  it('puts dependencies first', () => {
    const p = (name: string, deps: string[] = [], peer: string[] = []) => ({
      name,
      manifest: {
        name,
        dependencies: Object.fromEntries(deps.map((d) => [d, '1.0.0'])),
        peerDependencies: Object.fromEntries(peer.map((d) => [d, '1.0.0'])),
      },
    });
    const order = publishOrder([
      p('@heliumui/react', [], ['@heliumui/ui']),
      p('@heliumui/ui', ['@heliumui/core', '@heliumui/tokens', 'lit']),
      p('@heliumui/core', ['lit']),
      p('@heliumui/tokens'),
    ]).map((x) => x.name);
    assert.deepEqual(order, [
      '@heliumui/core',
      '@heliumui/tokens',
      '@heliumui/ui',
      '@heliumui/react',
    ]);
  });
  it('reports cycles', () => {
    const a = {
      name: '@heliumui/a',
      manifest: { name: '@heliumui/a', dependencies: { '@heliumui/b': '1' } },
    };
    const b = {
      name: '@heliumui/b',
      manifest: { name: '@heliumui/b', dependencies: { '@heliumui/a': '1' } },
    };
    assert.throws(() => publishOrder([a, b]), /cycle/);
  });
});

describe('tarball checks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-tar-'));
  const write = (files: Record<string, string>) => {
    const file = join(dir, `${Math.random().toString(36).slice(2)}.tgz`);
    writeFileSync(file, makeTarball(files));
    return readTarball(file);
  };
  const manifest = (extra: object = {}) =>
    JSON.stringify({
      name: '@heliumui/ui',
      version: '1.0.0',
      exports: { '.': './dist/index.js' },
      ...extra,
    });

  it('reads files and passes a good tarball', () => {
    const files = write({ 'package.json': manifest(), LICENSE: 'MIT', 'dist/index.js': '' });
    assert.deepEqual([...files.keys()].sort(), ['LICENSE', 'dist/index.js', 'package.json']);
    assert.deepEqual(checkTarball(files, { name: '@heliumui/ui', version: '1.0.0' }), []);
  });
  it('finds every kind of problem', () => {
    const files = write({
      'package.json': manifest({
        version: '1.0.1',
        private: true,
        dependencies: { '@heliumui/core': 'workspace:*', lit: 'catalog:' },
      }),
      'src/a.test.ts': '',
      'tsconfig.tsbuildinfo': '',
    });
    const problems = checkTarball(files, { name: '@heliumui/ui', version: '1.0.0' });
    for (const expected of [
      /private/,
      /version 1.0.1/,
      /@heliumui\/core is still "workspace:\*"/,
      /lit is still "catalog:"/,
      /expected the fixed version/,
      /entry point missing: dist\/index.js/,
      /no LICENSE/,
      /should not ship: src\/a.test.ts/,
      /should not ship: tsconfig.tsbuildinfo/,
    ]) {
      assert.ok(
        problems.some((p) => expected.test(p)),
        `${expected} in ${problems.join('; ')}`,
      );
    }
  });
  it('flattens entry points and ignores patterns', () => {
    assert.deepEqual(
      entryTargets({
        name: 'x',
        exports: { '.': { types: './a.d.ts', default: './a.js' }, './*': './b/*.js' },
        main: 'c.js',
      }),
      ['a.d.ts', 'a.js', 'c.js'],
    );
  });
});

describe('SRI', () => {
  it('hashes every script under cdn/ and rewrites a stale sri.json', () => {
    const dir = mkdtempSync(join(tmpdir(), 'release-sri-'));
    mkdirSync(join(dir, 'chunks'));
    writeFileSync(join(dir, 'autoloader.js'), 'console.log(1)');
    writeFileSync(join(dir, 'chunks/a.js'), 'export {}');
    writeFileSync(join(dir, 'icons.svg'), '<svg/>');
    writeFileSync(
      join(dir, 'sri.json'),
      JSON.stringify({ 'autoloader.js': 'sha384-old', 'gone.js': 'sha384-x' }),
    );
    const hashes = computeSri(dir);
    assert.deepEqual(Object.keys(hashes), ['autoloader.js', 'chunks/a.js']);
    // sha384 of "console.log(1)"
    assert.match(hashes['autoloader.js']!, /^sha384-[A-Za-z0-9+/]{64}$/);
    const { changed } = syncSri(dir);
    assert.deepEqual(changed, ['autoloader.js', 'chunks/a.js', 'gone.js']);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'sri.json'), 'utf8')), hashes);
    assert.deepEqual(syncSri(dir).changed, []);
  });
});

describe('SBOM', () => {
  it('builds a CycloneDX 1.6 graph with purls, licences and workspace versions', () => {
    const sbom = buildSbom(
      { name: '@heliumui/ui', version: '1.2.0', license: 'MIT' },
      {
        lit: {
          version: '3.3.3',
          resolved: 'https://registry.npmjs.org/lit/-/lit-3.3.3.tgz',
          dependencies: { 'lit-html': { version: '3.3.3' } },
        },
        '@heliumui/core': {
          version: 'link:../core',
          dependencies: { lit: { version: '3.3.3' } },
        },
      },
      {
        timestamp: '2026-01-01T00:00:00.000Z',
        serialNumber: 'urn:uuid:00000000-0000-4000-8000-000000000000',
        readLicense: (node) => (node.version === '3.3.3' ? 'BSD-3-Clause' : 'MIT OR Apache-2.0'),
      },
    );
    assert.equal(sbom.bomFormat, 'CycloneDX');
    assert.equal(sbom.specVersion, '1.6');
    assert.equal(sbom.metadata.component.purl, 'pkg:npm/%40heliumui/ui@1.2.0');
    assert.equal(sbom.metadata.component.group, '@heliumui');
    assert.deepEqual(
      sbom.components.map((c) => c.purl),
      ['pkg:npm/%40heliumui/core@1.2.0', 'pkg:npm/lit-html@3.3.3', 'pkg:npm/lit@3.3.3'],
    );
    const core = sbom.components.find((c) => c.name === 'core')!;
    assert.deepEqual(core.licenses, [{ expression: 'MIT OR Apache-2.0' }]);
    const lit = sbom.components.find((c) => c.name === 'lit')!;
    assert.deepEqual(lit.licenses, [{ license: { id: 'BSD-3-Clause' } }]);
    assert.equal(
      lit.externalReferences?.[0]?.url,
      'https://registry.npmjs.org/lit/-/lit-3.3.3.tgz',
    );
    const root = sbom.dependencies.find((d) => d.ref === 'pkg:npm/%40heliumui/ui@1.2.0')!;
    assert.deepEqual(root.dependsOn, ['pkg:npm/%40heliumui/core@1.2.0', 'pkg:npm/lit@3.3.3']);
    const litDeps = sbom.dependencies.find((d) => d.ref === 'pkg:npm/lit@3.3.3')!;
    assert.deepEqual(litDeps.dependsOn, ['pkg:npm/lit-html@3.3.3']);
  });
  it('names files after the package', () => {
    assert.equal(sbomFileName('@heliumui/ui', '1.2.0'), 'heliumui-ui-1.2.0.cdx.json');
    assert.equal(purl('lit', '3.0.0-pre.1'), 'pkg:npm/lit@3.0.0-pre.1');
  });
});
