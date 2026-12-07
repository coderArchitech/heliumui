// Browser tests for ui-theme (TDD §6, §21): attribute reflection and scoping of the real token
// CSS (theme, density, brand) to the subtree, through shadow roots and nested scopes.
import '@heliumui/tokens/all.css';
import { adoptTheme, createBrandTheme } from '@heliumui/tokens/brand';
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';

import '../card/define.js';
import './define.js';
import { UiTheme } from './theme.js';

/** A token's computed value on an element. */
const token = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();

/** The value a token has under a plain `data-ui-*` attribute, the reference for each scope. */
async function reference(attr: string, value: string, name: string): Promise<string> {
  const wrapper = await fixture<HTMLDivElement>(html`<div><span></span></div>`);
  wrapper.setAttribute(attr, value);
  return token(wrapper.querySelector('span')!, name);
}

const SURFACE = '--ui-color-surface-default';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-theme', () => {
  describe('rendering', () => {
    test('defines ui-theme with no box and no attributes by default', async () => {
      const el = await fixture<UiTheme>(html`<ui-theme><p>Text</p></ui-theme>`);
      expect(customElements.get('ui-theme')).toBe(UiTheme);
      expect(getComputedStyle(el).display).toBe('contents');
      expect(el.theme).toBeUndefined();
      expect(el.density).toBeUndefined();
      expect(el.brand).toBeUndefined();
      expect(el.attributes.length).toBe(0);
      expect(el.shadowRoot!.querySelector('slot:not([name])')).not.toBeNull();
    });

    test('properties reflect to the data-ui-* attributes', async () => {
      const el = await fixture<UiTheme>(html`<ui-theme></ui-theme>`);
      el.theme = 'dark';
      el.density = 'compact';
      el.brand = 'acme';
      await el.updateComplete;
      expect(el.getAttribute('data-ui-theme')).toBe('dark');
      expect(el.getAttribute('data-ui-density')).toBe('compact');
      expect(el.getAttribute('data-ui-brand')).toBe('acme');
      el.theme = undefined;
      await el.updateComplete;
      expect(el.hasAttribute('data-ui-theme')).toBe(false);
    });

    test('the data-ui-* attributes set the properties', async () => {
      const el = await fixture<UiTheme>(
        html`<ui-theme
          data-ui-theme="high-contrast"
          data-ui-density="spacious"
          data-ui-brand="b"
        ></ui-theme>`,
      );
      expect(el.theme).toBe('high-contrast');
      expect(el.density).toBe('spacious');
      expect(el.brand).toBe('b');
    });

    test('a property binding themes the content', async () => {
      const dark = await reference('data-ui-theme', 'dark', SURFACE);
      const el = await fixture<UiTheme>(html`<ui-theme .theme=${'dark'}><span></span></ui-theme>`);
      expect(token(el.querySelector('span')!, SURFACE)).toBe(dark);
    });

    test('theme, density or brand attributes warn in development', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-theme theme="dark" density="compact"></ui-theme>`);
      expect(warn).toHaveBeenCalledWith(
        '<ui-theme> ignores the theme attribute; use data-ui-theme.',
      );
      expect(warn).toHaveBeenCalledWith(
        '<ui-theme> ignores the density attribute; use data-ui-density.',
      );
      expect(warn).toHaveBeenCalledTimes(2);
    });

    test('the data-ui-* attributes do not warn', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-theme data-ui-theme="dark" data-ui-brand="x"></ui-theme>`);
      expect(warn).not.toHaveBeenCalled();
    });

    test('the hidden attribute hides the content', async () => {
      const el = await fixture<UiTheme>(html`<ui-theme hidden><p>Text</p></ui-theme>`);
      expect(getComputedStyle(el).display).toBe('none');
      expect(el.querySelector('p')!.getBoundingClientRect().height).toBe(0);
    });
  });

  describe('scoping', () => {
    test('theme applies the theme tokens and color-scheme to the content only', async () => {
      const dark = await reference('data-ui-theme', 'dark', SURFACE);
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <span id="outside"></span>
          <ui-theme data-ui-theme="dark"><span id="inside"></span></ui-theme>
        </div>`,
      );
      const inside = wrapper.querySelector('#inside')!;
      const outside = wrapper.querySelector('#outside')!;
      expect(token(inside, SURFACE)).toBe(dark);
      expect(token(outside, SURFACE)).not.toBe(dark);
      expect(getComputedStyle(inside).colorScheme).toBe('dark');
      expect(getComputedStyle(outside).colorScheme).toBe('light');
    });

    test('components inside pick up the theme through their shadow roots', async () => {
      const raised = await reference('data-ui-theme', 'dark', '--ui-color-surface-raised');
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <ui-card>Light</ui-card>
          <ui-theme data-ui-theme="dark"><ui-card>Dark</ui-card></ui-theme>
        </div>`,
      );
      const [light, dark] = wrapper.querySelectorAll('ui-card');
      await dark!.updateComplete;
      const probe = document.createElement('span');
      probe.style.color = raised;
      document.body.append(probe);
      const darkRaised = getComputedStyle(probe).color;
      probe.remove();
      expect(getComputedStyle(dark!).backgroundColor).toBe(darkRaised);
      expect(getComputedStyle(light!).backgroundColor).not.toBe(darkRaised);
    });

    test('density applies the density tokens', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <ui-theme data-ui-density="compact"><span id="compact"></span></ui-theme>
          <ui-theme data-ui-density="spacious"><span id="spacious"></span></ui-theme>
        </div>`,
      );
      const compact = await reference('data-ui-density', 'compact', '--ui-control-height-md');
      const spacious = await reference('data-ui-density', 'spacious', '--ui-control-height-md');
      expect(compact).not.toBe(spacious);
      expect(token(wrapper.querySelector('#compact')!, '--ui-control-height-md')).toBe(compact);
      expect(token(wrapper.querySelector('#spacious')!, '--ui-control-height-md')).toBe(spacious);
    });

    test('an inner scope wins over an outer one', async () => {
      const light = await reference('data-ui-theme', 'light', SURFACE);
      const wrapper = await fixture<HTMLDivElement>(
        html`<ui-theme data-ui-theme="dark"
          ><ui-theme data-ui-theme="light"><span></span></ui-theme
        ></ui-theme>`,
      );
      expect(token(wrapper.querySelector('span')!, SURFACE)).toBe(light);
    });

    test('changing theme at runtime re-themes the content', async () => {
      const dark = await reference('data-ui-theme', 'dark', SURFACE);
      const hc = await reference('data-ui-theme', 'high-contrast', SURFACE);
      const el = await fixture<UiTheme>(
        html`<ui-theme data-ui-theme="dark"><span></span></ui-theme>`,
      );
      expect(token(el.querySelector('span')!, SURFACE)).toBe(dark);
      el.theme = 'high-contrast';
      await el.updateComplete;
      expect(token(el.querySelector('span')!, SURFACE)).toBe(hc);
    });

    test('brand applies an adopted brand theme, per colour theme', async () => {
      const brand = createBrandTheme({ id: 'test-brand', primary: '#0a7f5a', radius: '2px' });
      const remove = adoptTheme(brand);
      try {
        const wrapper = await fixture<HTMLDivElement>(
          html`<div>
            <ui-theme data-ui-brand="test-brand"><span id="light"></span></ui-theme>
            <ui-theme data-ui-brand="test-brand" data-ui-theme="dark"
              ><span id="dark"></span
            ></ui-theme>
            <span id="none"></span>
          </div>`,
        );
        const bg = '--ui-color-action-primary-bg';
        // Custom properties compute to their specified text, so they match the generated values.
        const expected = (theme: 'light' | 'dark') => brand.values[theme][bg]!;
        const at = (id: string) => wrapper.querySelector(`#${id}`)!;
        expect(token(at('light'), bg)).toBe(expected('light'));
        expect(token(at('dark'), bg)).toBe(expected('dark'));
        expect(token(at('none'), bg)).not.toBe(expected('light'));
        expect(token(at('light'), '--ui-radius-control')).toBe('2px');
      } finally {
        remove();
      }
    });
  });
});
