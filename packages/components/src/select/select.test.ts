// Browser tests for ui-select, ui-option and ui-option-group (TDD §10, §11, §12, §20, §21):
// select-only combobox semantics, the list in the top layer, roving focus and typeahead,
// value and events, validation and form association.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiOption, UiOptionGroup, UiSelect, selectKeyboard } from './select.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

const fruits = (value = '') => html`
  <ui-select label="Fruit" name="fruit" placeholder="Choose a fruit" value=${value}>
    <ui-option value="apple">Apple</ui-option>
    <ui-option value="banana">Banana</ui-option>
    <ui-option value="blueberry">Blueberry</ui-option>
    <ui-option value="cherry" disabled>Cherry</ui-option>
    <ui-option value="date">Date</ui-option>
  </ui-select>
`;

/** Placement details for a failure message, to tell engines' anchor positioning apart. */
function placement(el: UiSelect): string {
  const panel = part(el, 'panel');
  const style = getComputedStyle(panel);
  const r = (e: Element) => {
    const b = e.getBoundingClientRect();
    return [b.left, b.right].map(Math.round);
  };
  return JSON.stringify({
    rtlMatches: el.matches(':dir(rtl)'),
    direction: style.direction,
    positionArea: style.getPropertyValue('position-area'),
    justifySelf: style.justifySelf,
    control: r(part(el, 'control')),
    panel: r(panel),
  });
}

async function settle(el: UiSelect) {
  await el.updateComplete;
  await Promise.all(el.options.map((option) => option.updateComplete));
  await el.updateComplete;
}

async function select(template = fruits()) {
  const el = await fixture<UiSelect>(template);
  await settle(el);
  return el;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-select')!;
  await settle(el);
  return { form, el };
}

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const option = (el: UiSelect, value: string) => el.options.find((o) => o.value === value)!;
const isOpen = (el: UiSelect) => part(el, 'panel').matches(':popover-open');
const combobox = () => page.getByRole('combobox', { name: 'Fruit' });

afterEach(() => vi.restoreAllMocks());

