// Browser tests for ui-combobox (TDD §10, §11, §12, §20, §21): an editable APG combobox whose
// data-driven options live in its own shadow root (aria-activedescendant), filtering and match
// highlighting, async loading, virtualisation, events on user actions only, form association
// and RTL placement.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import {
  LOAD_DEBOUNCE,
  UiCombobox,
  VIRTUALIZE_AFTER,
  comboboxKeyboard,
  type ComboboxOption,
} from './combobox.js';

const countries: ComboboxOption[] = [
  { value: 'at', label: 'Austria' },
  { value: 'be', label: 'Belgium' },
  { value: 'de', label: 'Germany' },
  { value: 'dk', label: 'Denmark', disabled: true },
  { value: 'fr', label: 'France' },
  { value: 'gr', label: 'Greece' },
];

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const input = (el: UiCombobox) => part(el, 'control') as HTMLInputElement;
const isOpen = (el: UiCombobox) => part(el, 'panel').matches(':popover-open');
const rows = (el: UiCombobox) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]'),
];
const activeRow = (el: UiCombobox) => {
  const id = input(el).getAttribute('aria-activedescendant');
  return id ? el.shadowRoot!.getElementById(id) : null;
};
const status = (el: UiCombobox) => el.shadowRoot!.querySelector('.status')!.textContent!.trim();
const box = () => page.getByRole('combobox', { name: 'Country' });

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const frame = () => new Promise(requestAnimationFrame);

async function combobox(attrs: { value?: string; freeText?: boolean } = {}) {
  const el = await fixture<UiCombobox>(html`
    <ui-combobox
      label="Country"
      name="country"
      value=${attrs.value ?? ''}
      ?free-text=${attrs.freeText}
      .options=${countries}
    ></ui-combobox>
  `);
  return el;
}

/** Records the events the element fires, in order. */
function record(el: HTMLElement, types = ['input', 'change', 'ui-open', 'ui-close']) {
  const log: string[] = [];
  for (const type of types) {
    el.addEventListener(type, (e) => {
      const source = (e as CustomEvent<{ source?: string }>).detail?.source;
      log.push(source ? `${type}:${source}` : type);
    });
  }
  return log;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-combobox')!;
  await el.updateComplete;
  return { form, el };
}

afterEach(() => vi.restoreAllMocks());

