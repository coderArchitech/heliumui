import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateSvg, type Mode } from '../scripts/validate.ts';
import { SAFE, UNSAFE } from './fixtures.ts';

const codes = (svg: string, mode: Mode) => validateSvg(svg, mode).map((i) => i.code);

describe('validateSvg: malicious input', () => {
  for (const { name, svg, code } of UNSAFE) {
    it(`rejects ${name} as ${code}`, () => {
      const issues = validateSvg(svg, 'source');
      assert.ok(
        issues.some((i) => i.code === code),
        `expected ${code}, got ${JSON.stringify(issues)}`,
      );
    });
    it(`rejects ${name} in output mode too`, () => {
      assert.notDeepEqual(codes(svg, 'output'), []);
    });
  }
});

describe('validateSvg: source mode', () => {
  it('accepts a plain stroke icon', () => {
    assert.deepEqual(validateSvg(SAFE, 'source'), []);
  });

  it('accepts what editors add and the build removes', () => {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Drawn on a 24 px grid -->
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
  <title>Plain title</title>
  <g fill="#000" stroke="rgb(0, 0, 0)"><circle cx="12" cy="12" r="9"/></g>
</svg>`;
    assert.deepEqual(validateSvg(svg, 'source'), []);
  });

  it('accepts a local clip-path reference', () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><clipPath id="c"><rect width="12" height="24"/></clipPath></defs><circle clip-path="url(#c)" cx="12" cy="12" r="9"/></svg>';
    assert.deepEqual(validateSvg(svg, 'source'), []);
  });

  it('rejects width and height other than 24', () => {
    assert.ok(codes(SAFE.replace('<svg ', '<svg width="48" '), 'source').includes('dimensions'));
  });

  it('reports the element path', () => {
    const [issue] = validateSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g><path d="M0 0" onclick="x()"/></g></svg>',
      'source',
    );
    assert.equal(issue?.at, 'svg > g > path');
  });

  it('reports every problem, not only the first', () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="a()"><script/><path style="x" d="M0 0"/></svg>';
    assert.deepEqual(codes(svg, 'source').sort(), ['event-handler', 'script', 'style']);
  });
});

describe('validateSvg: output mode', () => {
  const out = (inner: string, attrs = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"${attrs}>${inner}</svg>`;

  it('accepts optimised output', () => {
    const svg = out('<path d="M4 12h16"/>', ' fill="none" stroke="currentColor" data-flip=""');
    assert.deepEqual(validateSvg(svg, 'output'), []);
  });

  const cases: [string, string, string][] = [
    ['a comment', out('<!-- x --><path d="M0 0"/>'), 'comment'],
    ['a title', out('<title>x</title>'), 'forbidden-element'],
    ['a root width', out('<path d="M0 0"/>', ' width="24"'), 'dimensions'],
    ['a literal colour', out('<path d="M0 0" fill="#000"/>'), 'colour'],
    [
      'an XML declaration',
      `<?xml version="1.0"?>${out('<path d="M0 0"/>')}`,
      'processing-instruction',
    ],
    ['trailing text', `${out('<path d="M0 0"/>')}x`, 'unsafe-output'],
    ['leading whitespace', ` ${out('<path d="M0 0"/>')}`, 'unsafe-output'],
  ];
  for (const [what, svg, code] of cases) {
    it(`rejects ${what}`, () => {
      assert.ok(
        codes(svg, 'output').includes(code as never),
        JSON.stringify(validateSvg(svg, 'output')),
      );
    });
  }
});
