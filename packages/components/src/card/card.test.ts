// Browser tests for ui-card (TDD §8, §12, §21): sections, empty-section pruning, the block link
// (`href`) and its accessible name, focus and warnings.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiCard } from './card.js';

const part = (el: UiCard, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const media = (el: UiCard) => el.shadowRoot!.querySelector<HTMLElement>('.media')!;

// Unit tests load no token CSS; give the layout tokens values.
const tokens =
  '--ui-card-padding: 16px; --ui-border-width: 1px; --ui-color-border-subtle: gray; --ui-focus-ring-width: 2px; --ui-focus-ring-offset: 2px; --ui-color-focus-ring: blue';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-card', () => {
  describe('rendering', () => {
    test('defines ui-card as a column flex container without href', async () => {
      const el = await fixture<UiCard>(html`<ui-card>Body</ui-card>`);
      expect(customElements.get('ui-card')).toBe(UiCard);
      expect(el.href).toBeUndefined();
      expect(el.hasAttribute('href')).toBe(false);
      const style = getComputedStyle(el);
      expect(style.display).toBe('flex');
      expect(style.flexDirection).toBe('column');
      expect(part(el, 'control')).toBeNull();
    });

    test('renders only the sections that have content', async () => {
      const el = await fixture<UiCard>(html`<ui-card>Body only</ui-card>`);
      expect(part(el, 'body').hidden).toBe(false);
      expect(part(el, 'header').hidden).toBe(true);
      expect(part(el, 'footer').hidden).toBe(true);
      expect(media(el).hidden).toBe(true);
    });

    test('shows media, header, body and footer in that order', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card style=${tokens}>
          <div slot="footer"><button>Open</button></div>
          <p>Body</p>
          <h3 slot="header">Title</h3>
          <div slot="media" style="block-size: 40px">Image</div>
        </ui-card>`,
      );
      const sections = [media(el), part(el, 'header'), part(el, 'body'), part(el, 'footer')];
      for (const s of sections) expect(s.hidden).toBe(false);
      const tops = sections.map((s) => s.getBoundingClientRect().top);
      expect([...tops].sort((a, b) => a - b)).toEqual(tops);
      expect(getComputedStyle(part(el, 'footer')).display).toBe('flex');
    });

    test('media sits edge to edge at the top', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card style=${`${tokens}; inline-size: 200px`}>
          <div slot="media" style="block-size: 40px"></div>
          Body
        </ui-card>`,
      );
      const host = el.getBoundingClientRect();
      const box = media(el).getBoundingClientRect();
      expect(box.top).toBe(host.top + 1);
      expect(box.width).toBe(198);
    });

    test('headings in the header lose their default margins', async () => {
      const el = await fixture<UiCard>(html`<ui-card><h2 slot="header">Title</h2></ui-card>`);
      expect(getComputedStyle(el.querySelector('h2')!).marginBlockStart).toBe('0px');
    });

    test('adding a section later shows its wrapper', async () => {
      const el = await fixture<UiCard>(html`<ui-card>Body</ui-card>`);
      const footer = document.createElement('div');
      footer.slot = 'footer';
      footer.textContent = 'Later';
      el.append(footer);
      await expect.poll(() => part(el, 'footer').hidden).toBe(false);
    });

    test('public custom properties set the surface', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card
          style="--ui-card-bg: rgb(1, 2, 3); --ui-card-border-color: rgb(4, 5, 6); --ui-card-radius: 7px; --ui-card-padding: 9px; --ui-border-width: 1px"
          >Body</ui-card
        >`,
      );
      const style = getComputedStyle(el);
      expect(style.backgroundColor).toBe('rgb(1, 2, 3)');
      expect(style.borderTopColor).toBe('rgb(4, 5, 6)');
      expect(style.borderStartStartRadius).toBe('7px');
      expect(getComputedStyle(part(el, 'body')).paddingInlineStart).toBe('9px');
    });
  });

  describe('block link (href)', () => {
    test('reflects href and wraps the header in a native link', async () => {
      const el = await fixture<UiCard>(html`<ui-card><h3 slot="header">Plans</h3></ui-card>`);
      el.href = '#plans';
      await el.updateComplete;
      expect(el.getAttribute('href')).toBe('#plans');
      expect(part(el, 'control').getAttribute('href')).toBe('#plans');
      expect(part(el, 'control').closest('[part="header"]')).not.toBeNull();
    });

    test('the link is named by the header content', async () => {
      await fixture(
        html`<ui-card href="#a"
          ><h3 slot="header">Enterprise plan</h3>
          <p>For large teams.</p></ui-card
        >`,
      );
      await expect.element(page.getByRole('link', { name: 'Enterprise plan' })).toBeInTheDocument();
      await expect.element(page.getByRole('heading', { name: 'Enterprise plan' })).toBeVisible();
    });

    test('a click on the body follows the link', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card href="#card-body-click" style=${tokens}
          ><h3 slot="header">Title</h3>
          <p>Body text</p></ui-card
        >`,
      );
      const clicks = vi.fn((e: Event) => e.preventDefault());
      part(el, 'control').addEventListener('click', clicks);
      // Click the host where the paragraph is: the stretched link covers it (Playwright's
      // hit-target check accepts the link because it is inside the host).
      const host = el.getBoundingClientRect();
      const p = el.querySelector('p')!.getBoundingClientRect();
      await userEvent.click(el, {
        position: { x: p.left - host.left + 4, y: p.top - host.top + p.height / 2 },
      });
      expect(clicks).toHaveBeenCalledOnce();
    });

    test('footer controls stay clickable and do not follow the link', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card href="#card-footer" style=${tokens}
          ><h3 slot="header">Title</h3>
          <p>Body</p>
          <button slot="footer">Share</button></ui-card
        >`,
      );
      const link = vi.fn((e: Event) => e.preventDefault());
      const button = vi.fn();
      part(el, 'control').addEventListener('click', link);
      el.querySelector('button')!.addEventListener('click', button);
      await userEvent.click(page.getByRole('button', { name: 'Share' }));
      expect(button).toHaveBeenCalledOnce();
      expect(link).not.toHaveBeenCalled();
    });

    test('Tab focuses the link and the focus ring covers the card', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card href="#t" style=${tokens}
          ><h3 slot="header">Title</h3>
          Body</ui-card
        >`,
      );
      await userEvent.tab();
      const link = part(el, 'control');
      expect(el.shadowRoot!.activeElement).toBe(link);
      const ring = getComputedStyle(link, '::after');
      expect(ring.outlineStyle).toBe('solid');
      expect(ring.position).toBe('absolute');
      expect(getComputedStyle(link).outlineStyle).toBe('none');
    });

    test('removing href removes the link and keeps the header', async () => {
      const el = await fixture<UiCard>(
        html`<ui-card href="#x"><h3 slot="header">Title</h3></ui-card>`,
      );
      el.removeAttribute('href');
      await el.updateComplete;
      expect(part(el, 'control')).toBeNull();
      expect(part(el, 'header').hidden).toBe(false);
      await expect.element(page.getByRole('heading', { name: 'Title' })).toBeVisible();
    });

    test('without href the card is not focusable and has no link', async () => {
      await fixture(
        html`<ui-card
          ><h3 slot="header">Title</h3>
          Body</ui-card
        >`,
      );
      await expect.element(page.getByRole('link')).not.toBeInTheDocument();
    });
  });

  describe('warnings', () => {
    test('href without header content warns in development', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-card href="#w">Body</ui-card>`);
      expect(warn).toHaveBeenCalledWith(
        '<ui-card> with href needs header content to name the link.',
      );
    });

    test('a card without href, or with a header, does not warn', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-card>Body</ui-card>`);
      await fixture(html`<ui-card href="#ok"><h3 slot="header">Title</h3></ui-card>`);
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('RTL', () => {
    test('padding is logical under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-card style="--ui-card-padding: 12px; --ui-border-width: 1px">Body</ui-card>
        </div>`,
      );
      const el = wrapper.querySelector('ui-card')!;
      await el.updateComplete;
      const body = getComputedStyle(part(el, 'body'));
      expect(body.paddingRight).toBe('12px');
      expect(body.paddingLeft).toBe('12px');
      expect(body.direction).toBe('rtl');
    });
  });
});
