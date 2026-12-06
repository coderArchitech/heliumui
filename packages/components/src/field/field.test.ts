// Browser tests for ui-field (TDD §10, §12, §21): labelling, description, required marker,
// validation display and lifecycle for a slotted control.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiField } from './field.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

/** Waits for the slotchange-driven update that picks up the control. */
async function settle(el: UiField) {
  await expect.poll(() => el.control).toBeDefined();
  await el.updateComplete;
}

async function field(template: ReturnType<typeof html>) {
  const el = await fixture<UiField>(template);
  await settle(el);
  return el;
}

afterEach(() => vi.restoreAllMocks());

describe('ui-field', () => {
  describe('rendering and labelling', () => {
    test('defines ui-field with the documented defaults', async () => {
      const el = await field(html`<ui-field><select></select></ui-field>`);
      expect(customElements.get('ui-field')).toBe(UiField);
      expect(el.label).toBe('');
      expect(el.required).toBe(false);
      expect(el.getAttributeNames()).toEqual([]);
      expect(part(el, 'label').hidden).toBe(true);
      expect(part(el, 'hint').hidden).toBe(true);
      expect(part(el, 'error').getAttribute('aria-live')).toBe('polite');
    });

    test('names the slotted control with the label attribute', async () => {
      await field(html`
        <ui-field label="Country"
          ><select>
            <option>Norway</option>
          </select></ui-field
        >
      `);
      await expect.element(page.getByRole('combobox', { name: 'Country' })).toBeVisible();
    });

    test('names the control from the label slot', async () => {
      await field(html`
        <ui-field><span slot="label">Notes</span><textarea></textarea></ui-field>
      `);
      await expect.element(page.getByRole('textbox', { name: 'Notes' })).toBeVisible();
    });

    test('describes the control with the hint', async () => {
      await field(html` <ui-field label="Code" hint="Six digits."><input /></ui-field> `);
      await expect
        .element(page.getByRole('textbox', { name: 'Code' }))
        .toHaveAccessibleDescription('Six digits.');
    });

    test('finds the native control inside a wrapper element', async () => {
      const el = await field(html`
        <ui-field label="Amount"
          ><div class="wrap"><input /></div
        ></ui-field>
      `);
      expect(el.control).toBe(el.querySelector('input'));
      await expect.element(page.getByRole('textbox', { name: 'Amount' })).toBeVisible();
    });

    test('keeps a name the author set', async () => {
      const el = await field(html`
        <ui-field label="Field label"><input aria-label="Own name" /></ui-field>
      `);
      await expect.element(page.getByRole('textbox', { name: 'Own name' })).toBeVisible();
      el.label = 'Other';
      await el.updateComplete;
      expect(el.querySelector('input')!.getAttribute('aria-label')).toBe('Own name');
    });

    test('leaves aria-label alone when the control has aria-labelledby', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <span id="ext">External</span>
          <ui-field label="Field label"><input aria-labelledby="ext" /></ui-field>
        </div>
      `);
      await settle(wrapper.querySelector('ui-field')!);
      const input = wrapper.querySelector('input')!;
      expect(input.hasAttribute('aria-label')).toBe(false);
      await expect.element(page.getByRole('textbox', { name: 'External' })).toBeVisible();
    });

    test('updates the name when the label changes', async () => {
      const el = await field(html`<ui-field label="Old"><input /></ui-field>`);
      el.label = 'New';
      await el.updateComplete;
      await expect.element(page.getByRole('textbox', { name: 'New' })).toBeVisible();
    });

    test('moves its attributes to a new control and removes them from the old one', async () => {
      const el = await field(html`<ui-field label="Name" hint="H"><input /></ui-field>`);
      const old = el.querySelector('input')!;
      const next = document.createElement('textarea');
      old.replaceWith(next);
      await expect.poll(() => el.control).toBe(next);
      await el.updateComplete;
      expect(old.hasAttribute('aria-label')).toBe(false);
      expect(old.hasAttribute('aria-description')).toBe(false);
      expect(next.getAttribute('aria-label')).toBe('Name');
    });

    test('clicking the label focuses the control', async () => {
      const el = await field(html`<ui-field label="City"><input /></ui-field>`);
      await userEvent.click(part(el, 'label'));
      expect(document.activeElement).toBe(el.querySelector('input'));
    });

    test('focus() focuses the control', async () => {
      const el = await field(html`<ui-field label="City"><input /></ui-field>`);
      el.focus();
      expect(document.activeElement).toBe(el.querySelector('input'));
    });
  });

  describe('required marker', () => {
    test('shows the marker for the required attribute', async () => {
      const el = await field(html`<ui-field label="A" required><input /></ui-field>`);
      expect(part(el, 'label').querySelector('.required')).not.toBeNull();
    });

    test('shows the marker when the control is required', async () => {
      const el = await field(html`<ui-field label="A"><input required /></ui-field>`);
      expect(part(el, 'label').querySelector('.required')).not.toBeNull();
    });

    test('has no marker otherwise', async () => {
      const el = await field(html`<ui-field label="A"><input /></ui-field>`);
      expect(part(el, 'label').querySelector('.required')).toBeNull();
    });
  });

  describe('errors', () => {
    test('shows the error attribute at once and marks the control invalid', async () => {
      const el = await field(html`
        <ui-field label="Email" hint="Work address." error="Already taken."><input /></ui-field>
      `);
      expect(part(el, 'error').textContent!.trim()).toBe('Already taken.');
      expect(el.matches(':state(user-invalid)')).toBe(true);
      const input = page.getByRole('textbox', { name: 'Email' });
      await expect.element(input).toHaveAttribute('aria-invalid', 'true');
      await expect.element(input).toHaveAccessibleDescription('Work address. Already taken.');
    });

    test('the error slot shows rich error content', async () => {
      const el = await field(html`
        <ui-field label="Email"><input /><span slot="error">Server said no.</span></ui-field>
      `);
      expect(el.matches(':state(user-invalid)')).toBe(true);
      await expect
        .element(page.getByRole('textbox', { name: 'Email' }))
        .toHaveAccessibleDescription('Server said no.');
    });

    test('clearing the error attribute removes the invalid state', async () => {
      const el = await field(html`<ui-field label="A" error="Bad."><input /></ui-field>`);
      el.error = '';
      await el.updateComplete;
      const input = el.querySelector('input')!;
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.hasAttribute('aria-description')).toBe(false);
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test("shows the control's validation message only after the user leaves it", async () => {
      const el = await field(html`<ui-field label="Name"><input required /></ui-field>`);
      const input = el.querySelector('input')!;
      expect(part(el, 'error').textContent!.trim()).toBe('');
      input.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error').textContent!.trim()).toBe(input.validationMessage);
      await userEvent.type(input, 'Ada');
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
    });

    test('a submit attempt shows the error inline and suppresses the native bubble', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-field label="Name"><input required /></ui-field>
        </form>
      `);
      const el = form.querySelector('ui-field')!;
      await settle(el);
      const prevented: boolean[] = [];
      el.querySelector('input')!.addEventListener('invalid', (e) =>
        prevented.push(e.defaultPrevented),
      );
      expect(form.reportValidity()).toBe(false);
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(prevented).toEqual([true]);
    });

    test('form.reset() hides the error again', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-field label="Name"><input required /></ui-field>
        </form>
      `);
      const el = form.querySelector('ui-field')!;
      await settle(el);
      form.checkValidity();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      form.reset();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test('focus moving inside the field does not count as leaving it', async () => {
      const el = await field(html`
        <ui-field label="Range"
          ><div><input required /><input /></div
        ></ui-field>
      `);
      const [first] = el.querySelectorAll('input');
      first!.focus();
      await userEvent.tab();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });
  });

  describe('lifecycle', () => {
    test('removes its listeners on disconnect', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-field label="A"><input /></ui-field>
        </form>
      `);
      const el = form.querySelector('ui-field')!;
      await settle(el);
      const removeForm = vi.spyOn(form, 'removeEventListener');
      const removeHost = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(removeForm).toHaveBeenCalledWith('reset', expect.any(Function));
      expect(removeHost).toHaveBeenCalledWith('invalid', expect.any(Function), true);
      expect(removeHost).toHaveBeenCalledWith('focusout', expect.any(Function));
    });

    test('lays out the label above the control in RTL too', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-field label="اسم"><input /></ui-field>
        </div>`,
      );
      const el = wrapper.querySelector('ui-field')!;
      await settle(el);
      const label = part(el, 'label').getBoundingClientRect();
      const input = el.querySelector('input')!.getBoundingClientRect();
      expect(label.bottom).toBeLessThanOrEqual(input.top);
      expect(Math.round(label.right)).toBe(Math.round(input.right));
    });
  });
});
