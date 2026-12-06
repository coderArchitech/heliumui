// The CI gate (TDD §16 step 4): `node scripts/check.ts <dir>` exits 1 for any unsafe icon and
// writes nothing; the package `lint` task runs it on src/svg.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { SAFE, UNSAFE } from './fixtures.ts';

const CHECK = fileURLToPath(new URL('../scripts/check.ts', import.meta.url));
const dirs: string[] = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** A source directory with the given icons and a metadata.json for each. */
function sourceDir(icons: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'heliumui-icons-'));
  dirs.push(dir);
  for (const [name, svg] of Object.entries(icons)) writeFileSync(join(dir, `${name}.svg`), svg);
  const meta = Object.fromEntries(
    Object.keys(icons).map((n) => [n, { category: 'actions', keywords: ['test'] }]),
  );
  writeFileSync(join(dir, 'metadata.json'), JSON.stringify(meta));
  return dir;
}

const runCheck = (dir: string) =>
  spawnSync(process.execPath, [CHECK, dir], { encoding: 'utf8', timeout: 30_000 });

describe('check.ts (CI gate)', () => {
  it('passes a directory of safe icons', () => {
    const result = runCheck(sourceDir({ ok: SAFE, 'also-ok': SAFE }));
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /2 icons are safe and valid/);
  });

  for (const fixture of UNSAFE) {
    it(`fails on ${fixture.name}`, () => {
      const dir = sourceDir({ ok: SAFE, bad: fixture.svg });
      const result = runCheck(dir);
      assert.equal(result.status, 1);
      assert.match(result.stderr, new RegExp(`src/svg/bad\\.svg.*\\[${fixture.code}\\]`));
      // The gate only reads.
      assert.deepEqual(readdirSync(dir).sort(), ['bad.svg', 'metadata.json', 'ok.svg']);
    });
  }

  it('passes the repository icons', () => {
    const result = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', timeout: 30_000 });
    assert.equal(result.status, 0, result.stderr);
  });
});
