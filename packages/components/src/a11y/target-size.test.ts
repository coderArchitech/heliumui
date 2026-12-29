// Target size (WCAG 2.5.8, TDD §12) for the known small targets of the pre-audit (PA-14). Every
// story is checked by the storybook project (`afterEach` in apps/docs/.storybook/preview.ts);
// this file proves that these targets really are under 24 px in compact density, so they pass
// through the spacing exception and not by size, and that the check fails when the spacing
// is taken away.
import '@heliumui/tokens/all.css';
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { findTargets, formatTargetSizeFailures, targetSizeFailures } from 'test-utils/target-size';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import '../checkbox/define.js';
import '../checkbox-group/define.js';
import '../data-grid/define.js';
import '../switch/define.js';
import '../table/define.js';
import '../tag/define.js';
import type { UiDataGrid } from '../data-grid/data-grid.js';

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

beforeEach(() => {
  document.documentElement.dataset.uiDensity = 'compact';
});
afterEach(() => {
  delete document.documentElement.dataset.uiDensity;
});

const people = [
  { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
  { id: '2', name: 'Grace Hopper', role: 'Admiral' },
  { id: '3', name: 'Alan Turing', role: 'Mathematician' },
];
const columns = [
  { id: 'name', header: 'Name' },
  { id: 'role', header: 'Role' },
];

/** Undersized targets under `root`, by the selector they must match. */
const small = (root: HTMLElement) => findTargets(root).filter((t) => t.small);

describe('PA-14 targets pass through the spacing exception in compact density', () => {
  test('checkbox boxes in a group', async () => {
    const el = await fixture(html`
      <ui-checkbox-group label="Notify me">
        <ui-checkbox label="Email" size="sm"></ui-checkbox>
        <ui-checkbox label="SMS"></ui-checkbox>
        <ui-checkbox label="Push" size="lg" checked></ui-checkbox>
      </ui-checkbox-group>
    `);
    await frame();
    expect(small(el).map((t) => t.el.getAttribute('part'))).toContain('control');
    expect(formatTargetSizeFailures(targetSizeFailures(el))).toBe('');
  });

  test('small switches in a column', async () => {
    const el = await fixture(html`
      <div style="display: grid; gap: var(--ui-space-gap-sm)">
        <ui-switch label="Wi-Fi" size="sm" checked></ui-switch>
        <ui-switch label="Bluetooth" size="sm"></ui-switch>
      </div>
    `);
    await frame();
    expect(small(el)).toHaveLength(2);
    expect(formatTargetSizeFailures(targetSizeFailures(el))).toBe('');
  });

  test('table row checkboxes', async () => {
    const el = await fixture(html`
      <ui-table label="Members" selection="multiple" .columns=${columns} .rows=${people}></ui-table>
    `);
    await frame();
    // "Select all" and one box per row.
    expect(small(el)).toHaveLength(4);
    expect(formatTargetSizeFailures(targetSizeFailures(el))).toBe('');
  });

  test('data grid row checkboxes', async () => {
    const el = await fixture<UiDataGrid<(typeof people)[number]>>(html`
      <ui-data-grid
        label="Members"
        selection="multiple"
        style="--ui-data-grid-height: 16rem"
        .columns=${columns}
        .rows=${people}
      ></ui-data-grid>
    `);
    await expect.poll(() => small(el).length).toBe(4);
    expect(formatTargetSizeFailures(targetSizeFailures(el))).toBe('');
  });

  test('selectable tags in a wrapping row', async () => {
    const el = await fixture(html`
      <div
        role="group"
        aria-label="Status filter"
        style="display: flex; flex-wrap: wrap; gap: var(--ui-space-gap-sm)"
      >
        <ui-tag selectable selected>Open</ui-tag>
        <ui-tag selectable>In review</ui-tag>
        <ui-tag selectable>Closed</ui-tag>
      </div>
    `);
    await frame();
    expect(small(el)).toHaveLength(3);
    expect(formatTargetSizeFailures(targetSizeFailures(el))).toBe('');
  });
});

test('the check fails when small targets lose their spacing', async () => {
  // Stacked in 20 px rows: 22 px tall tags with centres 20 px apart, so their circles overlap.
  const el = await fixture(html`
    <div
      role="group"
      aria-label="Status filter"
      style="display: grid; grid-auto-rows: 20px; justify-items: start"
    >
      <ui-tag selectable>Open</ui-tag>
      <ui-tag selectable>Closed</ui-tag>
    </div>
  `);
  await frame();
  expect(targetSizeFailures(el).map((f) => f.path)).toEqual([
    'ui-tag >> button[part=control]',
    'ui-tag >> button[part=control]',
  ]);
});
