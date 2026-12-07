// Browser tests for ui-alert (TDD §8, §12, §17, §21): rendering, variants and live-region
// roles, slots, dismissing, events, keyboard, translated strings and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiAlert, alertKeyboard, type AlertVariant } from './alert.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const region = (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>('[role]')!;

registerTranslation({ ...en, $code: 'de', close: 'Schließen' });

afterEach(() => {
  document.documentElement.lang = '';
  vi.restoreAllMocks();
});

describe('ui-alert', () => {
  describe('rendering', () => {
    test('defines ui-alert with the documented defaults', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert>Saved.</ui-alert>`);
      expect(customElements.get('ui-alert')).toBe(UiAlert);
      expect(el.variant).toBe('info');
      expect(el.label).toBeUndefined();
      expect(el.dismissible).toBe(false);
      expect(el.getAttribute('variant')).toBeNull(); // useDefault: the default is not reflected
      expect(getComputedStyle(el).display).toBe('flex');
      await expect.element(page.getByText('Saved.')).toBeVisible();
    });

    test('without dismissible there is no button', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert>Saved.</ui-alert>`);
      expect(el.shadowRoot!.querySelector('button')).toBeNull();
      expect(part(el, 'control')).toBeNull();
    });

    test('the label attribute is the title; empty label and actions are hidden', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert>Message</ui-alert>`);
      expect(part(el, 'label')!.hidden).toBe(true);
      expect(part(el, 'actions')!.hidden).toBe(true);
      el.label = 'Heads up';
      await el.updateComplete;
      expect(el.getAttribute('label')).toBe('Heads up');
      expect(part(el, 'label')!.hidden).toBe(false);
      await expect.element(page.getByText('Heads up')).toBeVisible();
    });

    test('the label, icon and actions slots', async () => {
      const el = await fixture<UiAlert>(
        html`<ui-alert>
          <strong slot="label">Rich title</strong>
          <span slot="icon" data-testid="custom-icon">!</span>
          Message
          <button slot="actions">Retry</button>
        </ui-alert>`,
      );
      await el.updateComplete;
      expect(part(el, 'label')!.hidden).toBe(false);
      expect(part(el, 'actions')!.hidden).toBe(false);
      await expect.element(page.getByText('Rich title')).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Retry' })).toBeVisible();
      await expect.element(page.getByTestId('custom-icon')).toBeVisible();
      // The custom icon replaces the status icon.
      const slot = part(el, 'icon')!.querySelector('slot')!;
      expect(slot.assignedElements()).toHaveLength(1);
    });

    test('the status icon is decorative', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert>Message</ui-alert>`);
      expect(part(el, 'icon')!.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('variants and live regions', () => {
    const cases: [AlertVariant, string, string][] = [
      ['info', 'status', '--ui-color-feedback-info-bg'],
      ['success', 'status', '--ui-color-feedback-success-bg'],
      ['warning', 'alert', '--ui-color-feedback-warning-bg'],
      ['danger', 'alert', '--ui-color-feedback-danger-bg'],
    ];

    for (const [variant, role, token] of cases) {
      test(`${variant}: role ${role} and the background from ${token}`, async () => {
        // Unit tests load no token CSS; give the token a value the alert must pick up.
        const wrapper = await fixture<HTMLDivElement>(
          html`<div style="${token}: rgb(10, 20, 30)">
            <ui-alert variant=${variant} label="Title">Message</ui-alert>
          </div>`,
        );
        const el = wrapper.querySelector('ui-alert')!;
        await el.updateComplete;
        expect(region(el).getAttribute('role')).toBe(role);
        // The live region holds the title and the message, not the actions or the button.
        expect(region(el).contains(part(el, 'label'))).toBe(true);
        expect(region(el).contains(part(el, 'message'))).toBe(true);
        expect(region(el).contains(part(el, 'actions'))).toBe(false);
        await expect.element(page.getByRole(role as 'alert' | 'status')).toHaveTextContent('Title');
        expect(getComputedStyle(el).backgroundColor).toBe('rgb(10, 20, 30)');
        expect(part(el, 'icon')!.querySelector('path')!.getAttribute('d')).toBeTruthy();
      });
    }

    test('changing the variant updates the role and the icon', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert>Message</ui-alert>`);
      const before = part(el, 'icon')!.querySelector('path')!.getAttribute('d');
      el.variant = 'danger';
      await el.updateComplete;
      expect(region(el).getAttribute('role')).toBe('alert');
      expect(part(el, 'icon')!.querySelector('path')!.getAttribute('d')).not.toBe(before);
    });

    test('an unknown variant falls back to the info icon', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert variant="bogus">Message</ui-alert>`);
      const info = await fixture<UiAlert>(html`<ui-alert>Message</ui-alert>`);
      expect(part(el, 'icon')!.querySelector('path')!.getAttribute('d')).toBe(
        part(info, 'icon')!.querySelector('path')!.getAttribute('d'),
      );
      expect(region(el).getAttribute('role')).toBe('status');
    });

    test('custom properties override the variant colours', async () => {
      const el = await fixture<UiAlert>(
        html`<ui-alert variant="danger" style="--ui-alert-bg: rgb(1, 2, 3)">Message</ui-alert>`,
      );
      expect(getComputedStyle(el).backgroundColor).toBe('rgb(1, 2, 3)');
    });
  });

  describe('dismissing', () => {
    test('the dismiss button is named "Close" and at least 24 × 24 px', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert dismissible>Message</ui-alert>`);
      const button = page.getByRole('button', { name: 'Close' });
      await expect.element(button).toBeVisible();
      const { width, height } = part(el, 'control')!.getBoundingClientRect();
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    });

    test('a click fires ui-close and hides the alert', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert dismissible>Message</ui-alert>`);
      const onClose = vi.fn((event: Event) => {
        expect(event).toBeInstanceOf(CustomEvent);
        expect(event.bubbles).toBe(true);
        expect(event.composed).toBe(true);
        expect(event.cancelable).toBe(true);
      });
      document.addEventListener('ui-close', onClose);
      await page.getByRole('button', { name: 'Close' }).click();
      document.removeEventListener('ui-close', onClose);
      expect(onClose).toHaveBeenCalledOnce();
      expect(el.hidden).toBe(true);
      expect(getComputedStyle(el).display).toBe('none');
    });

    test('preventDefault() on ui-close keeps the alert shown', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert dismissible>Message</ui-alert>`);
      el.addEventListener('ui-close', (event) => event.preventDefault());
      await page.getByRole('button', { name: 'Close' }).click();
      expect(el.hidden).toBe(false);
    });

    test('the app can show a dismissed alert again', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert dismissible>Message</ui-alert>`);
      await page.getByRole('button', { name: 'Close' }).click();
      el.hidden = false;
      expect(getComputedStyle(el).display).toBe('flex');
    });

    test('no events when properties are set from code', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert>Message</ui-alert>`);
      const onClose = vi.fn();
      el.addEventListener('ui-close', onClose);
      el.dismissible = true;
      el.variant = 'danger';
      el.label = 'Title';
      el.hidden = true;
      await el.updateComplete;
      el.hidden = false;
      el.dismissible = false;
      await el.updateComplete;
      expect(onClose).not.toHaveBeenCalled();
      expect(el.getAttribute('dismissible')).toBeNull();
    });

    test('keyboard map: Enter and Space on the dismiss button dismiss', async () => {
      const el = await fixture<UiAlert>(html`<ui-alert dismissible>Message</ui-alert>`);
      const onClose = vi.fn((event: Event) => event.preventDefault());
      el.addEventListener('ui-close', onClose);
      await testKeyboardMap(el, alertKeyboard, {
        setup: () => {
          onClose.mockClear();
          part(el, 'control')!.focus();
        },
        expect: {
          Enter: () => expect(onClose).toHaveBeenCalledOnce(),
          ' ': () => expect(onClose).toHaveBeenCalledOnce(),
        },
      });
    });

    test('Tab reaches the actions, then the dismiss button', async () => {
      const el = await fixture<UiAlert>(
        html`<ui-alert dismissible>Message<button slot="actions">Retry</button></ui-alert>`,
      );
      await userEvent.tab();
      await expect.element(page.getByRole('button', { name: 'Retry' })).toHaveFocus();
      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
    });
  });

  describe('localisation and direction', () => {
    test('the dismiss button follows the document language', async () => {
      document.documentElement.lang = 'de';
      await fixture<UiAlert>(html`<ui-alert dismissible>Nachricht</ui-alert>`);
      await expect.element(page.getByRole('button', { name: 'Schließen' })).toBeVisible();
    });

    test('in RTL the icon is on the right and the dismiss button on the left', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style="inline-size: 400px">
          <ui-alert dismissible>رسالة</ui-alert>
        </div>`,
      );
      const el = wrapper.querySelector('ui-alert')!;
      await el.updateComplete;
      const icon = part(el, 'icon')!.getBoundingClientRect();
      const button = part(el, 'control')!.getBoundingClientRect();
      expect(icon.left).toBeGreaterThan(button.left);
    });
  });
});
