// Browser tests for ui-popover (TDD §11, §12, §21): a non-modal `dialog` panel in the top
// layer opened from a slotted trigger, anchor positioning, light dismiss, cancelable close,
// focus management and the trigger's ARIA state.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import './define.js';
import { UiPopover, popoverKeyboard } from './popover.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const isOpen = (el: UiPopover) => part(el, 'panel').matches(':popover-open');

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

async function popover(content = html`<p>Filter the list.</p>`) {
  const wrapper = await fixture<HTMLDivElement>(html`
    <div>
      <button id="before">Before</button>
      <ui-popover label="Filters">
        <button slot="trigger">Filters</button>
        ${content}
      </ui-popover>
      <button id="after">After</button>
    </div>
  `);
  const el = wrapper.querySelector('ui-popover')!;
  await el.updateComplete;
  const trigger = el.querySelector<HTMLButtonElement>('[slot="trigger"]')!;
  return { wrapper, el, trigger };
}

/** Records `ui-open` and `ui-close` (with `detail.source`) on the document. */
function recordEvents() {
  const events: string[] = [];
  const onOpen = () => events.push('ui-open');
  const onClose = (event: Event) =>
    events.push(`ui-close:${(event as CustomEvent<{ source: string }>).detail.source}`);
  document.addEventListener('ui-open', onOpen);
  document.addEventListener('ui-close', onClose);
  return {
    events,
    stop: () => {
      document.removeEventListener('ui-open', onOpen);
      document.removeEventListener('ui-close', onClose);
    },
  };
}

afterEach(() => vi.restoreAllMocks());

