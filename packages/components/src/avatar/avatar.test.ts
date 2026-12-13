// Browser tests for ui-avatar (TDD §8, §12, §21): image, initials and icon fallbacks, the
// accessible name, sizes, shapes and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiAvatar, initialsOf } from './avatar.js';

const wrapper = (el: UiAvatar) => el.shadowRoot!.querySelector<HTMLElement>('.f')!;
const img = (el: UiAvatar) => el.shadowRoot!.querySelector('img');
const initials = (el: UiAvatar) => el.shadowRoot!.querySelector('.initials')?.textContent;
const icon = (el: UiAvatar) => el.shadowRoot!.querySelector('[part="icon"]');

const PIXEL =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="red"/></svg>',
  );
const BROKEN = 'data:image/png;base64,broken';

// Unit tests load no token CSS; give the size tokens values.
const tokens = '--ui-space-6: 24px; --ui-space-8: 32px; --ui-space-12: 48px';

describe('ui-avatar', () => {
  describe('initialsOf', () => {
    test.each([
      ['Ada Lovelace', 'AL'],
      ['grace', 'G'],
      ['  Jean  Paul   Sartre ', 'JS'],
      ['élodie durand', 'ÉD'],
      ['😀 Smile', '😀S'],
      ['علي حسن', 'عح'],
      ['', ''],
      ['   ', ''],
    ])('%j gives %j', (name, expected) => {
      expect(initialsOf(name)).toBe(expected);
    });
  });

  describe('rendering', () => {
    test('defines ui-avatar with the documented defaults', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar></ui-avatar>`);
      expect(customElements.get('ui-avatar')).toBe(UiAvatar);
      expect(el.size).toBe('md');
      expect(el.shape).toBe('circle');
      expect(el.src).toBeUndefined();
      expect(el.label).toBeUndefined();
      expect(el.getAttribute('size')).toBe('md');
      expect(el.getAttribute('shape')).toBe('circle');
      expect(getComputedStyle(el).display).toBe('inline-flex');
    });

    test('without image or name shows the person glyph', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar></ui-avatar>`);
      expect(icon(el)?.querySelector('svg')).not.toBeNull();
      expect(img(el)).toBeNull();
      expect(initials(el)).toBeUndefined();
    });

    test('shows initials taken from label', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar label="Ada Lovelace"></ui-avatar>`);
      expect(initials(el)).toBe('AL');
      expect(icon(el)).toBeNull();
    });

    test('initials win over the ones from label', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar label="Ada Lovelace" initials="AK"></ui-avatar>`,
      );
      expect(initials(el)).toBe('AK');
    });

    test('an empty initials attribute shows the icon instead of initials', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar label="Shared mailbox" initials=""></ui-avatar>`,
      );
      expect(initials(el)).toBeUndefined();
      expect(icon(el)).not.toBeNull();
      await expect.element(page.getByRole('img', { name: 'Shared mailbox' })).toBeVisible();
    });

    test('initials are trimmed', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar initials=" AL "></ui-avatar>`);
      expect(initials(el)).toBe('AL');
    });

    test('the icon slot replaces the person glyph', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar><span slot="icon" id="custom">★</span></ui-avatar>`,
      );
      const slot = icon(el)!.querySelector('slot')!;
      expect(slot.assignedElements()).toEqual([el.querySelector('#custom')]);
    });

    test('shows the image when src loads', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar src=${PIXEL} label="Ada Lovelace" style=${tokens}></ui-avatar>`,
      );
      const image = img(el)!;
      expect(image.getAttribute('alt')).toBe('');
      await expect.poll(() => image.complete && image.naturalWidth).toBe(4);
      expect(image.getBoundingClientRect().width).toBe(32);
      expect(initials(el)).toBeUndefined();
    });

    test('falls back to the initials when the image fails, and retries a new src', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar src=${BROKEN} label="Ada Lovelace"></ui-avatar>`,
      );
      await expect.poll(() => initials(el)).toBe('AL');
      expect(img(el)).toBeNull();
      el.src = PIXEL;
      await el.updateComplete;
      expect(img(el)).not.toBeNull();
    });

    test('falls back to the glyph when the image fails and there is no name', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar src=${BROKEN}></ui-avatar>`);
      await expect.poll(() => icon(el)).not.toBeNull();
    });

    test.each([
      ['sm', 24],
      ['md', 32],
      ['lg', 48],
    ])('size %s is %ipx square', async (size, px) => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar size=${size} label="Ada Lovelace" style=${tokens}></ui-avatar>`,
      );
      const box = el.getBoundingClientRect();
      expect([box.width, box.height]).toEqual([px, px]);
      expect(parseFloat(getComputedStyle(el).fontSize)).toBeCloseTo(px * 0.4);
    });

    test('--ui-avatar-size overrides size', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar size="sm" style=${`${tokens}; --ui-avatar-size: 40px`}></ui-avatar>`,
      );
      expect(el.getBoundingClientRect().width).toBe(40);
    });

    test('shape square uses the medium radius, circle the full radius', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar style="--ui-radius-full: 999px; --ui-radius-md: 6px"></ui-avatar>`,
      );
      expect(getComputedStyle(el).borderStartStartRadius).toBe('999px');
      el.shape = 'square';
      await el.updateComplete;
      expect(el.getAttribute('shape')).toBe('square');
      expect(getComputedStyle(el).borderStartStartRadius).toBe('6px');
    });

    test('public custom properties set the colours', async () => {
      const el = await fixture<UiAvatar>(
        html`<ui-avatar
          label="Ada"
          style="--ui-avatar-bg: rgb(1, 2, 3); --ui-avatar-color: rgb(4, 5, 6); --ui-avatar-radius: 3px"
        ></ui-avatar>`,
      );
      const style = getComputedStyle(el);
      expect(style.backgroundColor).toBe('rgb(1, 2, 3)');
      expect(style.color).toBe('rgb(4, 5, 6)');
      expect(style.borderStartStartRadius).toBe('3px');
    });
  });

  describe('accessibility', () => {
    test('label names the avatar as an image', async () => {
      await fixture(html`<ui-avatar label="Ada Lovelace"></ui-avatar>`);
      await expect.element(page.getByRole('img', { name: 'Ada Lovelace' })).toBeVisible();
    });

    test('an avatar with an image keeps one image named by label', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar src=${PIXEL} label="Ada"></ui-avatar>`);
      await expect.element(page.getByRole('img', { name: 'Ada' })).toBeVisible();
      expect(page.getByRole('img').all()).toHaveLength(1);
      expect(wrapper(el).getAttribute('aria-hidden')).toBeNull();
    });

    test('without label the avatar is decorative', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar initials="AL"></ui-avatar>`);
      expect(wrapper(el).getAttribute('aria-hidden')).toBe('true');
      expect(wrapper(el).hasAttribute('role')).toBe(false);
      await expect.element(page.getByRole('img')).not.toBeInTheDocument();
    });

    test('removing label makes it decorative again', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar label="Ada"></ui-avatar>`);
      el.label = undefined;
      await el.updateComplete;
      expect(el.hasAttribute('label')).toBe(false);
      expect(wrapper(el).getAttribute('aria-hidden')).toBe('true');
    });

    test('is not focusable', async () => {
      const el = await fixture<UiAvatar>(html`<ui-avatar label="Ada"></ui-avatar>`);
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });
  });

  describe('RTL', () => {
    test('initials keep their reading order in a right-to-left page', async () => {
      const div = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><ui-avatar label="علي حسن"></ui-avatar></div>`,
      );
      const el = div.querySelector('ui-avatar')!;
      await el.updateComplete;
      expect(initials(el)).toBe('عح');
      expect(getComputedStyle(wrapper(el)).direction).toBe('rtl');
      await expect.element(page.getByRole('img', { name: 'علي حسن' })).toBeVisible();
    });
  });
});
