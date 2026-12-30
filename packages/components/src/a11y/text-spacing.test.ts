// Text spacing (WCAG 1.4.12) and reflow at 320 CSS px (1.4.10), pre-audit PA-04 and PA-05. The
// WCAG text-spacing values are applied to the document and to every shadow root, as the
// pre-audit sweep did.
import '@heliumui/tokens/all.css';
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import '../data-grid/define.js';
import '../file-upload/define.js';
import type { ColumnDef, UiDataGrid } from '../data-grid/data-grid.js';
import type { UiFileUpload } from '../file-upload/file-upload.js';

const spacing = new CSSStyleSheet();
spacing.replaceSync(`
  * {
    line-height: 1.5 !important;
    letter-spacing: 0.12em !important;
    word-spacing: 0.16em !important;
  }
  p {
    margin-block-end: 2em !important;
  }
`);

/** Adds the WCAG 1.4.12 spacing to `root` and every open shadow root below it. */
function applyTextSpacing(root: Document | ShadowRoot = document) {
  if (!root.adoptedStyleSheets.includes(spacing)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, spacing];
  }
  for (const el of root.querySelectorAll('*')) if (el.shadowRoot) applyTextSpacing(el.shadowRoot);
}

const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

beforeEach(async () => {
  await page.viewport(320, 640);
});

afterEach(async () => {
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== spacing);
  await page.viewport(414, 896);
});

describe('ui-file-upload file names (PA-05)', () => {
  const names = [
    'quarterly-report-final-version-reviewed-by-legal-2026-12-30-signed.pdf',
    'Minutes of the board meeting held on the thirtieth of December.docx',
  ];

  for (const spaced of [false, true]) {
    test(`wrap in full at 320px${spaced ? ' with text spacing' : ''}`, async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" multiple></ui-file-upload>`,
      );
      const input = el.shadowRoot!.querySelector('input')!;
      const dt = new DataTransfer();
      for (const name of names) dt.items.add(new File(['x'], name));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await el.updateComplete;
      if (spaced) applyTextSpacing();
      await frame();

      const rows = [...el.shadowRoot!.querySelectorAll('li')];
      expect(rows).toHaveLength(2);
      const host = el.getBoundingClientRect();
      expect(host.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
      for (const [i, row] of rows.entries()) {
        const name = row.querySelector<HTMLElement>('.name')!;
        expect(name.textContent).toBe(names[i]);
        // Nothing is cut off: no hidden overflow in the name or the row, and the name wraps.
        expect(name.scrollWidth, names[i]).toBeLessThanOrEqual(name.clientWidth + 1);
        expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth + 1);
        expect(getComputedStyle(name).textOverflow).not.toBe('ellipsis');
        const lineHeight = parseFloat(getComputedStyle(name).lineHeight);
        expect(name.getBoundingClientRect().height).toBeGreaterThan(lineHeight * 1.5);
        // The row's buttons stay inside the row, at its inline end.
        const actions = row.querySelector('.actions')!.getBoundingClientRect();
        expect(actions.right).toBeLessThanOrEqual(row.getBoundingClientRect().right);
        expect(actions.left).toBeGreaterThanOrEqual(name.getBoundingClientRect().right - 1);
      }
    });
  }
});

describe('ui-data-grid truncated cells (PA-04)', () => {
  test('keep their full text for assistive technology under text spacing', async () => {
    type Row = { id: string; due: string; owner: string };
    const columns: ColumnDef<Row>[] = [
      { id: 'due', header: 'Due date of the next review', width: 80 },
      { id: 'owner', header: 'Owner', width: 80 },
    ];
    const rows: Row[] = [{ id: '1', due: 'Thursday, 30 December 2026', owner: 'Alexandra Smith' }];
    const el = await fixture<UiDataGrid<Row>>(
      html`<ui-data-grid
        label="Reviews"
        style="--ui-data-grid-height: 12rem"
        .columns=${columns}
        .rows=${rows}
      ></ui-data-grid>`,
    );
    await el.updateComplete;
    applyTextSpacing();
    await frame();

    // Visually truncated (accepted, PA-04; the user can widen the column) ...
    const cell = [...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="gridcell"]')].find((c) =>
      c.textContent!.includes('Thursday'),
    )!;
    expect(cell.scrollWidth).toBeGreaterThan(cell.clientWidth);
    // ... but the full text is the cell's and the header's accessible name.
    await expect
      .element(page.getByRole('gridcell', { name: 'Thursday, 30 December 2026', exact: true }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole('columnheader', { name: 'Due date of the next review' }))
      .toBeInTheDocument();
  });
});
