import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import type { Exec } from '../src/exec.ts';
import { run, type RunIo } from '../src/run.ts';
import { fakeExec, makeTarball, pkg, workspace } from './helpers.ts';

const fixture = () =>
  workspace([
    pkg(
      'components',
      '@heliumui/ui',
      {
        dependencies: { '@heliumui/core': 'workspace:*', lit: '^3.3.3' },
      },
      {
        LICENSE: 'MIT',
        'dist/index.js': 'export {};',
        'cdn/autoloader.js': 'console.log("cdn")',
        'cdn/sri.json': '{}',
      },
    ),
    pkg('core', '@heliumui/core', { dependencies: { lit: '^3.3.3' } }),
    pkg('codegen', 'codegen', { private: true }),
  ]);

function io(root: string, exec: Exec, env: NodeJS.ProcessEnv = {}) {
  const out = { stdout: '', stderr: '' };
  const value: RunIo = {
    stdout: (t) => (out.stdout += t),
    stderr: (t) => (out.stderr += t),
    env,
    root,
    exec,
    sbom: { timestamp: '2026-01-01T00:00:00.000Z', readLicense: () => 'MIT' },
  };
  return { io: value, out };
}

const npmCalls = (calls: { command: string; args: string[] }[], sub: string) =>
  calls.filter((c) => c.command === 'npm' && c.args[0] === sub);

describe('release publish', () => {
  it('refuses a real publish outside GitHub Actions', async () => {
    const root = fixture();
    const { exec, calls } = fakeExec();
    const { io: value, out } = io(root, exec);
    assert.equal(await run(['publish'], value), 1);
    assert.match(out.stderr, /only runs in GitHub Actions/);
    assert.equal(calls.length, 0);
  });

  it('refuses to publish the 0.0.0 placeholder', async () => {
    const root = workspace([pkg('core', '@heliumui/core', { version: '0.0.0' })]);
    const { exec } = fakeExec();
    const { io: value, out } = io(root, exec, { GITHUB_ACTIONS: 'true' });
    assert.equal(await run(['publish'], value), 1);
    assert.match(out.stderr, /placeholder/);
  });

  it('dry-runs: SRI, pack + check, SBOMs, npm publish --dry-run in dependency order', async () => {
    const root = fixture();
    const { exec, calls } = fakeExec();
    const { io: value, out } = io(root, exec);
    assert.equal(await run(['publish', '--dry-run', '--out', 'pack'], value), 0, out.stderr);
    const publishes = npmCalls(calls, 'publish');
    assert.deepEqual(
      publishes.map((c) => c.args[1]!.split('/').at(-1)),
      ['heliumui-core-1.2.0.tgz', 'heliumui-ui-1.2.0.tgz'],
    );
    assert.ok(publishes.every((c) => c.args.includes('--dry-run') && c.args.includes('latest')));
    const sri = JSON.parse(readFileSync(join(root, 'packages/components/cdn/sri.json'), 'utf8'));
    assert.match(sri['autoloader.js'], /^sha384-/);
    assert.deepEqual(readdirSync(join(root, 'sbom')).sort(), [
      'heliumui-core-1.2.0.cdx.json',
      'heliumui-ui-1.2.0.cdx.json',
    ]);
    assert.match(out.stdout, /dry-run @heliumui\/ui@1.2.0/);
    assert.doesNotMatch(out.stdout, /New tag:/);
  });

  it('packs again into a directory that already holds the same tarballs', async () => {
    const root = fixture();
    const { exec } = fakeExec();
    assert.equal(await run(['publish', '--dry-run', '--out', 'pack'], io(root, exec).io), 0);
    const { io: value, out } = io(root, exec);
    assert.equal(await run(['publish', '--dry-run', '--out', 'pack'], value), 0, out.stdout);
  });

  it('publishes new versions, skips existing ones and reports git tags to changesets/action', async () => {
    const root = fixture();
    const output = join(mkdtempSync(join(tmpdir(), 'release-out-')), 'changesets.ndjson');
    const summary = join(root, 'summary.md');
    const { exec, calls } = fakeExec({ published: new Set(['@heliumui/core@1.2.0']) });
    const { io: value, out } = io(root, exec, {
      GITHUB_ACTIONS: 'true',
      GITHUB_REF_NAME: 'main',
      CHANGESETS_OUTPUT: output,
      GITHUB_STEP_SUMMARY: summary,
    });
    assert.equal(await run(['publish'], value), 0, out.stderr);
    const publishes = npmCalls(calls, 'publish');
    assert.equal(publishes.length, 1);
    assert.deepEqual(publishes[0]!.args.slice(2), [
      '--access',
      'public',
      '--tag',
      'latest',
      '--ignore-scripts',
      '--provenance',
    ]);
    assert.match(out.stdout, /skip @heliumui\/core@1.2.0/);
    assert.match(out.stdout, /New tag: @heliumui\/ui@1.2.0/);
    assert.deepEqual(
      readFileSync(output, 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l)),
      [{ type: 'git-tag', tag: '@heliumui/ui@1.2.0', packageName: '@heliumui/ui' }],
    );
    assert.match(readFileSync(summary, 'utf8'), /\| `@heliumui\/core` \| 1.2.0 \| skipped \|/);
  });

  it('stops after a failed publish so no package goes out before its dependency', async () => {
    const root = fixture();
    const { exec, calls } = fakeExec({ failPublish: new Set(['@heliumui/core']) });
    const { io: value, out } = io(root, exec, { GITHUB_ACTIONS: 'true' });
    assert.equal(await run(['publish'], value), 1);
    assert.equal(npmCalls(calls, 'publish').length, 1);
    assert.match(out.stdout, /FAIL @heliumui\/core@1.2.0/);
  });

  it('fails closed when the registry cannot be read', async () => {
    const root = fixture();
    const { exec, calls } = fakeExec({ registryDown: true });
    const { io: value } = io(root, exec, { GITHUB_ACTIONS: 'true' });
    assert.equal(await run(['publish'], value), 1);
    assert.equal(npmCalls(calls, 'publish').length, 0);
  });

  it('uses npm stage publish with --stage and the channel tag from the version', async () => {
    const root = workspace([pkg('core', '@heliumui/core', { version: '2.0.0-next.1' })]);
    const { exec, calls } = fakeExec();
    const { io: value, out } = io(root, exec, { GITHUB_ACTIONS: 'true', GITHUB_REF_NAME: 'next' });
    assert.equal(await run(['publish', '--stage'], value), 0, out.stderr);
    const staged = npmCalls(calls, 'stage');
    assert.equal(staged.length, 1);
    assert.ok(staged[0]!.args.includes('next'));
  });

  it('fails the pack check before anything is published', async () => {
    const root = workspace([pkg('core', '@heliumui/core', {}, { 'dist/index.js': '' })]); // no LICENSE
    const { exec, calls } = fakeExec();
    const { io: value, out } = io(root, exec, { GITHUB_ACTIONS: 'true' });
    assert.equal(await run(['publish'], value), 1);
    assert.match(out.stdout, /no LICENSE/);
    assert.equal(npmCalls(calls, 'publish').length, 0);
  });
});

