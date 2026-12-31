// Reflow of anchored overlays at 320 CSS px (WCAG 1.4.10; pre-audit PA-16, TDD §11). CSS anchor
// positioning only flips (`position-try-fallbacks`), so a panel that fits on neither side of its
// trigger was cut by the viewport. `OverlayController` now shifts such a panel on the inline
// axis to 8px inside the viewport (core tests check the margin), and the panel stays next to its
// trigger. Every case runs in LTR and RTL with the trigger at the inline start, centre and end.
import '@heliumui/tokens/all.css';
import { html, type TemplateResult } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import '../button/define.js';
import '../combobox/define.js';
import '../date-picker/define.js';
import '../menu/define.js';
import '../popover/define.js';
import '../select/define.js';
import '../tooltip/define.js';

beforeAll(async () => {
  await page.viewport(320, 640);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

type Opened = { panel: HTMLElement; anchor: Element };
type Overlay = HTMLElement & { open: boolean; updateComplete: Promise<boolean> };

const shadow = (el: Element, selector: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(selector)!;

/** Opens the first element matching `tag` and returns its panel and anchor. */
const openIn =
  (tag: string, anchor: string) =>
  async (wrapper: HTMLElement): Promise<Opened> => {
    const el = wrapper.querySelector<Overlay>(tag)!;
    el.open = true;
    await el.updateComplete;
    return { panel: shadow(el, '[part="panel"]'), anchor: shadow(el, anchor) };
  };

const long = 'Save your changes to the document before you leave this page';

const cases: [string, () => TemplateResult, (w: HTMLElement) => Promise<Opened>][] = [
  [
    'ui-tooltip',
    () => html`<ui-tooltip content=${long}><button slot="trigger">Save</button></ui-tooltip>`,
    openIn('ui-tooltip', '.anchor'),
  ],
  [
    'ui-popover',
    () =>
      html`<ui-popover label="Details">
        <button slot="trigger">Details</button>
        <div style="inline-size: 17rem">${long}</div>
      </ui-popover>`,
    openIn('ui-popover', '.anchor'),
  ],
  [
    'ui-select',
    () =>
      html`<ui-select label="Action" style="inline-size: 6rem">
        <ui-option value="save">${long}</ui-option>
      </ui-select>`,
    openIn('ui-select', '[part="control"]'),
  ],
  [
    'ui-combobox',
    () =>
      html`<ui-combobox
        label="Action"
        style="inline-size: 6rem"
        .options=${[{ value: 'save', label: long }]}
      ></ui-combobox>`,
    openIn('ui-combobox', '[part="field"]'),
  ],
  [
    'ui-date-picker',
    () => html`<ui-date-picker label="Date" style="inline-size: 8rem"></ui-date-picker>`,
    openIn('ui-date-picker', '[part="field"]'),
  ],
];

const near = (gap: number) => gap >= -1 && gap <= 12;

describe('anchored panels stay inside a 320px viewport (PA-16)', () => {
  for (const dir of ['ltr', 'rtl']) {
    for (const edge of ['start', 'center', 'end']) {
      const justify = edge === 'center' ? edge : `flex-${edge}`;
      for (const [name, template, open] of cases) {
        test(`${name}, trigger at the inline ${edge}, ${dir}`, async () => {
          const wrapper = await fixture<HTMLDivElement>(html`
            <div
              dir=${dir}
              style="display: flex; justify-content: ${justify}; padding-block: 120px"
            >
              ${template()}
            </div>
          `);
          const { panel, anchor } = await open(wrapper);
          const vw = document.documentElement.clientWidth;
          const inside = () => {
            const p = panel.getBoundingClientRect();
            return Math.round(p.left) >= 0 && Math.round(p.right) <= vw;
          };
          // On failure, say where the panel ended up and why it could not fit.
          const where = () => {
            const p = panel.getBoundingClientRect();
            const a = anchor.getBoundingClientRect();
            const root = document.documentElement;
            return `panel ${p.left}..${p.right} (${p.width}) trigger ${a.left}..${a.right} vw ${vw} (now ${root.clientWidth}, window ${innerWidth}, scroll ${root.scrollWidth}x${root.scrollHeight}) transform '${panel.style.transform}'`;
          };
          await expect
            .poll(inside)
            .toBe(true)
            .catch(() => {
              expect.fail(`outside the viewport: ${where()}`);
            });
          const p = panel.getBoundingClientRect();
          const a = anchor.getBoundingClientRect();
          const debug = `${dir} panel ${p.left}..${p.right} trigger ${a.left}..${a.right}`;
          // Still at its trigger: next to it on the block axis, overlapping it on the inline axis.
          expect(near(p.top - a.bottom) || near(a.top - p.bottom), debug).toBe(true);
          expect(p.left < a.right && p.right > a.left, debug).toBe(true);
        });
      }

      test(`ui-menu submenu, menu at the inline ${edge}, ${dir}`, async () => {
        const wrapper = await fixture<HTMLDivElement>(html`
          <div dir=${dir} style="display: flex; justify-content: ${justify}">
            <ui-menu>
              <ui-button slot="trigger">Share</ui-button>
              <ui-menu-item value="share">
                Share with the team
                <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
                <ui-menu-item slot="submenu" value="link">Copy link</ui-menu-item>
              </ui-menu-item>
            </ui-menu>
          </div>
        `);
        const menu = wrapper.querySelector<Overlay>('ui-menu')!;
        menu.open = true;
        await menu.updateComplete;
        const item = menu.querySelector<Overlay>('ui-menu-item')!;
        item.open = true;
        await item.updateComplete;
        const panel = shadow(item, '[part="panel"]');
        const vw = document.documentElement.clientWidth;
        await expect
          .poll(() => {
            const p = panel.getBoundingClientRect();
            return Math.round(p.left) >= 0 && Math.round(p.right) <= vw;
          })
          .toBe(true);
        // Still aligned with its item on the block axis.
        const p = panel.getBoundingClientRect();
        expect(Math.abs(p.top - item.getBoundingClientRect().top)).toBeLessThanOrEqual(8);
      });
    }
  }
});
