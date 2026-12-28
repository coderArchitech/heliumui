import { html, render } from 'lit';
import { expect, test } from 'vitest';
import { fixture } from './fixture.js';
import { findTargets, formatTargetSizeFailures, targetSizeFailures } from './target-size.js';

const box = (size: number, extra = '') =>
  `display: block; inline-size: ${size}px; block-size: ${size}px; padding: 0; border: 0; ${extra}`;

test('targets of 24 × 24 px pass, wherever they are', async () => {
  const root = await fixture(html`
    <div style="display: flex">
      <button style=${box(24)}></button><button style=${box(24)}></button>
    </div>
  `);
  expect(findTargets(root)).toHaveLength(2);
  expect(targetSizeFailures(root)).toEqual([]);
});

test('an undersized target passes when its 24 px circle touches nothing (spacing exception)', async () => {
  const root = await fixture(html`
    <div style="display: flex; gap: 8px">
      <button style=${box(16)}></button><button style=${box(16)}></button>
    </div>
  `);
  // Centres 24 px apart: the two circles touch but do not overlap.
  expect(findTargets(root).every((t) => t.small)).toBe(true);
  expect(targetSizeFailures(root)).toEqual([]);
});

test('undersized targets whose circles overlap fail', async () => {
  const root = await fixture(html`
    <div style="display: flex; gap: 4px">
      <button aria-label="One" style=${box(16)}></button
      ><button aria-label="Two" style=${box(16)}></button>
    </div>
  `);
  const failures = targetSizeFailures(root);
  expect(failures.map((f) => f.path)).toEqual(['button[label="One"]', 'button[label="Two"]']);
  expect(formatTargetSizeFailures(failures)).toContain('16 × 16 px');
});

test('an undersized target fails when its circle crosses a large target', async () => {
  const root = await fixture(html`
    <div style="display: flex; gap: 2px">
      <button style=${box(16)}></button><button style=${box(40)}></button>
    </div>
  `);
  expect(targetSizeFailures(root)).toHaveLength(1);
});

test('finds targets in shadow roots', async () => {
  const root = await fixture(html`<div></div>`);
  const host = document.createElement('x-pair');
  render(
    html`<div style="display: flex; gap: 4px">
      <input type="checkbox" aria-label="One" style=${box(16, 'margin: 0')} /><span
        tabindex="0"
        role="checkbox"
        aria-checked="false"
        aria-label="Two"
        style=${box(16)}
      ></span>
    </div>`,
    host.attachShadow({ mode: 'open' }),
  );
  root.append(host);
  // Two boxes 20 px apart, centre to centre: their circles overlap.
  expect(findTargets(root)).toHaveLength(2);
  expect(targetSizeFailures(root).map((f) => f.path)).toEqual([
    'x-pair >> input[label="One"]',
    'x-pair >> span[label="Two"]',
  ]);
});

test('a target nested in another (a focusable host around its control) is one target', async () => {
  const root = await fixture(html`<div></div>`);
  const host = document.createElement('x-item');
  host.tabIndex = -1;
  host.style.cssText = box(16);
  render(
    html`<input type="checkbox" aria-label="Box" style=${box(16, 'margin: 0')} />`,
    host.attachShadow({ mode: 'open' }),
  );
  root.append(host);
  expect(findTargets(root)).toHaveLength(2);
  expect(targetSizeFailures(root)).toEqual([]);
});

test('skips hidden, disabled, inert, visually hidden, clipped and inline targets', async () => {
  const root = await fixture(html`
    <div>
      <div hidden><button style=${box(8)}></button></div>
      <button style=${box(8)} disabled></button>
      <button style=${box(8, 'visibility: hidden')}></button>
      <div inert><button style=${box(8)}></button></div>
      <a
        href="#skip"
        style="position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%)"
        >Skip</a
      >
      <div style="block-size: 30px; overflow: hidden">
        <div style="block-size: 30px"></div>
        <button style=${box(8)}></button>
      </div>
      <p style="margin: 0">
        Read the <a href="#terms">terms</a> and <a href="#privacy">privacy</a>.
      </p>
      <button style=${box(8)}></button>
    </div>
  `);
  const targets = findTargets(root);
  expect(targets).toHaveLength(1);
  expect(targets[0]!.el).toBe(root.lastElementChild);
});

test('options: exclude a subtree, and a different minimum', async () => {
  const root = await fixture(html`
    <div style="display: flex">
      <div class="runner-ui"><button style=${box(10)}></button></div>
      <button style=${box(30)}></button><button style=${box(30)}></button>
    </div>
  `);
  expect(findTargets(root, { exclude: '.runner-ui' })).toHaveLength(2);
  expect(targetSizeFailures(root, { exclude: '.runner-ui' })).toEqual([]);
  expect(targetSizeFailures(root, { exclude: '.runner-ui', min: 44 })).toHaveLength(2);
});

test('a target partly scrolled out of its container is an obstacle by its visible part only', async () => {
  const root = await fixture(html`
    <div>
      <div style="block-size: 40px; overflow: hidden">
        <div style="display: flex; gap: 4px; padding-block-start: 30px">
          <button style=${box(16)}></button><button style=${box(16)}></button>
        </div>
      </div>
      <button style=${box(16, 'margin-block-start: 6px')}></button>
    </div>
  `);
  // The two boxes show 10 px each: they are not checked until scrolled into view, although
  // their circles would overlap. The button below is checked against their visible parts (its
  // centre is 14 px below them), not their whole boxes (8 px below, which would fail).
  const targets = findTargets(root);
  expect(targets.map((t) => [t.rect.height, t.small])).toEqual([
    [10, false],
    [10, false],
    [16, true],
  ]);
  expect(targetSizeFailures(root)).toEqual([]);
});