describe('ui-combobox', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults', async () => {
      const el = await fixture<UiCombobox>(html`<ui-combobox label="Country"></ui-combobox>`);
      expect(customElements.get('ui-combobox')).toBe(UiCombobox);
      expect(el.value).toBe('');
      expect(el.open).toBe(false);
      expect(el.freeText).toBe(false);
      expect(el.size).toBe('md');
      expect(el.options).toEqual([]);
      expect(el.loadOptions).toBeUndefined();
      expect(el.hasAttribute('size')).toBe(false);
      for (const name of ['label', 'field', 'control', 'panel', 'hint', 'error']) {
        expect(part(el, name), name).not.toBeNull();
      }
    });

    test('is a collapsed list-autocomplete combobox named by its label and described by its hint', async () => {
      await fixture(html`
        <ui-combobox label="Country" hint="Where you live" .options=${countries}></ui-combobox>
      `);
      const control = box();
      await expect.element(control).toHaveAttribute('aria-expanded', 'false');
      await expect.element(control).toHaveAttribute('aria-autocomplete', 'list');
      await expect.element(control).toHaveAttribute('aria-controls', 'listbox');
      await expect.element(control).toHaveAccessibleDescription('Where you live');
    });

    test('shows the label of the option the value attribute names', async () => {
      const el = await combobox({ value: 'de' });
      expect(input(el).value).toBe('Germany');
    });

    test('takes its name from the label slot', async () => {
      await fixture(html`
        <ui-combobox .options=${countries}><span slot="label">Country</span></ui-combobox>
      `);
      await expect.element(box()).toBeVisible();
    });

    test('shows the required marker and sets aria-required', async () => {
      const el = await fixture<UiCombobox>(
        html`<ui-combobox label="Country" required></ui-combobox>`,
      );
      expect(el.shadowRoot!.querySelector('.required')).not.toBeNull();
      expect(input(el).getAttribute('aria-required')).toBe('true');
    });

    test('warns in development without a label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-combobox></ui-combobox>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a label'));
    });

    test('the open list is a listbox named by the label, with options and their states', async () => {
      const el = await combobox({ value: 'de' });
      el.show();
      await el.updateComplete;
      const list = page.getByRole('listbox', { name: 'Country' });
      await expect.element(list).toBeVisible();
      await expect
        .element(page.getByRole('option', { name: 'Germany' }))
        .toHaveAttribute('aria-selected', 'true');
      await expect
        .element(page.getByRole('option', { name: 'Denmark' }))
        .toHaveAttribute('aria-disabled', 'true');
      expect(rows(el)).toHaveLength(countries.length);
      expect(rows(el)[2]!.querySelector('svg')).not.toBeNull(); // check mark on the selected one only
      expect(rows(el)[0]!.querySelector('svg')).toBeNull();
    });

    test('reflects size, open and free-text', async () => {
      const el = await combobox();
      el.size = 'lg';
      el.freeText = true;
      el.open = true;
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      expect(el.hasAttribute('free-text')).toBe(true);
      expect(el.hasAttribute('open')).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
    });
  });

  describe('typing and picking', () => {
    test('typing opens the list, filters by label, marks the match and activates the first match', async () => {
      const el = await combobox();
      const log = record(el);
      await userEvent.type(input(el), 'an');
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(rows(el).map((r) => r.textContent!.trim())).toEqual(['Germany', 'France']);
      expect(rows(el)[0]!.querySelector('mark')!.textContent).toBe('an');
      expect(activeRow(el)!.textContent!.trim()).toBe('Germany');
      expect(log).toEqual(['ui-open']); // typing does not change the value
      expect(el.value).toBe('');
    });

    test('Enter picks the active option, fires input and change once and keeps focus in the field', async () => {
      const el = await combobox();
      const log = record(el);
      await userEvent.type(input(el), 'fra{Enter}');
      await el.updateComplete;
      expect(el.value).toBe('fr');
      expect(input(el).value).toBe('France');
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(input(el));
      expect(log).toEqual(['ui-open', 'input', 'change', 'ui-close:select']);
    });

    test('clicking an option picks it and keeps focus in the field', async () => {
      const el = await combobox();
      await userEvent.click(input(el));
      expect(isOpen(el)).toBe(true);
      const log = record(el);
      await userEvent.click(page.getByRole('option', { name: 'Belgium' }));
      await el.updateComplete;
      expect(el.value).toBe('be');
      expect(active()).toBe(input(el));
      expect(log).toEqual(['input', 'change', 'ui-close:select']);
    });

    test('picking the selected option again closes the list without input or change', async () => {
      const el = await combobox({ value: 'de' });
      await userEvent.click(input(el));
      const log = record(el);
      await userEvent.click(page.getByRole('option', { name: 'Germany' }));
      expect(log).toEqual(['ui-close:select']);
    });

    test('a disabled option cannot be picked', async () => {
      const el = await combobox();
      el.show();
      await el.updateComplete;
      // aria-disabled: Playwright would wait for it to be enabled.
      await userEvent.click(rows(el)[3]!, { force: true });
      expect(el.value).toBe('');
      expect(isOpen(el)).toBe(true);
    });

    test('shows "No results" when nothing matches', async () => {
      const el = await combobox();
      await userEvent.type(input(el), 'xyz');
      await el.updateComplete;
      expect(rows(el)).toHaveLength(0);
      expect(status(el)).toBe('No results');
      expect(input(el).hasAttribute('aria-activedescendant')).toBe(false);
    });

    test('leaving the field with other text restores the picked label', async () => {
      const el = await combobox({ value: 'de' });
      const log = record(el, ['input', 'change']);
      await userEvent.type(input(el), 'x');
      input(el).blur();
      await el.updateComplete;
      expect(input(el).value).toBe('Germany');
      expect(el.value).toBe('de');
      expect(log).toEqual([]);
      expect(isOpen(el)).toBe(false);
    });

    test('leaving the field with the text erased clears the value', async () => {
      const el = await combobox({ value: 'de' });
      const log = record(el, ['input', 'change']);
      await userEvent.fill(input(el), '');
      input(el).blur();
      await el.updateComplete;
      expect(el.value).toBe('');
      expect(log).toEqual(['input', 'change']);
    });

    test('clicking the field toggles the list; an outside click light-dismisses it', async () => {
      const el = await combobox();
      const log = record(el, ['ui-open', 'ui-close']);
      await userEvent.click(part(el, 'field').querySelector('.toggle')!);
      expect(isOpen(el)).toBe(true);
      expect(active()).toBe(input(el));
      await userEvent.click(part(el, 'field').querySelector('.toggle')!);
      expect(isOpen(el)).toBe(false);
      await userEvent.click(input(el));
      expect(isOpen(el)).toBe(true);
      // Focus leaves on pointerdown, before the popover's light dismiss (on pointerup).
      // Click an element in the page: a point outside the test iframe (its default viewport
      // is 414 px wide) takes keyboard focus out of the iframe in Firefox, breaking later tests.
      const outside = document.body.appendChild(document.createElement('div'));
      outside.style.cssText =
        'position: fixed; inset: auto 0 0 auto; inline-size: 40px; block-size: 40px';
      await userEvent.click(outside);
      outside.remove();
      expect(isOpen(el)).toBe(false);
      expect(log).toEqual(['ui-open', 'ui-close:light-dismiss', 'ui-open', 'ui-close:blur']);
    });

    test('cancelling ui-close keeps the list open after a pick', async () => {
      const el = await combobox();
      el.addEventListener('ui-close', (e) => e.preventDefault());
      await userEvent.type(input(el), 'aus{Enter}');
      expect(el.value).toBe('at');
      expect(isOpen(el)).toBe(true);
    });

    test('show() and hide() open and close without events or focus moves', async () => {
      const el = await combobox();
      const log = record(el);
      el.show();
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      el.hide();
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      expect(log).toEqual([]);
      expect(active()).toBe(document.body);
    });
  });

  describe('keyboard', () => {
    test('ArrowDown opens on the selected option, arrows stop at the ends and skip disabled options', async () => {
      const el = await combobox({ value: 'be' });
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      expect(activeRow(el)!.textContent!.trim()).toBe('Belgium');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await el.updateComplete;
      expect(activeRow(el)!.textContent!.trim()).toBe('France'); // Denmark is disabled
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await el.updateComplete;
      expect(activeRow(el)!.textContent!.trim()).toBe('Greece');
      await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
      await el.updateComplete;
      expect(activeRow(el)!.textContent!.trim()).toBe('Austria');
    });

    test('ArrowUp opens on the last option', async () => {
      const el = await combobox();
      input(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      await el.updateComplete;
      expect(activeRow(el)!.textContent!.trim()).toBe('Greece');
    });

    test('Escape closes an open list and keeps the value; on a closed list it clears the field', async () => {
      const el = await combobox({ value: 'de' });
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      const log = record(el);
      const outer = vi.fn();
      document.addEventListener('keydown', outer);
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(false);
      expect(el.value).toBe('de');
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.value).toBe('');
      expect(input(el).value).toBe('');
      expect(log).toEqual(['ui-close:escape', 'input', 'change']);
      expect(outer).not.toHaveBeenCalled(); // a surrounding dialog stays open
      await userEvent.keyboard('{Escape}'); // nothing left to clear: Escape goes on
      expect(outer).toHaveBeenCalledOnce();
      document.removeEventListener('keydown', outer);
    });

    test('every key in comboboxKeyboard works', async () => {
      const el = await combobox({ value: 'be' });
      await testKeyboardMap(el, comboboxKeyboard, {
        events: ['ui-open', 'ui-close'],
        setup: async ({ key }) => {
          el.value = 'be';
          el.hide();
          await el.updateComplete;
          input(el).focus();
          if (['Enter', 'Alt+ArrowUp'].includes(key) || key === 'Escape') {
            await userEvent.keyboard('{ArrowDown}');
          }
        },
        expect: {
          ArrowDown: async () => {
            await el.updateComplete;
            expect(activeRow(el)!.textContent!.trim()).toBe('Belgium'); // the selected option
          },
          ArrowUp: async () => {
            await el.updateComplete;
            expect(activeRow(el)!.textContent!.trim()).toBe('Greece'); // the last option
          },
          'Alt+ArrowDown': async () => {
            await el.updateComplete;
            expect(isOpen(el)).toBe(true);
            expect(activeRow(el)).toBeNull();
          },
          'Alt+ArrowUp': () => expect(isOpen(el)).toBe(false),
          Enter: async () => {
            await el.updateComplete;
            expect(el.value).toBe('be');
            expect(isOpen(el)).toBe(false);
          },
          Escape: () => {
            expect(isOpen(el)).toBe(false);
            expect(el.value).toBe('be');
          },
          a: async () => {
            await el.updateComplete;
            expect(isOpen(el)).toBe(true);
            expect(status(el)).toBe('No results'); // "Belgiuma" filters out every option
            expect(el.value).toBe('be'); // typing alone does not change the value
          },
        },
      });
    });
  });

  describe('free text', () => {
    test('typed text is the value: input on each edit, change once on Enter', async () => {
      const el = await combobox({ freeText: true });
      const log = record(el, ['input', 'change']);
      await userEvent.type(input(el), 'Nar');
      await el.updateComplete;
      expect(el.value).toBe('Nar');
      expect(activeRow(el)).toBeNull(); // no first match: Enter keeps the text
      await userEvent.keyboard('{Enter}');
      input(el).blur();
      await el.updateComplete;
      expect(el.value).toBe('Nar');
      expect(input(el).value).toBe('Nar');
      expect(log).toEqual(['input', 'input', 'input', 'change']);
    });

    test('leaving the field commits the text with change', async () => {
      const el = await combobox({ freeText: true });
      const change = vi.fn();
      el.addEventListener('change', change);
      await userEvent.type(input(el), 'Narnia');
      input(el).blur();
      expect(change).toHaveBeenCalledOnce();
      expect(el.value).toBe('Narnia');
    });

    test('an option can still be picked', async () => {
      const el = await combobox({ freeText: true });
      await userEvent.type(input(el), 'gre{ArrowDown}{Enter}');
      expect(el.value).toBe('gr');
      expect(input(el).value).toBe('Greece');
    });
  });

  describe('value from code', () => {
    test('setting value fires nothing, replaces typed text and shows the label', async () => {
      const el = await combobox();
      const log = record(el);
      await userEvent.type(input(el), 'xy');
      el.value = 'fr';
      await el.updateComplete;
      expect(input(el).value).toBe('France');
      expect(log).toEqual(['ui-open']);
    });

    test('a value with no known option is shown as is', async () => {
      const el = await combobox();
      el.value = 'zz';
      await el.updateComplete;
      expect(input(el).value).toBe('zz');
    });

    test('options set after the value label it', async () => {
      const el = await fixture<UiCombobox>(
        html`<ui-combobox label="Country" value="gr"></ui-combobox>`,
      );
      el.options = countries;
      await el.updateComplete;
      expect(input(el).value).toBe('Greece');
    });
  });

  describe('virtualisation', () => {
    const many = Array.from({ length: 10_000 }, (_, i) => ({
      value: `v${i}`,
      label: `Option ${i}`,
    }));

    test(`a list of more than ${VIRTUALIZE_AFTER} options renders only the rows in view`, async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox label="Country" .options=${many}></ui-combobox>
      `);
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      // Until a ResizeObserver measures the list, only the overscan rows render; Firefox
      // measures a frame or two later than Chromium.
      await expect.poll(() => rows(el).length).toBeGreaterThan(5);
      expect(rows(el).length).toBeLessThan(60);
      expect(rows(el)[0]!.getAttribute('aria-setsize')).toBe('10000');
      expect(rows(el)[0]!.getAttribute('aria-posinset')).toBe('1');
    });

    test('ArrowUp opens on the last option, scrolled into view and active', async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox label="Country" .options=${many}></ui-combobox>
      `);
      input(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      await expect.poll(() => activeRow(el)?.textContent?.trim()).toBe('Option 9999');
      const panel = part(el, 'panel').getBoundingClientRect();
      const row = activeRow(el)!.getBoundingClientRect();
      expect(row.bottom).toBeLessThanOrEqual(panel.bottom + 1);
      expect(row.top).toBeGreaterThanOrEqual(panel.top - 1);
    });

    test('a value deep in the list opens scrolled to it', async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox label="Country" value="v5000" .options=${many}></ui-combobox>
      `);
      expect(input(el).value).toBe('Option 5000');
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => activeRow(el)?.textContent?.trim()).toBe('Option 5000');
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('v5000');
    });

    test('filtering a long list keeps working', async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox label="Country" .options=${many}></ui-combobox>
      `);
      await userEvent.type(input(el), 'Option 9998');
      await el.updateComplete;
      expect(rows(el).map((r) => r.textContent!.trim())).toEqual(['Option 9998']);
    });
  });

  describe('async options', () => {
    test('loads on open and after a pause in typing; the newest request wins', async () => {
      const signals: AbortSignal[] = [];
      const queries: string[] = [];
      // The first request (on open) stays pending until the test releases it, so the Loading
      // state is still there when it is checked, however slow the browser's keyboard round trip.
      let releaseFirst!: () => void;
      const firstGate = new Promise<void>((resolve) => (releaseFirst = resolve));
      const loader = vi.fn(async (query: string, signal: AbortSignal) => {
        queries.push(query);
        signals.push(signal);
        await (queries.length === 1 ? firstGate : new Promise((r) => setTimeout(r, 20)));
        return countries.filter((c) => c.label.toLowerCase().startsWith(query.toLowerCase()));
      });
      const el = await fixture<UiCombobox>(html`
        <ui-combobox label="Country" .loadOptions=${loader}></ui-combobox>
      `);
      input(el).focus();
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await el.updateComplete;
      expect(queries).toEqual(['']);
      expect(status(el)).toBe('Loading');
      expect(el.shadowRoot!.querySelector('[role="listbox"]')!.getAttribute('aria-busy')).toBe(
        'true',
      );
      releaseFirst();
      await expect.poll(() => rows(el).length).toBe(countries.length);
      await userEvent.type(input(el), 'g');
      await userEvent.type(input(el), 'e');
      await expect.poll(() => rows(el).map((r) => r.textContent!.trim())).toEqual(['Germany']);
      expect(queries).toEqual(['', 'ge']); // debounced: one call for "g" + "e"
      expect(signals[0]!.aborted).toBe(false);
      expect(activeRow(el)!.textContent!.trim()).toBe('Germany');
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('de');
      expect(input(el).value).toBe('Germany'); // the label is remembered
    });

    test('typing again aborts the request in flight', async () => {
      const signals: AbortSignal[] = [];
      let release!: () => void;
      const loader = (query: string, signal: AbortSignal) => {
        signals.push(signal);
        return query === 'a'
          ? new Promise<ComboboxOption[]>((resolve) => (release = () => resolve(countries)))
          : Promise.resolve(countries.slice(0, 1));
      };
      const el = await fixture<UiCombobox>(html`
        <ui-combobox label="Country" .options=${[]} .loadOptions=${loader}></ui-combobox>
      `);
      await userEvent.type(input(el), 'a');
      await expect.poll(() => signals.length).toBe(2); // '' on open, then 'a'
      await userEvent.type(input(el), 'u');
      expect(signals[1]!.aborted).toBe(true);
      release();
      await expect.poll(() => rows(el).length).toBe(1);
      await new Promise((resolve) => setTimeout(resolve, LOAD_DEBOUNCE + 50));
      expect(rows(el).length).toBe(1); // the aborted result never shows
    });

    test('a failed load shows no results and warns', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiCombobox>(html`
        <ui-combobox
          label="Country"
          .loadOptions=${() => Promise.reject(new Error('offline'))}
        ></ui-combobox>
      `);
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => status(el)).toBe('No results');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('offline'));
    });

    test('removing the element aborts a pending load', async () => {
      let signal!: AbortSignal;
      const el = await fixture<UiCombobox>(html`
        <ui-combobox
          label="Country"
          .loadOptions=${(_q: string, s: AbortSignal) => {
            signal = s;
            return new Promise<ComboboxOption[]>(() => {});
          }}
        ></ui-combobox>
      `);
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      el.remove();
      expect(signal.aborted).toBe(true);
    });
  });

  describe('forms and validation', () => {
    test('submits the value under its name; reset restores the value attribute', async () => {
      const { form, el } = await inForm(html`
        <ui-combobox label="Country" name="country" value="de" .options=${countries}></ui-combobox>
      `);
      expect(new FormData(form).get('country')).toBe('de');
      await userEvent.fill(input(el), 'fra');
      await userEvent.keyboard('{Enter}');
      expect(new FormData(form).get('country')).toBe('fr');
      const log = record(el, ['input', 'change']);
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('de');
      expect(input(el).value).toBe('Germany');
      expect(log).toEqual([]);
    });

    test('a name set after the first render is used (as frameworks set it)', async () => {
      const { form, el } = await inForm(html`
        <ui-combobox label="Country" value="be" .options=${countries}></ui-combobox>
      `);
      expect([...new FormData(form).keys()]).toEqual([]);
      el.name = 'country';
      await el.updateComplete;
      expect(new FormData(form).get('country')).toBe('be');
    });

    test('required: invalid while empty, error only after the user leaves', async () => {
      const { form, el } = await inForm(html`
        <ui-combobox label="Country" name="country" required .options=${countries}></ui-combobox>
      `);
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(part(el, 'error').textContent).toBe('');
      input(el).focus();
      input(el).blur();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(el.hasAttribute('data-user-invalid')).toBe(true);
      expect(input(el).getAttribute('aria-invalid')).toBe('true');
      expect(part(el, 'error').textContent).not.toBe('');
      expect(form.checkValidity()).toBe(false);
      await userEvent.type(input(el), 'bel{Enter}');
      expect(form.checkValidity()).toBe(true);
      expect(part(el, 'error').textContent).toBe('');
    });

    test('a submit attempt shows the error', async () => {
      const { form, el } = await inForm(html`
        <ui-combobox label="Country" name="country" required></ui-combobox>
      `);
      form.requestSubmit();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const { el } = await inForm(html`<ui-combobox label="Country" name="c"></ui-combobox>`);
      el.setCustomValidity('Pick a country we ship to.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error').textContent).toBe('Pick a country we ship to.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled>
            <ui-combobox
              label="Country"
              name="country"
              value="de"
              .options=${countries}
            ></ui-combobox>
          </fieldset>
        </form>
      `);
      const el = form.querySelector('ui-combobox')!;
      await el.updateComplete;
      expect(input(el).disabled).toBe(true);
      expect(new FormData(form).has('country')).toBe(false);
    });

    test('formStateRestoreCallback restores the value', async () => {
      const el = await combobox();
      el.formStateRestoreCallback('gr', 'restore');
      await el.updateComplete;
      expect(input(el).value).toBe('Greece');
    });

    test('readonly and disabled comboboxes do not open', async () => {
      const el = await combobox({ value: 'de' });
      el.readonly = true;
      await el.updateComplete;
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.click(input(el));
      expect(isOpen(el)).toBe(false);
      el.readonly = false;
      el.show();
      await el.updateComplete;
      el.disabled = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      expect(input(el).disabled).toBe(true);
    });
  });

  describe('focus', () => {
    test('focus() focuses the text input', async () => {
      const el = await combobox();
      el.focus();
      expect(active()).toBe(input(el));
    });

    test('new options or a re-render while open never take focus from the input', async () => {
      const el = await combobox();
      await userEvent.type(input(el), 'e');
      el.options = [...countries, { value: 'es', label: 'Spain' }];
      await el.updateComplete;
      await frame();
      expect(active()).toBe(input(el));
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await el.updateComplete;
      await frame();
      expect(active()).toBe(input(el)); // the active option is aria-activedescendant, not focus
      expect(isOpen(el)).toBe(true);
    });

    test('tabbing out closes the list and marks the field touched', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-combobox label="Country" required .options=${countries}></ui-combobox>
          <button type="button">Next</button>
        </form>
      `);
      const el = form.querySelector('ui-combobox')!;
      await el.updateComplete;
      const log = record(el, ['ui-close']);
      await userEvent.type(input(el), 'g');
      await userEvent.tab();
      expect(isOpen(el)).toBe(false);
      expect(log).toEqual(['ui-close:blur']);
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });
  });

  describe('RTL and lifecycle', () => {
    test('in LTR the list opens below the field, aligned to its left edge', async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox
          label="Country"
          .options=${countries}
          style="inline-size: 20rem; margin-inline-start: 10rem"
        ></ui-combobox>
      `);
      el.show();
      await el.updateComplete;
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.left - f.left)).toBeLessThan(3);
      expect(p.top).toBeGreaterThanOrEqual(f.bottom - 1);
      expect(p.top - f.bottom).toBeLessThan(12);
      expect(p.width).toBeGreaterThanOrEqual(f.width - 1);
    });

    test('in RTL the list opens below the field, aligned to its right edge', async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox
          dir="rtl"
          label="Country"
          .options=${countries}
          style="inline-size: 20rem; margin-inline-start: 10rem"
        ></ui-combobox>
      `);
      el.show();
      await el.updateComplete;
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.right - f.right), JSON.stringify({ f, p })).toBeLessThan(3);
      expect(p.top).toBeGreaterThanOrEqual(f.bottom - 1);
      expect(p.top - f.bottom).toBeLessThan(12);
    });

    test('built-in strings follow lang', async () => {
      const el = await fixture<UiCombobox>(html`
        <ui-combobox lang="en-XA" label="Country" .options=${countries}></ui-combobox>
      `);
      el.show();
      await userEvent.type(input(el), 'zzz');
      expect(status(el)).toBe('No results'); // English fallback until a translation is registered
    });

    test('removes its focusout listener on disconnect', async () => {
      const el = await combobox();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(remove).toHaveBeenCalledWith('focusout', expect.any(Function));
    });

    test('closes when removed while open, without events', async () => {
      const el = await combobox();
      el.show();
      await el.updateComplete;
      const log = record(el);
      el.remove();
      expect(isOpen(el)).toBe(false);
      expect(log).toEqual([]);
    });
  });
});

describe('forced colours', () => {
  test('the active option keeps its text readable on Highlight', async (context) => {
    const el = await combobox();
    await withForcedHighlight(context, async () => {
      await box().click();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      const row = activeRow(el)!;
      expect(row).not.toBeNull();
      expect(highlightPaint(row)).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