describe('release status', () => {
  it('says whether a publish is needed', async () => {
    const root = fixture();
    const outputs = join(root, 'out.txt');
    const { exec } = fakeExec({
      published: new Set(['@heliumui/core@1.2.0', '@heliumui/ui@1.2.0']),
    });
    assert.equal(await run(['status'], io(root, exec, { GITHUB_OUTPUT: outputs }).io), 0);
    assert.match(readFileSync(outputs, 'utf8'), /needed=false/);
    const { exec: exec2 } = fakeExec({ published: new Set(['@heliumui/core@1.2.0']) });
    const { io: value, out } = io(root, exec2);
    await run(['status'], value);
    assert.match(out.stdout, /needed=true/);
  });
  it('never needs a publish at 0.0.0', async () => {
    const root = workspace([pkg('core', '@heliumui/core', { version: '0.0.0' })]);
    const { exec, calls } = fakeExec();
    const { io: value, out } = io(root, exec);
    await run(['status'], value);
    assert.match(out.stdout, /needed=false/);
    assert.equal(calls.length, 0);
  });
});

describe('release snapshot + publish-packed', () => {
  it('versions, packs and checks a PR snapshot without publishing', async () => {
    const root = fixture();
    const { exec, calls } = fakeExec();
    const { io: value, out } = io(root, exec);
    assert.equal(
      await run(['snapshot', '--pr', '12', '--sha', 'abcdef0123', '--out', 'pack'], value),
      0,
      out.stderr,
    );
    const manifest = JSON.parse(
      readFileSync(join(root, 'packages/components/package.json'), 'utf8'),
    );
    assert.equal(manifest.version, '0.0.0-pr-12-abcdef0');
    assert.deepEqual(readdirSync(join(root, 'pack')).sort(), [
      'heliumui-core-0.0.0-pr-12-abcdef0.tgz',
      'heliumui-ui-0.0.0-pr-12-abcdef0.tgz',
      'snapshot.json',
    ]);
    assert.equal(npmCalls(calls, 'publish').length, 0);
    assert.match(out.stdout, /dist-tag pr-12/);
  });

  it('only sets the version with --version-only', async () => {
    const root = fixture();
    const { exec, calls } = fakeExec();
    const args = ['snapshot', '--pr', '3', '--sha', '1234567', '--version-only'];
    assert.equal(await run(args, io(root, exec).io), 0);
    const manifest = JSON.parse(readFileSync(join(root, 'packages/core/package.json'), 'utf8'));
    assert.equal(manifest.version, '0.0.0-pr-3-1234567');
    assert.equal(calls.length, 0);
  });

  it('publishes checked snapshot tarballs under pr-<n>', async () => {
    const root = fixture();
    const { exec } = fakeExec();
    await run(
      ['snapshot', '--pr', '12', '--sha', 'abcdef0123', '--out', 'pack'],
      io(root, exec).io,
    );
    const { exec: publishExec, calls } = fakeExec();
    const outputs = join(root, 'outputs.txt');
    const { io: value, out } = io(root, publishExec, {
      GITHUB_ACTIONS: 'true',
      GITHUB_OUTPUT: outputs,
    });
    assert.equal(
      // The version comes from the PR number and SHA, not from the job that packed.
      await run(['publish-packed', '--dir', 'pack', '--pr', '12', '--sha', 'abcdef0123'], value),
      0,
      out.stderr,
    );
    assert.equal(readFileSync(outputs, 'utf8'), 'version=0.0.0-pr-12-abcdef0\ntag=pr-12\n');
    assert.equal(
      await run(['publish-packed', '--dir', 'pack', '--pr', '13', '--sha', 'abcdef0123'], value),
      1,
    );
    const publishes = npmCalls(calls, 'publish');
    assert.equal(publishes.length, 2);
    assert.ok(publishes[0]!.args[1]!.endsWith('heliumui-core-0.0.0-pr-12-abcdef0.tgz'));
    assert.ok(
      publishes.every((c) => c.args.includes('pr-12') && c.args.includes('--ignore-scripts')),
    );
  });

  const packedDir = (files: Record<string, Record<string, string>>) => {
    const dir = mkdtempSync(join(tmpdir(), 'release-packed-'));
    mkdirSync(dir, { recursive: true });
    for (const [name, content] of Object.entries(files))
      writeFileSync(join(dir, name), makeTarball(content));
    return dir;
  };

  for (const [what, manifest, error] of [
    ['a foreign package', { name: 'left-pad', version: '0.0.0-pr-1-abcdef0' }, /not an @heliumui/],
    ['a wrong version', { name: '@heliumui/ui', version: '9.9.9' }, /expected 0.0.0-pr-1-abcdef0/],
    [
      'a private package',
      { name: '@heliumui/ui', version: '0.0.0-pr-1-abcdef0', private: true },
      /private/,
    ],
  ] as const) {
    it(`refuses ${what}`, async () => {
      const dir = packedDir({ 'a.tgz': { 'package.json': JSON.stringify(manifest) } });
      const { exec, calls } = fakeExec();
      const { io: value, out } = io(dir, exec, { GITHUB_ACTIONS: 'true' });
      assert.equal(
        await run(['publish-packed', '--dir', dir, '--version', '0.0.0-pr-1-abcdef0'], value),
        1,
      );
      assert.match(out.stderr, error);
      assert.equal(npmCalls(calls, 'publish').length, 0);
    });
  }

  it('never publishes packed tarballs to latest', async () => {
    const dir = packedDir({
      'a.tgz': { 'package.json': JSON.stringify({ name: '@heliumui/ui', version: '1.0.0' }) },
    });
    const { exec } = fakeExec();
    const { io: value, out } = io(dir, exec, { GITHUB_ACTIONS: 'true' });
    assert.equal(await run(['publish-packed', '--dir', dir, '--version', '1.0.0'], value), 1);
    assert.match(out.stderr, /never publishes to latest/);
  });

  it('refuses the same package twice', async () => {
    const m = {
      'package.json': JSON.stringify({ name: '@heliumui/ui', version: '0.0.0-pr-1-abcdef0' }),
    };
    const dir = packedDir({ 'a.tgz': m, 'b.tgz': m });
    const { exec } = fakeExec();
    const { io: value, out } = io(dir, exec, { GITHUB_ACTIONS: 'true' });
    assert.equal(
      await run(['publish-packed', '--dir', dir, '--version', '0.0.0-pr-1-abcdef0'], value),
      1,
    );
    assert.match(out.stderr, /twice/);
  });
});

describe('release cli', () => {
  it('prints help and rejects unknown commands', async () => {
    const { exec } = fakeExec();
    const a = io('/nonexistent', exec);
    assert.equal(await run(['help'], a.io), 0);
    assert.match(a.out.stdout, /publish-packed/);
    const b = io('/nonexistent', exec);
    assert.equal(await run(['nope'], b.io), 2);
    assert.ok(!existsSync('/nonexistent'));
  });
});
