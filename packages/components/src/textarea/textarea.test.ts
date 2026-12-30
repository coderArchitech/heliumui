// Browser tests for ui-textarea (TDD §10, §12, §21): rendering, props, events, forms,
// validation, auto-resize and the character count.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { createPseudoTranslation, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiTextarea } from './textarea.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const native = (el: UiTextarea) => el.shadowRoot!.querySelector('textarea')!;

/** WebKit delivers resize observations with rendering updates, so let frames run. */
const frames = (n = 3) =>
  new Promise<void>((resolve) => {
    const tick = () => (n-- ? requestAnimationFrame(tick) : resolve());
    tick();
  });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.lang = '';
});

describe('ui-textarea', () => {
  describe('rendering', () => {
    test('defines ui-textarea with the documented defaults', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="Notes"></ui-textarea>`);
      expect(customElements.get('ui-textarea')).toBe(UiTextarea);
      expect(el.size).toBe('md');
      expect(el.rows).toBe(3);
      expect(el.resize).toBe('vertical');
      expect(el.value).toBe('');
      expect(native(el).rows).toBe(3);
      expect(el.getAttributeNames()).toEqual(['label']);
      expect(part(el, 'control')).toBe(native(el));
      expect(part(el, 'count')).toBeNull();
      expect(part(el, 'hint')!.hidden).toBe(true);
    });

    test('is a multi-line textbox named by the label attribute', async () => {
      await fixture(html`<ui-textarea label="Comments"></ui-textarea>`);
      const box = page.getByRole('textbox', { name: 'Comments' });
      await expect.element(box).toBeVisible();
      await expect.element(box).toHaveAttribute('aria-invalid', 'false');
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await fixture(html`
        <ui-textarea hint="Visible to the team."><span slot="label">Rich</span></ui-textarea>
      `);
      await expect
        .element(page.getByRole('textbox', { name: 'Rich' }))
        .toHaveAccessibleDescription('Visible to the team.');
    });

    test('passes rows, placeholder, lengths and autocomplete to the native textarea', async () => {
      const el = await fixture<UiTextarea>(html`
        <ui-textarea
          label="A"
          rows="5"
          placeholder="Say something"
          minlength="2"
          maxlength="10"
          autocomplete="off"
        ></ui-textarea>
      `);
      const area = native(el);
      expect(area.rows).toBe(5);
      expect(area.placeholder).toBe('Say something');
      expect(area.minLength).toBe(2);
      expect(area.maxLength).toBe(10);
      expect(area.getAttribute('autocomplete')).toBe('off');
    });

    test('shows the required marker', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A" required></ui-textarea>`);
      expect(part(el, 'label')!.querySelector('.required')).not.toBeNull();
    });

    test('warns in development when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-textarea></ui-textarea>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-textarea> needs a label'));
    });
  });

  describe('character count', () => {
    test('shows the count with maxlength and describes the field with it', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="Bio" maxlength="20"></ui-textarea>`,
      );
      expect(part(el, 'count')!.textContent!.trim()).toBe('0 of 20 characters');
      await userEvent.type(page.getByRole('textbox', { name: 'Bio' }), 'Hello');
      await expect.poll(() => part(el, 'count')!.textContent!.trim()).toBe('5 of 20 characters');
      await expect
        .element(page.getByRole('textbox', { name: 'Bio' }))
        .toHaveAccessibleDescription('5 of 20 characters');
    });

    test('updates the count when the value is set from code', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="Bio" maxlength="20"></ui-textarea>`,
      );
      el.value = 'abc';
      await el.updateComplete;
      expect(part(el, 'count')!.textContent!.trim()).toBe('3 of 20 characters');
    });

    describe('announcement near the limit (PA-07)', () => {
      /** Records what the polite `announce()` region reads, from the start of the test. */
      function recordAnnouncements() {
        const said: string[] = [];
        const observer = new MutationObserver((records) => {
          const region = document.querySelector('[data-ui-announcer="polite"]');
          if (!region || !records.some((r) => region.contains(r.target))) return;
          if (region.textContent) said.push(region.textContent);
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
        return { said, stop: () => observer.disconnect() };
      }
      const textarea = async (max: number, value = '') => {
        const el = await fixture<UiTextarea>(
          html`<ui-textarea label="Bio" maxlength=${max} value=${value}></ui-textarea>`,
        );
        return { el, box: page.getByRole('textbox', { name: 'Bio' }) };
      };

      test('announces the count once, 500 ms after the user stops typing near the limit', async () => {
        const { box } = await textarea(20, 'abcdefgh');
        const { said, stop } = recordAnnouncements();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        // 9 to 12 characters: within 10 of the limit from the second keystroke on.
        await userEvent.type(box, 'ijkl');
        vi.advanceTimersByTime(499);
        await frames();
        expect(said).toEqual([]);
        vi.advanceTimersByTime(1);
        await expect.poll(() => said).toEqual(['12 of 20 characters']);
        vi.advanceTimersByTime(2000);
        await frames();
        expect(said).toEqual(['12 of 20 characters']); // once per pause, not per keystroke
        stop();
      });

      test('announces again when the user reaches the limit', async () => {
        const { box } = await textarea(20, 'abcdefghijklmnop');
        const { said, stop } = recordAnnouncements();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        await userEvent.type(box, 'q');
        vi.advanceTimersByTime(500);
        await expect.poll(() => said).toEqual(['17 of 20 characters']);
        await userEvent.type(box, 'rst');
        vi.advanceTimersByTime(500);
        await expect.poll(() => said).toEqual(['17 of 20 characters', '20 of 20 characters']);
        stop();
      });

      test('stays quiet further from the limit: 10% of maxlength, at least 10 characters', async () => {
        const { box } = await textarea(500);
        const { said, stop } = recordAnnouncements();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        await userEvent.fill(box, 'a'.repeat(449)); // 51 left
        vi.advanceTimersByTime(1000);
        await frames();
        expect(said).toEqual([]);
        await userEvent.fill(box, 'a'.repeat(450)); // 50 left: 10% of 500
        vi.advanceTimersByTime(500);
        await expect.poll(() => said).toEqual(['450 of 500 characters']);
        stop();
      });

      test('never announces when value is set from code', async () => {
        const { el } = await textarea(20);
        const { said, stop } = recordAnnouncements();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        el.value = 'abcdefghijklmnopqrst';
        await el.updateComplete;
        vi.advanceTimersByTime(1000);
        await frames();
        expect(part(el, 'count')!.textContent!.trim()).toBe('20 of 20 characters');
        expect(said).toEqual([]);
        stop();
      });

      test('a disconnected textarea announces nothing', async () => {
        const { el, box } = await textarea(20, 'abcdefghijklmnop');
        const { said, stop } = recordAnnouncements();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        await userEvent.type(box, 'q');
        el.remove();
        vi.advanceTimersByTime(1000);
        await frames();
        expect(said).toEqual([]);
        stop();
      });
    });

    test('uses the translation for the page language', async () => {
      registerTranslation(createPseudoTranslation());
      document.documentElement.lang = 'en-XA';
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="Bio" maxlength="5"></ui-textarea>`,
      );
      expect(part(el, 'count')!.textContent!.trim()).not.toBe('0 of 5 characters');
      expect(part(el, 'count')!.textContent).toContain('[');
    });
  });

  describe('interaction and events', () => {
    test('typing updates value and fires input, then change on blur', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A"></ui-textarea>`);
      const events: string[] = [];
      const record = (e: Event) => events.push(`${e.type}:${(e.target as UiTextarea).value}`);
      document.addEventListener('input', record);
      document.addEventListener('change', record);
      await userEvent.type(page.getByRole('textbox', { name: 'A' }), 'hi');
      await userEvent.tab();
      document.removeEventListener('input', record);
      document.removeEventListener('change', record);
      expect(el.value).toBe('hi');
      expect(events).toEqual(['input:h', 'input:hi', 'change:hi']);
    });

    test('setting value from code updates the textarea and fires no events', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A"></ui-textarea>`);
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = 'From code';
      await el.updateComplete;
      expect(native(el).value).toBe('From code');
      expect(spy).not.toHaveBeenCalled();
    });

    test('Enter inserts a line break', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A"></ui-textarea>`);
      await userEvent.type(page.getByRole('textbox', { name: 'A' }), 'a{Enter}b');
      expect(el.value).toBe('a\nb');
    });

    test('disabled and readonly block editing', async () => {
      const el = await fixture<UiTextarea>(html`
        <div>
          <ui-textarea label="D" disabled></ui-textarea>
          <ui-textarea label="R" readonly value="fixed"></ui-textarea>
        </div>
      `);
      const [disabled, readonly] = el.querySelectorAll('ui-textarea');
      await expect.element(page.getByRole('textbox', { name: 'D' })).toBeDisabled();
      await userEvent.type(page.getByRole('textbox', { name: 'R' }), 'x');
      expect(readonly!.value).toBe('fixed');
      expect(disabled!.value).toBe('');
    });

    test('focus() delegates to the native textarea', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A"></ui-textarea>`);
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(native(el));
    });
  });

  describe('resize', () => {
    test('vertical by default, fixed with resize="none"', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A"></ui-textarea>`);
      expect(getComputedStyle(native(el)).resize).toBe('vertical');
      el.resize = 'none';
      await el.updateComplete;
      expect(getComputedStyle(native(el)).resize).toBe('none');
    });

    test('resize="auto" grows with the content and shrinks back', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="A" resize="auto" rows="2"></ui-textarea>`,
      );
      const area = native(el);
      const start = area.offsetHeight;
      await userEvent.type(area, '1{Enter}2{Enter}3{Enter}4{Enter}5');
      await el.updateComplete;
      expect(area.offsetHeight).toBeGreaterThan(start);
      expect(area.scrollHeight).toBeLessThanOrEqual(area.clientHeight);
      el.value = '';
      await el.updateComplete;
      expect(area.offsetHeight).toBe(start);
    });

    test('resize="auto" refits when the width changes', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea
          label="A"
          resize="auto"
          rows="1"
          style="inline-size: 400px"
        ></ui-textarea>`,
      );
      el.value = 'word '.repeat(30);
      await el.updateComplete;
      const area = native(el);
      const wide = area.offsetHeight;
      el.style.inlineSize = '120px';
      await frames();
      await expect.poll(() => area.offsetHeight).toBeGreaterThan(wide);
    });

    test('leaving resize="auto" removes the fitted height', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="A" resize="auto" value="a"></ui-textarea>`,
      );
      expect(native(el).style.blockSize).not.toBe('');
      el.resize = 'vertical';
      await el.updateComplete;
      expect(native(el).style.blockSize).toBe('');
    });
  });

  describe('forms and validation', () => {
    test('a value set from code after typing replaces the typed text', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="Code" value="a"></ui-textarea>`,
      );
      const control = page.getByRole('textbox', { name: 'Code' });
      await userEvent.type(control, 'bc');
      el.value = 'a';
      await el.updateComplete;
      await expect.element(control).toHaveValue('a');
    });

    test('submits its value and restores the value attribute on reset', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><ui-textarea label="A" name="notes" value="Start"></ui-textarea></form>
      `);
      const el = form.querySelector('ui-textarea')!;
      await el.updateComplete;
      expect(new FormData(form).get('notes')).toBe('Start');
      await userEvent.type(page.getByRole('textbox', { name: 'A' }), '!');
      expect(new FormData(form).get('notes')).toBe('Start!');
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('Start');
      expect(native(el).value).toBe('Start');
    });

    test('required: invalid while empty, error only after the user leaves it', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-textarea label="Reason" required></ui-textarea></form>`,
      );
      const el = form.querySelector('ui-textarea')!;
      await el.updateComplete;
      expect(form.checkValidity()).toBe(false);
      form.reset();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error')!.textContent).toBe(el.validationMessage);
      await expect
        .element(page.getByRole('textbox', { name: 'Reason' }))
        .toHaveAttribute('aria-invalid', 'true');
      await userEvent.type(page.getByRole('textbox', { name: 'Reason' }), 'ok');
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
    });

    test('minlength is checked by constraint validation', async () => {
      const el = await fixture<UiTextarea>(
        html`<ui-textarea label="A" minlength="5"></ui-textarea>`,
      );
      await userEvent.type(page.getByRole('textbox', { name: 'A' }), 'abc');
      expect(el.validity.tooShort).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await fixture<UiTextarea>(html`<ui-textarea label="A"></ui-textarea>`);
      el.setCustomValidity('Too vague.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error')!.textContent).toBe('Too vague.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled><ui-textarea label="A" name="a" value="x"></ui-textarea></fieldset>
        </form>
      `);
      await form.querySelector('ui-textarea')!.updateComplete;
      await expect.element(page.getByRole('textbox', { name: 'A' })).toBeDisabled();
      expect(new FormData(form).has('a')).toBe(false);
    });
  });

  describe('RTL', () => {
    test('puts the count at the inline end under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style="inline-size: 300px">
          <ui-textarea label="ملاحظات" hint="اختياري" maxlength="10"></ui-textarea>
        </div>`,
      );
      const el = wrapper.querySelector('ui-textarea')!;
      await el.updateComplete;
      const hint = part(el, 'hint')!.getBoundingClientRect();
      const count = part(el, 'count')!.getBoundingClientRect();
      expect(count.right).toBeLessThan(hint.right);
    });
  });
});
