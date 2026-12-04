// Browser tests for ui-icon (TDD §16, §21, §26): registry, resolver, src, sanitiser,
// accessibility, RTL mirroring and Trusted Types.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { ICON_POLICY, UiIcon, registerIcons, setIconResolver } from './icon.js';
import { parseIcon } from './sanitize.js';
import type * as Sanitize from './sanitize.js';

const NS = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"';
const icon = (inner: string, attrs = '') => `<svg ${NS}${attrs}>${inner}</svg>`;
const SAVE = icon('<path d="M5 3h11l3 3v15H5z"/>', ' fill="none" stroke="currentColor"');
const MAIL = icon('<rect x="3" y="5" width="18" height="14" rx="2"/>');
const ARROW = icon('<path d="M5 12h14"/>', ' data-flip=""');

registerIcons({ save: SAVE, mail: MAIL, 'arrow-right': ARROW });

const svgOf = (el: Element) => el.shadowRoot!.querySelector('svg');
const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const pwned = () => (globalThis as { pwned?: boolean }).pwned;

afterEach(() => {
  setIconResolver(null);
  vi.restoreAllMocks();
});

describe('ui-icon', () => {
  describe('rendering', () => {
    test('defines ui-icon and renders a registered icon', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon name="save"></ui-icon>`);
      expect(customElements.get('ui-icon')).toBe(UiIcon);
      expect(svgOf(el)?.querySelector('path')?.getAttribute('d')).toBe('M5 3h11l3 3v15H5z');
    });

    test('reflects name, label and src', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon></ui-icon>`);
      el.name = 'mail';
      el.label = 'Email';
      await el.updateComplete;
      expect(el.getAttribute('name')).toBe('mail');
      expect(el.getAttribute('label')).toBe('Email');
      el.src = dataUrl(SAVE);
      await el.updateComplete;
      expect(el.getAttribute('src')).toBe(dataUrl(SAVE));
    });

    test('gives every instance its own copy of the cached SVG', async () => {
      const host = await fixture<HTMLDivElement>(
        html`<div><ui-icon name="save"></ui-icon><ui-icon name="save"></ui-icon></div>`,
      );
      const [a, b] = host.querySelectorAll('ui-icon');
      await a!.updateComplete;
      await b!.updateComplete;
      expect(svgOf(a!)).not.toBeNull();
      expect(svgOf(a!)).not.toBe(svgOf(b!));
      expect(svgOf(a!)!.outerHTML).toBe(svgOf(b!)!.outerHTML);
    });

    test('switches icons when name changes', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon name="save"></ui-icon>`);
      el.name = 'mail';
      await el.updateComplete;
      expect(svgOf(el)?.querySelector('rect')).not.toBeNull();
      el.name = undefined;
      await el.updateComplete;
      expect(svgOf(el)).toBeNull();
    });

    test('updates icons on the page when they are registered later', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiIcon>(html`<ui-icon name="late"></ui-icon>`);
      expect(svgOf(el)).toBeNull();
      registerIcons({ late: SAVE });
      await el.updateComplete;
      expect(svgOf(el)).not.toBeNull();
    });

    test('sizes the icon from font-size, or --ui-icon-size', async () => {
      const el = await fixture<UiIcon>(
        html`<ui-icon name="save" style="font-size: 32px"></ui-icon>`,
      );
      expect(el.getBoundingClientRect().width).toBe(32);
      expect(svgOf(el)!.getBoundingClientRect().height).toBe(32);
      el.style.setProperty('--ui-icon-size', '20px');
      expect(el.getBoundingClientRect().width).toBe(20);
    });

    test('mirrors data-flip icons in RTL only', async () => {
      const host = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-icon name="arrow-right"></ui-icon><ui-icon name="save"></ui-icon>
        </div>`,
      );
      const [flip, plain] = host.querySelectorAll('ui-icon');
      await flip!.updateComplete;
      await plain!.updateComplete;
      expect(getComputedStyle(svgOf(flip!)!).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
      expect(getComputedStyle(svgOf(plain!)!).transform).toBe('none');
      host.dir = 'ltr';
      expect(getComputedStyle(svgOf(flip!)!).transform).toBe('none');
    });
  });

  describe('accessibility', () => {
    test('is decorative and hidden without a label', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon name="save"></ui-icon>`);
      await expect.element(page.getByRole('img')).not.toBeInTheDocument();
      expect(svgOf(el)!.getAttribute('aria-hidden')).toBe('true');
    });

    test('is an image named by its label', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon name="mail" label="Email"></ui-icon>`);
      await expect.element(page.getByRole('img', { name: 'Email' })).toBeVisible();
      el.label = 'Inbox';
      await el.updateComplete;
      await expect.element(page.getByRole('img', { name: 'Inbox' })).toBeVisible();
      el.label = '';
      await el.updateComplete;
      await expect.element(page.getByRole('img')).not.toBeInTheDocument();
    });

    test('lets the author override the host role and aria-hidden', async () => {
      await fixture(html`<ui-icon name="mail" role="img" aria-label="Unread"></ui-icon>`);
      await expect.element(page.getByRole('img', { name: 'Unread' })).toBeVisible();
    });

    test('fires no events of its own', async () => {
      const spy = vi.fn();
      document.addEventListener('ui-load', spy);
      const el = await fixture<UiIcon>(html`<ui-icon name="save"></ui-icon>`);
      el.name = 'mail';
      await el.updateComplete;
      document.removeEventListener('ui-load', spy);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('resolution', () => {
    test('renders nothing and warns when no source has the icon', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiIcon>(html`<ui-icon name="nope"></ui-icon>`);
      expect(svgOf(el)).toBeNull();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('"nope"'));
    });

    test('prefers the registry over the resolver', async () => {
      const resolver = vi.fn(async () => MAIL);
      setIconResolver(resolver);
      const el = await fixture<UiIcon>(html`<ui-icon name="save"></ui-icon>`);
      expect(resolver).not.toHaveBeenCalled();
      expect(svgOf(el)?.querySelector('path')).not.toBeNull();
    });

    test('loads unregistered names through the resolver, once per name', async () => {
      const resolver = vi.fn(async (name: string) => (name === 'remote' ? MAIL : SAVE));
      setIconResolver(resolver);
      const host = await fixture<HTMLDivElement>(
        html`<div><ui-icon name="remote"></ui-icon><ui-icon name="remote"></ui-icon></div>`,
      );
      const icons = [...host.querySelectorAll('ui-icon')];
      await expect.poll(() => icons.every((i) => svgOf(i)?.querySelector('rect'))).toBe(true);
      expect(resolver).toHaveBeenCalledTimes(1);
      expect(resolver).toHaveBeenCalledWith('remote');
    });

    test('re-resolves icons on the page when a resolver is set', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiIcon>(html`<ui-icon name="later"></ui-icon>`);
      setIconResolver(async () => MAIL);
      await expect.poll(() => svgOf(el)).not.toBeNull();
    });

    test('warns, renders nothing and retries after a resolver fails', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const resolver = vi
        .fn<(name: string) => Promise<string>>()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValue(MAIL);
      setIconResolver(resolver);
      const el = await fixture<UiIcon>(html`<ui-icon name="flaky"></ui-icon>`);
      await expect.poll(() => warn.mock.calls.length).toBe(1);
      expect(svgOf(el)).toBeNull();
      registerIcons({}); // any registry change asks connected icons to resolve again
      await expect.poll(() => svgOf(el)).not.toBeNull();
      expect(resolver).toHaveBeenCalledTimes(2);
    });

    test('ignores a late result for a name it no longer shows', async () => {
      let finish!: (svg: string) => void;
      setIconResolver(() => new Promise<string>((resolve) => (finish = resolve)));
      const el = await fixture<UiIcon>(html`<ui-icon name="slow"></ui-icon>`);
      el.name = 'save';
      await el.updateComplete;
      finish(MAIL);
      await new Promise(requestAnimationFrame);
      expect(svgOf(el)?.querySelector('rect')).toBeNull();
      expect(svgOf(el)?.querySelector('path')).not.toBeNull();
    });

    test('loads src instead of name', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon name="save" src=${dataUrl(MAIL)}></ui-icon>`);
      await expect.poll(() => svgOf(el)?.querySelector('rect')).not.toBeNull();
    });

    test('warns when src cannot be loaded', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const blob = URL.createObjectURL(new Blob([MAIL], { type: 'image/svg+xml' }));
      URL.revokeObjectURL(blob);
      const el = await fixture<UiIcon>(html`<ui-icon src=${blob}></ui-icon>`);
      await expect.poll(() => warn.mock.calls.length).toBe(1);
      expect(svgOf(el)).toBeNull();
    });

    test('warns and renders nothing for markup that is not SVG', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      registerIcons({ broken: '<svg xmlns="http://www.w3.org/2000/svg"><path></svg>' });
      const el = await fixture<UiIcon>(html`<ui-icon name="broken"></ui-icon>`);
      expect(svgOf(el)).toBeNull();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('not valid SVG'));
    });
  });

  describe('lifecycle', () => {
    test('stops listening to the registry when removed', async () => {
      const el = await fixture<UiIcon>(html`<ui-icon name="gone"></ui-icon>`);
      const update = vi.spyOn(el, 'requestUpdate');
      el.remove();
      registerIcons({ gone: SAVE });
      expect(update).not.toHaveBeenCalled();
    });
  });
});

describe('CDN entry', () => {
  test('resolves names to icons/<name>.svg next to the components folder', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(MAIL));
    await import('./cdn.js');
    const el = await fixture<UiIcon>(html`<ui-icon name="cdn-only"></ui-icon>`);
    await expect.poll(() => svgOf(el)?.querySelector('rect')).not.toBeNull();
    expect(String(fetch.mock.calls[0]![0])).toMatch(/\/src\/icons\/cdn-only\.svg$/);
  });

  test('refuses names that are not plain kebab-case', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetch = vi.spyOn(globalThis, 'fetch');
    // The module ran once already; set its resolver again through a fresh instance.
    await import(/* @vite-ignore */ `./cdn.js?again=${Date.now()}`);
    const el = await fixture<UiIcon>(html`<ui-icon name="../secret"></ui-icon>`);
    await expect.poll(() => warn.mock.calls.length).toBe(1);
    expect(svgOf(el)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('sanitiser', () => {
  const UNSAFE: [string, string][] = [
    ['script element', icon('<script>globalThis.pwned = true</script><path d="M0 0"/>')],
    ['onload handler', icon('<path d="M0 0"/>', ' onload="globalThis.pwned = true"')],
    ['uppercase handler', icon('<path d="M0 0" ONCLICK="globalThis.pwned = true"/>')],
    ['foreignObject', icon('<foreignObject><img src="x" onerror="pwned = true"/></foreignObject>')],
    ['use href', icon('<use href="https://evil.example/x.svg#a"/>')],
    ['xlink:href', icon('<use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#a"/>')],
    ['image', icon('<image href="https://evil.example/track.png"/>')],
    ['link', icon('<a href="javascript:pwned=true"><path d="M0 0"/></a>')],
    ['style element', icon('<style>path { fill: url(https://evil.example) }</style>')],
    ['style attribute', icon('<path d="M0 0" style="fill: red"/>')],
    ['external url()', icon('<path d="M0 0" fill="url(https://evil.example/#x)"/>')],
    ['animation', icon('<path d="M0 0"><set attributeName="d" to="M1 1"/></path>')],
    ['HTML element', icon('<div xmlns="http://www.w3.org/1999/xhtml">x</div>')],
    ['comment and text', icon('<!-- hi --> text <path d="M0 0"/>')],
  ];

  test.each(UNSAFE)('removes %s', (_, source) => {
    const svg = parseIcon(source)!;
    expect(svg).not.toBeNull();
    const markup = svg.outerHTML;
    expect(markup).not.toMatch(/<(script|style|foreignObject|use|image|a|set|div)\b/i);
    expect(markup).not.toMatch(/\s(on\w+|href|xlink:href|style|src)=/i);
    expect(markup).not.toMatch(/url\(http|javascript:|> text|<!--/i);
  });

  test('runs no script while parsing, rendering or attaching', async () => {
    registerIcons(Object.fromEntries(UNSAFE.map(([name, svg]) => [name, svg])));
    const host = await fixture<HTMLDivElement>(
      html`<div>${UNSAFE.map(([name]) => html`<ui-icon name=${name}></ui-icon>`)}</div>`,
    );
    for (const el of host.querySelectorAll('ui-icon')) await el.updateComplete;
    for (const el of host.querySelectorAll('ui-icon'))
      svgOf(el)?.dispatchEvent(new MouseEvent('click'));
    await new Promise(requestAnimationFrame);
    expect(pwned()).toBeUndefined();
  });

  test('keeps geometry, presentation attributes, local clip paths and titles', () => {
    const source = icon(
      '<title>Box</title><defs><clipPath id="c"><rect width="24" height="24"/></clipPath></defs>' +
        '<g clip-path="url(#c)" stroke-linecap="round"><circle cx="12" cy="12" r="4"/></g>',
      ' data-flip="" fill="none"',
    );
    const svg = parseIcon(source)!;
    expect(svg.getAttribute('data-flip')).toBe('');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.querySelector('g')!.getAttribute('clip-path')).toBe('url(#c)');
    expect(svg.querySelector('circle')!.getAttribute('r')).toBe('4');
    expect(svg.querySelector('title')!.textContent).toBe('Box');
  });

  test('rejects documents that are not SVG', () => {
    expect(parseIcon('<html xmlns="http://www.w3.org/1999/xhtml"></html>')).toBeNull();
    expect(parseIcon('not markup')).toBeNull();
  });

  test('parses through the heliumui-icons Trusted Types policy', async () => {
    const createHTML = vi.fn((s: string) => s);
    const createPolicy = vi.fn((_: string, rules: { createHTML: (s: string) => string }) => ({
      createHTML: (s: string) => createHTML(rules.createHTML(s)),
    }));
    vi.stubGlobal('trustedTypes', { createPolicy });
    try {
      // A fresh module instance, so the policy is created against the stub.
      const fresh = (await import(
        /* @vite-ignore */ `./sanitize.js?tt=${Date.now()}`
      )) as typeof Sanitize;
      expect(fresh.parseIcon(SAVE)).not.toBeNull();
      fresh.parseIcon(MAIL);
      expect(ICON_POLICY).toBe('heliumui-icons');
      expect(createPolicy).toHaveBeenCalledOnce();
      expect(createPolicy.mock.calls[0]![0]).toBe('heliumui-icons');
      expect(createHTML).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('renders nothing when the policy cannot be created', async () => {
    vi.stubGlobal('trustedTypes', {
      createPolicy: () => {
        throw new TypeError('policy not allowed');
      },
    });
    const parse = vi.spyOn(DOMParser.prototype, 'parseFromString').mockImplementation(() => {
      throw new TypeError('This document requires TrustedHTML');
    });
    try {
      const fresh = (await import(
        /* @vite-ignore */ `./sanitize.js?blocked=${Date.now()}`
      )) as typeof Sanitize;
      expect(fresh.parseIcon(SAVE)).toBeNull();
    } finally {
      parse.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
