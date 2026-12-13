// Browser tests for ui-segmented-control and ui-segment (TDD §10, §12, §21): radiogroup
// semantics, the segmented look and sizes, roving tabindex and the APG radio-group keyboard (RTL
// included), events only on user interaction, validation and form association.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { RadioGroupBase } from '../radio-group/radio-group.js';
import './define.js';
import { UiSegment, UiSegmentedControl, segmentedControlKeyboard } from './segmented-control.js';

const tokens =
  '--ui-control-height-sm: 24px; --ui-control-height-md: 32px; --ui-control-height-lg: 40px; --ui-space-1: 4px; --ui-border-width: 1px; --ui-color-border-strong: rgb(1, 2, 3); --ui-color-surface-raised: rgb(250, 250, 250); --ui-color-surface-sunken: rgb(200, 200, 200); --ui-color-border-danger: rgb(200, 0, 0); --ui-color-border-subtle: rgb(9, 9, 9)';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

const views = (value = '') => html`
  <ui-segmented-control label="View" name="view" .value=${value} style=${tokens}>
    <ui-segment label="List" value="list"></ui-segment>
    <ui-segment label="Board" value="board"></ui-segment>
    <ui-segment label="Calendar" value="calendar"></ui-segment>
  </ui-segmented-control>
`;

async function settle(el: UiSegmentedControl) {
  await Promise.all(el.segments.map((segment) => segment.updateComplete));
  await el.updateComplete;
}

async function control(template = views()) {
  const el = await fixture<UiSegmentedControl>(template);
  await settle(el);
  return el;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-segmented-control')!;
  await settle(el);
  return { form, el };
}

const checked = (el: UiSegmentedControl) => el.segments.map((s) => s.checked);
const tabindexes = (el: UiSegmentedControl) => el.segments.map((s) => s.tabIndex);

afterEach(() => vi.restoreAllMocks());

