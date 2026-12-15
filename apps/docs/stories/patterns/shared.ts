// Shared pieces of the pattern recipes (TDD §22, PRD "Patterns"): the app frame (`ui-app-shell`
// with a side navigation), the page header and a few text styles. Recipes are built only from
// `ui-*` components plus plain headings and paragraphs; spacing comes from `ui-stack` and
// `ui-grid`, colours and type from tokens.
import { html, type TemplateResult } from 'lit';
import {
  bell,
  download,
  filter,
  folder,
  home,
  plus,
  search,
  settings,
  users,
} from '@heliumui/icons';

import '../../../../packages/components/src/app-shell/define.js';
import '../../../../packages/components/src/avatar/define.js';
import '../../../../packages/components/src/breadcrumbs/define.js';
import '../../../../packages/components/src/button/define.js';
import '../../../../packages/components/src/icon/define.js';
import '../../../../packages/components/src/icon-button/define.js';
import '../../../../packages/components/src/side-nav/define.js';
import '../../../../packages/components/src/stack/define.js';
import { registerIcons } from '../../../../packages/components/src/icon/icon.js';

registerIcons({ bell, download, filter, folder, home, plus, search, settings, users });

/** Page title (`h1`). */
export const h1 = 'margin: 0; font: var(--ui-font-heading-lg); color: var(--ui-color-text-default)';
/** Section title (`h2`). */
export const h2 = 'margin: 0; font: var(--ui-font-heading-sm); color: var(--ui-color-text-default)';
/** Secondary text under a title. */
export const muted = 'margin: 0; font: var(--ui-font-body-md); color: var(--ui-color-text-muted)';
/** A bordered surface for a page section. */
export const panel =
  'display: block; padding: var(--ui-space-inset-lg); border: var(--ui-border-width) solid var(--ui-color-border-subtle); border-radius: var(--ui-radius-surface); background: var(--ui-color-surface-raised)';

export type Section = 'dashboard' | 'orders' | 'customers' | 'settings';

const NAV: [Section, string, string][] = [
  ['dashboard', 'Dashboard', 'home'],
  ['orders', 'Orders', 'folder'],
  ['customers', 'Customers', 'users'],
  ['settings', 'Settings', 'settings'],
];

/**
 * The application frame: header with product name, notifications and the user, side
 * navigation with the current section, and the page in the main region.
 */
export const shell = (current: Section, page: TemplateResult) => html`
  <ui-app-shell nav-label="Main" skip-label="Skip to main content">
    <ui-stack slot="header" direction="row" align="center" justify="between" style="flex: 1">
      <strong style="font: var(--ui-font-heading-sm); color: var(--ui-color-text-default)"
        >Acme Commerce</strong
      >
      <ui-stack direction="row" gap="sm" align="center">
        <ui-icon-button icon="bell" label="Notifications" variant="ghost"></ui-icon-button>
        <ui-avatar label="Ada Lovelace" initials="AL" size="sm"></ui-avatar>
      </ui-stack>
    </ui-stack>
    <ui-side-nav slot="nav">
      ${NAV.map(
        ([id, label, icon]) => html`
          <ui-side-nav-item href="#${id}" ?current=${id === current}>
            <ui-icon slot="icon" name=${icon}></ui-icon>${label}
          </ui-side-nav-item>
        `,
      )}
    </ui-side-nav>
    <div style="padding: var(--ui-space-inset-lg); max-inline-size: 72rem">${page}</div>
  </ui-app-shell>
`;

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Breadcrumbs (when there are any), title, description and the page's actions (the page header
 * pattern). Note: `align` on `ui-stack` is also a legacy HTML presentational attribute, so
 * Chromium aligns the text inside to `center` or `end` too; rows here keep the default
 * `stretch` and place the actions with `align-self`.
 */
export const pageHeader = (
  crumbs: Crumb[],
  title: string,
  description: string,
  actions: TemplateResult | string = '',
) => html`
  <ui-stack gap="sm">
    ${
      crumbs.length
        ? html`<ui-breadcrumbs label="Breadcrumb">
            ${crumbs.map((c) =>
              c.href
                ? html`<ui-breadcrumb-item href=${c.href}>${c.label}</ui-breadcrumb-item>`
                : html`<ui-breadcrumb-item>${c.label}</ui-breadcrumb-item>`,
            )}
          </ui-breadcrumbs>`
        : ''
    }
    <ui-stack direction="row" wrap justify="between">
      <ui-stack gap="sm">
        <h1 style=${h1}>${title}</h1>
        <p style=${muted}>${description}</p>
      </ui-stack>
      <ui-stack direction="row" wrap gap="sm" style="align-self: flex-end">${actions}</ui-stack>
    </ui-stack>
  </ui-stack>
`;

/** Story parameters shared by every recipe: a full-page canvas. */
export const parameters = { layout: 'fullscreen' };
