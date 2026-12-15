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
import { BASELINE_PATH, applyBaselines, checkBaselines, isBaselinePath } from '../src/visual.ts';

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