describe('ui-segmented-control', () => {
  describe('rendering and semantics', () => {
    test('defines both tags with the documented defaults', async () => {
      const el = await control();
      expect(customElements.get('ui-segmented-control')).toBe(UiSegmentedControl);
      expect(customElements.get('ui-segment')).toBe(UiSegment);
      expect(el).toBeInstanceOf(RadioGroupBase);
      expect(el.value).toBe('');
      expect(el.size).toBe('md');
      expect(el.orientation).toBe('horizontal');
      expect(el.segments).toHaveLength(3);
      expect(checked(el)).toEqual([false, false, false]);
      expect(part(el, 'error').getAttribute('aria-live')).toBe('polite');
    });

    test('is a radiogroup named by its label; each segment is a radio named by its own', async () => {
      await control(views('board'));
      await expect.element(page.getByRole('radiogroup', { name: 'View' })).toBeVisible();
      await expect.element(page.getByRole('radio', { name: 'Board' })).toBeChecked();
      await expect.element(page.getByRole('radio', { name: 'List' })).not.toBeChecked();
    });

    test('lays the segments out in a row inside the track', async () => {
      const el = await control(views('list'));
      const body = part(el, 'body');
      const style = getComputedStyle(body);
      expect(style.display).toBe('inline-flex');
      expect(style.flexDirection).toBe('row');
      expect(style.backgroundColor).toBe('rgb(200, 200, 200)');
      const [list, board] = el.segments.map((s) => s.getBoundingClientRect());
      expect(board!.top).toBeCloseTo(list!.top, 0);
      expect(board!.left).toBeGreaterThan(list!.right);
    });

    test('raises the checked segment', async () => {
      const el = await control(views('board'));
      const [list, board] = el.segments;
      expect(board!.matches(':state(checked)')).toBe(true);
      expect(getComputedStyle(board!).backgroundColor).toBe('rgb(250, 250, 250)');
      expect(getComputedStyle(board!).borderTopColor).toBe('rgb(1, 2, 3)');
      expect(getComputedStyle(list!).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    test('size sets the segment height; segments stay at least 24px', async () => {
      const el = await control();
      // 32 - 4 - 2 = 26
      expect(el.segments[0]!.getBoundingClientRect().height).toBe(26);
      el.size = 'lg';
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      expect(el.segments[0]!.getBoundingClientRect().height).toBe(34);
      el.size = 'sm';
      await el.updateComplete;
      expect(el.segments[0]!.getBoundingClientRect().height).toBe(24);
    });

    test('vertical stacks the segments at one width', async () => {
      const el = await control();
      el.orientation = 'vertical';
      await el.updateComplete;
      expect(getComputedStyle(part(el, 'body')).flexDirection).toBe('column');
      const [list, board] = el.segments.map((s) => s.getBoundingClientRect());
      expect(board!.top).toBeGreaterThan(list!.bottom - 1);
      expect(board!.width).toBe(list!.width);
    });

    test('renders the icon slot before the label', async () => {
      const el = await control(html`
        <ui-segmented-control label="View">
          <ui-segment label="Grid" value="grid"
            ><svg slot="icon" aria-hidden="true"></svg
          ></ui-segment>
        </ui-segmented-control>
      `);
      const slots = [...el.segments[0]!.shadowRoot!.querySelectorAll('slot')].map((s) => s.name);
      expect(slots).toEqual(['icon', 'label']);
      await expect.element(page.getByRole('radio', { name: 'Grid' })).toBeVisible();
    });

    test('an icon-only segment is named by aria-label and does not warn', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await control(html`
        <ui-segmented-control label="Layout">
          <ui-segment aria-label="Grid" value="grid"
            ><svg slot="icon" aria-hidden="true"></svg
          ></ui-segment>
        </ui-segmented-control>
      `);
      await expect.element(page.getByRole('radio', { name: 'Grid' })).toBeVisible();
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('<ui-segment> needs a label'));
    });

    test('warns in development without a label, on the control and on a segment', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await control(
        html`<ui-segmented-control><ui-segment value="a"></ui-segment></ui-segmented-control>`,
      );
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('<ui-segmented-control> needs a label'),
      );
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-segment> needs a label'));
    });

    test('a disabled segment reports aria-disabled and is dimmed', async () => {
      await control(html`
        <ui-segmented-control label="L"
          ><ui-segment label="A" value="a" disabled></ui-segment
        ></ui-segmented-control>
      `);
      await expect.element(page.getByRole('radio', { name: 'A' })).toBeDisabled();
    });
  });

  describe('value and events', () => {
    test('clicking a segment checks it and fires input and change from the control', async () => {
      const el = await control();
      const events: string[] = [];
      const record = (e: Event) =>
        events.push(`${e.type}:${(e.target as HTMLElement).localName}:${e.composed}`);
      document.addEventListener('input', record);
      document.addEventListener('change', record);
      await userEvent.click(page.getByRole('radio', { name: 'Board' }));
      document.removeEventListener('input', record);
      document.removeEventListener('change', record);
      expect(el.value).toBe('board');
      expect(checked(el)).toEqual([false, true, false]);
      expect(events).toEqual([
        'input:ui-segmented-control:true',
        'change:ui-segmented-control:false',
      ]);
    });

    test('setting value from code checks that segment and fires nothing', async () => {
      const el = await control();
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = 'calendar';
      await settle(el);
      expect(checked(el)).toEqual([false, false, true]);
      expect(tabindexes(el)).toEqual([-1, -1, 0]);
      expect(spy).not.toHaveBeenCalled();
    });

    test('clicking the checked segment or a disabled one fires nothing', async () => {
      const el = await control(html`
        <ui-segmented-control label="View" value="list">
          <ui-segment label="List" value="list"></ui-segment>
          <ui-segment label="Board" value="board" disabled></ui-segment>
        </ui-segmented-control>
      `);
      const spy = vi.fn();
      el.addEventListener('change', spy);
      await userEvent.click(page.getByRole('radio', { name: 'List' }));
      await userEvent.click(el.segments[1]!, { force: true });
      expect(spy).not.toHaveBeenCalled();
      expect(el.value).toBe('list');
    });

    test('readonly keeps the value when the user clicks', async () => {
      const el = await control(views('list'));
      el.readonly = true;
      await el.updateComplete;
      await userEvent.click(page.getByRole('radio', { name: 'Board' }));
      expect(el.value).toBe('list');
    });
  });

  describe('keyboard and focus', () => {
    test('one tab stop that enters at the checked segment', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button>Before</button>
          ${views('board')}
          <button>After</button>
        </div>
      `);
      const el = wrapper.querySelector('ui-segmented-control')!;
      await settle(el);
      wrapper.querySelector('button')!.focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(el.segments[1]);
      await userEvent.tab();
      expect(document.activeElement).toBe(wrapper.querySelectorAll('button')[1]);
    });

    test('focus() moves to the checked segment', async () => {
      const el = await control(views('calendar'));
      el.focus();
      expect(document.activeElement).toBe(el.segments[2]);
    });

    test('every key in segmentedControlKeyboard works', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>${views('board')}<button>After</button></div>
      `);
      const el = wrapper.querySelector('ui-segmented-control')!;
      await settle(el);
      await testKeyboardMap(el, segmentedControlKeyboard, {
        setup: async () => {
          el.value = 'board';
          await settle(el);
          el.focus();
        },
        expect: {
          Tab: () => expect(document.activeElement).toBe(wrapper.querySelector('button')),
          ArrowRight: () => expect(el.value).toBe('calendar'),
          ArrowDown: () => expect(el.value).toBe('calendar'),
          ArrowLeft: () => expect(el.value).toBe('list'),
          ArrowUp: () => expect(el.value).toBe('list'),
          Home: () => expect(el.value).toBe('list'),
          End: () => expect(el.value).toBe('calendar'),
          ' ': ({ effects }) => expect(effects.defaultPrevented).toBe(true),
        },
      });
    });

    test('arrow keys wrap, skip disabled segments and fire change once per move', async () => {
      const el = await control(html`
        <ui-segmented-control label="View" value="list">
          <ui-segment label="List" value="list"></ui-segment>
          <ui-segment label="Board" value="board" disabled></ui-segment>
          <ui-segment label="Calendar" value="calendar"></ui-segment>
        </ui-segmented-control>
      `);
      const change = vi.fn();
      el.addEventListener('change', change);
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe('calendar');
      expect(document.activeElement).toBe(el.segments[2]);
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe('list');
      expect(change).toHaveBeenCalledTimes(2);
    });

    test('ArrowLeft and ArrowRight swap under dir="rtl", and the first segment is at the right', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl">${views('list')}</div>`);
      const el = wrapper.querySelector('ui-segmented-control')!;
      await settle(el);
      const [list, board] = el.segments.map((s) => s.getBoundingClientRect());
      expect(list!.left).toBeGreaterThan(board!.right);
      el.focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(el.value).toBe('board');
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe('list');
    });
  });

  describe('forms', () => {
    test('submits the checked value under name, and nothing while none is checked', async () => {
      const { form, el } = await inForm(views());
      expect([...new FormData(form).entries()]).toEqual([]);
      await userEvent.click(page.getByRole('radio', { name: 'Calendar' }));
      expect(el.value).toBe('calendar');
      expect([...new FormData(form).entries()]).toEqual([['view', 'calendar']]);
    });

    test('reset restores the value attribute', async () => {
      const { form, el } = await inForm(html`
        <ui-segmented-control label="View" name="view" value="list">
          <ui-segment label="List" value="list"></ui-segment>
          <ui-segment label="Board" value="board"></ui-segment>
        </ui-segmented-control>
      `);
      await userEvent.click(page.getByRole('radio', { name: 'Board' }));
      expect(el.value).toBe('board');
      form.reset();
      await settle(el);
      expect(el.value).toBe('list');
      expect(checked(el)).toEqual([true, false]);
    });

    test('required: invalid with nothing checked, the error shows only after the user leaves', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <form>
          <ui-segmented-control label="View" name="view" required style=${tokens}>
            <ui-segment label="List" value="list"></ui-segment>
            <ui-segment label="Board" value="board"></ui-segment>
          </ui-segmented-control>
          <button>After</button>
        </form>
      `);
      const form = wrapper as unknown as HTMLFormElement;
      const el = form.querySelector('ui-segmented-control')!;
      await settle(el);
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(part(el, 'error').textContent).toBe('');
      el.focus();
      await userEvent.tab();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error').textContent).toBe('Select an option.');
      expect(getComputedStyle(part(el, 'body')).borderTopColor).toBe('rgb(200, 0, 0)');
      await userEvent.click(page.getByRole('radio', { name: 'Board' }));
      await el.updateComplete;
      expect(form.checkValidity()).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test('requestSubmit() on an invalid form shows the error and submits nothing', async () => {
      const { form, el } = await inForm(html`
        <ui-segmented-control label="View" name="view" required>
          <ui-segment label="List" value="list"></ui-segment>
        </ui-segmented-control>
      `);
      const submit = vi.fn((e: Event) => e.preventDefault());
      form.addEventListener('submit', submit);
      form.requestSubmit();
      await el.updateComplete;
      expect(submit).not.toHaveBeenCalled();
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });

    test('setCustomValidity() surfaces the message', async () => {
      const { form, el } = await inForm(views('list'));
      el.setCustomValidity('Pick another view.');
      expect(form.checkValidity()).toBe(false);
      expect(el.validationMessage).toBe('Pick another view.');
    });

    test('a disabled fieldset disables the control and drops it from FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><fieldset>${views('board')}</fieldset></form>
      `);
      const el = form.querySelector('ui-segmented-control')!;
      await settle(el);
      expect([...new FormData(form).entries()]).toEqual([['view', 'board']]);
      form.querySelector('fieldset')!.disabled = true;
      await settle(el);
      expect([...new FormData(form).entries()]).toEqual([]);
      expect(el.segments.every((s) => s.disabled)).toBe(true);
      const spy = vi.fn();
      el.addEventListener('change', spy);
      await userEvent.click(el.segments[0]!, { force: true });
      expect(spy).not.toHaveBeenCalled();
    });

    test('refreshes the form value when name is set after the value (framework order)', async () => {
      const { form, el } = await inForm(html`
        <ui-segmented-control label="View">
          <ui-segment label="List" value="list"></ui-segment>
        </ui-segmented-control>
      `);
      el.value = 'list';
      await el.updateComplete;
      el.name = 'view';
      await el.updateComplete;
      expect([...new FormData(form).entries()]).toEqual([['view', 'list']]);
    });
  });
});