describe('ui-select', () => {
  describe('rendering and semantics', () => {
    test('defines the three tags with the documented defaults', async () => {
      const el = await select();
      expect(customElements.get('ui-select')).toBe(UiSelect);
      expect(customElements.get('ui-option')).toBe(UiOption);
      expect(customElements.get('ui-option-group')).toBe(UiOptionGroup);
      expect(el.value).toBe('');
      expect(el.open).toBe(false);
      expect(el.size).toBe('md');
      expect(el.options).toHaveLength(5);
      expect(isOpen(el)).toBe(false);
      expect(part(el, 'hint').hidden).toBe(true);
      expect(part(el, 'error').getAttribute('aria-live')).toBe('polite');
      expect(part(el, 'panel').getAttribute('popover')).toBe('auto');
    });

    test('is a collapsed combobox named by its label that shows the placeholder', async () => {
      await select();
      await expect.element(combobox()).toBeVisible();
      await expect.element(combobox()).toHaveAttribute('aria-expanded', 'false');
      await expect.element(combobox()).toHaveAttribute('aria-haspopup', 'listbox');
      await expect.element(combobox()).toHaveTextContent('Choose a fruit');
    });

    test('the value attribute selects the matching option and shows its text', async () => {
      const el = await select(fruits('banana'));
      expect(el.value).toBe('banana');
      expect(el.options.map((o) => o.selected)).toEqual([false, true, false, false, false]);
      expect(option(el, 'banana').getAttribute('aria-selected')).toBe('true');
      expect(option(el, 'apple').getAttribute('aria-selected')).toBe('false');
      expect(option(el, 'banana').matches(':state(selected)')).toBe(true);
      // Only the selected option draws the check mark (one SVG for a long list).
      expect(el.options.map((o) => !!part(o, 'icon').querySelector('svg'))).toEqual([
        false,
        true,
        false,
        false,
        false,
      ]);
      await expect.element(combobox()).toHaveTextContent('Banana');
    });

    test('an option label is shown instead of its text', async () => {
      await select(html`
        <ui-select label="Fruit" value="a">
          <ui-option value="a" label="Apple">Apple, crisp and red</ui-option>
          <ui-option value="b" label="Banana"></ui-option>
        </ui-select>
      `);
      await expect.element(combobox()).toHaveTextContent('Apple');
      await expect.element(combobox()).not.toHaveTextContent('crisp');
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await select(html`
        <ui-select hint="Used for shipping">
          <span slot="label">Country</span>
          <ui-option value="de">Germany</ui-option>
        </ui-select>
      `);
      const box = page.getByRole('combobox', { name: 'Country' });
      await expect.element(box).toHaveAccessibleDescription('Used for shipping');
    });

    test('shows the required marker and sets aria-required', async () => {
      const el = await select(html`<ui-select label="Fruit" required></ui-select>`);
      expect(el.shadowRoot!.querySelector('.required')).not.toBeNull();
      await expect.element(combobox()).toHaveAttribute('aria-required', 'true');
    });

    test('the open list is a listbox of options named by the label, with groups', async () => {
      const el = await select(html`
        <ui-select label="Country">
          <ui-option-group label="Europe">
            <ui-option value="de">Germany</ui-option>
            <ui-option value="fr">France</ui-option>
          </ui-option-group>
          <ui-option-group label="Asia">
            <ui-option value="jp" disabled>Japan</ui-option>
          </ui-option-group>
        </ui-select>
      `);
      el.show();
      await settle(el);
      await expect.element(page.getByRole('listbox', { name: 'Country' })).toBeVisible();
      await expect.element(page.getByRole('group', { name: 'Europe' })).toBeVisible();
      await expect.element(page.getByRole('option', { name: 'France' })).toBeVisible();
      await expect
        .element(page.getByRole('option', { name: 'Japan' }))
        .toHaveAttribute('aria-disabled', 'true');
      expect(el.options.map((o) => o.value)).toEqual(['de', 'fr', 'jp']);
      expect(part(el.querySelector('ui-option-group')!, 'label').textContent).toBe('Europe');
    });

    test('reflects size and open', async () => {
      const el = await select();
      el.size = 'lg';
      el.show();
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      expect(el.hasAttribute('open')).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
      await expect.element(combobox()).toHaveAttribute('aria-expanded', 'true');
    });

    test('warns in development without a label, on the select and on a group', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await select(html`<ui-select><ui-option-group></ui-option-group></ui-select>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-select> needs a label'));
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-option-group> needs a label'));
    });

    test('keeps a role the author set on an option or a group', async () => {
      const el = await select(html`
        <ui-select label="Fruit">
          <ui-option-group label="All" role="presentation">
            <ui-option value="a" role="listitem">Apple</ui-option>
          </ui-option-group>
        </ui-select>
      `);
      expect(el.querySelector('ui-option-group')!.getAttribute('role')).toBe('presentation');
      expect(option(el, 'a').getAttribute('role')).toBe('listitem');
    });

    test('an option without content shows its label in the list', async () => {
      const el = await select(html`
        <ui-select label="Fruit"><ui-option value="a" label="Apple"></ui-option></ui-select>
      `);
      el.show();
      await settle(el);
      await expect.element(page.getByRole('option', { name: 'Apple' })).toBeVisible();
    });
  });

  describe('opening and closing', () => {
    test('clicking the button opens the list and focuses the selected option', async () => {
      const el = await select(fruits('banana'));
      const opened = vi.fn();
      el.addEventListener('ui-open', opened);
      await userEvent.click(combobox());
      await settle(el);
      expect(el.open).toBe(true);
      expect(isOpen(el)).toBe(true);
      expect(opened).toHaveBeenCalledOnce();
      expect(active()).toBe(option(el, 'banana'));
      await expect.element(combobox()).toHaveAttribute('aria-expanded', 'true');
    });

    test('with no value, opening focuses the first enabled option', async () => {
      const el = await select(html`
        <ui-select label="Fruit">
          <ui-option value="a" disabled>Apple</ui-option>
          <ui-option value="b">Banana</ui-option>
        </ui-select>
      `);
      await userEvent.click(combobox());
      expect(active()).toBe(option(el, 'b'));
    });

    test('clicking an option selects it, closes the list and returns focus', async () => {
      const el = await select();
      const events: string[] = [];
      for (const type of ['input', 'change', 'ui-close']) {
        document.addEventListener(type, (e) => events.push(e.type), { once: true });
      }
      const closed = vi.fn();
      el.addEventListener('ui-close', (e) => closed((e as CustomEvent).detail));
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Blueberry' }));
      await settle(el);
      expect(el.value).toBe('blueberry');
      expect(events).toEqual(['input', 'change', 'ui-close']);
      expect(closed).toHaveBeenCalledWith({ source: 'select' });
      expect(isOpen(el)).toBe(false);
      expect(el.open).toBe(false);
      expect(active()).toBe(part(el, 'control'));
      await expect.element(combobox()).toHaveTextContent('Blueberry');
    });

    test('clicking the selected option closes the list and fires no input or change', async () => {
      const el = await select(fruits('apple'));
      const spy = vi.fn();
      el.addEventListener('change', spy);
      el.addEventListener('input', spy);
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Apple' }));
      expect(isOpen(el)).toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });

    test('clicking a disabled option or a group heading keeps the list open', async () => {
      const el = await select(html`
        <ui-select label="Fruit">
          <ui-option-group label="Stone fruit">
            <ui-option value="cherry" disabled>Cherry</ui-option>
            <ui-option value="plum">Plum</ui-option>
          </ui-option-group>
        </ui-select>
      `);
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Cherry' }), { force: true });
      await userEvent.click(page.getByText('Stone fruit'));
      expect(isOpen(el)).toBe(true);
      expect(el.value).toBe('');
    });

    test('clicking the button again closes the list', async () => {
      const el = await select();
      await userEvent.click(combobox());
      expect(isOpen(el)).toBe(true);
      await userEvent.click(combobox());
      await settle(el);
      expect(isOpen(el)).toBe(false);
      expect(el.open).toBe(false);
    });

    test('an outside click closes it with a light-dismiss ui-close', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div><button>Outside</button>${fruits()}</div>
      `);
      const el = wrapper.querySelector('ui-select')!;
      await settle(el);
      const closed = vi.fn();
      el.addEventListener('ui-close', (e) => closed((e as CustomEvent).detail));
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('button', { name: 'Outside' }));
      await settle(el);
      expect(el.open).toBe(false);
      expect(closed).toHaveBeenCalledWith({ source: 'light-dismiss' });
    });

    test('Escape closes without changing the value and returns focus', async () => {
      const el = await select(fruits('apple'));
      await userEvent.click(combobox());
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(el.open).toBe(false);
      expect(el.value).toBe('apple');
      expect(active()).toBe(part(el, 'control'));
    });

    test('cancelling ui-close keeps the list open after a pick', async () => {
      const el = await select();
      el.addEventListener('ui-close', (e) => e.preventDefault());
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Banana' }));
      expect(el.value).toBe('banana');
      expect(isOpen(el)).toBe(true);
    });

    test('show() and hide() open and close without events or focus moves', async () => {
      const el = await select();
      const spy = vi.fn();
      el.addEventListener('ui-open', spy);
      el.addEventListener('ui-close', spy);
      el.show();
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(active()).toBe(document.body);
      el.hide();
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      el.open = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    test('places the list below the button, at least as wide', async () => {
      const el = await select();
      el.style.inlineSize = '300px';
      await userEvent.click(combobox());
      const button = part(el, 'control').getBoundingClientRect();
      const panel = part(el, 'panel').getBoundingClientRect();
      expect(panel.top).toBeGreaterThanOrEqual(button.bottom);
      expect(panel.left).toBeCloseTo(button.left, 0);
      expect(panel.width).toBeGreaterThanOrEqual(button.width - 1);
    });

    test('a long list scrolls inside the panel and keeps the focused option in view', async () => {
      const el = await select(html`
        <ui-select label="Fruit" value="o99">
          ${Array.from(
            { length: 100 },
            (_, i) => html`<ui-option value=${`o${i}`}>Option ${i}</ui-option>`,
          )}
        </ui-select>
      `);
      await userEvent.click(combobox());
      const panel = part(el, 'panel');
      expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
      expect(active()).toBe(option(el, 'o99'));
      expect(panel.scrollTop).toBeGreaterThan(0);
    });

    test('a disabled select does not open and closes when disabled while open', async () => {
      const el = await select();
      el.show();
      await el.updateComplete;
      el.disabled = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      await expect.element(combobox()).toBeDisabled();
    });

    test('a readonly select does not open and typing changes nothing', async () => {
      const el = await select(html`
        <ui-select label="Fruit" readonly value="apple">
          <ui-option value="apple">Apple</ui-option>
          <ui-option value="banana">Banana</ui-option>
        </ui-select>
      `);
      await expect.element(combobox()).toHaveAttribute('aria-readonly', 'true');
      await userEvent.click(combobox());
      await userEvent.keyboard('{ArrowDown}b');
      expect(isOpen(el)).toBe(false);
      expect(el.value).toBe('apple');
    });
  });

  describe('keyboard', () => {
    test('typing on the closed select selects the matching option without opening', async () => {
      const el = await select();
      const change = vi.fn();
      el.addEventListener('change', change);
      part(el, 'control').focus();
      await userEvent.keyboard('b');
      expect(el.value).toBe('banana');
      await userEvent.keyboard('b');
      expect(el.value).toBe('blueberry');
      expect(isOpen(el)).toBe(false);
      expect(change).toHaveBeenCalledTimes(2);
      await userEvent.keyboard('c'); // Cherry is disabled
      expect(el.value).toBe('blueberry');
    });

    test('typing in the open list moves focus without selecting', async () => {
      const el = await select();
      await userEvent.click(combobox());
      await userEvent.keyboard('da');
      expect(active()).toBe(option(el, 'date'));
      expect(el.value).toBe('');
    });

    test('arrows stop at the ends and skip disabled options', async () => {
      const el = await select(fruits('blueberry'));
      await userEvent.click(combobox());
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toBe(option(el, 'date'));
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toBe(option(el, 'date'));
      await userEvent.keyboard('{Home}{ArrowUp}');
      expect(active()).toBe(option(el, 'apple'));
    });

    test('Tab picks the focused option and moves focus to the next element', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>${fruits()}<button>Next</button></div>
      `);
      const el = wrapper.querySelector('ui-select')!;
      await settle(el);
      await userEvent.click(combobox());
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.tab();
      await settle(el);
      expect(el.value).toBe('banana');
      expect(isOpen(el)).toBe(false);
      expect(document.activeElement).toBe(wrapper.querySelector('button'));
    });

    test('every key in selectKeyboard works', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>${fruits()}<button>After</button></div>
      `);
      const el = wrapper.querySelector('ui-select')!;
      await settle(el);
      await testKeyboardMap(el, selectKeyboard, {
        setup: async ({ action }) => {
          el.hide();
          el.value = 'banana';
          await settle(el);
          part(el, 'control').focus();
          if (action.startsWith('Open')) {
            await userEvent.keyboard('{ArrowDown}');
            expect(active()).toBe(option(el, 'banana'));
          }
        },
        expect: {
          Enter: ({ action }) =>
            action.startsWith('Open')
              ? expect([el.open, el.value]).toEqual([false, 'banana'])
              : expect(active()).toBe(option(el, 'banana')),
          ' ': ({ action }) =>
            action.startsWith('Open')
              ? expect([el.open, el.value]).toEqual([false, 'banana'])
              : expect(active()).toBe(option(el, 'banana')),
          'Alt+ArrowDown': () => expect(active()).toBe(option(el, 'banana')),
          'Alt+ArrowUp': () => {
            expect(el.open).toBe(false);
            expect(active()).toBe(part(el, 'control'));
          },
          ArrowDown: ({ action }) =>
            expect(active()).toBe(option(el, action.startsWith('Open') ? 'blueberry' : 'banana')),
          ArrowUp: ({ action }) =>
            expect(active()).toBe(option(el, action.startsWith('Open') ? 'apple' : 'banana')),
          Home: () => expect(active()).toBe(option(el, 'apple')),
          End: () => expect(active()).toBe(option(el, 'date')),
          a: ({ action }) =>
            action.startsWith('Open')
              ? expect([active(), el.value]).toEqual([option(el, 'apple'), 'banana'])
              : expect([el.open, el.value]).toEqual([false, 'apple']),
          Tab: () => {
            expect(el.open).toBe(false);
            expect(document.activeElement).toBe(wrapper.querySelector('button'));
          },
          Escape: () => {
            expect([el.open, el.value]).toEqual([false, 'banana']);
            expect(active()).toBe(part(el, 'control'));
          },
        },
      });
    });

    test('Enter on a focused option picks it', async () => {
      const el = await select();
      await userEvent.click(combobox());
      await userEvent.keyboard('{End}{Enter}');
      await settle(el);
      expect(el.value).toBe('date');
      expect(el.open).toBe(false);
      expect(active()).toBe(part(el, 'control'));
    });

    test('ArrowDown on the button of a list opened from code moves focus into it', async () => {
      const el = await select(fruits('date'));
      part(el, 'control').focus();
      el.show();
      await el.updateComplete;
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toBe(option(el, 'date'));
    });

    test('a synthetic key event on the host works like one on the button', async () => {
      const el = await select(fruits('banana'));
      const event = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
      el.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(active()).toBe(option(el, 'date'));
    });

    test('keys from slotted label content do not open the list', async () => {
      const el = await select(html`
        <ui-select label="Fruit" hint="x">
          <a slot="hint" href="#help">Help</a>
          <ui-option value="a">Apple</ui-option>
        </ui-select>
      `);
      el.querySelector('a')!.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(el.open).toBe(false);
    });

    test('options are not focusable while the list is closed', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>${fruits('apple')}<button>After</button></div>
      `);
      const el = wrapper.querySelector('ui-select')!;
      await settle(el);
      el.focus();
      expect(active()).toBe(part(el, 'control'));
      await userEvent.tab();
      expect(document.activeElement).toBe(wrapper.querySelector('button'));
    });
  });

  describe('value and options', () => {
    test('setting value from code selects that option and fires nothing', async () => {
      const el = await select();
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = 'date';
      await settle(el);
      expect(option(el, 'date').selected).toBe(true);
      await expect.element(combobox()).toHaveTextContent('Date');
      expect(spy).not.toHaveBeenCalled();
    });

    test('a value with no matching option shows the placeholder and is kept', async () => {
      const el = await select(fruits('kiwi'));
      expect(el.value).toBe('kiwi');
      expect(el.options.some((o) => o.selected)).toBe(false);
      await expect.element(combobox()).toHaveTextContent('Choose a fruit');
    });

    test('a value set before its options exist applies when they arrive', async () => {
      const el = await select(html`<ui-select label="Fruit" value="b"></ui-select>`);
      for (const [value, text] of [
        ['a', 'Apple'],
        ['b', 'Banana'],
      ]) {
        const added = document.createElement('ui-option');
        added.value = value!;
        added.textContent = text!;
        el.append(added);
      }
      await expect.element(combobox()).toHaveTextContent('Banana');
      expect(option(el, 'b').selected).toBe(true);
    });

    test('options defined after the select are synced once they upgrade', async () => {
      const el = await select(html`
        <ui-select label="Fruit" value="b">
          <x-late-option value="a">Apple</x-late-option>
          <x-late-option value="b">Banana</x-late-option>
        </ui-select>
      `);
      customElements.define('x-late-option', class extends UiOption {});
      await expect.element(combobox()).toHaveTextContent('Banana');
      expect(el.options.map((o) => o.selected)).toEqual([false, true]);
    });

    test('updates the shown text when the selected option is relabelled', async () => {
      const el = await select(fruits('apple'));
      option(el, 'apple').textContent = 'Green apple';
      await expect.element(combobox()).toHaveTextContent('Green apple');
      option(el, 'apple').label = 'Apple (green)';
      await expect.element(combobox()).toHaveTextContent('Apple (green)');
    });

    test('re-enabling an option clears aria-disabled and lets keys reach it', async () => {
      const el = await select(fruits());
      const cherry = option(el, 'cherry');
      cherry.disabled = false;
      await settle(el);
      expect(cherry.hasAttribute('aria-disabled')).toBe(false);
      part(el, 'control').focus();
      await userEvent.keyboard('c');
      expect(el.value).toBe('cherry');
    });

    test('an option with an empty value can be picked to clear the choice', async () => {
      const el = await select(html`
        <ui-select label="Fruit" value="a">
          <ui-option value="">None</ui-option>
          <ui-option value="a">Apple</ui-option>
        </ui-select>
      `);
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'None' }));
      expect(el.value).toBe('');
      await expect.element(combobox()).toHaveTextContent('None');
    });
  });

  describe('forms and validation', () => {
    test('submits the value under its name', async () => {
      const { form } = await inForm(fruits());
      expect(new FormData(form).get('fruit')).toBe('');
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Date' }));
      expect([...new FormData(form).entries()]).toEqual([['fruit', 'date']]);
    });

    test('form.reset() restores the value attribute', async () => {
      const { form, el } = await inForm(fruits('apple'));
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Banana' }));
      expect(new FormData(form).get('fruit')).toBe('banana');
      form.reset();
      await settle(el);
      expect(el.value).toBe('apple');
      expect(option(el, 'apple').selected).toBe(true);
      expect(new FormData(form).get('fruit')).toBe('apple');
    });

    test('required: invalid while empty, error only after the user leaves', async () => {
      const { form, el } = await inForm(html`
        <ui-select label="Fruit" name="fruit" required>
          <ui-option value="apple">Apple</ui-option>
        </ui-select>
        <button>Send</button>
      `);
      expect(form.checkValidity()).toBe(false);
      expect(el.validity.valueMissing).toBe(true);
      expect(el.validationMessage).not.toBe('');
      form.reset();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error').textContent).toBe(el.validationMessage);
      await expect.element(combobox()).toHaveAttribute('aria-invalid', 'true');
      await expect.element(combobox()).toHaveAccessibleDescription(el.validationMessage);
      await userEvent.click(combobox());
      await userEvent.click(page.getByRole('option', { name: 'Apple' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
      expect(form.checkValidity()).toBe(true);
    });

    test('moving focus between the button and the list does not mark it touched', async () => {
      const el = await select(html`
        <ui-select label="Fruit" required><ui-option value="a">Apple</ui-option></ui-select>
      `);
      await userEvent.click(combobox());
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test('a submit attempt shows the error', async () => {
      const { form, el } = await inForm(html`
        <ui-select label="Fruit" name="fruit" required></ui-select>
      `);
      form.requestSubmit();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await select();
      el.setCustomValidity('Out of season.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error').textContent).toBe('Out of season.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const { form } = await inForm(html`<fieldset disabled>${fruits('apple')}</fieldset>`);
      expect(new FormData(form).has('fruit')).toBe(false);
      await expect.element(combobox()).toBeDisabled();
    });

    test('formStateRestoreCallback restores the value', async () => {
      const el = await select();
      el.formStateRestoreCallback('date', 'restore');
      await settle(el);
      expect(option(el, 'date').selected).toBe(true);
    });
  });

  describe('lifecycle and RTL', () => {
    test('removes its listeners and observer on disconnect', async () => {
      const el = await select();
      const spy = vi.spyOn(el, 'removeEventListener');
      el.remove();
      for (const type of ['click', 'keydown', 'focusout', 'focusin']) {
        expect(spy).toHaveBeenCalledWith(type, expect.any(Function));
      }
      el.append(document.createElement('ui-option'));
      await el.updateComplete;
      expect(el.isUpdatePending).toBe(false);
    });

    test('closes when removed while open, without events', async () => {
      const el = await select();
      const spy = vi.fn();
      el.addEventListener('ui-close', spy);
      await userEvent.click(combobox());
      el.remove();
      expect(isOpen(el)).toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });

    test('lays out from the inline start under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl">${fruits('apple')}</div>`);
      const el = wrapper.querySelector('ui-select')!;
      await settle(el);
      el.style.inlineSize = '300px';
      const button = part(el, 'control').getBoundingClientRect();
      const icon = part(el, 'icon').getBoundingClientRect();
      expect(icon.left).toBeLessThan(button.left + button.width / 2);
      await userEvent.click(combobox());
      const panel = part(el, 'panel').getBoundingClientRect();
      expect(panel.right, placement(el)).toBeCloseTo(button.right, 0);
    });

    test('a panel wider than the trigger is aligned to its start edge, mirrored under dir="rtl"', async () => {
      for (const dir of ['ltr', 'rtl']) {
        const wrapper = await fixture<HTMLDivElement>(html`
          <div dir=${dir} style="padding-inline: 20px">
            <ui-select label="Plan" style="inline-size: 120px">
              <ui-option value="a"
                >A plan with a long name that is wider than the trigger</ui-option
              >
            </ui-select>
          </div>
        `);
        const el = wrapper.querySelector('ui-select')!;
        await settle(el);
        part(el, 'panel').style.inlineSize = '200px';
        await userEvent.click(part(el, 'control'));
        const button = part(el, 'control').getBoundingClientRect();
        const panel = part(el, 'panel').getBoundingClientRect();
        expect(panel.width).toBeGreaterThan(button.width + 20);
        if (dir === 'ltr') expect(panel.left, placement(el)).toBeCloseTo(button.left, 0);
        else expect(panel.right, placement(el)).toBeCloseTo(button.right, 0);
        await userEvent.keyboard('{Escape}');
      }
    });
  });
});

describe('forced colours', () => {
  test('the focused option keeps its text readable on Highlight', async (context) => {
    const el = await select(fruits('banana'));
    await withForcedHighlight(context, async () => {
      await combobox().click();
      await settle(el);
      expect(active()).toBe(option(el, 'banana'));
      expect(highlightPaint(option(el, 'banana'))).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
