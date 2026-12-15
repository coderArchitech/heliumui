// Browser tests for ui-button-group (TDD §8, §12, §21): group/toolbar semantics and name,
// attached corners per position (RTL and vertical included), the optional roving tabindex and
// its keyboard map, and no events of its own.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import '../icon-button/define.js';
import './define.js';
import { UiButtonGroup, buttonGroupKeyboard } from './button-group.js';

const tokens =
  '--ui-radius-control: 6px; --ui-border-width: 1px; --ui-control-height-md: 32px; --ui-space-inline-md: 12px';

const group = (attrs = '') =>
  fixture<UiButtonGroup>(html`
    <ui-button-group label="Alignment" style=${tokens} ${attrs}>
      <ui-button>Left</ui-button>
      <ui-button>Center</ui-button>
      <ui-button>Right</ui-button>
    </ui-button-group>
  `);

async function settle(el: UiButtonGroup) {
  await Promise.all(
    el.buttons.map((b) => (b as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete),
  );
  await el.updateComplete;
}

const body = (el: UiButtonGroup) => el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
/** The four corner radii of a ui-button's inner control: start-start, start-end, end-end, end-start (physical: tl, tr, br, bl). */
const corners = (button: Element) => {
  const style = getComputedStyle(button.shadowRoot!.querySelector('[part="control"]')!);
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ];
};
const control = (button: Element) =>
  button.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!;
const deepActive = () => {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
};

