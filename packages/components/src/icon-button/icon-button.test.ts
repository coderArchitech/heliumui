// Browser tests for ui-icon-button (TDD §8, §12, §16, §21): rendering, icon resolution through
// the shared icon registry, label, events, keyboard, focus and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { registerIcons, setIconResolver } from '../icon/icon.js';
import { UiIconButton, iconButtonKeyboard } from './icon-button.js';

const NS = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"';
const CLOSE = `<svg ${NS}><path d="M18 6 6 18M6 6l12 12"/></svg>`;
const ARROW = `<svg ${NS} data-flip=""><path d="M5 12h14"/></svg>`;
const EVIL = `<svg ${NS} onload="globalThis.pwned=true"><script>globalThis.pwned=true</script><path d="M1 1"/></svg>`;

registerIcons({ 'ib-close': CLOSE, 'ib-arrow': ARROW, 'ib-evil': EVIL });

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const svgOf = (el: HTMLElement) => part(el, 'icon')!.querySelector('svg');

afterEach(() => {
  setIconResolver(null);
  vi.restoreAllMocks();
});

describe('ui-icon-button', () => {
  describe('rendering', () => {
    test('defines ui-icon-button with the documented defaults', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`,
      );
      expect(customElements.get('ui-icon-button')).toBe(UiIconButton);
      expect(el.variant).toBe('ghost');
      expect(el.size).toBe('md');
      expect(el.disabled).toBe(false);
      expect(el.getAttribute('variant')).toBe('ghost');
      expect(el.getAttribute('size')).toBe('md');
      expect(part(el, 'control')).toBeInstanceOf(HTMLButtonElement);
    });

    test('renders a registered icon by name without nesting a custom element', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`,
      );
      expect(svgOf(el)?.querySelector('path')?.getAttribute('d')).toBe('M18 6 6 18M6 6l12 12');
      expect(el.shadowRoot!.querySelector('*:not(:defined)')).toBeNull();
      expect([...el.shadowRoot!.querySelectorAll('*')].some((n) => n.localName.includes('-'))).toBe(
        false,
      );
    });

    test('sanitises the icon like ui-icon', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Evil" icon="ib-evil"></ui-icon-button>`,
      );
      const svg = svgOf(el)!;
      expect(svg.hasAttribute('onload')).toBe(false);
      expect(svg.querySelector('script')).toBeNull();
      expect((globalThis as { pwned?: boolean }).pwned).toBeUndefined();
    });

    test('shows slotted icon content when icon is not set', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Add"><svg viewBox="0 0 24 24"></svg></ui-icon-button>`,
      );
      expect(part(el, 'icon')!.querySelector('slot:not([name])')).not.toBeNull();
      expect(svgOf(el)).toBeNull();
    });

    test('switches icons when icon changes, and back to the slot when it is removed', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Go" icon="ib-close"></ui-icon-button>`,
      );
      el.icon = 'ib-arrow';
      await el.updateComplete;
      expect(svgOf(el)?.hasAttribute('data-flip')).toBe(true);
      el.icon = undefined;
      await el.updateComplete;
      expect(svgOf(el)).toBeNull();
      expect(part(el, 'icon')!.querySelector('slot')).not.toBeNull();
    });

    test('updates when the icon is registered later', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Late" icon="ib-late"></ui-icon-button>`,
      );
      expect(svgOf(el)).toBeNull();
      registerIcons({ 'ib-late': CLOSE });
      await el.updateComplete;
      expect(svgOf(el)).not.toBeNull();
    });

    test('loads unregistered icons through the resolver', async () => {
      const resolver = vi.fn(async () => CLOSE);
      setIconResolver(resolver);
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-resolved"></ui-icon-button>`,
      );
      await expect.poll(() => svgOf(el)).not.toBeNull();
      expect(resolver).toHaveBeenCalledWith('ib-resolved');
    });

    test('ignores a late resolver result for an icon it no longer shows', async () => {
      let finish: (svg: string) => void = () => {};
      setIconResolver(() => new Promise((done) => (finish = done)));
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Slow" icon="ib-slow"></ui-icon-button>`,
      );
      el.icon = 'ib-close';
      await el.updateComplete;
      finish(ARROW);
      await new Promise((done) => queueMicrotask(() => done(undefined)));
      await el.updateComplete;
      expect(svgOf(el)?.hasAttribute('data-flip')).toBe(false);
    });

    test('reflects variant, size and disabled', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`,
      );
      el.variant = 'danger';
      el.size = 'sm';
      el.disabled = true;
      await el.updateComplete;
      expect(el.getAttribute('variant')).toBe('danger');
      expect(el.getAttribute('size')).toBe('sm');
      expect(el.hasAttribute('disabled')).toBe(true);
    });

    test('is square, at least 24 × 24 px, in every size', async () => {
      for (const size of ['sm', 'md', 'lg'] as const) {
        const el = await fixture<UiIconButton>(
          html`<ui-icon-button label="Close" icon="ib-close" size=${size}></ui-icon-button>`,
        );
        const rect = part(el, 'control')!.getBoundingClientRect();
        expect(rect.width).toBe(rect.height);
        expect(rect.width).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe('accessibility', () => {
    test('is a button named by its label', async () => {
      await fixture(html`<ui-icon-button label="Close dialog" icon="ib-close"></ui-icon-button>`);
      await expect.element(page.getByRole('button', { name: 'Close dialog' })).toBeVisible();
    });

    test('takes a rich name from the label slot', async () => {
      await fixture(
        html`<ui-icon-button icon="ib-close"
          ><span slot="label">Dismiss alert</span></ui-icon-button
        >`,
      );
      await expect.element(page.getByRole('button', { name: 'Dismiss alert' })).toBeVisible();
    });

    test('hides the icon, including slotted content, from assistive technology', async () => {
      await fixture(html`<ui-icon-button label="Add"><span>+ plus sign</span></ui-icon-button>`);
      await expect.element(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible();
    });

    test('warns when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-icon-button icon="ib-close"></ui-icon-button>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-icon-button> needs a label'));
    });

    test('does not warn with a label attribute or a label slot', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`);
      await fixture(
        html`<ui-icon-button icon="ib-close"><span slot="label">Close</span></ui-icon-button>`,
      );
      expect(warn).not.toHaveBeenCalled();
    });

    test('disabled disables the native button', async () => {
      await fixture(html`<ui-icon-button label="Close" icon="ib-close" disabled></ui-icon-button>`);
      await expect.element(page.getByRole('button', { name: 'Close' })).toBeDisabled();
    });
  });

  describe('events', () => {
    test('a user click reaches listeners on the host and the document', async () => {
      const onClick = vi.fn();
      await fixture(
        html`<ui-icon-button label="Close" icon="ib-close" @click=${onClick}></ui-icon-button>`,
      );
      const onDocument = vi.fn();
      document.addEventListener('click', onDocument);
      await userEvent.click(page.getByRole('button', { name: 'Close' }));
      document.removeEventListener('click', onDocument);
      expect(onClick).toHaveBeenCalledOnce();
      expect(onDocument).toHaveBeenCalledOnce();
    });

    test('a disabled icon button does not fire click when the user clicks it', async () => {
      const onClick = vi.fn();
      await fixture(
        html`<ui-icon-button label="Close" disabled @click=${onClick}></ui-icon-button>`,
      );
      await userEvent.click(page.getByRole('button', { name: 'Close' }), { force: true });
      expect(onClick).not.toHaveBeenCalled();
    });

    test('setting properties from code fires no events', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`,
      );
      const spy = vi.fn();
      for (const type of ['click', 'input', 'change']) el.addEventListener(type, spy);
      el.icon = 'ib-arrow';
      el.disabled = true;
      el.variant = 'primary';
      el.label = 'Next';
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('focus and keyboard', () => {
    test('focus() delegates to the inner button', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`,
      );
      el.focus();
      expect(document.activeElement).toBe(el);
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
    });

    test('every key in iconButtonKeyboard activates the button', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-close"></ui-icon-button>`,
      );
      const onClick = vi.fn();
      el.addEventListener('click', onClick);
      await testKeyboardMap(el, iconButtonKeyboard, {
        expect: {
          Enter: () => expect(onClick).toHaveBeenCalledTimes(1),
          ' ': () => expect(onClick).toHaveBeenCalledTimes(2),
        },
      });
    });
  });

  describe('RTL', () => {
    test('mirrors data-flip icons in RTL only', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><ui-icon-button label="Next" icon="ib-arrow"></ui-icon-button></div>`,
      );
      const el = wrapper.querySelector('ui-icon-button')!;
      await el.updateComplete;
      expect(getComputedStyle(svgOf(el)!).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
      wrapper.dir = 'ltr';
      expect(getComputedStyle(svgOf(el)!).transform).toBe('none');
    });
  });

  describe('CDN entry', () => {
    test('resolves icon names to the CDN icons folder', async () => {
      const fetch = vi
        .spyOn(globalThis, 'fetch')
        .mockImplementation(async () => new Response(CLOSE));
      await import('./cdn.js');
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-cdn"></ui-icon-button>`,
      );
      await expect.poll(() => svgOf(el)).not.toBeNull();
      expect(String(fetch.mock.calls[0]![0])).toMatch(/\/src\/icons\/ib-cdn\.svg$/);
    });
  });

  describe('lifecycle', () => {
    test('stops listening to the icon registry when removed', async () => {
      const el = await fixture<UiIconButton>(
        html`<ui-icon-button label="Close" icon="ib-gone"></ui-icon-button>`,
      );
      el.remove();
      registerIcons({ 'ib-gone': CLOSE });
      await el.updateComplete;
      expect(svgOf(el)).toBeNull();
    });
  });
});
