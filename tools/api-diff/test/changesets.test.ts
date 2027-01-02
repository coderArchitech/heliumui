import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { matchesPackage, parseChangeset, requestedBump } from '../src/changesets.ts';

describe('changesets', () => {
  it('ignores malformed entries, in linear time', () => {
    const parsed = parseChangeset(
      `---\n  "@heliumui/ui" :  minor  \nno-bump:\n"bad: x": patch\nweird': major\n${' '.repeat(50_000)}x\n---\n`,
    );
    assert.deepEqual([...parsed], [['@heliumui/ui', 'minor']]);
  });

  it('parses front matter with any quoting', () => {
    const parsed = parseChangeset(
      `---\n"@heliumui/ui": minor\n'@heliumui/core': patch\nother: major\n---\n\nText: major\n`,
    );
    assert.deepEqual(
      [...parsed],
      [
        ['@heliumui/ui', 'minor'],
        ['@heliumui/core', 'patch'],
        ['other', 'major'],
      ],
    );
    assert.equal(parseChangeset('no front matter').size, 0);
    assert.equal(parseChangeset('---\n---\n').size, 0);
  });

  it('matches package patterns', () => {
    assert.ok(matchesPackage('@heliumui/ui', '@heliumui/*'));
    assert.ok(!matchesPackage('@heliumui/ui/x', '@heliumui/*'));
    assert.ok(!matchesPackage('docs', '@heliumui/*'));
    assert.ok(matchesPackage('docs', 'docs'));
  });

  it('takes the highest bump across the group and ignores README.md', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'api-diff-'));
    await writeFile(join(dir, 'a.md'), '---\n"@heliumui/core": patch\n---\n');
    await writeFile(join(dir, 'b.md'), '---\n"@heliumui/ui": minor\n"docs": major\n---\n');
    await writeFile(join(dir, 'README.md'), '---\n"@heliumui/ui": major\n---\n');
    await writeFile(join(dir, 'config.json'), '{}');
    assert.equal(await requestedBump(dir, '@heliumui/*'), 'minor');
    assert.equal(await requestedBump(dir, 'docs'), 'major');
    assert.equal(await requestedBump(join(dir, 'missing'), '@heliumui/*'), 'none');
  });
});
