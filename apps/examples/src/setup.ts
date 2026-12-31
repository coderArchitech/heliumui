// Shared by every example page: the theme, the component styles, the icons, and the app
// frame (header and side navigation). Each page imports this first, then the components and
// data it needs itself.
import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import './examples.css';

import '@heliumui/ui/app-shell';
import '@heliumui/ui/icon';
import '@heliumui/ui/icon-button';
import '@heliumui/ui/side-nav';
import '@heliumui/ui/toast';

import * as icons from '@heliumui/icons';
import { registerIcons } from '@heliumui/ui/icon';
import { html, render } from 'lit';

// `@heliumui/icons` exports camelCase names; `<ui-icon name>` uses the file names.
registerIcons(
  Object.fromEntries(
    Object.entries(icons).map(([name, svg]) => [
      name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
      svg,
    ]),
  ),
);

export const pages = [
  { href: '/', label: 'All examples', icon: 'home' },
  { href: '/catalog.html', label: 'Product catalogue', icon: 'layout-grid' },
  { href: '/operations.html', label: 'Operations dashboard', icon: 'bell' },
  { href: '/analytics.html', label: 'Analytics', icon: 'arrow-up' },
  { href: '/team.html', label: 'Team management', icon: 'users' },
  { href: '/checkout.html', label: 'Checkout', icon: 'check' },
] as const;

const THEME_KEY = 'heliumui-examples-theme';
const root = document.documentElement;
const saved = localStorage.getItem(THEME_KEY);
if (saved === 'dark' || saved === 'light') root.dataset.uiTheme = saved;

function toggleTheme() {
  const dark =
    root.dataset.uiTheme === 'dark' ||
    (!root.dataset.uiTheme && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.uiTheme = dark ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, root.dataset.uiTheme);
}

/**
 * Fills the page's `<ui-app-shell>` header and navigation. `extra` goes at the inline end of
 * the header, before the theme button (the catalogue puts its cart button there).
 */
export function frame(extra: unknown = null) {
  const shell = document.querySelector('ui-app-shell')!;
  const here = location.pathname.replace(/\/index\.html$/, '/');
  const header = document.createElement('div');
  header.slot = 'header';
  header.className = 'ex-header';
  const nav = document.createElement('div');
  nav.slot = 'nav';
  shell.prepend(header, nav);
  render(
    html`<a class="ex-brand" href="/">heliumui <span>examples</span></a>
      <div class="ex-header-actions">
        ${extra}
        <ui-icon-button
          icon="eye"
          label="Switch between light and dark theme"
          variant="ghost"
          @click=${toggleTheme}
        ></ui-icon-button>
      </div>`,
    header,
  );
  render(
    html`<ui-side-nav label="Examples">
      ${pages.map(
        (p) =>
          html`<ui-side-nav-item href=${p.href} ?current=${p.href === here}>
            <ui-icon slot="icon" name=${p.icon}></ui-icon>${p.label}
          </ui-side-nav-item>`,
      )}
    </ui-side-nav>`,
    nav,
  );
}

/** Deterministic pseudo-random numbers, so every load shows the same data. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
