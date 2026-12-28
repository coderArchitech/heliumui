// Browser tests for ui-stepper and ui-step (TDD §8, §12, §21): a list of step buttons, the
// current step, statuses, linear and non-linear navigation, the cancelable `ui-change` hook,
// `next()`/`previous()`, the vertical layout and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiStep, UiStepper, stepperKeyboard } from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const button = (step: UiStep) => part(step, 'control') as HTMLButtonElement;

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

async function render(
  template = html`
    <ui-stepper label="Checkout">
      <ui-step value="cart">Cart</ui-step>
      <ui-step value="shipping">Shipping</ui-step>
      <ui-step value="payment">Payment</ui-step>
      <ui-step value="review">Review</ui-step>
    </ui-stepper>
  `,
) {
  const root = await fixture<HTMLElement>(template);
  const el = root instanceof UiStepper ? root : root.querySelector('ui-stepper')!;
  await settle(el);
  return { el, steps: el.steps };
}

/** Waits for the stepper and its steps, twice: steps ask the stepper to update when they change. */
async function settle(el: UiStepper) {
  for (let i = 0; i < 2; i++) {
    await el.updateComplete;
    await Promise.all(el.steps.map((step) => step.updateComplete));
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-stepper', () => {
  describe('rendering and semantics', () => {
    test('defines the tags with the documented defaults', async () => {
      const { el, steps } = await render();
      expect(customElements.get('ui-stepper')).toBe(UiStepper);
      expect(customElements.get('ui-step')).toBe(UiStep);
      expect([el.label, el.linear, el.orientation]).toEqual(['Checkout', false, 'horizontal']);
      expect([steps[0]!.status, steps[0]!.disabled, steps[0]!.description]).toEqual([
        'incomplete',
        false,
        '',
      ]);
    });

    test('is a named list of steps, each a button with its number', async () => {
      const { el, steps } = await render();
      const list = part(el, 'body');
      expect(list).toHaveAttribute('role', 'list');
      expect(list).toHaveAttribute('aria-label', 'Checkout');
      expect(steps.map((s) => s.getAttribute('role'))).toEqual(Array(4).fill('listitem'));
      expect(steps.map((s) => part(s, 'indicator').textContent!.trim())).toEqual([
        '1',
        '2',
        '3',
        '4',
      ]);
      expect(part(steps[1]!, 'indicator')).toHaveAttribute('aria-hidden', 'true');
      await expect.element(page.getByRole('button', { name: 'Shipping' })).toBeVisible();
    });

    test('has no list name without a label', async () => {
      const { el } = await render(html`<ui-stepper><ui-step>One</ui-step></ui-stepper>`);
      expect(part(el, 'body')).not.toHaveAttribute('aria-label');
    });

    test('marks the step of `value` as current, the first when empty or unknown', async () => {
      const { el, steps } = await render();
      expect(el.value).toBe('cart');
      expect(button(steps[0]!)).toHaveAttribute('aria-current', 'step');
      expect(steps[0]!.matches(':state(current)')).toBe(true);
      el.value = 'payment';
      await settle(el);
      expect(steps.map((s) => button(s).getAttribute('aria-current'))).toEqual([
        null,
        null,
        'step',
        null,
      ]);
      el.value = 'nope';
      await settle(el);
      expect(el.value).toBe('cart');
    });

    test('identifies steps without a value by their index', async () => {
      const { el, steps } = await render(html`
        <ui-stepper value="1"><ui-step>A</ui-step><ui-step>B</ui-step></ui-stepper>
      `);
      expect(button(steps[1]!)).toHaveAttribute('aria-current', 'step');
      const change = vi.fn();
      el.addEventListener('ui-change', (e) => change((e as CustomEvent).detail));
      button(steps[0]!).click();
      expect(change).toHaveBeenCalledWith({ value: '0' });
      expect(el.value).toBe('0');
    });

    test('shows a check mark for complete steps and an exclamation mark for errors', async () => {
      const { steps } = await render(html`
        <ui-stepper>
          <ui-step status="complete" description="Done">A</ui-step>
          <ui-step status="error"><span slot="description">Fix the address</span>B</ui-step>
          <ui-step>C</ui-step>
        </ui-stepper>
      `);
      expect(part(steps[0]!, 'indicator').querySelector('svg')).not.toBeNull();
      expect(part(steps[1]!, 'indicator').textContent!.trim()).toBe('!');
      expect(part(steps[2]!, 'indicator').textContent!.trim()).toBe('3');
      expect(button(steps[0]!)).toHaveAccessibleName('A Done');
      expect(button(steps[1]!)).toHaveAccessibleName('B Fix the address');
      expect(part(steps[2]!, 'description').hidden).toBe(true);
    });

    test('warns when a status has no description that says so', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { steps } = await render(html`
        <ui-stepper
          ><ui-step status="complete" description="Done">A</ui-step><ui-step>B</ui-step></ui-stepper
        >
      `);
      expect(warn).not.toHaveBeenCalled();
      steps[1]!.status = 'error';
      await steps[1]!.updateComplete;
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('has status "error"'));
    });

    test('updates when steps are added or removed', async () => {
      const { el } = await render();
      const step = document.createElement('ui-step');
      step.textContent = 'Gift wrap';
      el.insertBefore(step, el.steps[1]!);
      await settle(el);
      expect(part(el.steps[3]!, 'indicator').textContent!.trim()).toBe('4');
      el.steps[0]!.remove();
      el.value = '';
      await settle(el);
      expect(el.value).toBe('0');
      expect(button(step)).toHaveAttribute('aria-current', 'step');
    });
  });

  describe('navigation', () => {
    test('clicking a step fires a cancelable ui-change and makes it current', async () => {
      const { el, steps } = await render();
      const change = vi.fn();
      el.addEventListener('ui-change', (e) => change((e as CustomEvent).detail));
      await userEvent.click(page.getByRole('button', { name: 'Payment' }));
      expect(change).toHaveBeenCalledWith({ value: 'payment' });
      expect(el.value).toBe('payment');
      await settle(el);
      expect(button(steps[2]!)).toHaveAttribute('aria-current', 'step');
      // The current step fires nothing.
      await userEvent.click(page.getByRole('button', { name: 'Payment' }));
      expect(change).toHaveBeenCalledTimes(1);
    });

    test('ui-change bubbles out of shadow roots and preventDefault() stays on the step', async () => {
      const { el } = await render();
      const event = await new Promise<CustomEvent>((resolve) => {
        el.addEventListener(
          'ui-change',
          (e) => {
            e.preventDefault();
            resolve(e as CustomEvent);
          },
          { once: true },
        );
        button(el.steps[3]!).click();
      });
      expect([event.bubbles, event.composed, event.cancelable]).toEqual([true, true, true]);
      expect(el.value).toBe('cart');
    });

    test('fires nothing when value is set from code', async () => {
      const { el } = await render();
      const change = vi.fn();
      el.addEventListener('ui-change', change);
      el.value = 'review';
      el.next();
      el.previous();
      await settle(el);
      expect(change).not.toHaveBeenCalled();
    });

    test('a disabled step cannot be chosen', async () => {
      const { el, steps } = await render();
      steps[1]!.disabled = true;
      await settle(el);
      expect(button(steps[1]!)).toBeDisabled();
      el.next();
      expect(el.value).toBe('payment');
      el.previous();
      expect(el.value).toBe('cart');
    });

    test('linear: a step is reachable only when every step before it is complete', async () => {
      const { el, steps } = await render();
      el.linear = true;
      await settle(el);
      expect(steps.map((s) => button(s).disabled)).toEqual([false, true, true, true]);
      el.next();
      expect(el.value).toBe('cart');
      steps[0]!.status = 'complete';
      steps[0]!.description = 'Done';
      await settle(el);
      expect(steps.map((s) => button(s).disabled)).toEqual([false, false, true, true]);
      el.next();
      expect(el.value).toBe('shipping');
      // Back is always possible.
      el.previous();
      expect(el.value).toBe('cart');
      el.previous();
      expect(el.value).toBe('cart');
    });

    test('non-linear: next() and previous() stop at the ends', async () => {
      const { el } = await render();
      el.value = 'review';
      await settle(el);
      el.next();
      expect(el.value).toBe('review');
      el.previous();
      expect(el.value).toBe('payment');
    });
  });

  describe('layout', () => {
    test('vertical: steps in a column, connectors down from the indicators', async () => {
      // Unit tests load no tokens: give the connector its size.
      const { el, steps } = await render(html`
        <ui-stepper style="--ui-space-4: 16px; --ui-border-width: 1px">
          <ui-step>A</ui-step><ui-step>B</ui-step><ui-step>C</ui-step><ui-step>D</ui-step>
        </ui-stepper>
      `);
      el.orientation = 'vertical';
      await settle(el);
      expect(steps[0]!.matches(':state(vertical)')).toBe(true);
      const [a, b] = steps.map((s) => s.getBoundingClientRect());
      expect(b!.top).toBeGreaterThanOrEqual(a!.bottom - 0.5);
      const connector = part(steps[0]!, 'connector').getBoundingClientRect();
      expect(connector.height).toBeGreaterThan(0);
      expect(part(steps[3]!, 'connector')).not.toBeVisible();
    });

    test('horizontal: steps follow the inline direction (RTL)', async () => {
      const { steps } = await render(html`
        <div dir="rtl" style="inline-size: 40rem; --ui-space-4: 16px; --ui-border-width: 1px">
          <ui-stepper><ui-step>A</ui-step><ui-step>B</ui-step></ui-stepper>
        </div>
      `);
      const [a, b] = steps.map((s) => button(s).getBoundingClientRect());
      expect(b!.right).toBeLessThanOrEqual(a!.left);
      const connector = part(steps[0]!, 'connector').getBoundingClientRect();
      expect(connector.right).toBeLessThanOrEqual(a!.left + 0.5);
      expect(connector.left).toBeGreaterThanOrEqual(b!.right - 0.5);
    });
  });

  describe('keyboard', () => {
    test('follows stepperKeyboard', async () => {
      const { el, steps } = await render();
      await testKeyboardMap(el, stepperKeyboard, {
        events: ['ui-change'],
        setup: async () => {
          el.value = 'cart';
          await settle(el);
          button(steps[0]!).focus();
        },
        expect: {
          Tab: () => expect(active()).toBe(button(steps[1]!)),
          Enter: () => expect(el.value).toBe('cart'),
          ' ': () => expect(el.value).toBe('cart'),
        },
      });
    });

    test('Enter and Space go to the focused step', async () => {
      const { el, steps } = await render();
      button(steps[1]!).focus();
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('shipping');
      button(steps[2]!).focus();
      await userEvent.keyboard(' ');
      expect(el.value).toBe('payment');
    });

    test('Tab skips steps the user cannot go to', async () => {
      const { el, steps } = await render();
      el.linear = true;
      steps[0]!.status = 'complete';
      steps[0]!.description = 'Done';
      await settle(el);
      button(steps[0]!).focus();
      await userEvent.tab();
      expect(active()).toBe(button(steps[1]!));
      await userEvent.tab();
      expect(steps.some((s) => active() === button(s))).toBe(false);
    });
  });
});

describe('forced colours', () => {
  test('the current and complete steps keep their indicator text readable on Highlight', async (context) => {
    const { steps } = await render(html`
      <ui-stepper label="Checkout" value="shipping">
        <ui-step value="cart" status="complete">Cart</ui-step>
        <ui-step value="shipping">Shipping</ui-step>
        <ui-step value="payment">Payment</ui-step>
      </ui-stepper>
    `);
    await withForcedHighlight(context, () => {
      for (const step of steps.slice(0, 2)) {
        expect(highlightPaint(part(step, 'indicator'))).toEqual({
          highlight: true,
          adjust: 'none',
        });
      }
      expect(highlightPaint(part(steps[2]!, 'indicator')).highlight).toBe(false);
    });
  });
});
