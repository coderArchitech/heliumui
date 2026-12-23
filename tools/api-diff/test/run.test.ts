import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { before, describe, it } from 'node:test';

import { run, type RunIo } from '../src/run.ts';
import { button, fakeFetch, manifest } from './helpers.ts';

let dir: string;
const io = (extra: Partial<RunIo> = {}) => {
  const out = { stdout: '', stderr: '' };
  const value: RunIo = {
    stdout: (t) => (out.stdout += t),
    stderr: (t) => (out.stderr += t),
    env: {},
    root: dir,
    fetch: fakeFetch({}),
    ...extra,
  };
  return { io: value, out };
};

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'api-diff-run-'));
  await mkdir(join(dir, 'packages/components'), { recursive: true });
  await mkdir(join(dir, '.changeset'));
  await writeFile(join(dir, 'base.json'), JSON.stringify(manifest(button())));
  await writeFile(
    join(dir, 'packages/components/custom-elements.json'),
    JSON.stringify(manifest(button({ slots: [] }))),
  );
  await writeFile(
    join(dir, '.changeset/minor.md'),
    '---\n"@heliumui/ui": minor\n---\n\nAdd things.\n',
  );
});

describe('api-diff run', () => {
  it('exits 0 with a note when nothing is published and there is no fallback', async () => {
    const { io: i, out } = io();
    assert.equal(await run([], i), 0);
    assert.match(out.stdout, /not published/);
  });

  it('compares the default head with --base and prints a text report', async () => {
    const { io: i, out } = io();
    assert.equal(await run(['--base', join(dir, 'base.json')], i), 0);
    assert.match(out.stdout, /Minimum bump: major/);
    assert.match(out.stdout, /major {2}<ui-button> slot \(default\): removed/);
  });

  it('fails when the changesets request less than the diff needs', async () => {
    const { io: i, out } = io();
    const code = await run(
      ['--base', join(dir, 'base.json'), '--changesets', join(dir, '.changeset')],
      i,
    );
    assert.equal(code, 1);
    assert.match(out.stdout, /Changesets request: minor/);
    assert.match(out.stderr, /need a major bump, but the changesets request minor/);
  });

  it('lets the api-diff-override label (flag or API_DIFF_OVERRIDE) pass a too-small bump', async () => {
    const args = ['--base', join(dir, 'base.json'), '--changesets', join(dir, '.changeset')];
    const summary = join(dir, 'summary.md');
    const a = io({ env: { GITHUB_STEP_SUMMARY: summary } });
    assert.equal(await run([...args, '--override', '--summary'], a.io), 0);
    assert.match(a.out.stdout, /allowed by the api-diff-override label/);
    assert.match(await readFile(summary, 'utf8'), /\[!WARNING\]/);
    const b = io({ env: { API_DIFF_OVERRIDE: 'true' } });
    assert.equal(await run(args, b.io), 0);
    const c = io({ env: { API_DIFF_OVERRIDE: 'false' } });
    assert.equal(await run(args, c.io), 1);
  });

  it('passes when the changesets request enough', async () => {
    const { io: i } = io();
    const head = join(dir, 'head-minor.json');
    await writeFile(head, JSON.stringify(manifest(button(), button({ tagName: 'ui-link' }))));
    const args = [
      '--base',
      join(dir, 'base.json'),
      '--head',
      head,
      '--changesets',
      join(dir, '.changeset'),
    ];
    assert.equal(await run(args, i), 0);
  });

  it('uses --fallback-base when unpublished or the registry is down', async () => {
    const fallback = ['--fallback-base', join(dir, 'base.json'), '--format', 'json'];
    const unpublished = io();
    assert.equal(await run(fallback, unpublished.io), 0);
    assert.equal(JSON.parse(unpublished.out.stdout).bump, 'major');

    const down = io({
      fetch: fakeFetch({ 'https://registry.npmjs.org/@heliumui%2fui': new TypeError('offline') }),
    });
    assert.equal(await run(fallback, down.io), 0);
    assert.match(down.out.stderr, /cannot reach .*offline; using --fallback-base/);

    const noFallback = io({ fetch: down.io.fetch });
    assert.equal(await run([], noFallback.io), 2);
  });

  it('uses $npm_config_registry', async () => {
    const seen: string[] = [];
    const { io: i } = io({
      env: { npm_config_registry: 'https://mirror.example/' },
      fetch: (async (url: string) => (
        seen.push(String(url)),
        new Response('', { status: 404 })
      )) as typeof fetch,
    });
    await run([], i);
    assert.deepEqual(seen, ['https://mirror.example/@heliumui%2fui']);
  });

  it('writes --out and appends Markdown to $GITHUB_STEP_SUMMARY', async () => {
    const summary = join(dir, 'summary.md');
    const outFile = join(dir, 'report.txt');
    await writeFile(summary, '# Earlier step\n');
    const { io: i } = io({ env: { GITHUB_STEP_SUMMARY: summary } });
    assert.equal(
      await run(['--base', join(dir, 'base.json'), '--out', outFile, '--summary'], i),
      0,
    );
    assert.match(await readFile(outFile, 'utf8'), /^API diff/);
    const md = await readFile(summary, 'utf8');
    assert.match(md, /^# Earlier step\n## API diff/);
    assert.match(md, /\| major \| `ui-button` \| slot \| `\(default\)` \| removed \|/);
  });

  it('reports identical manifests as no change', async () => {
    const { io: i, out } = io();
    assert.equal(
      await run(
        [
          '--base',
          join(dir, 'base.json'),
          '--head',
          join(dir, 'base.json'),
          '--format',
          'markdown',
        ],
        i,
      ),
      0,
    );
    assert.match(out.stdout, /Minimum bump: \*\*none\*\*/);
    assert.match(out.stdout, /No public API changes/);
  });

  it('usage errors exit 2', async () => {
    assert.equal(await run(['--format', 'xml'], io().io), 2);
    assert.equal(await run(['--nope'], io().io), 2);
    assert.equal(await run(['--base', join(dir, 'missing.json')], io().io), 2);
    assert.equal(
      await run(['--base', join(dir, 'base.json'), '--head', join(dir, 'missing.json')], io().io),
      2,
    );
    const help = io();
    assert.equal(await run(['--help'], help.io), 0);
    assert.match(help.out.stdout, /^Usage: api-diff/);
  });
});
