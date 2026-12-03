import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildIcon,
  checkMeta,
  checkName,
  moduleSource,
  run,
  toExportName,
} from '../scripts/pipeline.ts';
import { validateSvg } from '../scripts/validate.ts';
import { SAFE, UNSAFE } from './fixtures.ts';

const EDITOR_EXPORT = `<?xml version="1.0" encoding="UTF-8"?>
<!-- exported -->
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
  <title>Arrow</title>
  <g fill="none" stroke="#1a1a1a" stroke-width="2"><line x1="4" y1="12" x2="20" y2="12"/></g>
</svg>`;

describe('buildIcon', () => {
  const { svg, issues } = buildIcon(EDITOR_EXPORT, {});

  it('produces valid output', () => {
    assert.deepEqual(issues, []);
    assert.deepEqual(validateSvg(svg, 'output'), []);
  });

  it('replaces fixed colours with currentColor', () => {
    assert.match(svg, /stroke="currentColor"/);
    assert.doesNotMatch(svg, /#1a1a1a/i);
  });

  it('removes width, height, title, comments and the XML declaration, and keeps the viewBox', () => {
    assert.doesNotMatch(svg, /\s(width|height)=|<title|<!--|<\?xml/);
    assert.match(svg, /viewBox="0 0 24 24"/);
  });

  it('marks directional icons with data-flip on the root only', () => {
    const flipped = buildIcon(SAFE, { flip: true }).svg;
    assert.match(flipped, /^<svg [^>]*data-flip=""[^>]*>/);
    assert.equal(flipped.match(/data-flip/g)?.length, 1);
    assert.doesNotMatch(buildIcon(SAFE, {}).svg, /data-flip/);
  });

  it('refuses unsafe sources instead of cleaning them', () => {
    for (const { name, svg: source } of UNSAFE) {
      const result = buildIcon(source, {});
      assert.equal(result.svg, '', name);
      assert.notEqual(result.issues.length, 0, name);
    }
  });
});

describe('moduleSource', () => {
  it('quotes the SVG so the module default export round-trips exactly', async () => {
    const svg = buildIcon(SAFE, {}).svg;
    const url = `data:text/javascript,${encodeURIComponent(moduleSource(svg))}`;
    const mod = (await import(url)) as { default: string };
    assert.equal(mod.default, svg);
  });
});

describe('names and metadata', () => {
  it('maps kebab-case names to camelCase exports', () => {
    assert.equal(toExportName('chevron-down'), 'chevronDown');
    assert.equal(toExportName('more-2'), 'more2');
  });

  it('rejects names that are not kebab-case or are reserved', () => {
    for (const bad of [
      'Chevron',
      'chevron_down',
      'chevron--down',
      '-a',
      '2fa',
      'delete',
      'index',
      'icons',
    ])
      assert.notDeepEqual(checkName(bad), [], bad);
    assert.deepEqual(checkName('chevron-down'), []);
  });

  it('validates metadata entries', () => {
    assert.deepEqual(checkMeta('x', { category: 'actions', keywords: ['add'] }), []);
    assert.deepEqual(
      checkMeta('x', { category: 'actions', keywords: ['add new'], flip: true }),
      [],
    );
    for (const bad of [
      null,
      { category: 'misc', keywords: ['a'] },
      { category: 'actions', keywords: [] },
      { category: 'actions', keywords: ['Upper'] },
      { category: 'actions', keywords: ['a', 'a'] },
      { category: 'actions', keywords: ['a'], flip: 'yes' },
      { category: 'actions', keywords: ['a'], extra: 1 },
    ])
      assert.notDeepEqual(checkMeta('x', bad), [], JSON.stringify(bad));
  });

  it('run() reports missing and orphan metadata and export-name clashes', () => {
    const meta = { category: 'actions', keywords: ['a'] };
    const result = run({
      names: ['a-1', 'a1', 'plus'],
      sources: new Map([
        ['a-1', SAFE],
        ['a1', SAFE],
        ['plus', SAFE],
      ]),
      metadata: { 'a-1': meta, a1: meta, ghost: meta },
    });
    assert.deepEqual(
      result.icons.map((i) => i.name),
      ['a-1'],
    );
    assert.deepEqual(result.errors.sort(), [
      'metadata.json: "ghost" has no src/svg/ghost.svg',
      'src/svg/a1.svg: export name "a1" clashes with "a-1"',
      'src/svg/plus.svg: no entry in src/metadata.json',
    ]);
  });

  it('run() reports source issues with file and code', () => {
    const result = run({
      names: ['bad'],
      sources: new Map([['bad', UNSAFE[0]!.svg]]),
      metadata: { bad: { category: 'actions', keywords: ['a'] } },
    });
    assert.deepEqual(result.icons, []);
    assert.match(result.errors[0]!, /^src\/svg\/bad\.svg: \[script\] <script> is not allowed/);
  });
});
