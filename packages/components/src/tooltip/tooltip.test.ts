// Browser tests for ui-tooltip (TDD §11, §12, §20, §21): a manual popover that describes its
// slotted trigger (aria-description, never the name), shown on hover after a delay and at once
// on keyboard focus, hoverable and dismissible (WCAG 1.4.13), and the trigger's description.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import '../icon-button/define.js';
import './define.js';
import { UiTooltip, tooltipKeyboard } from './tooltip.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const isOpen = (el: UiTooltip) => part(el, 'panel').matches(':popover-open');

async function tooltip(attrs = { delay: 500 }) {
  const wrapper = await fixture<HTMLDivElement>(html`
    <div style="padding: 80px">
      <button id="before">Before</button>
      <ui-tooltip content="Save your changes" delay=${attrs.delay}>
        <button slot="trigger">Save</button>
      </ui-tooltip>
      <button id="after">After</button>
    </div>
  `);
  const el = wrapper.querySelector('ui-tooltip')!;
  await el.updateComplete;
  const trigger = el.querySelector<HTMLButtonElement>('[slot="trigger"]')!;
  await expect.poll(() => trigger.getAttribute('aria-description')).toBe('Save your changes');
  // The pointer stays where an earlier test left it; start away from the tooltip (crossing the
  // trigger on the way shows nothing, because leaving cancels the delay).
  await userEvent.hover(wrapper.querySelector('#before')!);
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

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Fakes the tooltip's hover and grace timers (no real waiting in tests). */
const fakeTimers = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

describe('ui-tooltip', () => {
  describe('rendering and description', () => {
    test('defines the tag with the documented defaults', async () => {
      const el = await fixture<UiTooltip>(html`
        <ui-tooltip content="Hi"><button slot="trigger">A</button></ui-tooltip>
      `);
      expect(customElements.get('ui-tooltip')).toBe(UiTooltip);
      expect(el.placement).toBe('block-start');
      expect(el.delay).toBe(500);
      expect(el.disabled).toBe(false);
      expect(el.open).toBe(false);
      expect(part(el, 'panel').getAttribute('popover')).toBe('manual');
      expect(part(el, 'panel').getAttribute('role')).toBe('tooltip');
      expect(isOpen(el)).toBe(false);
    });

    test('describes the trigger without changing its name', async () => {
      await tooltip();
      const save = page.getByRole('button', { name: 'Save' });
      await expect.element(save).toHaveAccessibleName('Save');
      await expect.element(save).toHaveAccessibleDescription('Save your changes');
    });

    test('describes the inner button of a ui-icon-button, which keeps its label', async () => {
      const el = await fixture<UiTooltip>(html`
        <ui-tooltip content="Deletes the file for everyone">
          <ui-icon-button slot="trigger" label="Delete"><span>x</span></ui-icon-button>
        </ui-tooltip>
      `);
      const button = page.getByRole('button', { name: 'Delete' });
      await expect.element(button).toHaveAccessibleDescription('Deletes the file for everyone');
      expect(el.querySelector('ui-icon-button')!.hasAttribute('aria-description')).toBe(false);
    });

    test('takes its text from the default slot and follows changes', async () => {
      const el = await fixture<UiTooltip>(html`
        <ui-tooltip><button slot="trigger">Help</button>Opens <b>the</b> guide</ui-tooltip>
      `);
      const trigger = el.querySelector('button')!;
      await expect.poll(() => trigger.getAttribute('aria-description')).toBe('Opens the guide');
      el.querySelector('b')!.textContent = 'a';
      await expect.poll(() => trigger.getAttribute('aria-description')).toBe('Opens a guide');
      el.content = 'Overrides the slot';
      await el.updateComplete;
      expect(trigger.getAttribute('aria-description')).toBe('Overrides the slot');
    });

    test("keeps the author's aria-description", async () => {
      const el = await fixture<UiTooltip>(html`
        <ui-tooltip content="Tip">
          <button slot="trigger" aria-description="Mine">A</button>
        </ui-tooltip>
      `);
      await el.updateComplete;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(el.querySelector('button')!.getAttribute('aria-description')).toBe('Mine');
    });

    test('moves the description to a new trigger and off the old one', async () => {
      const { el, trigger } = await tooltip();
      const next = document.createElement('button');
      next.slot = 'trigger';
      next.textContent = 'Next';
      trigger.replaceWith(next);
      await expect.poll(() => next.getAttribute('aria-description')).toBe('Save your changes');
      expect(trigger.hasAttribute('aria-description')).toBe(false);
      expect(el.isConnected).toBe(true);
    });

    test('disabled: removes the description and never shows', async () => {
      const { el, trigger } = await tooltip();
      el.show();
      el.disabled = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      expect(trigger.hasAttribute('aria-description')).toBe(false);
      await userEvent.hover(trigger);
      trigger.blur();
      await userEvent.keyboard('{Tab}');
      expect(isOpen(el)).toBe(false);
    });

    test('warns in development without text', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-tooltip><button slot="trigger">A</button></ui-tooltip>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-tooltip> needs text'));
    });

    test('reflects content, placement, delay, disabled and open', async () => {
      const { el } = await tooltip();
      el.placement = 'inline-end';
      el.delay = 300;
      el.open = true;
      await el.updateComplete;
      expect(el.getAttribute('content')).toBe('Save your changes');
      expect(el.getAttribute('placement')).toBe('inline-end');
      expect(el.getAttribute('delay')).toBe('300');
      expect(el.hasAttribute('open')).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
      el.disabled = true;
      await el.updateComplete;
      expect(el.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('showing and hiding', () => {
    test('hovering the trigger shows it after the delay and fires ui-open', async () => {
      const { el, trigger } = await tooltip({ delay: 150 });
      fakeTimers();
      const { events, stop } = recordEvents();
      await userEvent.hover(trigger);
      vi.advanceTimersByTime(149);
      expect(isOpen(el)).toBe(false);
      vi.advanceTimersByTime(1);
      expect(isOpen(el)).toBe(true);
      stop();
      expect(events).toEqual(['ui-open']);
      vi.useRealTimers(); // expect.element polls with timers
      await expect.element(page.getByRole('tooltip')).toBeVisible();
    });

    test('leaving before the delay shows nothing', async () => {
      const { el, trigger, wrapper } = await tooltip({ delay: 300 });
      fakeTimers();
      await userEvent.hover(trigger);
      await userEvent.hover(wrapper.querySelector('#after')!);
      vi.advanceTimersByTime(400);
      expect(isOpen(el)).toBe(false);
    });

    test('stays open while the pointer moves onto the tooltip, hides after it leaves both', async () => {
      const { el, trigger, wrapper } = await tooltip();
      fakeTimers();
      await userEvent.hover(trigger);
      vi.advanceTimersByTime(500);
      expect(isOpen(el)).toBe(true);
      await userEvent.hover(part(el, 'panel'));
      vi.advanceTimersByTime(200);
      expect(isOpen(el)).toBe(true);
      const { events, stop } = recordEvents();
      await userEvent.hover(wrapper.querySelector('#after')!);
      vi.advanceTimersByTime(99);
      expect(isOpen(el)).toBe(true);
      vi.advanceTimersByTime(1);
      expect(isOpen(el)).toBe(false);
      stop();
      expect(events).toEqual(['ui-close:pointer']);
    });

    test('keyboard focus shows it at once; blur hides it', async () => {
      const { el, wrapper } = await tooltip({ delay: 5000 });
      wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
      const { events, stop } = recordEvents();
      await userEvent.keyboard('{Tab}');
      expect(isOpen(el)).toBe(true);
      await userEvent.keyboard('{Tab}');
      expect(isOpen(el)).toBe(false);
      expect(document.activeElement).toBe(wrapper.querySelector('#after'));
      stop();
      expect(events).toEqual(['ui-open', 'ui-close:blur']);
    });

    test('a click (pointer focus) does not show it at once', async () => {
      const { el, trigger } = await tooltip({ delay: 5000 });
      await userEvent.click(trigger);
      expect(document.activeElement).toBe(trigger);
      expect(isOpen(el)).toBe(false);
    });

    test('Escape hides it, keeps focus on the trigger, and is cancelable', async () => {
      const { el, trigger, wrapper } = await tooltip();
      wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
      await userEvent.keyboard('{Tab}');
      expect(isOpen(el)).toBe(true);
      const keep = (event: Event) => event.preventDefault();
      el.addEventListener('ui-close', keep);
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(true);
      el.removeEventListener('ui-close', keep);
      const { events, stop } = recordEvents();
      await userEvent.keyboard('{Escape}');
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual(['ui-close:escape']);
      expect(document.activeElement).toBe(trigger);
    });

    test('pointer leaving keeps it while the trigger has keyboard focus', async () => {
      const { el, trigger, wrapper } = await tooltip();
      fakeTimers();
      await userEvent.hover(trigger);
      wrapper.querySelector<HTMLButtonElement>('#before')!.focus();
      await userEvent.keyboard('{Tab}');
      expect(isOpen(el)).toBe(true);
      await userEvent.hover(wrapper.querySelector('#after')!);
      vi.advanceTimersByTime(200);
      expect(isOpen(el)).toBe(true);
    });

    test('works with a ui-button trigger and keyboard focus', async () => {
      const el = await fixture<UiTooltip>(html`
        <div>
          <button>Before</button>
          <ui-tooltip content="Ctrl+S"><ui-button slot="trigger">Save</ui-button></ui-tooltip>
        </div>
      `);
      const tip = el.querySelector('ui-tooltip')!;
      el.querySelector('button')!.focus();
      await userEvent.keyboard('{Tab}');
      expect(isOpen(tip)).toBe(true);
      await expect
        .element(page.getByRole('button', { name: 'Save' }))
        .toHaveAccessibleDescription('Ctrl+S');
    });

    test('show(), hide() and open fire nothing', async () => {
      const { el } = await tooltip();
      const { events, stop } = recordEvents();
      el.show();
      expect(isOpen(el)).toBe(true);
      el.hide();
      expect(isOpen(el)).toBe(false);
      el.open = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      el.open = false;
      await el.updateComplete;
      stop();
      expect(isOpen(el)).toBe(false);
      expect(events).toEqual([]);
    });

    test('opens above the trigger by default, centred, and below with block-end', async () => {
      const { el, trigger } = await tooltip();
      el.show();
      const a = trigger.getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(p.bottom).toBeLessThanOrEqual(a.top);
      expect(Math.abs((p.left + p.right) / 2 - (a.left + a.right) / 2)).toBeLessThan(1);
      el.placement = 'block-end';
      await el.updateComplete;
      expect(part(el, 'panel').getBoundingClientRect().top).toBeGreaterThanOrEqual(a.bottom);
    });

    test('inline-end opens after the trigger, mirrored under dir="rtl"', async () => {
      const { el, trigger } = await tooltip();
      el.placement = 'inline-end';
      el.show();
      await el.updateComplete;
      expect(part(el, 'panel').getBoundingClientRect().left).toBeGreaterThanOrEqual(
        trigger.getBoundingClientRect().right,
      );
      // A new tooltip whose direction is set before it opens, as in ui-popover's test: Firefox
      // does not re-place an already open top-layer panel when only its direction changes.
      const rtl = await tooltip();
      rtl.el.dir = 'rtl';
      rtl.el.placement = 'inline-end';
      rtl.el.show();
      await rtl.el.updateComplete;
      const panel = part(rtl.el, 'panel').getBoundingClientRect();
      const anchor = rtl.trigger.getBoundingClientRect();
      expect(Math.round(panel.right)).toBeLessThanOrEqual(Math.round(anchor.left));
      // Next to the trigger (a 4px gap), not just somewhere before it.
      expect(panel.right).toBeGreaterThan(anchor.left - 8);
    });

    test('stays centred on the trigger under dir="rtl"', async () => {
      const { el, trigger } = await tooltip();
      el.dir = 'rtl';
      el.show();
      await el.updateComplete;
      const a = trigger.getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(p.bottom).toBeLessThanOrEqual(a.top);
      expect(Math.abs((p.left + p.right) / 2 - (a.left + a.right) / 2)).toBeLessThan(1);
    });
  });

  describe('keyboard', () => {
    test('every key in tooltipKeyboard works', async () => {
      const { el, trigger, wrapper } = await tooltip();
      const before = wrapper.querySelector<HTMLButtonElement>('#before')!;
      await testKeyboardMap(el, tooltipKeyboard, {
        setup: async () => {
          el.hide();
          before.focus();
          await userEvent.keyboard('{Tab}');
          expect(isOpen(el)).toBe(true);
        },
        expect: {
          Escape: () => expect([isOpen(el), document.activeElement]).toEqual([false, trigger]),
        },
      });
    });
  });

  describe('lifecycle', () => {
    test('removes its listeners, observer and timer on disconnect', async () => {
      const { el, trigger } = await tooltip({ delay: 100 });
      fakeTimers();
      const remove = vi.spyOn(el, 'removeEventListener');
      await userEvent.hover(trigger);
      el.remove();
      const removed = remove.mock.calls.map(([type]) => type);
      expect(removed).toEqual(
        expect.arrayContaining(['pointerenter', 'pointerleave', 'focusin', 'focusout']),
      );
      expect(vi.getTimerCount()).toBe(0);
      vi.advanceTimersByTime(200);
      expect(isOpen(el)).toBe(false);
    });

    test('adds a document keydown listener only while shown', async () => {
      const add = vi.spyOn(document, 'addEventListener');
      const remove = vi.spyOn(document, 'removeEventListener');
      const { el } = await tooltip();
      expect(add.mock.calls.filter(([type]) => type === 'keydown')).toEqual([]);
      el.show();
      expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
      el.hide();
      expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
    });
  });
});
