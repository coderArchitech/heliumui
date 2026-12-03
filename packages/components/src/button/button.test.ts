// Browser tests for ui-button (TDD §8, §21): rendering, props, events, forms, keyboard, a11y.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiButton, buttonKeyboard } from './button.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

describe('ui-button', () => {
  describe('rendering', () => {
    test('defines ui-button with the documented defaults', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      expect(customElements.get('ui-button')).toBe(UiButton);
      expect(el.variant).toBe('secondary');
      expect(el.size).toBe('md');
      expect(el.type).toBe('button');
      expect(el.disabled).toBe(false);
      expect(el.loading).toBe(false);
      expect(el.getAttribute('variant')).toBe('secondary');
      expect(el.getAttribute('size')).toBe('md');
    });

    test('renders a native button named by its content', async () => {
      await fixture(html`<ui-button>Save</ui-button>`);
      await expect.element(page.getByRole('button', { name: 'Save' })).toBeVisible();
    });

    test('does not render empty prefix and suffix wrappers', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      expect(part(el, 'prefix')).toBeNull();
      expect(part(el, 'suffix')).toBeNull();
      expect(part(el, 'label')).not.toBeNull();
    });

    test('wraps slotted prefix and suffix content in their parts', async () => {
      const el = await fixture<UiButton>(
        html`<ui-button><span slot="prefix">+</span>Add<span slot="suffix">3</span></ui-button>`,
      );
      expect(part(el, 'prefix')).not.toBeNull();
      expect(part(el, 'suffix')).not.toBeNull();
    });

    test('adds the prefix wrapper when prefix content arrives later', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Add</ui-button>`);
      const icon = Object.assign(document.createElement('span'), { slot: 'prefix' });
      el.append(icon);
      await expect.poll(() => part(el, 'prefix')).not.toBeNull();
    });

    test('reflects variant and size', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      el.variant = 'danger';
      el.size = 'lg';
      await el.updateComplete;
      expect(el.getAttribute('variant')).toBe('danger');
      expect(el.getAttribute('size')).toBe('lg');
    });
  });

  describe('disabled and loading', () => {
    test('disabled disables the native button and blocks clicks', async () => {
      const onClick = vi.fn();
      const el = await fixture<UiButton>(
        html`<ui-button disabled @click=${onClick}>Save</ui-button>`,
      );
      await expect.element(page.getByRole('button', { name: 'Save' })).toBeDisabled();
      el.click();
      expect(onClick).not.toHaveBeenCalled();
    });

    test('loading keeps focus, sets aria-busy and aria-disabled, and blocks clicks', async () => {
      const onClick = vi.fn();
      const el = await fixture<UiButton>(
        html`<ui-button loading @click=${onClick}>Save</ui-button>`,
      );
      const button = page.getByRole('button', { name: 'Save' });
      await expect.element(button).toHaveAttribute('aria-busy', 'true');
      await expect.element(button).toHaveAttribute('aria-disabled', 'true');
      expect((part(el, 'control') as HTMLButtonElement).disabled).toBe(false);
      el.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.click(button, { force: true });
      expect(onClick).not.toHaveBeenCalled();
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
      expect(el.shadowRoot!.querySelector('svg')).not.toBeNull();
    });

    test('a disabled fieldset disables the button until it is re-enabled', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form>
          <fieldset disabled><ui-button>Save</ui-button></fieldset>
        </form>`,
      );
      const el = form.querySelector('ui-button')!;
      await el.updateComplete;
      await expect.element(page.getByRole('button', { name: 'Save' })).toBeDisabled();
      form.querySelector('fieldset')!.disabled = false;
      await expect.element(page.getByRole('button', { name: 'Save' })).toBeEnabled();
      expect(el.disabled).toBe(false);
    });
  });

  describe('events', () => {
    test('a user click reaches listeners on the host and the document', async () => {
      const onClick = vi.fn();
      await fixture<UiButton>(html`<ui-button @click=${onClick}>Save</ui-button>`);
      const onDocument = vi.fn();
      document.addEventListener('click', onDocument);
      await userEvent.click(page.getByRole('button', { name: 'Save' }));
      document.removeEventListener('click', onDocument);
      expect(onClick).toHaveBeenCalledOnce();
      expect(onDocument).toHaveBeenCalledOnce();
    });

    test('setting properties from code fires no events', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      const spy = vi.fn();
      for (const type of ['click', 'input', 'change']) el.addEventListener(type, spy);
      el.disabled = true;
      el.loading = true;
      el.variant = 'primary';
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('focus and keyboard', () => {
    test('focus() delegates to the inner control', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      el.focus();
      expect(document.activeElement).toBe(el);
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
    });

    test('is reachable with Tab', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      await userEvent.tab();
      expect(document.activeElement).toBe(el);
    });

    test('every key in buttonKeyboard activates the button', async () => {
      const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
      const onClick = vi.fn();
      el.addEventListener('click', onClick);
      await testKeyboardMap(el, buttonKeyboard, {
        expect: {
          Enter: () => expect(onClick).toHaveBeenCalledTimes(1),
          ' ': () => expect(onClick).toHaveBeenCalledTimes(2),
        },
      });
    });
  });

  describe('forms', () => {
    test('type="submit" submits the form with its name and value', async () => {
      let data: FormData | undefined;
      const onSubmit = vi.fn((event: SubmitEvent) => {
        event.preventDefault();
        data = new FormData(event.target as HTMLFormElement, event.submitter);
      });
      const form = await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <input name="q" value="x" />
          <ui-button type="submit" name="action" value="save">Save</ui-button>
        </form>
      `);
      await userEvent.click(page.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(data?.get('q')).toBe('x');
      expect(data?.get('action')).toBe('save');
      expect(form.querySelectorAll('button')).toHaveLength(0); // proxy removed
    });

    test('click() from code submits like a native button', async () => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      const form = await fixture<HTMLFormElement>(
        html`<form @submit=${onSubmit}><ui-button type="submit">Go</ui-button></form>`,
      );
      form.querySelector('ui-button')!.click();
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    test('an invalid form is not submitted and its first invalid control gets focus', async () => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      const form = await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <input name="a" />
          <input name="b" required />
          <ui-button type="submit">Save</ui-button>
        </form>
      `);
      await userEvent.click(page.getByRole('button', { name: 'Save' }));
      expect(onSubmit).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(form.querySelector('[name="b"]'));
    });

    test('novalidate forms submit even when invalid', async () => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      await fixture<HTMLFormElement>(html`
        <form novalidate @submit=${onSubmit}>
          <input name="b" required />
          <ui-button type="submit">Save</ui-button>
        </form>
      `);
      await userEvent.click(page.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    test('type="reset" resets the form', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <input name="q" value="start" />
          <ui-button type="reset">Reset</ui-button>
        </form>
      `);
      const input = form.querySelector('input')!;
      input.value = 'changed';
      await userEvent.click(page.getByRole('button', { name: 'Reset' }));
      expect(input.value).toBe('start');
    });

    test('type="button" does nothing to the form', async () => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      await fixture<HTMLFormElement>(
        html`<form @submit=${onSubmit}><ui-button>Nothing</ui-button></form>`,
      );
      await userEvent.click(page.getByRole('button', { name: 'Nothing' }));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('exposes its form owner', async () => {
      const form = await fixture<HTMLFormElement>(html`<form><ui-button>A</ui-button></form>`);
      expect(form.querySelector('ui-button')!.form).toBe(form);
    });
  });

  describe('link mode', () => {
    test('renders a link when href is set', async () => {
      await fixture(html`<ui-button href="#docs" target="_blank">Docs</ui-button>`);
      const link = page.getByRole('link', { name: 'Docs' });
      await expect.element(link).toHaveAttribute('href', '#docs');
      await expect.element(link).toHaveAttribute('target', '_blank');
      await expect.element(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    test('omits target and rel when target is not set', async () => {
      const el = await fixture<UiButton>(html`<ui-button href="#docs">Docs</ui-button>`);
      const link = part(el, 'control')!;
      expect(link.hasAttribute('target')).toBe(false);
      expect(link.hasAttribute('rel')).toBe(false);
    });

    test('a disabled link renders a disabled button', async () => {
      await fixture(html`<ui-button href="#docs" disabled>Docs</ui-button>`);
      await expect.element(page.getByRole('button', { name: 'Docs' })).toBeDisabled();
    });

    test('a link in a form neither submits nor resets it', async () => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <ui-button type="submit" href="#top">Top</ui-button>
        </form>
      `);
      await userEvent.click(page.getByRole('link', { name: 'Top' }));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('a loading link does not navigate', async () => {
      const before = location.hash;
      await fixture(html`<ui-button href="#loading-link" loading>Go</ui-button>`);
      await userEvent.click(page.getByRole('link', { name: 'Go' }), { force: true });
      expect(location.hash).toBe(before);
    });
  });

  describe('RTL', () => {
    test('keeps prefix at the inline start under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-button><span slot="prefix">P</span>Label</ui-button>
        </div>`,
      );
      const el = wrapper.querySelector('ui-button')!;
      await el.updateComplete;
      const prefix = part(el, 'prefix')!.getBoundingClientRect();
      const label = part(el, 'label')!.getBoundingClientRect();
      expect(prefix.left).toBeGreaterThan(label.left);
    });
  });
});
