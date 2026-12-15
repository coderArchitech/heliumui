import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';

import { run } from '../src/run.ts';
import {
  BASELINE_COMMIT_MESSAGE,
  BASELINE_PATH,
  applyBaselines,
  checkBaselines,
  isBaselinePath,
  pushBaselines,
  type GitHubApi,
} from '../src/visual.ts';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('rest'),
]);
const GOOD =
  'packages/components/src/visual/__visual__/reference.visual.test.ts/button-dark-rtl-chromium-linux.png';

function artifact(files: Record<string, Buffer | string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'ci-visual-'));
  for (const [rel, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), content);
  }
  return dir;
}

describe('baseline paths', () => {
  it('accepts baseline PNGs for each engine', () => {
    assert.ok(BASELINE_PATH.test(GOOD));
    assert.ok(BASELINE_PATH.test(GOOD.replace('chromium', 'webkit')));
  });
  for (const bad of [
    '.github/workflows/ci.yml',
    'packages/components/src/button/button.ts',
    'packages/components/src/__visual__/../../../package.json',
    'packages/components/src/visual/__visual__/a.ts/x-chromium-darwin.png',
    'packages/components/src/visual/__screenshots__/a.ts/x-chromium-linux.png',
    'packages/components/src/visual/__visual__/a.ts/x-chromium-linux.png.sh',
  ]) {
    it(`rejects ${bad}`, () => assert.ok(!isBaselinePath(bad)));
  }
  it('rejects parent-directory segments', () => {
    assert.ok(
      !isBaselinePath('packages/components/src/../../x/__visual__/a.ts/b-chromium-linux.png'),
    );
  });
});

describe('applyBaselines', () => {
  it('copies baseline PNGs into the checkout', () => {
    const from = artifact({ [GOOD]: PNG });
    const to = mkdtempSync(join(tmpdir(), 'ci-repo-'));
    assert.deepEqual(applyBaselines(from, to), [GOOD]);
    assert.deepEqual(readFileSync(join(to, GOOD)), PNG);
  });

  it('copies nothing when one file is not a baseline', () => {
    const from = artifact({ [GOOD]: PNG, '.github/workflows/evil.yml': 'on: push' });
    const to = mkdtempSync(join(tmpdir(), 'ci-repo-'));
    assert.throws(() => applyBaselines(from, to), /evil.yml: not a baseline path/);
    assert.ok(!existsSync(join(to, GOOD)));
  });

  it('rejects files that are not PNGs, and symlinks', () => {
    const from = artifact({ [GOOD]: '#!/bin/sh' });
    const link = GOOD.replace('button', 'input');
    symlinkSync('/etc/passwd', join(from, link));
    const { problems } = checkBaselines(from);
    assert.equal(problems.length, 2);
    assert.ok(problems.some((p) => /not a PNG/.test(p)));
    assert.ok(problems.some((p) => /not a regular file/.test(p)));
  });

  it('runs from the CLI', async () => {
    const from = artifact({ [GOOD]: PNG });
    const to = mkdtempSync(join(tmpdir(), 'ci-repo-'));
    let stdout = '';
    const code = await run(['apply-visual', '--from', from, '--to', to], {
      stdout: (t) => (stdout += t),
      stderr: () => {},
      env: {},
      root: to,
    });
    assert.equal(code, 0);
    assert.match(stdout, /1 baseline\(s\) updated/);
  });
});

describe('pushBaselines', () => {
  function fakeApi(opts: { sameTree?: boolean; moved?: boolean } = {}) {
    const calls: { method: string; path: string; body?: unknown }[] = [];
    const api: GitHubApi = async (method, path, body) => {
      calls.push({ method, path, body });
      if (method === 'GET') return { tree: { sha: 'tree0' } };
      if (path.endsWith('/blobs')) return { sha: 'blob1' };
      if (path.endsWith('/trees')) return { sha: opts.sameTree ? 'tree0' : 'tree1' };
      if (path.endsWith('/commits')) return { sha: 'commit1' };
      if (opts.moved) throw Object.assign(new Error('HTTP 422'), { status: 422 });
      return {};
    };
    return { api, calls };
  }
  const base = { repo: 'o/r', parent: 'head0', branch: 'feat/x' };

  it('commits the baselines on top of the PR head and fast-forwards the branch', async () => {
    const { api, calls } = fakeApi();
    const sha = await pushBaselines({ ...base, from: artifact({ [GOOD]: PNG }), api });
    assert.equal(sha, 'commit1');
    assert.deepEqual(
      calls.map((c) => `${c.method} ${c.path}`),
      [
        'GET /repos/o/r/git/commits/head0',
        'POST /repos/o/r/git/blobs',
        'POST /repos/o/r/git/trees',
        'POST /repos/o/r/git/commits',
        'PATCH /repos/o/r/git/refs/heads/feat/x',
      ],
    );
    assert.deepEqual(calls[1]!.body, { content: PNG.toString('base64'), encoding: 'base64' });
    assert.deepEqual(calls[2]!.body, {
      base_tree: 'tree0',
      tree: [{ path: GOOD, mode: '100644', type: 'blob', sha: 'blob1' }],
    });
    assert.deepEqual(calls[3]!.body, {
      message: BASELINE_COMMIT_MESSAGE,
      tree: 'tree1',
      parents: ['head0'],
    });
    assert.deepEqual(calls[4]!.body, { sha: 'commit1', force: false });
  });

  it('makes no commit when the tree is unchanged', async () => {
    const { api, calls } = fakeApi({ sameTree: true });
    assert.equal(await pushBaselines({ ...base, from: artifact({ [GOOD]: PNG }), api }), undefined);
    assert.equal(calls.length, 3);
  });

  it('refuses to overwrite a branch that moved', async () => {
    const { api } = fakeApi({ moved: true });
    await assert.rejects(
      pushBaselines({ ...base, from: artifact({ [GOOD]: PNG }), api }),
      /PR branch moved/,
    );
  });

  it('refuses an artifact with anything but baselines before calling the API', async () => {
    const { api, calls } = fakeApi();
    await assert.rejects(
      pushBaselines({ ...base, from: artifact({ [GOOD]: PNG, '.github/x.yml': 'x' }), api }),
      /not a baseline path/,
    );
    assert.equal(calls.length, 0);
  });
});