describe('ui-popover', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults', async () => {
      const { el } = await popover();
      expect(customElements.get('ui-popover')).toBe(UiPopover);
      expect(el.open).toBe(false);
      expect(el.placement).toBe('block-end');
      expect(isOpen(el)).toBe(false);
      expect(part(el, 'panel').getAttribute('popover')).toBe('auto');
      expect(part(el, 'label').hidden).toBe(true);
    });

    test('the open panel is a dialog named by the label attribute', async () => {
      const { el } = await popover();
      el.show();
      await expect.element(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
      expect(part(el, 'panel').getAttribute('aria-label')).toBe('Filters');
    });

    test('the label slot shows a heading that names the panel', async () => {
      const el = await fixture<UiPopover>(html`
        <ui-popover open>
          <button slot="trigger">Details</button>
          <span slot="label">Order details</span>
          <p>Shipped today.</p>
        </ui-popover>
      `);
      await expect.element(page.getByRole('dialog', { name: 'Order details' })).toBeVisible();
      expect(part(el, 'label').hidden).toBe(false);
      expect(part(el, 'panel').hasAttribute('aria-label')).toBe(false);
    });

    test('gives the trigger aria-haspopup and aria-expanded, kept up to date', async () => {
      const { el, trigger } = await popover();
      expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      el.open = true;
      await el.updateComplete;
      await expect
        .element(page.getByRole('button', { name: 'Filters', expanded: true }))
        .toBeVisible();
    });

    test("keeps the author's aria-haspopup and moves aria-expanded to a new trigger", async () => {
      const el = await fixture<UiPopover>(html`
        <ui-popover label="Menu">
          <button slot="trigger" aria-haspopup="true" id="one">One</button>
        </ui-popover>
      `);
      const one = el.querySelector('#one')!;
      expect(one.getAttribute('aria-haspopup')).toBe('true');
      const two = document.createElement('button');
      two.slot = 'trigger';
      one.replaceWith(two);
      await expect.poll(() => two.getAttribute('aria-expanded')).toBe('false');
      expect(one.hasAttribute('aria-expanded')).toBe(false);
    });

    test('reflects open and placement', async () => {
      const { el } = await popover();
      el.open = true;
      el.placement = 'inline-end';
      await el.updateComplete;
      expect(el.hasAttribute('open')).toBe(true);
      expect(el.getAttribute('placement')).toBe('inline-end');
      expect(isOpen(el)).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
    });

    test('warns in development without a name', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-popover><button slot="trigger">Info</button></ui-popover>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-popover> needs a name'));
    });
  });

  describe('opening and closing', () => {
    test('clicking the trigger opens the panel, fires ui-open and focuses the panel', async () => {
      const { el, trigger } = await popover();
      const { events, stop } = recordEvents();
      await userEvent.click(trigger);
      stop();
      expect(isOpen(el)).toBe(true);
      expect(el.open).toBe(true);
      expect(events).toEqual(['ui-open']);
      expect(active()).toBe(part(el, 'panel'));
    });

    test('an autofocus element in the content gets focus on open', async () => {
      // eslint-disable-next-line lit-a11y/no-autofocus -- the popover's own autofocus support
      const { el, trigger } = await popover(html`<input aria-label="Search" autofocus />`);
      await userEvent.click(trigger);
      expect(isOpen(el)).toBe(true);
      expect(document.activeElement).toBe(el.querySelector('input'));
    });

    test('clicking the trigger again closes it and returns focus to the trigger', async () => {
      const { el, trigger } = await popover();
      await userEvent.click(trigger);
      const { events, stop } = recordEvents();
      await userEvent.click(trigger);
      stop();
      expect(isOpen(el)).toBe(false);
      expect(el.open).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      // Chromium light-dismisses on pointerdown; a keyboard activation closes it as `trigger`.
      expect(events).toHaveLength(1);
      expect(document.activeElement).toBe(trigger);
    });

    test('Enter on the trigger toggles it with trigger as the source', async () => {
      const { el, trigger } = await popover(html`<button id="inside">Apply</button>`);
      await userEvent.click(trigger);
      trigger.focus();
      const { events, stop } = recordEvents();
      await userEvent.keyboard('{Enter}');
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual(['ui-close:trigger']);
    });

    test('an outside click closes it with a light-dismiss ui-close', async () => {
      const { el, trigger, wrapper } = await popover();
      await userEvent.click(trigger);
      const { events, stop } = recordEvents();
      const after = wrapper.querySelector<HTMLButtonElement>('#after')!;
      await userEvent.click(after);
      stop();
      expect(isOpen(el)).toBe(false);
      expect(el.open).toBe(false);
      expect(events).toEqual(['ui-close:light-dismiss']);
      expect(document.activeElement).toBe(after);
    });

    test('clicks inside the panel keep it open', async () => {
      const { el, trigger } = await popover(html`<button id="inside">Apply</button>`);
      await userEvent.click(trigger);
      await userEvent.click(el.querySelector('#inside')!);
      expect(isOpen(el)).toBe(true);
    });

    test('Escape inside closes it as escape and returns focus to the trigger', async () => {
      const { el, trigger } = await popover(html`<button id="inside">Apply</button>`);
      await userEvent.click(trigger);
      el.querySelector<HTMLButtonElement>('#inside')!.focus();
      const { events, stop } = recordEvents();
      await userEvent.keyboard('{Escape}');
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual(['ui-close:escape']);
      expect(document.activeElement).toBe(trigger);
    });

    test('cancelling ui-close keeps it open after Escape and after the trigger', async () => {
      const { el, trigger } = await popover();
      await userEvent.click(trigger);
      const keepOpen = (event: Event) => event.preventDefault();
      el.addEventListener('ui-close', keepOpen);
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(true);
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      expect(isOpen(el)).toBe(true);
      el.removeEventListener('ui-close', keepOpen);
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(false);
    });

    test('Escape with focus elsewhere is a light dismiss and leaves focus there', async () => {
      const { el, wrapper } = await popover();
      el.show();
      const before = wrapper.querySelector<HTMLButtonElement>('#before')!;
      before.focus();
      const { events, stop } = recordEvents();
      await userEvent.keyboard('{Escape}');
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual(['ui-close:light-dismiss']);
      expect(document.activeElement).toBe(before);
    });

    test('show(), hide(), toggle() and open fire nothing and do not move focus', async () => {
      const { el, wrapper } = await popover();
      const before = wrapper.querySelector<HTMLButtonElement>('#before')!;
      before.focus();
      const { events, stop } = recordEvents();
      el.show();
      expect(isOpen(el)).toBe(true);
      el.hide();
      expect(isOpen(el)).toBe(false);
      el.toggle();
      expect(isOpen(el)).toBe(true);
      el.toggle();
      el.open = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      el.open = false;
      await el.updateComplete;
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual([]);
      expect(document.activeElement).toBe(before);
    });

    test('a click on the trigger of a nested popover keeps the outer one open', async () => {
      const outer = await fixture<UiPopover>(html`
        <ui-popover label="Outer">
          <button slot="trigger">Outer</button>
          <ui-popover label="Inner">
            <button slot="trigger">Inner</button>
            <p>Nested</p>
          </ui-popover>
        </ui-popover>
      `);
      const inner = outer.querySelector('ui-popover')!;
      await userEvent.click(page.getByRole('button', { name: 'Outer' }));
      await userEvent.click(page.getByRole('button', { name: 'Inner' }));
      expect([isOpen(outer), isOpen(inner)]).toEqual([true, true]);
      await userEvent.keyboard('{Escape}');
      expect([isOpen(outer), isOpen(inner)]).toEqual([true, false]);
      await userEvent.keyboard('{Escape}');
      expect([isOpen(outer), isOpen(inner)]).toEqual([false, false]);
    });

    test('puts the ARIA state on the inner button of a ui-button trigger', async () => {
      const el = await fixture<UiPopover>(html`
        <ui-popover label="Share">
          <ui-button slot="trigger">Share</ui-button>
          <p>Link copied.</p>
        </ui-popover>
      `);
      const share = page.getByRole('button', { name: 'Share' });
      await expect.element(share).toHaveAttribute('aria-expanded', 'false');
      await expect.element(share).toHaveAttribute('aria-haspopup', 'dialog');
      await userEvent.click(share);
      expect(isOpen(el)).toBe(true);
      await expect.element(share).toHaveAttribute('aria-expanded', 'true');
      expect(el.querySelector('ui-button')!.hasAttribute('aria-expanded')).toBe(false);
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(el.querySelector('ui-button')!.shadowRoot!.querySelector('button'));
    });
  });

  describe('keyboard', () => {
    test('every key in popoverKeyboard works', async () => {
      const { el, trigger } = await popover(html`<button id="inside">Apply</button>`);
      await testKeyboardMap(el, popoverKeyboard, {
        setup: async ({ key }) => {
          el.hide();
          trigger.focus();
          if (key === 'Escape') {
            await userEvent.keyboard('{Enter}');
            expect(isOpen(el)).toBe(true);
          }
        },
        expect: {
          Enter: () => {
            expect(isOpen(el)).toBe(true);
            expect(active()).toBe(part(el, 'panel'));
          },
          ' ': () => {
            expect(isOpen(el)).toBe(true);
            expect(active()).toBe(part(el, 'panel'));
          },
          Escape: () => {
            expect(isOpen(el)).toBe(false);
            expect(document.activeElement).toBe(trigger);
          },
        },
      });
    });
  });

  describe('placement', () => {
    async function placed(placement: string, dir = 'ltr') {
      const el = await fixture<UiPopover>(html`
        <ui-popover label="Info" placement=${placement} dir=${dir} style="margin: 200px 300px">
          <button slot="trigger">Info</button>
          <p style="margin: 0">Details</p>
        </ui-popover>
      `);
      el.show();
      const panel = part(el, 'panel');
      const a = el.querySelector('button')!.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const style = getComputedStyle(panel) as CSSStyleDeclaration & Record<string, string>;
      // Shown when a placement assertion fails, to tell engines' anchor-positioning apart.
      const debug = JSON.stringify({
        rtlMatches: el.matches(':dir(rtl)'),
        direction: style.direction,
        positionArea: style.getPropertyValue('position-area'),
        justifySelf: style.justifySelf,
        position: style.position,
        insets: [style.top, style.right, style.bottom, style.left],
        anchor: [a.left, a.right, a.top, a.bottom].map(Math.round),
        panel: [p.left, p.right, p.top, p.bottom].map(Math.round),
      });
      return { a, p, debug };
    }

    // TEMPORARY: what Firefox does with RTL panels over time and under variations.
    async function probe(): Promise<string> {
      const el = await fixture<UiPopover>(html`
        <ui-popover label="Info" dir="rtl" style="margin: 200px 300px">
          <button slot="trigger">Info</button>
          <p style="margin: 0">Details</p>
        </ui-popover>
      `);
      const panel = part(el, 'panel');
      const x = () => Math.round(panel.getBoundingClientRect().left);
      const frames = () =>
        new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const out: Record<string, unknown> = {
        anchorX: Math.round(el.querySelector('button')!.getBoundingClientRect().left),
        supports: CSS.supports('position-area: span-left bottom'),
      };
      el.show();
      out.sync = x();
      await el.updateComplete;
      await frames();
      out.afterFrames = x();
      el.hide();
      await frames();
      el.show();
      await frames();
      out.reopen = x();
      panel.style.inset = '0 0 auto auto';
      await frames();
      out.inlineInset = x();
      panel.style.justifySelf = 'end';
      panel.style.inset = '0';
      await frames();
      out.justifyEnd = x();
      panel.style.setProperty('position-area', 'left');
      panel.style.justifySelf = 'right';
      await frames();
      out.singleLeftRight = x();
      panel.style.cssText =
        'position-area: none; inset: auto; right: anchor(right); top: anchor(bottom); left: auto';
      await frames();
      out.anchorFn = x();
      panel.style.cssText = 'direction: ltr';
      await frames();
      out.ltrPanel = x();
      return JSON.stringify(out);
    }

    test('block-end opens below the trigger, aligned to its start (right in RTL)', async () => {
      const { a, p } = await placed('block-end');
      expect(p.top).toBeGreaterThanOrEqual(a.bottom);
      expect(Math.round(p.left)).toBe(Math.round(a.left));
      const rtl = await placed('block-end', 'rtl');
      expect(Math.round(rtl.p.right), rtl.debug + ' PROBE ' + (await probe())).toBe(
        Math.round(rtl.a.right),
      );
    });

    test('block-start opens above the trigger', async () => {
      const { a, p } = await placed('block-start');
      expect(p.bottom).toBeLessThanOrEqual(a.top);
    });

    test('inline-end opens after the trigger, mirrored under dir="rtl"', async () => {
      const ltr = await placed('inline-end');
      // Rounded: Firefox lays the edges out a fraction of a pixel apart.
      expect(Math.round(ltr.p.left)).toBeGreaterThanOrEqual(Math.round(ltr.a.right));
      const rtl = await placed('inline-end', 'rtl');
      expect(Math.round(rtl.p.right), rtl.debug).toBeLessThanOrEqual(Math.round(rtl.a.left));
      // Next to the trigger, not just somewhere before it.
      expect(rtl.p.right, rtl.debug).toBeGreaterThan(rtl.a.left - 20);
    });

    test('inline-start opens before the trigger', async () => {
      const { a, p } = await placed('inline-start');
      expect(p.right).toBeLessThanOrEqual(a.left);
    });

    test('flips above when there is no room below', async () => {
      const el = await fixture<UiPopover>(html`
        <ui-popover label="Info" style="position: fixed; inset-block-end: 4px">
          <button slot="trigger">Info</button>
          <p style="margin: 0; block-size: 120px">Details</p>
        </ui-popover>
      `);
      el.show();
      const a = el.querySelector('button')!.getBoundingClientRect();
      expect(part(el, 'panel').getBoundingClientRect().bottom).toBeLessThanOrEqual(a.top);
    });
  });

  describe('lifecycle', () => {
    test('closes when removed while open, without events, and adds no document listeners', async () => {
      const add = vi.spyOn(document, 'addEventListener');
      const { el, trigger } = await popover();
      await userEvent.click(trigger);
      const { events, stop } = recordEvents();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual([]);
      expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
      expect(add.mock.calls.filter(([type]) => type === 'keydown')).toEqual([]);
      document.body.append(el);
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      el.remove();
    });
  });
});