describe('ui-button-group', () => {
  describe('rendering and semantics', () => {
    test('defines ui-button-group with the documented defaults', async () => {
      const el = await group();
      expect(customElements.get('ui-button-group')).toBe(UiButtonGroup);
      expect(el.orientation).toBe('horizontal');
      expect(el.roving).toBe(false);
      expect(el.buttons).toHaveLength(3);
      expect(getComputedStyle(el).display).toBe('inline-flex');
    });

    test('is a group named by label', async () => {
      await group();
      await expect.element(page.getByRole('group', { name: 'Alignment' })).toBeVisible();
      expect(body(await group()).hasAttribute('aria-orientation')).toBe(false);
    });

    test('has no name without a label', async () => {
      const el = await fixture<UiButtonGroup>(
        html`<ui-button-group><ui-button>One</ui-button></ui-button-group>`,
      );
      expect(body(el).hasAttribute('aria-label')).toBe(false);
    });

    test('with roving it is a toolbar with an orientation', async () => {
      const el = await group('');
      el.roving = true;
      el.orientation = 'vertical';
      await el.updateComplete;
      await expect.element(page.getByRole('toolbar', { name: 'Alignment' })).toBeVisible();
      expect(body(el).getAttribute('aria-orientation')).toBe('vertical');
      expect(el.getAttribute('roving')).toBe('');
      expect(el.getAttribute('orientation')).toBe('vertical');
    });

    test('hidden children are not buttons', async () => {
      const el = await fixture<UiButtonGroup>(html`
        <ui-button-group
          ><ui-button>One</ui-button><ui-button hidden>Two</ui-button></ui-button-group
        >
      `);
      expect(el.buttons).toHaveLength(1);
    });
  });

  describe('attached layout', () => {
    test('rounds only the outer corners and overlaps the borders', async () => {
      const el = await group();
      await settle(el);
      const [first, middle, last] = el.buttons;
      expect(corners(first!)).toEqual(['6px', '0px', '0px', '6px']);
      expect(corners(middle!)).toEqual(['0px', '0px', '0px', '0px']);
      expect(corners(last!)).toEqual(['0px', '6px', '6px', '0px']);
      expect(getComputedStyle(middle!).marginInlineStart).toBe('-1px');
      expect(getComputedStyle(first!).marginInlineStart).toBe('0px');
      const a = first!.getBoundingClientRect();
      const b = middle!.getBoundingClientRect();
      expect(b.left).toBeCloseTo(a.right - 1, 0);
      expect(b.top).toBeCloseTo(a.top, 0);
    });

    test('mirrors the outer corners in RTL', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-button-group style=${tokens}
            ><ui-button>أ</ui-button><ui-button>ب</ui-button></ui-button-group
          >
        </div>
      `);
      const el = wrapper.querySelector('ui-button-group')!;
      await settle(el);
      const [first, last] = el.buttons;
      expect(corners(first!)).toEqual(['0px', '6px', '6px', '0px']);
      expect(corners(last!)).toEqual(['6px', '0px', '0px', '6px']);
      expect(last!.getBoundingClientRect().right).toBeCloseTo(
        first!.getBoundingClientRect().left + 1,
        0,
      );
    });

    test('vertical stacks the buttons, rounds top and bottom', async () => {
      const el = await group('');
      el.orientation = 'vertical';
      await settle(el);
      const [first, middle, last] = el.buttons;
      expect(corners(first!)).toEqual(['6px', '6px', '0px', '0px']);
      expect(corners(last!)).toEqual(['0px', '0px', '6px', '6px']);
      expect(getComputedStyle(middle!).marginBlockStart).toBe('-1px');
      expect(getComputedStyle(middle!).marginInlineStart).toBe('0px');
      expect(middle!.getBoundingClientRect().top).toBeCloseTo(
        first!.getBoundingClientRect().bottom - 1,
        0,
      );
      expect(middle!.getBoundingClientRect().width).toBe(first!.getBoundingClientRect().width);
    });

    test('a single button keeps all corners; --ui-button-group-radius sets them', async () => {
      const el = await fixture<UiButtonGroup>(html`
        <ui-button-group style=${`${tokens}; --ui-button-group-radius: 9px`}
          ><ui-button>Only</ui-button></ui-button-group
        >
      `);
      await settle(el);
      expect(corners(el.buttons[0]!)).toEqual(['9px', '9px', '9px', '9px']);
    });

    test('rounds icon buttons too', async () => {
      const el = await fixture<UiButtonGroup>(html`
        <ui-button-group style=${tokens}>
          <ui-icon-button label="Edit" icon="edit"></ui-icon-button>
          <ui-icon-button label="Copy" icon="copy"></ui-icon-button>
        </ui-button-group>
      `);
      await settle(el);
      expect(corners(el.buttons[0]!)).toEqual(['6px', '0px', '0px', '6px']);
    });

    test('filled buttons keep a hairline gap instead of overlapping', async () => {
      const el = await fixture<UiButtonGroup>(html`
        <ui-button-group style=${tokens}>
          <ui-button variant="primary">Save</ui-button>
          <ui-button variant="primary">Publish</ui-button>
        </ui-button-group>
      `);
      await settle(el);
      const [save, publish] = el.buttons;
      expect(publish!.getBoundingClientRect().left).toBeCloseTo(
        save!.getBoundingClientRect().right + 1,
        0,
      );
      el.orientation = 'vertical';
      await settle(el);
      expect(getComputedStyle(publish!).marginBlockStart).toBe('1px');
      expect(getComputedStyle(publish!).marginInlineStart).toBe('0px');
    });

    test('raises the hovered button over its neighbours', async () => {
      const el = await group();
      await settle(el);
      await userEvent.hover(el.buttons[1]!);
      expect(getComputedStyle(el.buttons[1]!).zIndex).toBe('1');
      expect(getComputedStyle(el.buttons[0]!).zIndex).toBe('auto');
    });
  });

  describe('focus', () => {
    test('without roving every button is a tab stop and no tabindex is set', async () => {
      // Start from a known element: where Tab goes from <body> depends on what earlier tests
      // focused and removed (Firefox moves focus out of the document).
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button>Before</button>
          <ui-button-group label="Alignment" style=${tokens}>
            <ui-button>Left</ui-button>
            <ui-button>Center</ui-button>
            <ui-button>Right</ui-button>
          </ui-button-group>
        </div>
      `);
      const el = wrapper.querySelector('ui-button-group')!;
      await settle(el);
      expect(el.buttons.map((b) => b.hasAttribute('tabindex'))).toEqual([false, false, false]);
      wrapper.querySelector('button')!.focus();
      await userEvent.tab();
      expect(deepActive()).toBe(control(el.buttons[0]!));
      await userEvent.tab();
      expect(deepActive()).toBe(control(el.buttons[1]!));
    });

    test('without roving the arrow keys do nothing', async () => {
      const el = await group();
      await settle(el);
      control(el.buttons[0]!).focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(deepActive()).toBe(control(el.buttons[0]!));
    });

    test('with roving the group is one tab stop that remembers the last focused button', async () => {
      const el = await fixture<HTMLDivElement>(html`
        <div>
          <ui-button-group label="Alignment" roving>
            <ui-button>Left</ui-button>
            <ui-button>Center</ui-button>
          </ui-button-group>
          <button>After</button>
        </div>
      `);
      const groupEl = el.querySelector('ui-button-group')!;
      await settle(groupEl);
      expect(groupEl.buttons.map((b) => b.tabIndex)).toEqual([0, -1]);
      await userEvent.tab();
      expect(deepActive()).toBe(control(groupEl.buttons[0]!));
      await userEvent.keyboard('{ArrowRight}');
      expect(deepActive()).toBe(control(groupEl.buttons[1]!));
      await userEvent.tab();
      expect(document.activeElement).toBe(el.querySelector('button'));
      await userEvent.tab({ shift: true });
      expect(deepActive()).toBe(control(groupEl.buttons[1]!));
    });

    test('clicking a button makes it the tab stop', async () => {
      const el = await group('');
      el.roving = true;
      await settle(el);
      await userEvent.click(el.buttons[2]!);
      expect(el.buttons.map((b) => b.tabIndex)).toEqual([-1, -1, 0]);
    });

    test('the arrow keys skip disabled buttons', async () => {
      const el = await fixture<UiButtonGroup>(html`
        <ui-button-group roving>
          <ui-button>One</ui-button>
          <ui-button disabled>Two</ui-button>
          <ui-button>Three</ui-button>
        </ui-button-group>
      `);
      await settle(el);
      control(el.buttons[0]!).focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(deepActive()).toBe(control(el.buttons[2]!));
    });

    test('turning roving off restores every button as a tab stop', async () => {
      const el = await group('');
      el.roving = true;
      await settle(el);
      el.roving = false;
      await settle(el);
      expect(el.buttons.map((b) => b.hasAttribute('tabindex'))).toEqual([false, false, false]);
      control(el.buttons[0]!).focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(deepActive()).toBe(control(el.buttons[0]!));
      el.roving = true;
      await settle(el);
      expect(el.buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    });

    test('a button added later joins the roving tab order', async () => {
      const el = await group('');
      el.roving = true;
      await settle(el);
      const extra = document.createElement('ui-button');
      extra.textContent = 'Justify';
      el.append(extra);
      await extra.updateComplete;
      await new Promise(requestAnimationFrame);
      await el.updateComplete;
      expect(extra.tabIndex).toBe(-1);
    });

    test('follows the keyboard map with roving, including RTL', async () => {
      const el = await group('');
      el.roving = true;
      await settle(el);
      const focusMiddle = async ({ key }: { key: string }) => {
        el.orientation = key === 'ArrowDown' || key === 'ArrowUp' ? 'vertical' : 'horizontal';
        await el.updateComplete;
        el.buttons[1]!.focus();
      };
      await testKeyboardMap(el, buttonGroupKeyboard, {
        setup: focusMiddle,
        expect: {
          Tab: () => expect(el.contains(document.activeElement)).toBe(false),
          ArrowRight: () => expect(deepActive()).toBe(control(el.buttons[2]!)),
          ArrowLeft: () => expect(deepActive()).toBe(control(el.buttons[0]!)),
          ArrowDown: () => expect(deepActive()).toBe(control(el.buttons[2]!)),
          ArrowUp: () => expect(deepActive()).toBe(control(el.buttons[0]!)),
          Home: () => expect(deepActive()).toBe(control(el.buttons[0]!)),
          End: () => expect(deepActive()).toBe(control(el.buttons[2]!)),
        },
      });
    });

    test('ArrowLeft and ArrowRight swap under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-button-group roving><ui-button>أ</ui-button><ui-button>ب</ui-button></ui-button-group>
        </div>
      `);
      const el = wrapper.querySelector('ui-button-group')!;
      await settle(el);
      control(el.buttons[0]!).focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(deepActive()).toBe(control(el.buttons[1]!));
    });
  });

  describe('events', () => {
    test('fires no events of its own; button clicks reach the app', async () => {
      const el = await group();
      await settle(el);
      const spy = vi.fn();
      el.addEventListener('click', spy);
      for (const type of ['ui-change', 'ui-select', 'change', 'input'])
        el.addEventListener(type, spy);
      el.roving = true;
      el.orientation = 'vertical';
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
      await userEvent.click(el.buttons[1]!);
      expect(spy).toHaveBeenCalledOnce();
      expect(spy.mock.calls[0]![0].type).toBe('click');
    });
  });
});
