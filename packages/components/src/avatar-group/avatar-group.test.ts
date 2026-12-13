// Browser tests for ui-avatar-group (TDD §8, §12, §21): the group's name, overlap, the "+N"
// count for avatars beyond `max`, sizing of the slotted avatars, and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import '../avatar/define.js';
import './define.js';
import { UiAvatarGroup } from './avatar-group.js';

const count = (el: UiAvatarGroup) => el.shadowRoot!.querySelector<HTMLElement>('[part="count"]')!;
const shown = (el: UiAvatarGroup) =>
  [...el.children].filter((c) => getComputedStyle(c).display !== 'none').length;

const NAMES = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Edsger Dijkstra', 'Barbara Liskov'];
const avatars = (names = NAMES) => names.map((n) => html`<ui-avatar label=${n}></ui-avatar>`);

// Unit tests load no token CSS; give the layout tokens values.
const tokens =
  '--ui-space-2: 8px; --ui-space-6: 24px; --ui-space-8: 32px; --ui-space-12: 48px; --ui-border-width: 1px';

describe('ui-avatar-group', () => {
  describe('rendering', () => {
    test('defines ui-avatar-group with the documented defaults', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group>${avatars()}</ui-avatar-group>`,
      );
      expect(customElements.get('ui-avatar-group')).toBe(UiAvatarGroup);
      expect(el.max).toBeUndefined();
      expect(el.size).toBe('md');
      expect(el.getAttribute('size')).toBe('md');
      expect(getComputedStyle(el).display).toBe('inline-flex');
    });

    test('without max shows every avatar and no count', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group>${avatars()}</ui-avatar-group>`,
      );
      expect(shown(el)).toBe(5);
      expect(count(el).hidden).toBe(true);
      expect(getComputedStyle(count(el)).display).toBe('none');
    });

    test('max shows the first avatars and counts the rest', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group max="3">${avatars()}</ui-avatar-group>`,
      );
      expect(shown(el)).toBe(3);
      // Flex items are blockified: inline-flex computes to flex.
      expect([...el.children].map((c) => getComputedStyle(c).display)).toEqual([
        'flex',
        'flex',
        'flex',
        'none',
        'none',
      ]);
      expect(count(el).hidden).toBe(false);
      expect(count(el).textContent).toBe('+2');
      await expect.element(page.getByText('+2')).toBeVisible();
    });

    test('max equal to or above the number of avatars shows no count', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group max="5">${avatars()}</ui-avatar-group>`,
      );
      expect(shown(el)).toBe(5);
      expect(count(el).hidden).toBe(true);
    });

    test('max="0" counts every avatar', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group max="0">${avatars()}</ui-avatar-group>`,
      );
      expect(shown(el)).toBe(0);
      expect(count(el).textContent).toBe('+5');
    });

    test('changing max updates the shown avatars and the count', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group max="2">${avatars()}</ui-avatar-group>`,
      );
      el.max = 4;
      await el.updateComplete;
      expect(el.getAttribute('max')).toBe('4');
      expect(shown(el)).toBe(4);
      expect(count(el).textContent).toBe('+1');
      el.max = undefined;
      await el.updateComplete;
      expect(shown(el)).toBe(5);
      expect(count(el).hidden).toBe(true);
    });

    test('adding and removing avatars updates the count', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group max="3">${avatars(NAMES.slice(0, 3))}</ui-avatar-group>`,
      );
      expect(count(el).hidden).toBe(true);
      const extra = Object.assign(document.createElement('ui-avatar'), { label: 'Ken Thompson' });
      el.append(extra);
      await expect.poll(() => count(el).textContent).toBe('+1');
      expect(getComputedStyle(extra).display).toBe('none');
      el.firstElementChild!.remove();
      await expect.poll(() => count(el).hidden).toBe(true);
      expect(shown(el)).toBe(3);
    });

    test('a page rule that sets the avatars display does not show hidden ones', async () => {
      const style = document.createElement('style');
      style.textContent = 'ui-avatar { display: inline-block; }';
      document.head.append(style);
      try {
        const el = await fixture<UiAvatarGroup>(
          html`<ui-avatar-group max="1">${avatars()}</ui-avatar-group>`,
        );
        expect(shown(el)).toBe(1);
      } finally {
        style.remove();
      }
    });

    test('avatars overlap by --ui-avatar-group-overlap', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group style=${tokens}>${avatars(NAMES.slice(0, 2))}</ui-avatar-group>`,
      );
      const [a, b] = [...el.children].map((c) => c.getBoundingClientRect());
      expect(b!.left - a!.left).toBe(32 - 8);
      el.style.setProperty('--ui-avatar-group-overlap', '4px');
      expect(el.children[1]!.getBoundingClientRect().left - a!.left).toBe(32 - 4);
    });

    test.each([
      ['sm', 24],
      ['md', 32],
      ['lg', 48],
    ])('size %s sizes the avatars and the count to %ipx', async (size, px) => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group size=${size} max="1" style=${tokens}
          >${avatars(NAMES.slice(0, 3))}</ui-avatar-group
        >`,
      );
      expect(el.children[0]!.getBoundingClientRect().width).toBe(px);
      expect(count(el).getBoundingClientRect().height).toBe(px);
      expect(count(el).getBoundingClientRect().width).toBeGreaterThanOrEqual(px);
    });

    test('a ring in the surface colour separates the avatars', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group
          max="1"
          style=${`${tokens}; --ui-avatar-group-ring-color: rgb(1, 2, 3)`}
          >${avatars(NAMES.slice(0, 2))}</ui-avatar-group
        >`,
      );
      expect(getComputedStyle(el.children[0]!).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 0px 2px');
      expect(getComputedStyle(count(el)).boxShadow).toBe('rgb(1, 2, 3) 0px 0px 0px 2px');
    });
  });

  describe('accessibility', () => {
    test('is a group named by label', async () => {
      await fixture(html`<ui-avatar-group label="Project members">${avatars()}</ui-avatar-group>`);
      await expect
        .element(page.getByRole('group', { name: 'Project members' }))
        .toBeInTheDocument();
    });

    test('hidden avatars leave the accessibility tree; the count is read', async () => {
      await fixture(
        html`<ui-avatar-group label="Project members" max="2">${avatars()}</ui-avatar-group>`,
      );
      await expect.element(page.getByRole('img', { name: 'Grace Hopper' })).toBeVisible();
      await expect.element(page.getByRole('img', { name: 'Alan Turing' })).not.toBeInTheDocument();
      await expect.element(page.getByRole('group')).toHaveTextContent('+3');
    });

    test('without label the group has no name', async () => {
      const el = await fixture<UiAvatarGroup>(
        html`<ui-avatar-group>${avatars()}</ui-avatar-group>`,
      );
      expect(el.shadowRoot!.querySelector('[role="group"]')!.hasAttribute('aria-label')).toBe(
        false,
      );
    });
  });

  describe('RTL', () => {
    test('avatars run from right to left and overlap logically', async () => {
      const div = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-avatar-group max="2" style=${tokens}>${avatars(NAMES.slice(0, 3))}</ui-avatar-group>
        </div>`,
      );
      const el = div.querySelector('ui-avatar-group')!;
      await el.updateComplete;
      const [a, b] = [...el.children].map((c) => c.getBoundingClientRect());
      const c = count(el).getBoundingClientRect();
      expect(a!.right - b!.right).toBe(32 - 8);
      expect(b!.right - c.right).toBe(32 - 8);
      expect(getComputedStyle(el.children[1]!).marginRight).toBe('-8px');
      // The count keeps "+N" in that order in right-to-left text.
      expect(getComputedStyle(count(el).querySelector('bdo')!).direction).toBe('ltr');
      expect(count(el).textContent).toBe('+1');
    });
  });
});
